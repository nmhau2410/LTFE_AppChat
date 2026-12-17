import { DEFAULT_EFFECTS, type EffectItem } from '@/utils/chatEffect'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { backupRestored, login, logoutUser, restoreSession, sessionExpired } from './userSlice'
import { DEFAULT_LABELS, type ChatLabel } from '@/constants/labelConstants'
import { DEFAULT_QUICK_REPLIES, type QuickReply } from '@/constants/chatConstants'
import { DEFAULT_NOTIFICATION_SOUND, isNotificationSoundId, type NotificationSoundId } from '@/utils/notificationSound'

export interface HiddenMessage {
    id: number
    name: string
    to: string
    mes: string
    createAt: string
}
export type DndMode = 'always' | 'schedule'
export interface DndSettings {
    on: boolean
    mode: DndMode
    from: string
    to: string
}
export interface UiState {
    owner: string | null
    pinned: string[]
    muted: string[]
    saved: string[]
    hidden: HiddenMessage[]
    blocked: string[]
    historyClearedAt: Record<string, number>
    labels: ChatLabel[]
    conversationLabels: Record<string, string>
    quickReplies: QuickReply[]
    sound: NotificationSoundId
    soundOn: boolean
    effectOn: boolean
    emojiShortcutOn: boolean
    effects: EffectItem[]
    nicknames: Record<string, string>
    backgrounds: Record<string, string>
    secretChats: string[]
    secretPinHash: string | null
    pendingSecretOpen: PendingSecretTarget | null
    customStickers: string[]
    dnd: DndSettings
}
export interface PendingSecretTarget {
    name: string
    type: 0 | 1
    displayName?: string
    navigateToChat?: boolean
    action?: 'open' | 'callAudio' | 'callVideo' | 'joinRoom'
}
interface StoredUiPreferences {
    pinned: string[]
    muted: string[]
    saved: string[]
    blocked: string[]
}
const getNicknameKey = (owner: string) => `yumechat_nick_${owner}`
const loadNicknames = (owner: string): Record<string, string> => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getNicknameKey(owner)) ?? '{}')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const result: Record<string, string> = {}
        for (const [k, v] of Object.entries(parsed)) {
            const key = k.trim().toLowerCase()
            const val = typeof v === 'string' ? v.trim() : ''
            if (key && val) result[key] = val
        }
        return result
    } catch {
        return {}
    }
}
const saveNicknames = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getNicknameKey(state.owner), JSON.stringify(state.nicknames))
    } catch {}
}
const getBackgroundsKey = (owner: string) => `yumechat_bg_${owner}`
const loadBackgrounds = (owner: string): Record<string, string> => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getBackgroundsKey(owner)) ?? '{}')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const result: Record<string, string> = {}
        for (const [k, v] of Object.entries(parsed)) {
            const val = typeof v === 'string' ? v.trim() : ''
            if (k && val) result[k] = val
        }
        return result
    } catch {
        return {}
    }
}
const saveBackgrounds = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getBackgroundsKey(state.owner), JSON.stringify(state.backgrounds))
    } catch {
    }
}
const getSecretKey = (owner: string) => `yumechat_secret_${owner}`
const loadSecretChats = (owner: string): Pick<UiState, 'secretChats' | 'secretPinHash'> => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getSecretKey(owner)) ?? 'null')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return { secretChats: [], secretPinHash: null }
        }
        const obj = parsed as { secretChats?: unknown; secretPins?: unknown; pinHash?: unknown }
        const secretChats = Array.isArray(obj.secretChats) ? Array.from(new Set(obj.secretChats.filter((k): k is string => typeof k === 'string' && k.trim().length > 0))) : []
        if (secretChats.length === 0) {
            return { secretChats: [], secretPinHash: null }
        }
        const directPin = typeof obj.pinHash === 'string' && obj.pinHash.trim() ? obj.pinHash.trim() : null
        const storedPins = obj.secretPins && typeof obj.secretPins === 'object' && !Array.isArray(obj.secretPins) ? Object.values(obj.secretPins as Record<string, unknown>) : []
        const migratedPin = storedPins.find((v): v is string => typeof v === 'string' && v.trim().length > 0)?.trim() ?? null
        return { secretChats, secretPinHash: directPin ?? migratedPin }
    } catch {
        return { secretChats: [], secretPinHash: null }
    }
}
const saveSecretChats = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getSecretKey(state.owner), JSON.stringify({ secretChats: state.secretChats, pinHash: state.secretPinHash }))
    } catch {
    }
}
const SECRET_RESET_KEY = 'yumechat_secret_reset'
export const requestSecretPinReset = (owner: string, conversationKey?: string): void => {
    if (!owner.trim()) return
    try {
        localStorage.setItem(SECRET_RESET_KEY, JSON.stringify({
                owner: owner.trim().toLowerCase(),
                conversationKey: conversationKey?.trim() || '',
            }))
    } catch {
    }
}
const applyPendingSecretReset = (state: UiState, owner: string) => {
    try {
        const raw = localStorage.getItem(SECRET_RESET_KEY)
        if (!raw) return
        const parsed = JSON.parse(raw) as { owner?: unknown; conversationKey?: unknown } | null
        if (!parsed || typeof parsed.owner !== 'string' || parsed.owner.trim().toLowerCase() !== owner.trim().toLowerCase()) {
            return
        }
        localStorage.removeItem(SECRET_RESET_KEY)
        state.secretPinHash = null
        state.secretChats = []
        saveSecretChats(state)
    } catch {
    }
}
export const hashSecretPin = async (pin: string): Promise<string> => {
    const data = new TextEncoder().encode(pin)
    const digest = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}
