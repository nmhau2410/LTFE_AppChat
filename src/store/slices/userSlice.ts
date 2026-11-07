import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import { saveSession } from '@/utils/session'

export const register = createAsyncThunk<
    string,
    { user: string; pass: string },
    { rejectValue: string }
>('user/register', async ({ user, pass }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<string>(WsEvent.REGISTER, { user, pass })
        return res.data ?? 'Creating account successful'
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Đăng ký thất bại')
    }
})
export const login = createAsyncThunk<
    { user: string },
    { user: string; pass: string },
    { rejectValue: string }
>('user/login', async ({ user, pass }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{ RE_LOGIN_CODE: string }>(WsEvent.LOGIN, { user, pass })
        saveSession({ user, code: res.data!.RE_LOGIN_CODE })
        return { user }
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Đăng nhập thất bại')
    }
})

interface UserState {
    currentUser: string | null
    status: 'idle' | 'loading'
    error: string | null
}
const initialState: UserState = { currentUser: null, status: 'idle', error: null }

const userSlice = createSlice({
    name: 'user', initialState,
    reducers: {},
    extraReducers: (b) => {
        b.addCase(login.pending, (s) => {
            s.status = 'loading'
            s.error = null
        })
            .addCase(login.fulfilled, (s, a) => {
                s.status = 'idle'
                s.currentUser = a.payload.user
            })
            .addCase(login.rejected, (s, a) => {
                s.status = 'idle'
                s.error = a.payload ?? 'Đăng nhập thất bại'
            })
            .addCase(register.pending, (s) => {
                s.status = 'loading'
                s.error = null
            })
            .addCase(register.fulfilled, (s) => {
                s.status = 'idle'
            })
            .addCase(register.rejected, (s, a) => {
                s.status = 'idle'
                s.error = a.payload ?? 'Đăng ký thất bại'
            })
    },
})

export default userSlice.reducer