import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { login, logoutUser, restoreSession, sessionExpired } from './userSlice'

export interface UiState {
    owner: string | null
    pinned: string[]
    muted: string[]
}

interface StoredUiPreferences {
    pinned: string[]
    muted: string[]
}

const getStorageKey = (owner: string) => `yumechat_ui_${owner}`

export const getConversationPinKey = (name: string, type: 0 | 1) => `${type}-${name.trim().toLowerCase()}`

const loadUiPreferences = (owner: string): StoredUiPreferences => {
    try {
        const raw = localStorage.getItem(getStorageKey(owner))
        if (!raw) return { pinned: [], muted: [] }
        const parsed = JSON.parse(raw) as Partial<StoredUiPreferences>
        const pinned = Array.isArray(parsed.pinned) ? parsed.pinned.filter((key) => typeof key === 'string') : []
        const muted = Array.isArray(parsed.muted) ? parsed.muted.filter((key) => typeof key === 'string') : []
        return { pinned, muted }
    } catch (error) {
        console.error('Không thể đọc cài đặt giao diện:', error)
        return { pinned: [], muted: [] }
    }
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
}

const loadOwnerPreferences = (state: UiState, owner: string) => {
    const preferences = loadUiPreferences(owner)
    state.owner = owner
    state.pinned = preferences.pinned
    state.muted = preferences.muted
}

const resetPreferences = (state: UiState) => {
    state.owner = null
    state.pinned = []
    state.muted = []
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
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted })
        },
        toggleMute: (state, action: PayloadAction<string>) => {
            if (!state.owner) return
            const key = action.payload
            state.muted = state.muted.includes(key)
                ? state.muted.filter((mutedKey) => mutedKey !== key)
                : [key, ...state.muted]
            saveUiPreferences(state.owner, { pinned: state.pinned, muted: state.muted })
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

export const { togglePin, toggleMute } = uiSlice.actions
export default uiSlice.reducer
