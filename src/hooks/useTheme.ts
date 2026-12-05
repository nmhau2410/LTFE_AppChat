import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'yumechat_theme'

const isDarkApplied = () => document.documentElement.classList.contains('dark')

const subscribeToThemeChange = (onChange: () => void) => {
    const observer = new MutationObserver(onChange)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
}

const applyTheme = (theme: Theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const applyStoredTheme = () => {
    try {
        applyTheme(localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light')
    } catch (error) {
        console.error('Không thể đọc cài đặt giao diện:', error)
    }
}

export const setTheme = (theme: Theme) => {
    applyTheme(theme)
    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
        console.error('Không thể lưu cài đặt giao diện:', error)
    }
}

export default function useTheme() {
    const isDark = useSyncExternalStore(subscribeToThemeChange, isDarkApplied)
    return { isDark, setTheme }
}
