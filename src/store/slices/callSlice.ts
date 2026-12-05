import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { logoutUser, sessionExpired } from './userSlice'

export interface CallInfo {
    roomId: string
    isGroup: boolean
    name: string
}

const initialState: { call: CallInfo | null } = { call: null }

const callSlice = createSlice({
    name: 'call',
    initialState,
    reducers: {
        startCall: (state, action: PayloadAction<CallInfo>) => {
            if (!state.call) state.call = action.payload
        },
        endCall: (state) => {
            state.call = null
        },
    },
    extraReducers: (b) => {
        b.addCase(logoutUser.pending, (s) => { s.call = null })
            .addCase(sessionExpired, (s) => { s.call = null })
    },
})

export const createRoomId = () => `yumechat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
export const { startCall, endCall } = callSlice.actions
export default callSlice.reducer