export const toStickerUrl = (url: string): string => {
    const trimmed = url.trim()
    if (!trimmed) return ''
    if (trimmed.includes('/image/upload/') && !trimmed.includes('/image/upload/c_fit,w_256')) {
        return trimmed.replace('/image/upload/', '/image/upload/c_fit,w_256/')
    }
    return trimmed
}
const getStickersKey = (owner: string) => `yumechat_stickers_${owner}`
const loadCustomStickers = (owner: string): string[] => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getStickersKey(owner)) ?? '[]')
        if (!Array.isArray(parsed)) return []
        return Array.from(new Set(parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)))
    } catch {
        return []
    }
}
const saveCustomStickers = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getStickersKey(state.owner), JSON.stringify(state.customStickers))
    } catch {
    }
}
export const NICK_MAX = 25
export const cleanNickname = (text: string) => text.replace(/\p{Cc}/gu, '').replace(/\s+/g, ' ').trim().slice(0, NICK_MAX)
export const getDisplayName = (nicknames: Record<string, string> | undefined, name?: string | null): string => {
    const trimmed = name?.trim() ?? ''
    if (!trimmed) return ''
    return nicknames?.[trimmed.toLowerCase()] || trimmed
}
const getStorageKey = (owner: string) => `yumechat_ui_${owner}`
const getHiddenKey = (owner: string) => `yumechat_hidden_${owner}`
const loadHidden = (owner: string): HiddenMessage[] => {
    try {const list = JSON.parse(localStorage.getItem(getHiddenKey(owner)) ?? '[]'); return Array.isArray(list) ? list : []} catch {return []}
}
const saveHidden = (owner: string, list: HiddenMessage[]) => {try {localStorage.setItem(getHiddenKey(owner), JSON.stringify(list))} catch {}}
const getLabelKey = (owner: string) => `yumechat_labels_${owner}`
const loadLabels = (owner: string): { labels: ChatLabel[]; conversationLabels: Record<string, string> } => {
    try {
        const data = JSON.parse(localStorage.getItem(getLabelKey(owner)) ?? 'null')
        if (!data || !Array.isArray(data.labels)) return { labels: DEFAULT_LABELS, conversationLabels: {} }
        return { labels: data.labels, conversationLabels: data.conversationLabels && typeof data.conversationLabels === 'object' ? data.conversationLabels : {} }
    } catch {return { labels: DEFAULT_LABELS, conversationLabels: {} }}
}
const saveLabels = (state: UiState) => {try {if (state.owner) localStorage.setItem(getLabelKey(state.owner), JSON.stringify({ labels: state.labels, conversationLabels: state.conversationLabels }))} catch {}}
const getQuickRepliesKey = (owner: string) => `yumechat_quick_${owner}`
const isQuickReply = (item: unknown): item is QuickReply =>
    Boolean(item) && typeof (item as QuickReply).id === 'string' && typeof (item as QuickReply).text === 'string'
