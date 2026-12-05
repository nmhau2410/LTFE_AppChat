export interface ConversationItem {
    name: string
    type: 0 | 1
    actionTime?: string
    lastMessage?: string
    lastMessageAt?: string
    lastSender?: string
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
    sendFailed?: boolean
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
    name: string
    user: RoomUser[]
    chatMess: ChatMessageItem[]
}
export type UserOnlineMap = Record<string, boolean>

