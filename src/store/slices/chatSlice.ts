import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import type { ConversationItem, ChatTarget ,ChatMessageItem, RoomUser, RoomChatMesResponseData, GetRoomChatMesPayload,GetPeopleChatMesPayload,} from '@/types/chat'
export function sortChatMessages(messages: ChatMessageItem[]): ChatMessageItem[] {
    return [...messages].sort((a, b) => {
        const timeA = new Date(a.createAt).getTime()
        const timeB = new Date(b.createAt).getTime()
        if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
            return timeA - timeB
        }
        return a.id - b.id
    })
}
export function mergeChatMessages(
    existing: ChatMessageItem[],
    incoming: ChatMessageItem[],
): ChatMessageItem[] {
    const map = new Map<number, ChatMessageItem>()
    for (const msg of existing) {
        map.set(msg.id, msg)
    }
    for (const msg of incoming) {
        map.set(msg.id, msg)
    }
    return sortChatMessages(Array.from(map.values()))
}
export const getUserList = createAsyncThunk<
    ConversationItem[], void, { rejectValue: string }
>('chat/getUserList', async (_, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<ConversationItem[]>(WsEvent.GET_USER_LIST, {})
        return res.data ?? []
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể lấy danh sách hội thoại')
    }
})
export const getRoomChatMes = createAsyncThunk<
    {
        name: string
        user: RoomUser[]
        chatMess: ChatMessageItem[]
        page: number
    },
    GetRoomChatMesPayload,
    { rejectValue: string }
>('chat/getRoomChatMes', async ({ name, page = 1 }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<RoomChatMesResponseData>(WsEvent.GET_ROOM_CHAT_MES, {
            name,
            page,
        })
        const rawData = (res.data ?? {}) as Record<string, unknown>
        const rawUsers = (rawData.user ?? rawData.userList ?? []) as Array<{ id: number; name: string }>
        const rawMess = (rawData.chatMess ?? rawData.chatData ?? []) as Array<Record<string, unknown>>

        const users: RoomUser[] = Array.isArray(rawUsers)
            ? rawUsers.map((u) => ({ id: Number(u.id), name: String(u.name ?? '') }))
            : []

        const messages: ChatMessageItem[] = Array.isArray(rawMess)
            ? rawMess.map((m, idx) => ({
                id: Number(m.id ?? idx),
                name: String(m.name ?? m.own ?? ''),
                to: String(m.to ?? name),
                mes: String(m.mes ?? m.message ?? ''),
                createAt: String(m.createAt ?? m.createTime ?? ''),
                type: 1 as const,
            }))
            : []
        return {
            name: String(rawData.name ?? name),
            user: users,
            chatMess: messages,
            page,
        }
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Room not found or You not in room',
        )
    }
})
export const getPeopleChatMes = createAsyncThunk<
    {
        name: string
        chatMess: ChatMessageItem[]
        page: number
    },
    GetPeopleChatMesPayload,
    { rejectValue: string }
>('chat/getPeopleChatMes', async ({ name, page = 1 }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<ChatMessageItem[] | Record<string, unknown>>(
            WsEvent.GET_PEOPLE_CHAT_MES,
            { name, page },
        )
        const rawData = res.data
        const rawMess = Array.isArray(rawData)
            ? rawData
            : Array.isArray((rawData as Record<string, unknown>)?.chatData)
                ? ((rawData as Record<string, unknown>).chatData as unknown[])
                : Array.isArray((rawData as Record<string, unknown>)?.chatMess)
                    ? ((rawData as Record<string, unknown>).chatMess as unknown[])
                    : []

        const messages: ChatMessageItem[] = rawMess.map((m: any, idx: number) => ({
            id: Number(m.id ?? idx),
            name: String(m.name ?? m.sender ?? ''),
            to: String(m.to ?? name),
            mes: String(m.mes ?? m.message ?? ''),
            createAt: String(m.createAt ?? m.createTime ?? ''),
            type: 0 as const,
        }))

        return {
            name,
            chatMess: messages,
            page,
        }
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Không thể tải tin nhắn trò chuyện',
        )
    }
})
export const createRoom = createAsyncThunk<
    { name: string; actionTime: string }, string,
    { rejectValue: string }