const loadQuickReplies = (owner: string): QuickReply[] => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getQuickRepliesKey(owner)) ?? 'null')
        return Array.isArray(parsed) ? parsed.filter(isQuickReply) : DEFAULT_QUICK_REPLIES
    } catch (error) {
        console.error('Không thể đọc câu trả lời nhanh:', error)
        return DEFAULT_QUICK_REPLIES
    }
}
const saveQuickReplies = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getQuickRepliesKey(state.owner), JSON.stringify(state.quickReplies))
    } catch (error) {
        console.error('Không thể lưu câu trả lời nhanh:', error)
    }
}
const getSoundKey = (owner: string) => `yumechat_sound_${owner}`
const loadSoundSettings = (owner: string): Pick<UiState, 'sound' | 'soundOn'> => {
    try {
        const parsed = JSON.parse(localStorage.getItem(getSoundKey(owner)) ?? 'null') as Partial<Pick<UiState, 'sound' | 'soundOn'>> | null
        return {
            sound: isNotificationSoundId(parsed?.sound) ? parsed.sound : DEFAULT_NOTIFICATION_SOUND,
            soundOn: typeof parsed?.soundOn === 'boolean' ? parsed.soundOn : true,
        }
    } catch (error) {
        console.error('Không thể đọc cài đặt âm thanh:', error)
        return { sound: DEFAULT_NOTIFICATION_SOUND, soundOn: true }
    }
}
const saveSoundSettings = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getSoundKey(state.owner), JSON.stringify({ sound: state.sound, soundOn: state.soundOn }))
    } catch (error) {
        console.error('Không thể lưu cài đặt âm thanh:', error)
    }
}
const getEffectKey = (owner: string) => `yumechat_effect_${owner}`
const isEffectItem = (e: unknown): e is EffectItem => Boolean(e && typeof e === 'object' && typeof (e as EffectItem).id === 'string' && typeof (e as EffectItem).icon === 'string' && Array.isArray((e as EffectItem).keywords))
const mergeEffects = (saved: unknown): EffectItem[] => {
    const list = Array.isArray(saved) ? saved.filter(isEffectItem).map((e) => ({ ...e, on: e.on !== false, keywords: e.keywords.filter((k) => typeof k === 'string') })) : []
    const builtins = DEFAULT_EFFECTS.map((d) => { const s = list.find((e) => e.id === d.id); return s ? { ...d, keywords: s.keywords, on: s.on } : { ...d } })
    return [...builtins, ...list.filter((e) => !DEFAULT_EFFECTS.some((d) => d.id === e.id)).map((e) => ({ ...e, builtin: false }))]
}
const loadEffectSettings = (owner: string): Pick<UiState, 'effectOn' | 'emojiShortcutOn' | 'effects'> => {
    try {
        const parsed = JSON.parse(localStorage.getItem(getEffectKey(owner)) ?? 'null') as (Partial<Pick<UiState, 'effectOn' | 'emojiShortcutOn'>> & { effects?: unknown }) | null
        return {
            effectOn: typeof parsed?.effectOn === 'boolean' ? parsed.effectOn : true,
            emojiShortcutOn: typeof parsed?.emojiShortcutOn === 'boolean' ? parsed.emojiShortcutOn : true,
            effects: mergeEffects(parsed?.effects),
        }
    } catch {
        return { effectOn: true, emojiShortcutOn: true, effects: mergeEffects(null) }
    }
}
const saveEffectSettings = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getEffectKey(state.owner), JSON.stringify({ effectOn: state.effectOn, emojiShortcutOn: state.emojiShortcutOn, effects: state.effects }))
    } catch {}
}
const DEFAULT_DND: DndSettings = { on: false, mode: 'schedule', from: '22:00', to: '07:00' }
const isDndMode = (value: unknown): value is DndMode => value === 'always' || value === 'schedule'
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
export const isValidTime = (value: unknown): value is string => typeof value === 'string' && TIME_PATTERN.test(value)
const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}
export const isQuietTime = (dnd: DndSettings, now: Date = new Date()) => {
    if (!dnd.on) return false
    if (dnd.mode === 'always') return true
    const from = toMinutes(dnd.from)
    const to = toMinutes(dnd.to)
    const current = now.getHours() * 60 + now.getMinutes()
    if (from === to) return true
    if (from < to) return current >= from && current < to
    return current >= from || current < to
}
const getDndKey = (owner: string) => `yumechat_dnd_${owner}`
const loadDndSettings = (owner: string): DndSettings => {
    try {
        const parsed = JSON.parse(localStorage.getItem(getDndKey(owner)) ?? 'null') as Partial<DndSettings> | null
        return {
            on: typeof parsed?.on === 'boolean' ? parsed.on : DEFAULT_DND.on,
            mode: isDndMode(parsed?.mode) ? parsed.mode : DEFAULT_DND.mode,
            from: isValidTime(parsed?.from) ? parsed.from : DEFAULT_DND.from,
            to: isValidTime(parsed?.to) ? parsed.to : DEFAULT_DND.to,
        }
    } catch (error) {
        console.error('Không thể đọc cài đặt Không làm phiền:', error)
        return { ...DEFAULT_DND }
    }
}
const saveDndSettings = (state: UiState) => {
    if (!state.owner) return
    try {
        localStorage.setItem(getDndKey(state.owner), JSON.stringify(state.dnd))
    } catch (error) {
        console.error('Không thể lưu cài đặt Không làm phiền:', error)
    }
}
const getHistoryClearedKey = (owner: string) => `yumechat_history_cleared_${owner}`
const loadHistoryClearedAt = (owner: string): Record<string, number> => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(getHistoryClearedKey(owner)) ?? '{}')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])))
    } catch (error) {
        console.error('Không thể đọc mốc xóa lịch sử trò chuyện:', error)
        return {}
    }
}
const saveHistoryClearedAt = (owner: string, historyClearedAt: Record<string, number>) => {
    try {
        localStorage.setItem(getHistoryClearedKey(owner), JSON.stringify(historyClearedAt))
    } catch (error) {
        console.error('Không thể lưu mốc xóa lịch sử trò chuyện:', error)
    }
}
const toTime = (value: string) => new Date(value.replace(' ', 'T')).getTime()
export const isClearedFromHistory = (clearedAt: number | undefined, createAt: string) => clearedAt !== undefined && toTime(createAt) <= clearedAt
export const isConversationCleared = (clearedAt: number | undefined, lastActivityAt?: string) =>
    clearedAt !== undefined && !(lastActivityAt && toTime(lastActivityAt) > clearedAt)
