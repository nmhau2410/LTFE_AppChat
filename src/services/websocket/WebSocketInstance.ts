import { WsEvent, type WsEventName, type WsResponse } from '@/types/websocket'
type Listener = (res: WsResponse) => void

export class WsServerError extends Error {}
export class WsConnectionError extends Error {}

interface PendingRequest {
    resendable: boolean
    paused: boolean
    send: () => void
    pause: () => void
    fail: (error: Error) => void
}

const CONNECT_TIMEOUT_MS = 4000

const AUTH_EVENTS = new Set<WsEventName>([WsEvent.LOGIN, WsEvent.REGISTER, WsEvent.RE_LOGIN])

const SERIALIZED_EVENTS = new Set<WsEventName>([
    WsEvent.CHECK_USER_ONLINE,
    WsEvent.CHECK_USER_EXIST,
    WsEvent.GET_ROOM_CHAT_MES,
    WsEvent.GET_PEOPLE_CHAT_MES,
])

interface RequestOptions {
    resendable?: boolean
}

const RESENDABLE_EVENTS = new Set<WsEventName>([
    WsEvent.GET_USER_LIST,
    WsEvent.GET_ROOM_CHAT_MES,
    WsEvent.GET_PEOPLE_CHAT_MES,
    WsEvent.CHECK_USER_EXIST,
    WsEvent.CHECK_USER_ONLINE,
])

const isWrongConversation = (event: WsEventName, request: unknown, response: unknown) => {
    if (event !== WsEvent.GET_ROOM_CHAT_MES && event !== WsEvent.GET_PEOPLE_CHAT_MES) return false
    const name = (request as { name: string }).name.trim().toLowerCase()
    const isSame = (value: unknown) => String(value).trim().toLowerCase() === name
    if (event === WsEvent.GET_ROOM_CHAT_MES) {
        const room = (response as { name?: string } | undefined)?.name
        return room !== undefined && !isSame(room)
    }
    if (!Array.isArray(response) || response.length === 0) return false
    return !isSame(response[0].name) && !isSame(response[0].to)
}

class WebSocketInstance {
    private socket: WebSocket | null = null
    private connecting: Promise<void> | null = null
    private listeners = new Map<string, Set<Listener>>()
    private intentionalClosures = new WeakSet<WebSocket>()
    private chatListener: Listener | null = null
    private requestQueues = new Map<string, Promise<unknown>>()
    private recovery: Promise<void> | null = null
    private pendingRequests = new Set<PendingRequest>()
    private hasLoggedInUser = false
    private authenticatedSocket: WebSocket | null = null
    onClose: (() => void) | null = null
    connect(): Promise<void> {
        if (this.recovery) return this.recovery
        if (this.hasLoggedInUser && !this.isAuthenticated()) {
            this.onClose?.()
            if (this.recovery) return this.recovery
        }
        return this.openConnection()
    }

    markLoggedIn() {
        this.hasLoggedInUser = true
    }

    markAuthenticated() {
        this.hasLoggedInUser = true
        this.authenticatedSocket = this.socket
    }

    isAuthenticated() {
        return this.isOpen() && this.socket === this.authenticatedSocket
    }

