import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { login, logoutUser, restoreSession, sessionExpired } from './userSlice'

export interface HiddenMessage {
    id: number
    name: string
    to: string
    mes: string
    createAt: string
}
export interface UiState {
    owner: string | null
    pinned: string[]
    muted: string[]
    hidden: HiddenMessage[]
    blocked: string[]
}

interface StoredUiPreferences {
    pinned: string[]
    muted: string[]
    blocked: string[]
}

const getStorageKey = (owner: string) => `yumechat_ui_${owner}`
const getHiddenKey = (owner: string) => `yumechat_hidden_${owner}`
const loadHidden = (owner: string): HiddenMessage[] => {
    try {const list = JSON.parse(localStorage.getItem(getHiddenKey(owner)) ?? '[]'); return Array.isArray(list) ? list : []} catch {return []}
}
const saveHidden = (owner: string, list: HiddenMessage[]) => {try {localStorage.setItem(getHiddenKey(owner), JSON.stringify(list))} catch {}}
const toTime = (value: string) => new Date(value.replace(' ', 'T')).getTime()
export const isHiddenMessage = (list: HiddenMessage[], m: HiddenMessage) => list.some((h) => (h.id > 0 && h.id === m.id) || (h.name === m.name && h.to === m.to && h.mes === m.mes && Math.abs(toTime(h.createAt) - toTime(m.createAt)) < 2 * 60 * 1000))

export const getConversationPinKey = (name: string, type: 0 | 1) => `${type}-${name.trim().toLowerCase()}`
export const normalizeBlockedName = (name: string) => name.trim().toLowerCase()
const loadUiPreferences = (owner: string): StoredUiPreferences => {
    try {
        const raw = localStorage.getItem(getStorageKey(owner))
        if (!raw) return { pinned: [], muted: [], blocked: [] }
        const parsed = JSON.parse(raw) as Partial<StoredUiPreferences>
        const pinned = Array.isArray(parsed.pinned) ? parsed.pinned.filter((key) => typeof key === 'string') : []
        const muted = Array.isArray(parsed.muted) ? parsed.muted.filter((key) => typeof key === 'string') : []
        const blocked = Array.isArray(parsed.blocked) ? Array.from(new Set(parsed.blocked.filter((name) => typeof name === 'string').map(normalizeBlockedName).filter(Boolean))) : []
        return { pinned, muted, blocked }
    } catch (error) {
        console.error('Không thể đọc cài đặt giao diện:', error)
        return { pinned: [], muted: [], blocked: [] }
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
    hidden: [],
    blocked: [],
}

const loadOwnerPreferences = (state: UiState, owner: string) => {
    const preferences = loadUiPreferences(owner)
    state.owner = owner
    state.pinned = preferences.pinned
    state.muted = preferences.muted
    state.hidden = loadHidden(owner)
    state.blocked = preferences.blocked
}

const resetPreferences = (state: UiState) => {
    state.owner = null
    state.pinned = []
    state.muted = []
    state.hidden = []
    state.blocked = []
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
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, blocked: state.blocked })
        },
        toggleMute: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const key = action.payload
            state.muted = state.muted.includes(key)
                ? state.muted.filter((mutedKey) => mutedKey !== key)
                : [key, ...state.muted]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted, blocked: state.blocked })
        },
        toggleBlock: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const target = normalizeBlockedName(action.payload)
            if (!target) return
            state.blocked = state.blocked.includes(target) ? state.blocked.filter((name) => name !== target) : [...state.blocked, target]
            saveUiPreferences(state.owner, {pinned: state.pinned, muted: state.muted, blocked: state.blocked})
        },
        hideMessage: (state, action: PayloadAction<HiddenMessage>) => {
            if (!state.owner || isHiddenMessage(state.hidden, action.payload)) return
            state.hidden.push(action.payload)
            saveHidden(state.owner, state.hidden)
        },
    },
    extraReducers: (b) => {
        b.addCase(login.fulfilled, (s, a) => loadOwnerPreferences(s, a.payload.user))
            .addCase(restoreSession.fulfilled, (s, a) => loadOwnerPreferences(s, a.payload.user))
            .addCase(logoutUser.fulfilled, resetPreferences)
            .addCase(logoutUser.rejected, resetPreferences)
            .addCase(sessionExpired, resetPreferences)
    },
})

export const { togglePin, toggleMute, toggleBlock, hideMessage } = uiSlice.actions
export default uiSlice.reducer