export const getHistoryClearMark = (messages: Array<{ id: number; createAt: string }>) => {
    const serverTimes = messages.filter((m) => m.id > 0).map((m) => toTime(m.createAt)).filter(Number.isFinite)
    return serverTimes.length > 0 ? Math.max(...serverTimes) : Date.now()
}
export const isRealId = (id: number) => id > 0 && id < 1e12
const isSameMessage = (h: HiddenMessage, m: HiddenMessage) => h.name === m.name && h.to === m.to && h.mes === m.mes && Math.abs(toTime(h.createAt) - toTime(m.createAt)) < 2 * 60 * 1000
export const isHiddenMessage = (list: HiddenMessage[], m: HiddenMessage) => list.some((h) => isRealId(h.id) && isRealId(m.id) ? h.id === m.id : isSameMessage(h, m))

export const getConversationPinKey = (name: string, type: 0 | 1) => `${type}-${name.trim().toLowerCase()}`
export const normalizeBlockedName = (name: string) => name.trim().toLowerCase()
const loadUiPreferences = (owner: string): StoredUiPreferences => {
    try {
        const raw = localStorage.getItem(getStorageKey(owner))
        if (!raw) return { pinned: [], muted: [], saved: [], blocked: [] }
        const parsed = JSON.parse(raw) as Partial<StoredUiPreferences>
        const pinned = Array.isArray(parsed.pinned) ? parsed.pinned.filter((key) => typeof key === 'string') : []
        const muted = Array.isArray(parsed.muted) ? parsed.muted.filter((key) => typeof key === 'string') : []
        const saved = Array.isArray(parsed.saved) ? parsed.saved.filter((key) => typeof key === 'string') : []
        const blocked = Array.isArray(parsed.blocked) ? Array.from(new Set(parsed.blocked.filter((name) => typeof name === 'string').map(normalizeBlockedName).filter(Boolean))) : []
        return { pinned, muted, saved, blocked }
    } catch (error) {
        console.error('Không thể đọc cài đặt giao diện:', error)
        return { pinned: [], muted: [], saved: [], blocked: [] }
    }
}
export const isUserBlockedForOwner = (owner: string | null | undefined, username: string): boolean => {
    if (!owner || !username.trim()) return false
    const prefs = loadUiPreferences(owner)
    return prefs.blocked.includes(normalizeBlockedName(username))
}