    openConnection(): Promise<void> {
        if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve()
        if (this.connecting) return this.connecting
        this.connecting = new Promise<void>((resolve, reject) => {
            const wsUrl = import.meta.env.VITE_WS_URL || 'wss://chat.longapp.io.vn/chat/chat'
            const socket = new WebSocket(wsUrl)
            this.socket = socket
            let settled = false
            const connectTimer = setTimeout(() => {
                if (settled) return
                settled = true
                if (this.socket === socket) {
                    this.socket = null
                    this.connecting = null
                }
                this.intentionalClosures.add(socket)
                socket.close()
                reject(new WsConnectionError('Kết nối tới máy chủ quá thời gian chờ'))
            }, CONNECT_TIMEOUT_MS)
            socket.onopen = () => {
                clearTimeout(connectTimer)
                if (this.socket !== socket || settled) return
                settled = true
                this.connecting = null
                resolve()
            }
            socket.onerror = () => {
                clearTimeout(connectTimer)
                if (settled) return
                settled = true
                if (this.socket === socket) this.connecting = null
                reject(new WsConnectionError('Không kết nối được tới server'))
            }
            socket.onmessage = (e) => {
                let res: WsResponse
                try {
                    res = JSON.parse(e.data)
                } catch {
                    return
                }
                this.listeners.get(res.event)?.forEach((fn) => fn(res))
            }
            socket.onclose = () => {
                clearTimeout(connectTimer)
                const wasCurrentSocket = this.socket === socket
                if (wasCurrentSocket) {
                    this.socket = null
                    this.connecting = null
                }
                if (!settled) {
                    settled = true
                    reject(new WsConnectionError('Kết nối tới máy chủ đã bị đóng'))
                }
                if (this.intentionalClosures.has(socket)) {
                    this.intentionalClosures.delete(socket)
                    return
                }
                if (!wasCurrentSocket) return
                this.onClose?.()
                this.holdPendingRequests()
            }
        })
        return this.connecting
    }

