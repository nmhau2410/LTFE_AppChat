import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import { clearSession, isSessionValid, loadSession, saveSession } from '@/utils/session'

type AuthStatus = 'checking' | 'restoring' | 'authenticated' | 'unauthenticated'

interface UserState {
    currentUser: string | null
    status: 'idle' | 'loading'
    authStatus: AuthStatus
    error: string | null
}

interface UserThunkState {
    user: UserState
}

interface UserThunkConfig {
    rejectValue: string
    state: UserThunkState
}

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

export const restoreSession = createAsyncThunk<
    { user: string },
    void,
    UserThunkConfig
>(
    'user/restoreSession',
    async (_, { rejectWithValue }) => {
        const session = loadSession()
        if (!session || !isSessionValid(session)) {
            clearSession()
            return rejectWithValue('Phiên đăng nhập đã hết hạn')
        }

        try {
            await ws.connect()
            const response = await ws.request<{ RE_LOGIN_CODE: string }>(WsEvent.RE_LOGIN, {
                user: session.user,
                code: session.code,
            })
            const code = response.data?.RE_LOGIN_CODE
            if (!code) throw new Error('Máy chủ không trả về mã phiên mới')

            saveSession({ user: session.user, code })
            return { user: session.user }
        } catch (error) {
            clearSession()
            return rejectWithValue(error instanceof Error ? error.message : 'Phiên đăng nhập đã hết hạn')
        }
    },
    {
        condition: (_, { getState }) => getState().user.authStatus === 'checking',
    },
)

const initialState: UserState = {
    currentUser: null,
    status: 'idle',
    authStatus: 'checking',
    error: null,
}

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
                s.authStatus = 'authenticated'
            })
            .addCase(login.rejected, (s, a) => {
                s.status = 'idle'
                s.error = a.payload ?? 'Đăng nhập thất bại'
                s.authStatus = 'unauthenticated'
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
            .addCase(restoreSession.pending, (s) => {
                s.authStatus = 'restoring'
                s.error = null
            })
            .addCase(restoreSession.fulfilled, (s, a) => {
                s.currentUser = a.payload.user
                s.authStatus = 'authenticated'
            })
            .addCase(restoreSession.rejected, (s, a) => {
                s.currentUser = null
                s.authStatus = 'unauthenticated'
                s.error = a.payload ?? null
            })
    },
})

export default userSlice.reducer
