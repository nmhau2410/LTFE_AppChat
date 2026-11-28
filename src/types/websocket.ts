export const WsEvent = {
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    RE_LOGIN: 'RE_LOGIN',
    REGISTER: 'REGISTER',
    GET_USER_LIST: 'GET_USER_LIST',
    CREATE_ROOM: 'CREATE_ROOM',
    JOIN_ROOM: 'JOIN_ROOM',
    OUT_ROOM: 'OUT_ROOM',
    GET_ROOM_CHAT_MES: 'GET_ROOM_CHAT_MES',
    GET_PEOPLE_CHAT_MES: 'GET_PEOPLE_CHAT_MES',
    CHECK_USER_EXIST: 'CHECK_USER_EXIST',
    CHECK_USER_ONLINE: 'CHECK_USER_ONLINE',
    SEND_CHAT: 'SEND_CHAT',
} as const
export type WsEventName = typeof WsEvent[keyof typeof WsEvent]
export interface WsResponse<T = unknown> {
    status: 'success' | 'error'
    event: WsEventName
    data?: T
    mes?: string}
export interface SendChatPayload {
    type: 'people' | 'room'
    to: string
    mes: string
}