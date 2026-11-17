export interface ConversationItem {
    name: string
    type: 0 | 1
    actionTime?: string
    lastMessage?: string
}
export interface ChatTarget {
    name: string
    type: 0 | 1
}
export interface ChatMessageItem {
    id: number
    name: string
    to: string
    mes: string
    createAt: string
    type: 0 | 1
}
export interface RoomUser {
    id: number
    name: string
}
export interface GetRoomChatMesPayload {
    name: string
    page?: number
}
export interface GetPeopleChatMesPayload {
    name: string
    page?: number
}
export interface RoomChatMesResponseData {
    id?: number
    name: string
    own?: string
    user?: RoomUser[]
    userList?: RoomUser[]
    chatMess?: ChatMessageItem[]
    chatData?: ChatMessageItem[]
}
export type UserOnlineMap = Record<string, boolean>

