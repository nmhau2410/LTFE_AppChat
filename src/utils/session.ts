export const SESSION_KEY = 'yumechat_session'
const KEY = SESSION_KEY
export interface Session {
    user: string
    code: string
    createdAt: number
    tab?: string
}

const getTabId = () => {
    try {
        const saved = sessionStorage.getItem('yumechat_tab')
        if (saved) return saved
        const id = Math.random().toString(36).slice(2)
        sessionStorage.setItem('yumechat_tab', id)
        return id
    } catch {
        return ''
    }
}
const TAB_ID = getTabId()

export type SessionCredentials = Pick<Session, 'user' | 'code'>
export const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000

export const saveSession = ({ user, code }: SessionCredentials) =>
    localStorage.setItem(KEY, JSON.stringify({ user, code, createdAt: Date.now(), tab: TAB_ID }))

export const updateSessionCode = (session: Session, code: string) =>
    localStorage.setItem(KEY, JSON.stringify({ ...session, code, createdAt: Date.now(), tab: TAB_ID }))

export const touchSession = () => {
    const session = loadSession()
    if (session && !isOtherTabSession(session)) localStorage.setItem(KEY, JSON.stringify({ ...session, createdAt: Date.now(), tab: TAB_ID }))
}

export const clearSession = () => localStorage.removeItem(KEY)

export const isOtherTabSession = (session: Session | null) => Boolean(session?.tab && session.tab !== TAB_ID)

export const isUsedInOtherTab = (session: Session | null) => Boolean(session && isOtherTabSession(session) && Date.now() - session.createdAt < 8000)

export const IN_OTHER_TAB_MESSAGE = 'YumeChat đã được mở ở tab khác'

export const TAKEOVER_KEY = 'yumechat_takeover'

export const takeOverOtherTab = async () => {
    if (!isUsedInOtherTab(loadSession())) return
    localStorage.setItem(TAKEOVER_KEY, `${TAB_ID}-${Date.now()}`)
    await new Promise((resolve) => setTimeout(resolve, 1200))
}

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

export const getConversationCacheKey = (user: string) => `yumechat_cached_conversations_${user.trim().toLowerCase()}`
