import toast from 'react-hot-toast'
import { createAction, createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import ws, { WsServerError } from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import { IN_OTHER_TAB_MESSAGE, clearSession, isSessionValid, isUsedInOtherTab, loadSession, saveSession, takeOverOtherTab, updateSessionCode } from '@/utils/session'
import { clearOutgoingMessages } from '@/utils/outboxStorage'

type AuthStatus = 'checking' | 'restoring' | 'authenticated' | 'loggingOut' | 'unauthenticated'

export type UserOnlineMap = Record<string, boolean>

export interface UserProfile {
    displayName: string
    bio: string
    gender: string
    avatarUrl: string
    coverUrl: string
}
export const DEFAULT_AVATAR = 'https://i.pinimg.com/736x/20/ef/6b/20ef6b554ea249790281e6677abc4160.jpg'
export const DEFAULT_COVER = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'
export function getDefaultProfile(username?: string | null): UserProfile {
    return {
        displayName: username?.trim() || '',
        bio: '',
        gender: 'Khác',
        avatarUrl: DEFAULT_AVATAR,
        coverUrl: DEFAULT_COVER,
    }
}
export const PROFILE_STORAGE_PREFIX = 'yumechat_profile_'
export function getProfileStorageKey(username: string): string {
    return `${PROFILE_STORAGE_PREFIX}${username.trim()}`
}
export function loadStoredProfile(username?: string | null): UserProfile | null {
    if (!username || !username.trim()) return null
    try {
        const raw = localStorage.getItem(getProfileStorageKey(username))
        if (!raw) return null
        const data = JSON.parse(raw)
        if (data && typeof data === 'object') {
            return {
                displayName: typeof data.displayName === 'string' ? data.displayName : username.trim(),
                bio: typeof data.bio === 'string' ? data.bio : '',
                gender: typeof data.gender === 'string' ? data.gender : 'Khác',
                avatarUrl: typeof data.avatarUrl === 'string' && !data.avatarUrl.startsWith('data:') ? data.avatarUrl : DEFAULT_AVATAR,
                coverUrl: typeof data.coverUrl === 'string' && !data.coverUrl.startsWith('data:') ? data.coverUrl : DEFAULT_COVER,
            }
        }
    } catch (e) {
        console.error('Không thể đọc hồ sơ:', e)
    }
    return null
}
export function saveStoredProfile(username: string, profile: UserProfile): void {
    if (!username || !username.trim()) return
    try {
        const cleanProfile: UserProfile = {
            displayName: profile.displayName,
            bio: profile.bio,
            gender: profile.gender,
            avatarUrl: profile.avatarUrl.startsWith('data:') ? DEFAULT_AVATAR : profile.avatarUrl,
            coverUrl: profile.coverUrl.startsWith('data:') ? DEFAULT_COVER : profile.coverUrl,
        }
        localStorage.setItem(getProfileStorageKey(username), JSON.stringify(cleanProfile))
    } catch (e) {
        console.error('Không thể lưu hồ sơ:', e)
    }
}
export interface UserState {
    currentUser: string | null
    status: 'idle' | 'loading'
    authStatus: AuthStatus
    error: string | null
    userOnlineMap: UserOnlineMap
    profile: UserProfile | null
}

interface UserThunkState {
    user: UserState
}

interface UserThunkConfig {
    rejectValue: string
    state: UserThunkState
}

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number) =>
    new Promise<T>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Hết thời gian chờ máy chủ')), timeoutMs)
        promise.then(
            (value) => {
                clearTimeout(timeout)
                resolve(value)
            },
            (error: unknown) => {
                clearTimeout(timeout)
                reject(error)
            },
        )
    })

export const checkUserExist = createAsyncThunk<
    boolean,
    string,
    { rejectValue: string }
>('user/checkUserExist', async (user: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{ status: boolean }>(WsEvent.CHECK_USER_EXIST, { user })
        return Boolean(res.data?.status)
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể kiểm tra tài khoản')
    }
})

export const checkUserOnline = createAsyncThunk<
    boolean,
    string,
    { rejectValue: string }
>('user/checkUserOnline', async (user: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{ status: boolean }>(WsEvent.CHECK_USER_ONLINE, { user })
        return Boolean(res.data?.status)
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể kiểm tra trạng thái online')
    }
})

export type CheckMultipleUsersOnlineArg = string[] | { usernames: string[]; force?: boolean }

export const checkMultipleUsersOnline = createAsyncThunk<
    Record<string, boolean>,
    CheckMultipleUsersOnlineArg,
    UserThunkConfig
>(
    'user/checkMultipleUsersOnline',
    async (arg, { getState, dispatch }) => {
        const usernames = Array.isArray(arg) ? arg : arg.usernames
        const force = Array.isArray(arg) ? false : Boolean(arg.force)
        const cached = getState().user.userOnlineMap
        const toCheck = Array.from(new Set(usernames.map((u) => u.trim())))
            .filter((u) => Boolean(u) && (force || cached[u] === undefined))

        const results: Record<string, boolean> = {}
        for (const user of toCheck) {
            if (getState().user.authStatus !== 'authenticated') break
            try {
                results[user] = await dispatch(checkUserOnline(user)).unwrap()
            } catch {
                if (!force || cached[user] === undefined) results[user] = false
            }
        }

        return results
    },
    {
        condition: (_, { getState }) => getState().user.authStatus === 'authenticated',
    },
)

export const backupRestored = createAction<{ user: string }>('user/backupRestored')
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
        return rejectWithValue(e instanceof Error ? e.message : 'User already exists!')
    }
})
export const login = createAsyncThunk<
    { user: string },
    { user: string; pass: string },
    { rejectValue: string }
