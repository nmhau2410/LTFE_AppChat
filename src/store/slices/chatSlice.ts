import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import type { ConversationItem, ChatTarget } from '@/types/chat'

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
}
const initialState: ChatState = {
    conversations: [],
    currentChatTarget: null,
    status: 'idle',
    error: null,
}
export const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        setCurrentChatTarget: (state, action: PayloadAction<ChatTarget | null>) => {
            state.currentChatTarget = action.payload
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
            })
            .addCase(getUserList.rejected, (state, action) => {
                state.status = 'failed'
                state.error = action.payload ?? 'Có lỗi xảy ra'
            })
            .addCase(createRoom.fulfilled, (state, action) => {
                const newRoom: ConversationItem = {
                    name: action.payload.name, type: 1,
                    actionTime: action.payload.actionTime,}
                state.conversations = [
                    newRoom,
                    ...state.conversations.filter((c) => c.name !== action.payload.name),]
                state.currentChatTarget = {
                    name: action.payload.name, type: 1,}})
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
            })
            .addCase(joinRoom.rejected, (state, action) => {
                state.error = action.payload ?? 'Room not found'
            })
    },
})
export const { setCurrentChatTarget } = chatSlice.actions
export default chatSlice.reducer
