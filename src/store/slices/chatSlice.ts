import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent, type SendChatPayload } from '@/types/websocket'
import type { ConversationItem, ChatTarget ,ChatMessageItem, RoomUser, RoomChatMesResponseData, GetRoomChatMesPayload,GetPeopleChatMesPayload,} from '@/types/chat'
import { loadSession } from '@/utils/session'
function getNowFormatted(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
}
export function isWithinTimeWindow(timeAStr: string, timeBStr: string, windowMs = 10000): boolean {
    const timeA = new Date(timeAStr).getTime()
    const timeB = new Date(timeBStr).getTime()
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB)) {
        return Math.abs(timeA - timeB) < windowMs
    }
    return timeAStr === timeBStr
}
export function parseDateSafe(timeStr?: string): number {
    if (!timeStr) return 0
    const parsed = new Date(timeStr.replace(' ', 'T')).getTime()
    if (!Number.isNaN(parsed)) return parsed
    const fallback = new Date(timeStr).getTime()
    return Number.isNaN(fallback) ? 0 : fallback
}
export function sortConversations(conversations: ConversationItem[]): ConversationItem[] {
    return [...conversations].sort((a, b) => {
        const timeA = parseDateSafe(a.actionTime)
        const timeB = parseDateSafe(b.actionTime)
        if (timeA !== timeB) {
            return timeB - timeA
        }
        return a.name.localeCompare(b.name)
    })
}
const CACHED_CONVERSATIONS_KEY = 'yumechat_cached_conversations'
const CACHED_GROUP_AVATARS_KEY = 'yumechat_group_avatars'
export function loadCachedGroupAvatars(): Record<string, string> {
    try {
        const raw = localStorage.getItem(CACHED_GROUP_AVATARS_KEY)
        if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
        }
    } catch {}
    return {}
}
export function saveCachedGroupAvatars(avatars: Record<string, string>): void {
    try {
        localStorage.setItem(CACHED_GROUP_AVATARS_KEY, JSON.stringify(avatars))
    } catch {}
}
export function loadCachedConversations(): ConversationItem[] {
    try {
        const raw = localStorage.getItem(CACHED_CONVERSATIONS_KEY)
        if (raw) {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed) && parsed.length > 0) return parsed
        }
    } catch {}
    return []
}
export function saveCachedConversations(conversations: ConversationItem[]): void {
    try {
        localStorage.setItem(CACHED_CONVERSATIONS_KEY, JSON.stringify(conversations))
    } catch {}
}
export function clearCachedConversations(): void {
    try {
        localStorage.removeItem(CACHED_CONVERSATIONS_KEY)
    } catch {}
}
export function updateConversationList(conversations: ConversationItem[], targetName: string, targetType: 0 | 1, lastMessage: string, actionTime: string,): ConversationItem[] {
    const trimmedTarget = targetName.trim()
    if (!trimmedTarget) return conversations
    const existingIndex = conversations.findIndex((c) => c.type === targetType && c.name.trim().toLowerCase() === trimmedTarget.toLowerCase(),)
    const updatedItem: ConversationItem = existingIndex !== -1 ? {...conversations[existingIndex], name: conversations[existingIndex].name, actionTime, lastMessage,} : {name: trimmedTarget, type: targetType, actionTime, lastMessage,}
    return [updatedItem, ...conversations.filter((c) => !(c.type === targetType && c.name.trim().toLowerCase() === trimmedTarget.toLowerCase()),),]
}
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
    ConversationItem[], void, { rejectValue: string; state: { chat: ChatState } }
