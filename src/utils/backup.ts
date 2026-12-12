const RAW_PREFIXES = ['ui', 'hidden', 'history_cleared', 'labels', 'quick', 'sound', 'effect', 'dnd', 'nick', 'bg', 'secret', 'stickers', 'unread', 'profile']
const LOWER_PREFIXES = ['calls', 'calls_seen', 'tour_done']
const GLOBAL_KEYS = ['yumechat_theme', 'yumechat_font_size', 'yumechat_group_avatars']
const MAX_SIZE = 5 * 1024 * 1024
export interface Backup { app: 'yumechat'; version: 1; owner: string; time: string; data: Record<string, string> }
const keyMap = (owner: string) => {
    const lower = owner.trim().toLowerCase()
    const map: Record<string, string> = {}
    RAW_PREFIXES.forEach((p) => { map[`yumechat_${p}_{u}`] = `yumechat_${p}_${p === 'profile' ? owner.trim() : owner}` })
    LOWER_PREFIXES.forEach((p) => { map[`yumechat_${p}_{l}`] = `yumechat_${p}_${lower}` })
    GLOBAL_KEYS.forEach((k) => { map[k] = k })
    return map
}
const statsPrefix = (owner: string) => `yumechat_stats_${owner.trim().toLowerCase()}_`
const isStatsTemplate = (key: string) => /^yumechat_stats_\{l\}_.+$/.test(key)
const allKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => Boolean(k))
export const exportBackup = (owner: string): Backup => {
    const data: Record<string, string> = {}
    Object.entries(keyMap(owner)).forEach(([tpl, key]) => { const v = localStorage.getItem(key); if (v !== null) data[tpl] = v })
    const sp = statsPrefix(owner)
    allKeys().filter((k) => k.startsWith(sp)).forEach((k) => { data[`yumechat_stats_{l}_${k.slice(sp.length)}`] = localStorage.getItem(k) ?? '' })
    return { app: 'yumechat', version: 1, owner, time: new Date().toISOString(), data }
}
export const checkBackup = (obj: unknown): Backup | null => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
    const b = obj as Record<string, unknown>
    if (b.app !== 'yumechat' || b.version !== 1 || typeof b.owner !== 'string' || !b.owner.trim() || typeof b.time !== 'string') return null
    if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) return null
    const allowed = new Set(Object.keys(keyMap('x')))
    const entries = Object.entries(b.data as Record<string, unknown>)
    if (entries.some(([k, v]) => typeof v !== 'string' || (!allowed.has(k) && !isStatsTemplate(k)))) return null
    if (entries.reduce((n, [, v]) => n + (v as string).length, 0) > MAX_SIZE) return null
    return obj as Backup
}
export const applyBackup = (backup: Backup, owner: string) => {
    const map = keyMap(owner)
    const sp = statsPrefix(owner)
    Object.entries(map).forEach(([tpl, key]) => { if (!GLOBAL_KEYS.includes(tpl)) localStorage.removeItem(key) })
    allKeys().filter((k) => k.startsWith(sp)).forEach((k) => localStorage.removeItem(k))
    Object.entries(backup.data).forEach(([tpl, value]) => localStorage.setItem(isStatsTemplate(tpl) ? sp + tpl.slice('yumechat_stats_{l}_'.length) : map[tpl], value))
}
export const parseBackupText = (text: string): Backup | null => {
    try {return checkBackup(JSON.parse(text))} catch {return null}
}