const saveUiPreferences = (owner: string, preferences: StoredUiPreferences) => {
    try {
        localStorage.setItem(getStorageKey(owner), JSON.stringify(preferences))
    } catch (error) {
        console.error('Không thể lưu cài đặt giao diện:', error)
    }
}

const initialState: UiState = {
    owner: null,
    pinned: [],
    muted: [],
    saved: [],
    hidden: [],
    blocked: [],
    historyClearedAt: {},
    labels: [],
    conversationLabels: {},
    quickReplies: [],
    sound: DEFAULT_NOTIFICATION_SOUND,
    soundOn: true,
    effectOn: true,
    emojiShortcutOn: true,
    effects: mergeEffects(null),
    nicknames: {},
    backgrounds: {},
    secretChats: [],
    secretPinHash: null,
    pendingSecretOpen: null,
    customStickers: [],
    dnd: { ...DEFAULT_DND },
}

const loadOwnerPreferences = (state: UiState, owner: string) => {
    const preferences = loadUiPreferences(owner)
    state.owner = owner
    state.pinned = preferences.pinned
    state.muted = preferences.muted
    state.saved = preferences.saved
    state.hidden = loadHidden(owner)
    state.blocked = preferences.blocked
    state.historyClearedAt = loadHistoryClearedAt(owner)
    const labelData = loadLabels(owner)
    state.labels = labelData.labels
    state.conversationLabels = labelData.conversationLabels
    state.quickReplies = loadQuickReplies(owner)
    const soundSettings = loadSoundSettings(owner)
    state.sound = soundSettings.sound
    state.soundOn = soundSettings.soundOn
    const effectSettings = loadEffectSettings(owner)
    state.effectOn = effectSettings.effectOn
    state.emojiShortcutOn = effectSettings.emojiShortcutOn
    state.effects = effectSettings.effects
    state.nicknames = loadNicknames(owner)
    state.backgrounds = loadBackgrounds(owner)
    const secretData = loadSecretChats(owner)
    state.secretChats = secretData.secretChats
    state.secretPinHash = secretData.secretPinHash
    state.pendingSecretOpen = null
    state.customStickers = loadCustomStickers(owner)
    state.dnd = loadDndSettings(owner)
}

