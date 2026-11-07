export const WsEvent = {LOGIN: 'LOGIN',} as const
export type WsEventName = typeof WsEvent[keyof typeof WsEvent]
export interface WsResponse<T = unknown> {
    status: 'success' | 'error'
    event: WsEventName
    data?: T
    mes?: string}

