import toast from 'react-hot-toast'
import { createAsyncThunk, createSlice, type PayloadAction, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit'
import ws, { WsServerError } from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import { IN_OTHER_TAB_MESSAGE, SESSION_MAX_AGE_MS, clearSession, isOtherTabSession, isSessionValid, loadSession, touchSession, updateSessionCode } from '@/utils/session'
import { login, logoutUser, restoreSession, sessionExpired } from './userSlice'
import { getPeopleChatMes, getRoomChatMes, refreshConversationList } from './chatSlice'
import type { RootState } from '@/store'

export type SocketStatus = 'connected' | 'reconnecting' | 'disconnected'

export interface SocketState {
    status: SocketStatus
    attempt: number
    nextRetryAt: number | null
    isReLoginRejected: boolean
}

interface SocketThunkConfig {
    state: RootState
}

const CONNECTION_CHECK_INTERVAL_MS = 5_000
const INITIAL_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 30_000
const RELOGIN_REJECTED_INITIAL_DELAY_MS = 2000
const RELOGIN_REJECTED_MAX_DELAY_MS = 15_000

class SessionRejectedError extends Error {}
class ReLoginRejectedError extends Error {}
class ServerRejectedError extends Error {}
const SERVER_REJECT_WINDOW_MS = 10 * 60_000
ws.subscribe(WsEvent.RE_LOGIN, (res) => {
    const code = (res.data as { RE_LOGIN_CODE?: string } | undefined)?.RE_LOGIN_CODE
    const session = loadSession()
    if (res.status === 'success' && code && session && !isOtherTabSession(session)) updateSessionCode(session, code)
})

const getReLoginRejectedDelay = (rejectedCount: number) =>
    Math.min(RELOGIN_REJECTED_INITIAL_DELAY_MS * 2 ** (rejectedCount - 1), RELOGIN_REJECTED_MAX_DELAY_MS)

const getRetryDelay = (attempt: number) =>
    Math.min(INITIAL_RETRY_DELAY_MS * 2 ** attempt, MAX_RETRY_DELAY_MS)

let skipRetryWait: (() => void) | null = null
let shouldResetAttempt = false

const waitBeforeRetry = (delayMs: number) =>
    new Promise<void>((resolve) => {
        let isDone = false
        const finish = () => {
            if (isDone) return
            isDone = true
            clearTimeout(timer)
            window.removeEventListener('online', onOnline)
            skipRetryWait = null
            resolve()
        }
        const onOnline = () => {
            shouldResetAttempt = true
            setTimeout(finish, 200)
        }
        const timer = setTimeout(finish, delayMs)
        window.addEventListener('online', onOnline)
        skipRetryWait = () => {
            shouldResetAttempt = true
            finish()
        }
    })

export const retryReconnectNow = () => {
    shouldResetAttempt = true
    skipRetryWait?.()
}

const OTHER_ACCOUNT_MESSAGE = 'Tài khoản khác đã đăng nhập trên trình duyệt này, vui lòng đăng nhập lại'
let sessionOwner: string | null = null
const isOtherAccount = (user?: string) => Boolean(sessionOwner && user && user.toLowerCase() !== sessionOwner.toLowerCase())

const getValidSession = () => {
    const session = loadSession()
    if (session && isOtherAccount(session.user)) throw new SessionRejectedError(OTHER_ACCOUNT_MESSAGE)
    if (session && isOtherTabSession(session)) throw new SessionRejectedError(IN_OTHER_TAB_MESSAGE)
    if (!session || !isSessionValid(session)) {
        throw new SessionRejectedError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại')
    }
    return session
}

const getTimeUntilSessionExpires = () => {
    const session = getValidSession()
    return session.createdAt + SESSION_MAX_AGE_MS - Date.now()
}

const reLoginWithStoredSession = async () => {
    const session = getValidSession()

    try {
        const response = await ws.request<{ RE_LOGIN_CODE: string }>(WsEvent.RE_LOGIN, {
            user: session.user,
            code: session.code,
        })
        const code = response.data?.RE_LOGIN_CODE
        if (!code) throw new SessionRejectedError('Máy chủ không trả về mã phiên mới')
        updateSessionCode(session, code)
        ws.markAuthenticated()
    } catch (error) {
        if (error instanceof WsServerError) {
            if (loadSession()?.code !== session.code) throw new ReLoginRejectedError(error.message)
            throw new ServerRejectedError(error.message)
        }
        throw error
    }
}

export const reconnectSocket = createAsyncThunk<void, void, SocketThunkConfig>(
    'socket/reconnect',
    async (_, { dispatch, getState }) => {
        const isStillLoggedIn = () => getState().user.authStatus === 'authenticated'
        sessionOwner = getState().user.currentUser
        const scheduleReconnect = () => {
            setTimeout(() => void dispatch(reconnectSocket()), INITIAL_RETRY_DELAY_MS)
        }

        try {
            await ws.recover(async () => {
                let rejectedCount = 0
                let firstRejectAt = 0
                for (let attempt = 0; isStillLoggedIn(); attempt++) {
                    if (shouldResetAttempt) {
                        attempt = 0
                        shouldResetAttempt = false
                    }
                    getValidSession()
                    dispatch(socketSlice.actions.reconnectAttempted(attempt))
                    try {
                        await ws.openConnection()
                        if (!isStillLoggedIn()) {
                            ws.disconnect()
                            return
                        }
                        await reLoginWithStoredSession()
                        return
                    } catch (error) {
                        if (error instanceof SessionRejectedError) throw error
                        if (error instanceof ServerRejectedError) {
                            console.warn('[Socket] RE_LOGIN bị máy chủ từ chối, thử lại:', error.message)
                            firstRejectAt ||= Date.now()
                            if (Date.now() - firstRejectAt > SERVER_REJECT_WINDOW_MS) throw new SessionRejectedError(error.message)
                            ws.dropConnection()
                            rejectedCount++
                        }
                        if (error instanceof ReLoginRejectedError) {
                            console.warn('[Socket] RE_LOGIN bị máy chủ từ chối:', error.message)
                            rejectedCount++
                        }
                    }
                    const delayMs = Math.min(
                        rejectedCount > 0 ? getReLoginRejectedDelay(rejectedCount) : getRetryDelay(attempt),
                        getTimeUntilSessionExpires(),
                    )
                    dispatch(socketSlice.actions.retryScheduled({
                        nextRetryAt: Date.now() + delayMs,
                        isReLoginRejected: rejectedCount > 0,
                    }))
                    await waitBeforeRetry(delayMs)
                }
            })
            if (isStillLoggedIn() && !ws.isOpen()) {
                scheduleReconnect()
                return
            }
            if (isStillLoggedIn()) {
                dispatch(refreshConversationList())
                const target = getState().chat.currentChatTarget
                if (target?.name.trim()) {
                    const loadMessages = target.type === 1 ? getRoomChatMes : getPeopleChatMes
                    dispatch(loadMessages({ name: target.name.trim(), page: 1 }))
                }
            }
        } catch (error) {
            if (!(error instanceof SessionRejectedError)) {
                console.error('[Socket] Kết nối lại thất bại:', error)
                if (isStillLoggedIn()) scheduleReconnect()
                return
            }
            const latest = loadSession()
            const isOtherTab = !isOtherAccount(latest?.user) && error.message !== OTHER_ACCOUNT_MESSAGE && isOtherTabSession(latest)
            const message = isOtherTab ? IN_OTHER_TAB_MESSAGE : error.message
            if (!isOtherAccount(latest?.user) && !isOtherTab) {
                clearSession()
            }
            ws.disconnect()
            dispatch(sessionExpired(message))
            toast.error(message, { id: 'session-changed' })
        }
    },
    {
        condition: (_, { getState }) =>
            getState().user.authStatus === 'authenticated' && !ws.isRecovering(),
    },
)

export const startConnectionWatchdog = (): ThunkAction<() => void, RootState, unknown, UnknownAction> =>
    (_, getState) => {
        let isChecking = false
        const checkConnection = async () => {
            const { user, socket } = getState()
            if (isChecking || !user.currentUser || user.authStatus !== 'authenticated') return
            if (socket.status === 'connected' && ws.isAuthenticated()) touchSession()
            if (socket.status !== 'connected' || document.visibilityState !== 'visible') return
            isChecking = true
            try {
                if (!(await ws.isResponsive(user.currentUser))) ws.dropConnection()
            } finally {
                isChecking = false
            }
        }
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') void checkConnection()
        }
        const timer = setInterval(() => void checkConnection(), CONNECTION_CHECK_INTERVAL_MS)
        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }

const initialState: SocketState = {
    status: 'disconnected',
    attempt: 0,
    nextRetryAt: null,
    isReLoginRejected: false,
}

const socketSlice = createSlice({
    name: 'socket',
    initialState,
    reducers: {
        reconnectAttempted: (state, action: PayloadAction<number>) => {
            state.status = 'reconnecting'
            state.attempt = action.payload
            state.nextRetryAt = null
        },
        retryScheduled: (state, action: PayloadAction<{ nextRetryAt: number; isReLoginRejected: boolean }>) => {
            state.nextRetryAt = action.payload.nextRetryAt
            state.isReLoginRejected = action.payload.isReLoginRejected
        },
        connectionLost: (state) => {
            state.status = 'reconnecting'
            state.attempt = 0
            state.nextRetryAt = null
        },
    },
    extraReducers: (b) => {
        b.addCase(reconnectSocket.pending, (s) => {
            s.status = 'reconnecting'
            s.attempt = 0
            s.nextRetryAt = null
            s.isReLoginRejected = false
        })
            .addCase(reconnectSocket.fulfilled, (s) => {
                if (ws.isRecovering()) return
                s.status = ws.isOpen() ? 'connected' : 'disconnected'
                s.attempt = 0
                s.nextRetryAt = null
                s.isReLoginRejected = false
            })
            .addCase(reconnectSocket.rejected, (s) => {
                s.status = 'disconnected'
                s.attempt = 0
                s.nextRetryAt = null
                s.isReLoginRejected = false
            })
            .addCase(login.fulfilled, (s) => {
                s.status = 'connected'
            })
            .addCase(restoreSession.fulfilled, (s) => {
                s.status = 'connected'
            })
            .addCase(logoutUser.fulfilled, (s) => {
                s.status = 'disconnected'
            })
            .addCase(logoutUser.rejected, (s) => {
                s.status = 'disconnected'
            })
            .addCase(sessionExpired, (s) => {
                s.status = 'disconnected'
            })
    },
})

export const { reconnectAttempted, retryScheduled, connectionLost } = socketSlice.actions
export default socketSlice.reducer