    subscribe(event: WsEventName, fn: Listener) {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set())
        this.listeners.get(event)!.add(fn)
        return () => this.listeners.get(event)?.delete(fn)
    }
    unsubscribe(event: WsEventName, fn: Listener) {
        this.listeners.get(event)?.delete(fn)
    }
    clearListeners(event?: WsEventName) {
        if (event) {
            this.listeners.delete(event)
        } else {
            this.listeners.clear()
        }
    }
    setChatListener(fn: Listener | null) {
        if (this.chatListener) {
            this.unsubscribe(WsEvent.SEND_CHAT, this.chatListener)
            this.chatListener = null
        }
        if (fn) {
            this.chatListener = fn
            this.subscribe(WsEvent.SEND_CHAT, fn)
        }
        return () => {
            if (fn && this.chatListener === fn) {
                this.unsubscribe(WsEvent.SEND_CHAT, fn)
                this.chatListener = null
            }
        }
    }
    send(event: WsEventName, data?: unknown) {
        if (this.socket?.readyState !== WebSocket.OPEN) throw new WsConnectionError('Chưa kết nối tới server')
        this.socket.send(JSON.stringify({ action: 'onchat', data: { event, data } }))
    }

    request<T = unknown>(event: WsEventName, data?: unknown, timeout = 10000, options: RequestOptions = {}): Promise<WsResponse<T>> {
        if (SERIALIZED_EVENTS.has(event)) {
            const prev = this.requestQueues.get(event) ?? Promise.resolve()
            const current = prev.catch(() => {}).then(() => this.executeRequest<T>(event, data, timeout, options))
            this.requestQueues.set(event, current)
            return current
        }
        return this.executeRequest<T>(event, data, timeout, options)
    }

    async isResponsive(user: string, timeout = 5000) {
        if (!this.isOpen()) return false
        try {
            await this.request(WsEvent.CHECK_USER_EXIST, { user }, timeout, { resendable: false })
            return true
        } catch (error) {
            return !(error instanceof WsConnectionError)
        }
    }

    private executeRequest<T = unknown>(event: WsEventName, data?: unknown, timeout = 10000, options: RequestOptions = {}): Promise<WsResponse<T>> {
        return new Promise((resolve, reject) => {
            let timer: ReturnType<typeof setTimeout> | undefined
            let settled = false
            let offResponse = () => {}
            let offAuth = () => {}

            const settle = (finish: () => void) => {
                if (settled) return
                settled = true
                clearTimeout(timer)
                offResponse()
                offAuth()
                this.pendingRequests.delete(pending)
                finish()
            }

            const pending: PendingRequest = {
                resendable: options.resendable ?? RESENDABLE_EVENTS.has(event),
                paused: false,
                send: () => {
                    pending.paused = false
                    clearTimeout(timer)
                    timer = setTimeout(() => settle(() => reject(new WsConnectionError('Server không phản hồi'))), timeout)
                    try {
                        this.send(event, data)
                    } catch (error) {
                        settle(() => reject(error))
                    }
                },
                pause: () => {
                    pending.paused = true
                    clearTimeout(timer)
                },
                fail: (error) => settle(() => reject(error)),
            }

            offResponse = this.subscribe(event, (res) => {
                if (res.status === 'success' && isWrongConversation(event, data, res.data)) return
                settle(() => {
                if (res.status === 'success') resolve(res as WsResponse<T>)
                else reject(new WsServerError(res.mes ?? 'Có lỗi xảy ra'))
                })
            })
            if (event === WsEvent.LOGOUT) {
                offAuth = this.subscribe('AUTH' as WsEventName, (res) => settle(() =>
                    resolve({ status: 'success', event: WsEvent.LOGOUT, mes: res.mes } as WsResponse<T>),
                ))
            } else if (!AUTH_EVENTS.has(event)) {
                offAuth = this.subscribe('AUTH' as WsEventName, (res) => {
                    if (res.status === 'error') {
                        settle(() => reject(new WsServerError(res.mes ?? 'Phiên đăng nhập hết hạn')))
                        if (this.isAuthenticated()) this.dropConnection()
                    }
                })
            }

            this.pendingRequests.add(pending)
            pending.send()
        })
    }

    private holdPendingRequests() {
        this.pendingRequests.forEach((pending) => {
            if (pending.paused) return
            if (pending.resendable && this.recovery) pending.pause()
            else pending.fail(new WsConnectionError('Mất kết nối tới máy chủ'))
        })
    }

    private resumePendingRequests() {
        this.pendingRequests.forEach((pending) => {
            if (!pending.paused) return
            if (this.isOpen()) pending.send()
            else pending.fail(new WsConnectionError('Không kết nối lại được tới máy chủ'))
        })
    }

    private failPendingRequests(message: string) {
        this.pendingRequests.forEach((pending) => pending.fail(new WsConnectionError(message)))
    }

    isRecovering() {
        return this.recovery !== null
    }

    isOpen() {
        return this.socket?.readyState === WebSocket.OPEN
    }

    recover(restore: () => Promise<void>): Promise<void> {
        if (this.recovery) return this.recovery
        const recovery = restore().then(
            () => {
                if (this.recovery !== recovery) return
                this.recovery = null
                this.resumePendingRequests()
            },
            (error: unknown) => {
                if (this.recovery === recovery) {
                    this.recovery = null
                    this.failPendingRequests('Không kết nối lại được tới máy chủ')
                }
                throw error
            },
        )
        this.recovery = recovery
        return recovery
    }

    abortConnecting(): void {
        if (this.connecting && this.socket && this.socket.readyState === WebSocket.CONNECTING) {
            this.intentionalClosures.add(this.socket)
            this.socket.close()
            this.socket = null
            this.connecting = null
        }
    }

    dropConnection() {
        this.abortConnecting()
        const socket = this.socket
        if (socket) {
            this.socket = null
            this.connecting = null
            this.intentionalClosures.add(socket)
            socket.close()
        }
        this.onClose?.()
        this.holdPendingRequests()
    }

    disconnect() {
        this.hasLoggedInUser = false
        this.authenticatedSocket = null
        this.setChatListener(null)
        this.requestQueues.clear()
        this.recovery = null
        this.failPendingRequests('Đã ngắt kết nối tới máy chủ')
        const socket = this.socket
        this.socket = null
        this.connecting = null
        if (!socket) return

        this.intentionalClosures.add(socket)
        if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
            socket.close()
        } else {
            this.intentionalClosures.delete(socket)
        }
    }
}

export default new WebSocketInstance()