const resetPreferences = (state: UiState) => {
    state.owner = null
    state.pinned = []
    state.muted = []
    state.saved = []
    state.hidden = []
    state.blocked = []
    state.historyClearedAt = {}
    state.labels = []
    state.conversationLabels = {}
    state.quickReplies = []
    state.sound = DEFAULT_NOTIFICATION_SOUND
    state.soundOn = true
    state.effectOn = true
    state.emojiShortcutOn = true
    state.effects = mergeEffects(null)
    state.nicknames = {}
    state.backgrounds = {}
    state.secretChats = []
    state.secretPinHash = null
    state.pendingSecretOpen = null
    state.customStickers = []
    state.dnd = { ...DEFAULT_DND }
}

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        togglePin: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const key = action.payload
            state.pinned = state.pinned.includes(key)
                ? state.pinned.filter((pinnedKey) => pinnedKey !== key)
                : [key, ...state.pinned]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
        },
        toggleMute: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const key = action.payload
            state.muted = state.muted.includes(key)
                ? state.muted.filter((mutedKey) => mutedKey !== key)
                : [key, ...state.muted]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
        },
        toggleSaved: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const key = action.payload
            state.saved = state.saved.includes(key)
                ? state.saved.filter((savedKey) => savedKey !== key)
                : [key, ...state.saved]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
            if (!state.saved.includes(key) && state.conversationLabels[key]) {delete state.conversationLabels[key]; saveLabels(state)}
        },
        setConversationLabel: (state, action: PayloadAction<{ key: string; labelId: string | null }>) => {
            if (!state.owner) return
            const { key, labelId } = action.payload
            if (labelId) {
                state.conversationLabels[key] = labelId
                if (!state.saved.includes(key)) state.saved = [key, ...state.saved]
            } else {
                delete state.conversationLabels[key]
                state.saved = state.saved.filter((savedKey) => savedKey !== key)
            }
            saveLabels(state)
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
        },
        addLabel: (state, action: PayloadAction<{ name: string; color: string }>) => {
            if (!state.owner) return
            state.labels.push({ id: `label_${Date.now()}`, name: action.payload.name, color: action.payload.color })
            saveLabels(state)
        },
        updateLabel: (state, action: PayloadAction<ChatLabel>) => {
            const label = state.labels.find((l) => l.id === action.payload.id)
            if (!state.owner || !label) return
            label.name = action.payload.name
            label.color = action.payload.color
            saveLabels(state)
        },
        removeLabel: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const keys = Object.keys(state.conversationLabels).filter((key) => state.conversationLabels[key] === action.payload)
            state.labels = state.labels.filter((l) => l.id !== action.payload)
            keys.forEach((key) => delete state.conversationLabels[key])
            state.saved = state.saved.filter((savedKey) => !keys.includes(savedKey))
            saveLabels(state)
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
        },
        moveLabel: (state, action: PayloadAction<{ from: number; to: number }>) => {
            const { from, to } = action.payload
            if (!state.owner || from === to || !state.labels[from] || !state.labels[to]) return
            const [label] = state.labels.splice(from, 1)
            state.labels.splice(to, 0, label)
            saveLabels(state)
        },
        addQuickReply: (state, action: PayloadAction<string>) => {
            const text = action.payload.trim()
            if (!state.owner || !text) return
            state.quickReplies.push({ id: `quick_${Date.now()}`, text })
            saveQuickReplies(state)
        },
        updateQuickReply: (state, action: PayloadAction<QuickReply>) => {
            const quickReply = state.quickReplies.find((item) => item.id === action.payload.id)
            const text = action.payload.text.trim()
            if (!state.owner || !quickReply || !text) return
            quickReply.text = text
            saveQuickReplies(state)
        },
        removeQuickReply: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            state.quickReplies = state.quickReplies.filter((item) => item.id !== action.payload)
            saveQuickReplies(state)
        },
        setSoundOn: (state, action: PayloadAction<boolean>) => {
            if (!state.owner) return
            state.soundOn = action.payload
            saveSoundSettings(state)
        },
        setNotificationSound: (state, action: PayloadAction<NotificationSoundId>) => {
            if (!state.owner) return
            state.sound = action.payload
            saveSoundSettings(state)
        },
        setEffectOn: (state, action: PayloadAction<boolean>) => {
            if (!state.owner) return
            state.effectOn = action.payload
            saveEffectSettings(state)
        },
        setEmojiShortcutOn: (state, action: PayloadAction<boolean>) => {
            if (!state.owner) return
            state.emojiShortcutOn = action.payload
            saveEffectSettings(state)
        },
        addEffect: (state, action: PayloadAction<Omit<EffectItem, 'id' | 'builtin'>>) => {
            if (!state.owner) return
            state.effects.push({ ...action.payload, id: `custom_${Date.now().toString(36)}`, builtin: false })
            saveEffectSettings(state)
        },
        updateEffect: (state, action: PayloadAction<{ id: string; changes: Partial<Omit<EffectItem, 'id' | 'builtin'>> }>) => {
            const item = state.effects.find((e) => e.id === action.payload.id)
            if (!state.owner || !item) return
            const changes = item.builtin ? { keywords: action.payload.changes.keywords ?? item.keywords, on: action.payload.changes.on ?? item.on } : action.payload.changes
            Object.assign(item, changes)
            saveEffectSettings(state)
        },
        removeEffect: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            state.effects = state.effects.filter((e) => e.builtin || e.id !== action.payload)
            saveEffectSettings(state)
        },
        resetEffects: (state) => {
            if (!state.owner) return
            state.effects = [...mergeEffects(null), ...state.effects.filter((e) => !e.builtin)]
            saveEffectSettings(state)
        },
        setDnd: (state, action: PayloadAction<Partial<DndSettings>>) => {
            if (!state.owner) return
            const { on, mode, from, to } = action.payload
            if (typeof on === 'boolean') state.dnd.on = on
            if (isDndMode(mode)) state.dnd.mode = mode
            if (isValidTime(from)) state.dnd.from = from
            if (isValidTime(to)) state.dnd.to = to
            saveDndSettings(state)
        },
        toggleBlock: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const target = normalizeBlockedName(action.payload)
            if (!target) return
            state.blocked = state.blocked.includes(target) ? state.blocked.filter((name) => name !== target) : [...state.blocked, target]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, saved: state.saved, blocked: state.blocked })
        },
        hideMessage: (state, action: PayloadAction<HiddenMessage>) => {
            if (!state.owner || isHiddenMessage(state.hidden, action.payload)) return
            state.hidden.push(action.payload)
            saveHidden(state.owner, state.hidden)
        },
        updateHiddenIds: (state, action: PayloadAction<HiddenMessage[]>) => {
            if (!state.owner) return
            let changed = false
            state.hidden.forEach((h) => {
                if (isRealId(h.id)) return
                const found = action.payload.filter((m) => isRealId(m.id) && isSameMessage(h, m) && !state.hidden.some((x) => x.id === m.id)).sort((a, b) => Math.abs(toTime(a.createAt) - toTime(h.createAt)) - Math.abs(toTime(b.createAt) - toTime(h.createAt)))[0]
                if (found) {h.id = found.id; changed = true}
            })
            if (changed) saveHidden(state.owner, state.hidden)
        },
        clearConversationHistory: (state, action: PayloadAction<{ conversationKey: string; clearedAt: number }>) => {
            if (!state.owner) return
            state.historyClearedAt[action.payload.conversationKey] = action.payload.clearedAt
            saveHistoryClearedAt(state.owner, state.historyClearedAt)
        },
        setNickname: (state, action: PayloadAction<{ name: string; nickname: string }>) => {
            if (!state.owner) return
            const key = action.payload.name.trim().toLowerCase()
            if (!key) return
            const nick = action.payload.nickname.trim()
            if (nick) {
                state.nicknames[key] = nick
            } else {
                delete state.nicknames[key]
            }
            saveNicknames(state)
        },
        setConversationBackground: (state, action: PayloadAction<{ conversationKey: string; background: string | null }>) => {
            if (!state.owner || !action.payload.conversationKey) return
            const value = action.payload.background?.trim()
            if (value) {
                state.backgrounds[action.payload.conversationKey] = value
            } else {
                delete state.backgrounds[action.payload.conversationKey]
            }
            saveBackgrounds(state)
        },
        hideSecretChat: (state, action: PayloadAction<{ conversationKey: string; pinHash?: string }>) => {
            const { conversationKey, pinHash } = action.payload
            if (!state.owner || !conversationKey.trim()) return
            if (pinHash?.trim()) {
                state.secretPinHash = pinHash.trim()
            }
            if (!state.secretPinHash) return
            if (!state.secretChats.includes(conversationKey)) {
                state.secretChats.push(conversationKey)
            }
            saveSecretChats(state)
        },
        unhideSecretChat: (state, action: PayloadAction<string>) => {
            if (!state.owner || !action.payload) return
            state.secretChats = state.secretChats.filter((key) => key !== action.payload)
            if (state.secretChats.length === 0) {
                state.secretPinHash = null
            }
            saveSecretChats(state)
        },
        setSecretPinHash: (state, action: PayloadAction<string>) => {
            if (!state.owner || !action.payload.trim()) return
            state.secretPinHash = action.payload.trim()
            saveSecretChats(state)
        },
        setPendingSecretTarget: (state, action: PayloadAction<PendingSecretTarget | null>) => {
            state.pendingSecretOpen = action.payload
        },
        addCustomSticker: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const url = toStickerUrl(action.payload)
            if (!url || state.customStickers.includes(url)) return
            state.customStickers.unshift(url)
            saveCustomStickers(state)
        },
        removeCustomSticker: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            state.customStickers = state.customStickers.filter((url) => url !== action.payload)
            saveCustomStickers(state)
        },
    },
    extraReducers: (b) => {
        b.addCase(login.fulfilled, (s, a) => {
                loadOwnerPreferences(s, a.payload.user)
                applyPendingSecretReset(s, a.payload.user)
            })
            .addCase(restoreSession.fulfilled, (s, a) => loadOwnerPreferences(s, a.payload.user))
            .addCase(backupRestored, (s, a) => loadOwnerPreferences(s, a.payload.user))
            .addCase(logoutUser.fulfilled, resetPreferences)
            .addCase(logoutUser.rejected, resetPreferences)
            .addCase(sessionExpired, resetPreferences)
    },
})

export const { togglePin, toggleMute, toggleSaved, toggleBlock, hideMessage, updateHiddenIds, clearConversationHistory, setNickname, setConversationBackground, hideSecretChat, unhideSecretChat, setSecretPinHash, setPendingSecretTarget, addCustomSticker, removeCustomSticker, setConversationLabel, addLabel, updateLabel, removeLabel, moveLabel, addQuickReply, updateQuickReply, removeQuickReply, setSoundOn, setNotificationSound, setEffectOn, setEmojiShortcutOn, addEffect, updateEffect, removeEffect, resetEffects, setDnd } = uiSlice.actions
export default uiSlice.reducer
