export const WsEvent = {
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    RE_LOGIN: 'RE_LOGIN',
    REGISTER: 'REGISTER',
} as const
export type WsEventName = typeof WsEvent[keyof typeof WsEvent]
export interface WsResponse<T = unknown> {
    status: 'success' | 'error'
    event: WsEventName
    data?: T
    mes?: string}
