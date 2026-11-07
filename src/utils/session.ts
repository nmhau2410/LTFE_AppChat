const KEY = 'yumechat_session'
export interface Session {
    user: string
    code: string}
export const saveSession = (s: Session) => localStorage.setItem(KEY, JSON.stringify(s))
export const clearSession = () => localStorage.removeItem(KEY)
export const loadSession = (): Session | null => {
    try {
        const raw = localStorage.getItem(KEY)
        return raw ? (JSON.parse(raw) as Session) : null
    } catch {return null}
}

