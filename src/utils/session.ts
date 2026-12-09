const KEY = 'yumechat_session'
export interface Session {
    user: string
    code: string
    createdAt: number
}

export type SessionCredentials = Pick<Session, 'user' | 'code'>
export const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000

export const saveSession = ({ user, code }: SessionCredentials) =>
    localStorage.setItem(KEY, JSON.stringify({ user, code, createdAt: Date.now() }))

export const updateSessionCode = (session: Session, code: string) =>
    localStorage.setItem(KEY, JSON.stringify({ ...session, code, createdAt: Date.now() }))

export const touchSession = () => {
    const session = loadSession()
    if (session) localStorage.setItem(KEY, JSON.stringify({ ...session, createdAt: Date.now() }))
}

export const clearSession = () => localStorage.removeItem(KEY)

export const loadSession = (): Session | null => {
    try {
        const raw = localStorage.getItem(KEY)
        if (!raw) return null

        const session = JSON.parse(raw) as Partial<Session>
        if (
            typeof session.user !== 'string' ||
            typeof session.code !== 'string' ||
            typeof session.createdAt !== 'number' ||
            !Number.isFinite(session.createdAt)
        ) return null

        return session as Session
    } catch {
        return null
    }
}

export const isSessionValid = (session: Session, now = Date.now()) =>
    session.createdAt <= now && now - session.createdAt < SESSION_MAX_AGE_MS
