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
    { name: string }, string,
    { rejectValue: string }
>('chat/createRoom', async (name: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{ name: string }>(WsEvent.CREATE_ROOM, { name })
        return { name: res.data?.name ?? name }
    } catch (e) {
        const message = e instanceof Error ? e.message : ''
        if (message === 'Room Exist or Error' || message.toLowerCase().includes('exist')) {
            return rejectWithValue('Tên phòng này đã tồn tại hoặc không hợp lệ')
        }
        return rejectWithValue(message || 'Tên phòng này đã tồn tại hoặc không hợp lệ')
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
            .addCase(createRoom.pending, (state) => {
                state.status = 'loading'
                state.error = null
            })
            .addCase(createRoom.fulfilled, (state, action) => {
                state.status = 'succeeded'
                const newConversation: ConversationItem = {
                    name: action.payload.name,
                    type: 1,
                    actionTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
                }
                state.conversations = [
                    newConversation,
                    ...state.conversations.filter((c) => c.name !== action.payload.name),
                ]
                state.currentChatTarget = {
                    name: action.payload.name,
                    type: 1,
                }
            })
            .addCase(createRoom.rejected, (state, action) => {
                state.status = 'failed'
                state.error = action.payload ?? 'Có lỗi xảy ra'
            })
    },
})
export const { setCurrentChatTarget } = chatSlice.actions
export default chatSlice.reducer
