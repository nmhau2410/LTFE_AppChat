import type { WsEventName, WsResponse } from '@/types/websocket'
type Listener = (res: WsResponse) => void

class WebSocketInstance {
    private socket: WebSocket | null = null
    private connecting: Promise<void> | null = null
    private listeners = new Map<string, Set<Listener>>()
    private manualClose = false
    onClose: (() => void) | null = null
    connect(): Promise<void> {
        if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve()
        if (this.connecting) return this.connecting
        this.manualClose = false
        this.connecting = new Promise<void>((resolve, reject) => {
            const socket = new WebSocket(import.meta.env.VITE_WS_URL)
            this.socket = socket
            socket.onopen = () => {
                this.connecting = null
                resolve()}
            socket.onerror = () => {
                this.connecting = null
                reject(new Error('Không kết nối được tới server'))}
            socket.onmessage = (e) => {
                let res: WsResponse
                try {
                    res = JSON.parse(e.data)
                } catch {
                    return}
                this.listeners.get(res.event)?.forEach((fn) => fn(res))}
            socket.onclose = () => {
                this.socket = null
                this.connecting = null
                if (this.manualClose) {
                    this.manualClose = false
                    return}
                this.onClose?.()}})
        return this.connecting
    }

    subscribe(event: WsEventName, fn: Listener) {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set())
        this.listeners.get(event)!.add(fn)
        return () => this.listeners.get(event)?.delete(fn)
    }

    send(event: WsEventName, data?: unknown) {
        if (this.socket?.readyState !== WebSocket.OPEN) throw new Error('Chưa kết nối tới server')
        this.socket.send(JSON.stringify({ action: 'onchat', data: { event, data } }))}

    request<T = unknown>(event: WsEventName, data?: unknown, timeout = 10000): Promise<WsResponse<T>> {
        return new Promise((resolve, reject) => {
            let off = () => {}
            const timer = setTimeout(() => {off()
                reject(new Error('Server không phản hồi'))}, timeout)
            off = this.subscribe(event, (res) => {
                clearTimeout(timer)
                off()
                if (res.status === 'success') resolve(res as WsResponse<T>)
                else reject(new Error(res.mes ?? 'Có lỗi xảy ra'))})
            try {this.send(event, data)
            } catch (err) {
                clearTimeout(timer)
                off()
                reject(err)
            }})
    }

    disconnect() {
        this.manualClose = true
        this.socket?.close()}
}

export default new WebSocketInstance()