>('chat/createRoom', async (roomName: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{
            id?: number
            name: string
            own?: string
            createTime?: string
            user?: Array<{ id: number; name: string }>
            userList?: Array<{ id: number; name: string }>
            chatMess?: unknown[]
        }>(WsEvent.CREATE_ROOM, { name: roomName })
        const now = new Date()
        const actionTime = res.data?.createTime ??
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        return {name: res.data?.name ?? roomName,
            actionTime,}
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Room Exist or Error',)
    }
})
export const joinRoom = createAsyncThunk<
    { name: string; actionTime: string },string,
    { rejectValue: string } >('chat/joinRoom', async (roomName: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{
            name: string
            user?: Array<{ id: number; name: string }>
            chatMess?: unknown[]
            createTime?: string
        }>(WsEvent.JOIN_ROOM, { name: roomName })
        const now = new Date()
        const actionTime =
            res.data?.createTime ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        return {
            name: res.data?.name ?? roomName,
            actionTime,
        }
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Room not found')
    }
})
interface ChatState {
    conversations: ConversationItem[]
    currentChatTarget: ChatTarget | null
    status: 'idle' | 'loading' | 'succeeded' | 'failed'
    error: string | null
    messages: ChatMessageItem[]
    roomUsers: RoomUser[]
    messagesStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    messagesError: string | null
    messagesPage: number
    hasMoreMessages: boolean
}
const initialState: ChatState = {
    conversations: [],
    currentChatTarget: null,
    status: 'idle',
    error: null,
    messages: [],
    roomUsers: [],
    messagesStatus: 'idle',
    messagesError: null,
    messagesPage: 1,
    hasMoreMessages: true,
}
export const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        setCurrentChatTarget: (state, action: PayloadAction<ChatTarget | null>) => {
            state.currentChatTarget = action.payload
            state.messages = []
            state.roomUsers = []
            state.messagesStatus = 'idle'
            state.messagesError = null
            state.messagesPage = 1
            state.hasMoreMessages = true
            if (action.payload?.name) {
                const targetName = action.payload.name.trim()
                const targetType = action.payload.type
                const exists = state.conversations.some(
                    (c) => c.name.toLowerCase() === targetName.toLowerCase() && c.type === targetType,
                )
                if (!exists) {
                    state.conversations.unshift({
                        name: targetName,
                        type: targetType,
                        actionTime: '',
                    })
                }
            }
        },
        clearMessages: (state) => {
            state.messages = []
            state.roomUsers = []
            state.messagesStatus = 'idle'
            state.messagesError = null
            state.messagesPage = 1
            state.hasMoreMessages = true
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getUserList.pending, (state) => {
                state.status = 'loading'
                state.error = null
            })
            .addCase(getUserList.fulfilled, (state, action) => {
                state.status = 'succeeded'
                state.conversations = action.payload
                if (!state.currentChatTarget && action.payload.length > 0) {
                    const firstValid = action.payload.find((c) => c.name && c.name.trim().length > 0) ?? action.payload[0]
                    if (firstValid && firstValid.name?.trim()) {
                        state.currentChatTarget = {
                            name: firstValid.name,
                            type: firstValid.type,
                        }
                    }
                }
            })
            .addCase(getUserList.rejected, (state, action) => {
                state.status = 'failed'
                state.error = action.payload ?? 'Có lỗi xảy ra'
            })
            .addCase(getRoomChatMes.pending, (state) => {
                state.messagesStatus = 'loading'
                state.messagesError = null
                state.messages = []
                state.roomUsers = []
            })
            .addCase(getRoomChatMes.fulfilled, (state, action) => {
                state.messagesStatus = 'succeeded'
                state.messagesError = null
                state.roomUsers = action.payload.user
                const incoming = action.payload.chatMess
                if (action.payload.page === 1) {
                    state.messages = sortChatMessages(incoming)
                } else {
                    state.messages = mergeChatMessages(state.messages, incoming)
                }
                state.messagesPage = action.payload.page
                state.hasMoreMessages = incoming.length >= 50
            })
            .addCase(getRoomChatMes.rejected, (state, action) => {
                state.messagesStatus = 'failed'
                state.messagesError = action.payload ?? 'Room not found or You not in room'
                state.messages = []
                state.roomUsers = []
            })
            .addCase(getPeopleChatMes.pending, (state) => {
                state.messagesStatus = 'loading'
                state.messagesError = null
                state.messages = []
                state.roomUsers = []
            })
            .addCase(getPeopleChatMes.fulfilled, (state, action) => {
                state.messagesStatus = 'succeeded'
                state.messagesError = null
                state.roomUsers = []
                const incoming = action.payload.chatMess
                if (action.payload.page === 1) {
                    state.messages = sortChatMessages(incoming)
                } else {
                    state.messages = mergeChatMessages(state.messages, incoming)
                }
                state.messagesPage = action.payload.page
                state.hasMoreMessages = incoming.length >= 50
            })
            .addCase(getPeopleChatMes.rejected, (state, action) => {
                state.messagesStatus = 'failed'
                state.messagesError = action.payload ?? 'Không thể tải tin nhắn trò chuyện'
                state.messages = []
                state.roomUsers = []
            })
            .addCase(createRoom.fulfilled, (state, action) => {
                const newRoom: ConversationItem = {
                    name: action.payload.name, type: 1,
                    actionTime: action.payload.actionTime,}
                state.conversations = [
                    newRoom,
                    ...state.conversations.filter((c) => c.name !== action.payload.name),]
                state.currentChatTarget = {
                    name: action.payload.name, type: 1,}
                state.messages = []
                state.roomUsers = []
                state.messagesStatus = 'idle'
                state.messagesError = null
                state.messagesPage = 1
                state.hasMoreMessages = true})
            .addCase(createRoom.rejected, (state, action) => {
                state.error = action.payload ?? 'Room Exist or Error'
            })
            .addCase(joinRoom.pending, (state) => {
                state.error = null
            })
            .addCase(joinRoom.fulfilled, (state, action) => {
                const targetName = action.payload.name
                const existingRoom = state.conversations.find((c) => c.name === targetName)
                const roomItem: ConversationItem = existingRoom
                    ? { ...existingRoom, actionTime: action.payload.actionTime }
                    : {name: targetName,type: 1,actionTime: action.payload.actionTime}
                state.conversations = [
                    roomItem,
                    ...state.conversations.filter((c) => c.name !== targetName),]
                state.currentChatTarget = {
                    name: targetName,
                    type: 1,}
                state.error = null
                state.messages = []
                state.roomUsers = []
                state.messagesStatus = 'idle'
                state.messagesError = null
                state.messagesPage = 1
                state.hasMoreMessages = true
            })
            .addCase(joinRoom.rejected, (state, action) => {
                state.error = action.payload ?? 'Room not found'
            })
    },
})
export const { setCurrentChatTarget, clearMessages } = chatSlice.actions
export default chatSlice.reducer
