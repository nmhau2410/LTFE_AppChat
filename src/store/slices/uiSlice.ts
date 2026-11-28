import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { login, logoutUser, restoreSession, sessionExpired } from './userSlice'

export interface UiState {
    owner: string | null
    pinned: string[]
}

interface StoredUiPreferences {
    pinned: string[]
}

const getStorageKey = (owner: string) => `yumechat_ui_${owner}`

export const getConversationPinKey = (name: string, type: 0 | 1) => `${type}-${name.trim().toLowerCase()}`

const loadUiPreferences = (owner: string): StoredUiPreferences => {
    try {
        const raw = localStorage.getItem(getStorageKey(owner))
        if (!raw) return { pinned: [] }
        const parsed = JSON.parse(raw) as Partial<StoredUiPreferences>
        const pinned = Array.isArray(parsed.pinned) ? parsed.pinned.filter((key) => typeof key === 'string') : []
        return { pinned }
    } catch (error) {
        console.error('Không thể đọc cài đặt giao diện:', error)
        return { pinned: [] }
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
}

const loadOwnerPreferences = (state: UiState, owner: string) => {
    state.owner = owner
    state.pinned = loadUiPreferences(owner).pinned
}

const resetPreferences = (state: UiState) => {
    state.owner = null
    state.pinned = []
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
            saveUiPreferences(state.owner, { pinned: state.pinned })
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

export const { togglePin } = uiSlice.actions
export default uiSlice.reducer