>('chat/getUserList', async (_, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<Array<Record<string, unknown>>>(WsEvent.GET_USER_LIST, {})
        const rawList = res.data ?? []
        return rawList.map((item) => ({
            name: String(item.name ?? ''),
            type: (item.type === 1 || item.type === '1' ? 1 : 0) as 0 | 1,
            actionTime: item.actionTime ? String(item.actionTime) : undefined,
            lastMessage: item.lastMessage ? String(item.lastMessage) : item.mes ? String(item.mes) : item.message ? String(item.message) : undefined,
        }))
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể lấy danh sách hội thoại')
    }
}, {
        condition: (_, {getState}) => {
            const {chat} = getState()
            if (chat.status === 'loading') {
                return false
            }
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
        const ownerName = typeof rawData.own === 'string' ? rawData.own.trim() : ''

        let users: RoomUser[] = Array.isArray(rawUsers)
            ? rawUsers.map((u) => ({ id: Number(u.id), name: String(u.name ?? '') })).reverse()
            : []

        if (ownerName && users.length > 1) {
            const ownerIdx = users.findIndex(
                (u) => u.name.trim().toLowerCase() === ownerName.toLowerCase(),
            )
            if (ownerIdx > 0) {
                const [ownerUser] = users.splice(ownerIdx, 1)
                users = [ownerUser, ...users]
            }
        }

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
        return {
            name: res.data?.name ?? roomName,
            actionTime,
        }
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
interface ChatThunkConfig {
    state: {
        chat: ChatState
        user: {
            currentUser: string | null
        }
    }
    rejectValue: string
}
export const sendChat = createAsyncThunk<
    { message: ChatMessageItem; tempId: number },
    string,
    ChatThunkConfig>('chat/sendChat', async (mes: string, { getState, dispatch, rejectWithValue }) => {
    const trimmed = mes.trim()
    if (!trimmed) {
        return rejectWithValue('Nội dung tin nhắn không được để trống')
    }
    const state = getState()
    const target = state.chat.currentChatTarget
    const currentUser = state.user.currentUser
    if (!currentUser) {
        return rejectWithValue('Chưa đăng nhập')
    }
    if (!target || !target.name?.trim()) {
        return rejectWithValue('Chưa chọn cuộc trò chuyện')
    }
    const targetName = target.name.trim()
    const isRoom = target.type === 1
    const sendType: 'people' | 'room' = isRoom ? 'room' : 'people'
    const sendTo = targetName
    if (!isRoom && currentUser.toLowerCase() === sendTo.toLowerCase()) {
        return rejectWithValue('Không thể gửi tin nhắn cho chính mình')
    }
    const tempId = -Date.now()
    const nowFormatted = getNowFormatted()
    const optimisticMessage: ChatMessageItem = {
        id: tempId,
        name: currentUser,
        to: sendTo,
        mes: trimmed,
        createAt: nowFormatted,
        type: target.type,
    }
    dispatch(chatSlice.actions.addOptimisticMessage(optimisticMessage))
    try {
        await ws.connect()
        const payload: SendChatPayload = {
            type: sendType,
            to: sendTo,
            mes: trimmed,
        }
        ws.send(WsEvent.SEND_CHAT, payload)
        const messageItem: ChatMessageItem = {
            id: Date.now(),
            name: currentUser,
            to: sendTo,
            mes: trimmed,
            createAt: nowFormatted,
            type: target.type,
        }
        return { message: messageItem, tempId }
    } catch (e) {
        dispatch(chatSlice.actions.removeOptimisticMessage(tempId))
        return rejectWithValue(e instanceof Error ? e.message : 'Gửi tin nhắn thất bại')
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
    sendingStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    sendingError: string | null
    groupAvatars: Record<string, string>
}
const cachedConversations = loadCachedConversations()
const initialState: ChatState = {
    conversations: cachedConversations,
    currentChatTarget: cachedConversations.length > 0 ? { name: cachedConversations[0].name, type: cachedConversations[0].type } : null,
    status: cachedConversations.length > 0 ? 'succeeded' : 'idle',
    error: null,
    messages: [],
    roomUsers: [],
    messagesStatus: 'idle',
    messagesError: null,
    messagesPage: 1,
    hasMoreMessages: true,
    sendingStatus: 'idle',
    sendingError: null,
    groupAvatars: loadCachedGroupAvatars(),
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
            state.sendingStatus = 'idle'
            state.sendingError = null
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
        addOptimisticMessage: (state, action: PayloadAction<ChatMessageItem>) => {
            const target = state.currentChatTarget
            if (!target) return
            const msg = action.payload
            if (target.type !== msg.type) return
            const matches = target.type === 1 ? target.name.toLowerCase() === msg.to.toLowerCase() : target.name.toLowerCase() === msg.to.toLowerCase() || target.name.toLowerCase() === msg.name.toLowerCase()
            if (matches) {
                state.messages.push(msg)
            }
            state.conversations = updateConversationList(state.conversations, msg.to, msg.type, msg.mes, msg.createAt,)
        },
        removeOptimisticMessage: (state, action: PayloadAction<number>) => {
            state.messages = state.messages.filter((m) => m.id !== action.payload)
        },
        receiveChatMessage: (state, action: PayloadAction<ChatMessageItem | {
            message: ChatMessageItem;
            currentUser?: string | null
        }>,) => {
            const incoming = 'message' in action.payload ? action.payload.message : action.payload
            const currentLoggedInUser = 'currentUser' in action.payload && action.payload.currentUser ? action.payload.currentUser : loadSession()?.user ?? null
            const isSelf = Boolean(currentLoggedInUser && incoming.name.trim().toLowerCase() === currentLoggedInUser.trim().toLowerCase(),)
            let targetConversationName = ''
            if (incoming.type === 1) {
                targetConversationName = incoming.to.trim()
                if (incoming.mes) {
                    try {
                        const trimmedMes = incoming.mes.trim()
                        if (trimmedMes.startsWith('{') && trimmedMes.endsWith('}')) {
                            const parsed = JSON.parse(trimmedMes)
                            if (parsed.avatarUrl && (parsed.systemAction === 'update_group_avatar' || parsed.text?.includes('đã cập nhật ảnh đại diện nhóm'))) {
                                state.groupAvatars[targetConversationName] = parsed.avatarUrl
                                saveCachedGroupAvatars(state.groupAvatars)
                            }
                        }
                    } catch {
                    }
                }
            } else {
                targetConversationName = isSelf ? incoming.to.trim() : incoming.name.trim()
            }
            state.conversations = updateConversationList(state.conversations, targetConversationName, incoming.type, incoming.mes, incoming.createAt,)
            saveCachedConversations(state.conversations)
            const target = state.currentChatTarget
            if (!target || target.type !== incoming.type || target.name.trim().toLowerCase() !== targetConversationName.toLowerCase()) {
                return
            }
            const existingOptIndex = state.messages.findIndex((m) => (m.id > 0 && incoming.id > 0 && m.id === incoming.id) || (m.id < 0 && m.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() && m.mes === incoming.mes),)
            if (existingOptIndex !== -1) {
                state.messages[existingOptIndex] = incoming
                return
            }
            const isDuplicate = state.messages.some((m) => {
                if (incoming.id > 0 && m.id === incoming.id) return true
                if (m.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() && m.to.trim().toLowerCase() === incoming.to.trim().toLowerCase() && m.mes === incoming.mes) {
                    return isWithinTimeWindow(m.createAt, incoming.createAt)
                }
                return false
            })
            if (!isDuplicate) {
                state.messages.push(incoming)
            }
        },
        setGroupAvatar: (state, action: PayloadAction<{ groupName: string; avatarUrl: string }>,) => {
            const {groupName, avatarUrl} = action.payload
            state.groupAvatars[groupName] = avatarUrl
            saveCachedGroupAvatars(state.groupAvatars)
        },
        removeGroupAvatar: (state, action: PayloadAction<string>) => {
            delete state.groupAvatars[action.payload]
            saveCachedGroupAvatars(state.groupAvatars)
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
                const existingMap = new Map(state.conversations.map((c) => [`${c.type}-${c.name.toLowerCase()}`, c]),)
                const incoming = action.payload
                const sourceList = incoming.length > 0 ? incoming : state.conversations
                const mergedList = sourceList.map((item) => {
                    const existing = existingMap.get(`${item.type}-${item.name.toLowerCase()}`)
                    return {...item, lastMessage: item.lastMessage || existing?.lastMessage,}
                })
                const sortedList = sortConversations(mergedList)
                state.conversations = sortedList
                saveCachedConversations(sortedList)
                if (!state.currentChatTarget && sortedList.length > 0) {
                    const firstValid = sortedList.find((c) => c.name && c.name.trim().length > 0) ?? sortedList[0]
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
            .addCase(sendChat.pending, (state) => {
                state.sendingStatus = 'loading'
                state.sendingError = null
            })
            .addCase(sendChat.fulfilled, (state, action) => {
                state.sendingStatus = 'succeeded'
                state.sendingError = null
                const { message, tempId } = action.payload
                const target = state.currentChatTarget
                if (target && target.type === message.type) {
                    const matches = target.type === 1 ? target.name.trim().toLowerCase() === message.to.trim().toLowerCase() : target.name.trim().toLowerCase() === message.to.trim().toLowerCase() || target.name.trim().toLowerCase() === message.name.trim().toLowerCase()
                    if (matches) {
                        const tempIndex = state.messages.findIndex((m) => m.id === tempId)
                        if (tempIndex !== -1) {
                            state.messages[tempIndex] = message
                        } else {
                            const exists = state.messages.some((m) => (message.id > 0 && m.id === message.id) || (m.name.trim().toLowerCase() === message.name.trim().toLowerCase() && m.to.trim().toLowerCase() === message.to.trim().toLowerCase() && m.mes === message.mes && isWithinTimeWindow(m.createAt, message.createAt)),)
                            if (!exists) {
                                state.messages.push(message)
                            }
                        }
                    }
                }
                state.conversations = updateConversationList(state.conversations, message.to, message.type, message.mes, message.createAt,)
                saveCachedConversations(state.conversations)
            })
            .addCase(sendChat.rejected, (state, action) => {
                state.sendingStatus = 'failed'
                const errorMsg = action.payload ?? 'Gửi tin nhắn thất bại'
                state.sendingError = errorMsg
                if (errorMsg.toLowerCase().includes('not in this room') || errorMsg.toLowerCase().includes('not in room')) {
                    state.messagesError = 'You are not in this room'
                }
            })
    },
})
export const initChatWebSocketListener = (dispatch: (action: unknown) => void) => {
    return ws.setChatListener((res) => {
        if (res.status !== 'success' || res.event !== WsEvent.SEND_CHAT || !res.data) {
            return
        }
        const raw = res.data as Record<string, unknown>
        if (!raw || typeof raw !== 'object') return
        const mes = String(raw.mes ?? raw.message ?? '').trim()
        if (!mes) return
        const isRoom = raw.type === 'room' || raw.type === 1 || raw.type === '1'
        const messageItem: ChatMessageItem = {
            id: Number(raw.id ?? Date.now()),
            name: String(raw.name ?? raw.sender ?? raw.own ?? '').trim(),
            to: String(raw.to ?? '').trim(),
            mes,
            createAt: String(raw.createAt ?? raw.createTime ?? getNowFormatted()),
            type: isRoom ? 1 : 0,
        }
        const session = loadSession()
        const currentUser = session?.user ?? null
        dispatch(receiveChatMessage({ message: messageItem, currentUser }))
    })
}
export const {setCurrentChatTarget, clearMessages, addOptimisticMessage, removeOptimisticMessage, receiveChatMessage, setGroupAvatar, removeGroupAvatar,} = chatSlice.actions
export default chatSlice.reducer