>('user/login', async ({ user, pass }, { rejectWithValue }) => {
    try {
        await takeOverOtherTab()
        await ws.connect()
        const res = await ws.request<{ RE_LOGIN_CODE: string }>(WsEvent.LOGIN, { user, pass })
        saveSession({ user, code: res.data!.RE_LOGIN_CODE })
        ws.markAuthenticated()
        return { user }
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Login error, Wrong Username or Password')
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
            return rejectWithValue('Re-Login error, session expired!')
        }

        try {
            await takeOverOtherTab()
            await ws.connect()
            const response = await ws.request<{ RE_LOGIN_CODE: string }>(WsEvent.RE_LOGIN, {
                user: session.user,
                code: session.code,
            })
            const code = response.data?.RE_LOGIN_CODE
            if (!code) throw new WsServerError('Máy chủ không trả về mã phiên mới')

            updateSessionCode(session, code)
            ws.markAuthenticated()
            return { user: session.user }
        } catch (error) {
            const rejected = error instanceof WsServerError && loadSession()?.code === session.code
            if (!rejected && session && isSessionValid(session)) {
                ws.markLoggedIn()
                return { user: session.user }
            }
            ws.disconnect()
            if (isUsedInOtherTab(loadSession())) {
                toast.error(IN_OTHER_TAB_MESSAGE, { id: 'session-changed' })
                return rejectWithValue(IN_OTHER_TAB_MESSAGE)
            }
            clearSession()
            return rejectWithValue(error instanceof Error ? error.message : 'Re-Login error, session expired!')
        }
    },
    {
        condition: (_, { getState }) => getState().user.authStatus === 'checking',
    },
)

export const logoutUser = createAsyncThunk<boolean, void, UserThunkConfig>(
    'user/logout',
    async (_, { getState }) => {
        const loggedOutUser = getState().user.currentUser
        let serverNotified = false
        try {
            await withTimeout(ws.connect(), 5000)
            await ws.request<string>(WsEvent.LOGOUT, undefined, 5000)
            serverNotified = true
        } catch {
        } finally {
            clearSession()
            ws.disconnect()
        }
        if (loggedOutUser) {
            await clearOutgoingMessages(loggedOutUser).catch((error: unknown) => {
                console.error('Không thể xoá hàng chờ tin nhắn:', error)
            })
        }
        return serverNotified
    },
    {
        condition: (_, { getState }) => getState().user.authStatus === 'authenticated',
    },
)

const initialState: UserState = {
    currentUser: null,
    status: 'idle',
    authStatus: 'checking',
    error: null,
    userOnlineMap: {},
    profile: null,
}

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setUserOnline: (state, action: PayloadAction<{ user: string; online: boolean }>) => {
            const username = action.payload.user.trim()
            if (username) {
                state.userOnlineMap[username] = action.payload.online
            }
        },
        clearUserOnlineMap: (state) => {
            state.userOnlineMap = {}
        },
        updateProfile: (state, action: PayloadAction<UserProfile>) => {
            state.profile = action.payload
            if (state.currentUser) {
                saveStoredProfile(state.currentUser, action.payload)
            }
        },
        sessionExpired: (state, action: PayloadAction<string>) => {
            state.currentUser = null
            state.authStatus = 'unauthenticated'
            state.error = action.payload
            state.userOnlineMap = {}
            state.profile = null
        },
    },
    extraReducers: (b) => {
        b.addCase(checkUserOnline.fulfilled, (s, a) => {
            const username = a.meta.arg.trim()
            if (username) {
                s.userOnlineMap[username] = a.payload
            }
        })
            .addCase(checkMultipleUsersOnline.fulfilled, (s, a) => {
                Object.assign(s.userOnlineMap, a.payload)
            })
            .addCase(login.pending, (s) => {
                s.status = 'loading'
                s.error = null
            })
            .addCase(login.fulfilled, (s, a) => {
                s.status = 'idle'
                s.currentUser = a.payload.user
                s.authStatus = 'authenticated'
                s.profile = loadStoredProfile(a.payload.user) ?? getDefaultProfile(a.payload.user)
            })
            .addCase(login.rejected, (s, a) => {
                s.status = 'idle'
                s.error = a.payload ?? 'Login error, Wrong Username or Password'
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
                s.error = a.payload ?? 'User already exists!'
            })
            .addCase(restoreSession.pending, (s) => {
                s.authStatus = 'restoring'
                s.error = null
            })
            .addCase(restoreSession.fulfilled, (s, a) => {
                s.currentUser = a.payload.user
                s.authStatus = 'authenticated'
                s.profile = loadStoredProfile(a.payload.user) ?? getDefaultProfile(a.payload.user)
            })
            .addCase(backupRestored, (s, a) => {
                s.profile = loadStoredProfile(a.payload.user) ?? getDefaultProfile(a.payload.user)
            })
            .addCase(restoreSession.rejected, (s, a) => {
                s.currentUser = null
                s.authStatus = 'unauthenticated'
                s.error = a.payload ?? null
            })
            .addCase(logoutUser.pending, (s) => {
                s.authStatus = 'loggingOut'
                s.error = null
            })
            .addCase(logoutUser.fulfilled, (s) => {
                s.currentUser = null
                s.authStatus = 'unauthenticated'
                s.userOnlineMap = {}
                s.profile = null
            })
            .addCase(logoutUser.rejected, (s) => {
                s.currentUser = null
                s.authStatus = 'unauthenticated'
                s.userOnlineMap = {}
                s.profile = null
            })
    },
})

export const { setUserOnline, clearUserOnlineMap, updateProfile, sessionExpired } = userSlice.actions
export default userSlice.reducer
