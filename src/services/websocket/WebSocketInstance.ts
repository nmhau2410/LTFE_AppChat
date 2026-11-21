import { WsEvent, type WsEventName, type WsResponse } from '@/types/websocket'
type Listener = (res: WsResponse) => void

class WebSocketInstance {
    private socket: WebSocket | null = null
    private connecting: Promise<void> | null = null
    private listeners = new Map<string, Set<Listener>>()
    private intentionalClosures = new WeakSet<WebSocket>()
    private chatListener: Listener | null = null
    private requestQueues = new Map<string, Promise<unknown>>()
    onClose: (() => void) | null = null
    connect(): Promise<void> {
        if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve()
        if (this.connecting) return this.connecting
        this.connecting = new Promise<void>((resolve, reject) => {
            const socket = new WebSocket(import.meta.env.VITE_WS_URL)
            this.socket = socket
            let settled = false
            socket.onopen = () => {
                if (this.socket !== socket || settled) return
                settled = true
                this.connecting = null
                resolve()
            }
            socket.onerror = () => {
                if (settled) return
                settled = true
                if (this.socket === socket) this.connecting = null
                reject(new Error('Không kết nối được tới server'))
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
                const wasCurrentSocket = this.socket === socket
                if (wasCurrentSocket) {
                    this.socket = null
                    this.connecting = null
                }
                if (!settled) {
                    settled = true
                    reject(new Error('Kết nối tới máy chủ đã bị đóng'))
                }
                if (this.intentionalClosures.has(socket)) {
                    this.intentionalClosures.delete(socket)
                    return
                }
                if (wasCurrentSocket) this.onClose?.()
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
        if (this.socket?.readyState !== WebSocket.OPEN) throw new Error('Chưa kết nối tới server')
        this.socket.send(JSON.stringify({ action: 'onchat', data: { event, data } }))}

    request<T = unknown>(event: WsEventName, data?: unknown, timeout = 10000): Promise<WsResponse<T>> {
        if (event === WsEvent.CHECK_USER_ONLINE) {
            const prev = this.requestQueues.get(event) ?? Promise.resolve()
            const current = prev.catch(() => {}).then(() => this.executeRequest<T>(event, data, timeout))
            this.requestQueues.set(event, current)
            return current
        }
        return this.executeRequest<T>(event, data, timeout)
    }
    private executeRequest<T = unknown>(event: WsEventName, data?: unknown, timeout = 10000): Promise<WsResponse<T>> {
        return new Promise((resolve, reject) => {
            let off = () => {}
            let offAuth = () => {}
            const timer = setTimeout(() => {off()
                offAuth()
                reject(new Error('Server không phản hồi'))}, timeout)
            off = this.subscribe(event, (res) => {
                clearTimeout(timer)
                off()
                offAuth()
                if (res.status === 'success') resolve(res as WsResponse<T>)
                else reject(new Error(res.mes ?? 'Có lỗi xảy ra'))})
            if (event === 'LOGOUT') {
                offAuth = this.subscribe('AUTH' as WsEventName, (res) => {
                    clearTimeout(timer)
                    off()
                    offAuth()
                    resolve({ status: 'success', event: 'LOGOUT', mes: res.mes } as WsResponse<T>)
                })
            } else if (event !== 'LOGIN' && event !== 'REGISTER' && event !== 'RE_LOGIN') {
                offAuth = this.subscribe('AUTH' as WsEventName, (res) => {
                    if (res.status === 'error') {
                        clearTimeout(timer)
                        off()
                        offAuth()
                        reject(new Error(res.mes ?? 'Phiên đăng nhập hết hạn'))
                    }
                })
            }
            try {this.send(event, data)
            } catch (err) {
                clearTimeout(timer)
                off()
                offAuth()
                reject(err)
            }})
    }

    disconnect() {
        this.setChatListener(null)
        this.requestQueues.clear()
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
