import { useSyncExternalStore } from 'react'

export const FONT_SIZES = [
    { id: 'small', label: 'Nhỏ', px: 14 },
    { id: 'medium', label: 'Vừa', px: 16 },
    { id: 'large', label: 'Lớn', px: 18 },
] as const

export type FontSize = (typeof FONT_SIZES)[number]['id']

const FONT_SIZE_STORAGE_KEY = 'yumechat_font_size'
const DEFAULT_FONT_SIZE: FontSize = 'medium'

const isFontSize = (value: unknown): value is FontSize => FONT_SIZES.some((size) => size.id === value)

const getAppliedFontSize = (): FontSize => {
    const applied = document.documentElement.dataset.fontSize
    return isFontSize(applied) ? applied : DEFAULT_FONT_SIZE
}

const subscribeToFontSizeChange = (onChange: () => void) => {
    const observer = new MutationObserver(onChange)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-font-size'] })
    return () => observer.disconnect()
}

const applyFontSize = (fontSize: FontSize) => {
    const size = FONT_SIZES.find((item) => item.id === fontSize) ?? FONT_SIZES[1]
    document.documentElement.dataset.fontSize = size.id
    document.documentElement.style.fontSize = `${size.px}px`
}

export const applyStoredFontSize = () => {
    try {
        const stored = localStorage.getItem(FONT_SIZE_STORAGE_KEY)
        applyFontSize(isFontSize(stored) ? stored : DEFAULT_FONT_SIZE)
    } catch (error) {
        console.error('Không thể đọc cài đặt cỡ chữ:', error)
    }
}

export const setFontSize = (fontSize: FontSize) => {
    applyFontSize(fontSize)
    try {
        localStorage.setItem(FONT_SIZE_STORAGE_KEY, fontSize)
    } catch (error) {
        console.error('Không thể lưu cài đặt cỡ chữ:', error)
    }
}

export default function useFontSize() {
    const fontSize = useSyncExternalStore(subscribeToFontSizeChange, getAppliedFontSize)
    return { fontSize, setFontSize }
}
