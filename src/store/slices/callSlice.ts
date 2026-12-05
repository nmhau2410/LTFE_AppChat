import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import { logoutUser, sessionExpired } from './userSlice'
import { receiveChatMessage } from './chatSlice'
export interface CallInfo {
    roomId: string
    isGroup: boolean
    name: string
    isCaller?: boolean
    caller: string
    isVideo?: boolean
}
const initialState: { call: CallInfo | null } = { call: null }
const getNow = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
const getEndMessage = (call: CallInfo) => JSON.stringify({ systemAction: 'call_end', roomId: call.roomId, text: call.isVideo ? 'Cuộc gọi video đã kết thúc' : 'Cuộc gọi thoại đã kết thúc' })
export const sendCallEndNow = (call: CallInfo) => {
    try {ws.send(WsEvent.SEND_CHAT, { type: call.isGroup ? 'room' : 'people', to: call.name, mes: getEndMessage(call) }); return true} catch {return false}
}
export const sendCallEnd = createAsyncThunk<void, CallInfo, { state: { user: { currentUser: string | null } } }>('call/sendCallEnd', async (call, { dispatch, getState }) => {
    const currentUser = getState().user.currentUser
    if (!currentUser || !sendCallEndNow(call)) return
    const mes = getEndMessage(call)
    dispatch(receiveChatMessage({ message: { id: Date.now(), name: currentUser, to: call.name, mes, createAt: getNow(), type: call.isGroup ? 1 : 0 }, currentUser }))
})
const callSlice = createSlice({
    name: 'call',
    initialState,
    reducers: {
        startCall: (state, action: PayloadAction<CallInfo>) => {if (!state.call) state.call = action.payload},
        endCall: (state) => {state.call = null},
    },
    extraReducers: (b) => {
        b.addCase(logoutUser.pending, (s) => {s.call = null})
            .addCase(sessionExpired, (s) => {s.call = null})
    },
})
export const createRoomId = () => `yumechat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
export const CALL_LIMIT_MS = 2 * 60 * 60 * 1000
export const getCallStartTime = (roomId: string) => Number(roomId.split('_')[1]) || 0
export const { startCall, endCall } = callSlice.actions
export default callSlice.reducer