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
    },
})
export const { setCurrentChatTarget } = chatSlice.actions
export default chatSlice.reducer
