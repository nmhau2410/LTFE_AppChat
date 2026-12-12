import { useEffect, useRef } from 'react'

export interface ShortcutHandlers {
    onFocusSearch?: () => void
    onPreviousConversation?: () => void
    onNextConversation?: () => void
    onToggleHelp?: () => void
    onEscape?: () => void
}

export const SHORTCUT_LIST = [
    { keys: ['Ctrl', 'K'], description: 'Tìm kiếm cuộc trò chuyện' },
    { keys: ['Esc'], description: 'Đóng menu hoặc bảng đang mở' },
    { keys: ['Alt', '↑'], description: 'Cuộc trò chuyện phía trên' },
    { keys: ['Alt', '↓'], description: 'Cuộc trò chuyện phía dưới' },
    { keys: ['Ctrl', '/'], description: 'Hiện bảng phím tắt' },
] as const

const escapeLayers: symbol[] = []

const isTypingTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false
    if (target.isContentEditable) return true
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
    if (target instanceof HTMLInputElement) {
        return !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset'].includes(target.type)
    }
    return false
}

const runShortcut = (event: KeyboardEvent, handler: (() => void) | undefined) => {
    if (!handler) return
    event.preventDefault()
    handler()
}

export default function useShortcuts(handlers: ShortcutHandlers) {
    const handlersRef = useRef(handlers)
    const escapeLayerRef = useRef(Symbol('escape-layer'))
    const hasEscapeHandler = Boolean(handlers.onEscape)

    useEffect(() => {
        handlersRef.current = handlers
    })

    useEffect(() => {
        if (!hasEscapeHandler) return
        const layer = escapeLayerRef.current
        escapeLayers.push(layer)
        return () => {
            const index = escapeLayers.lastIndexOf(layer)
            if (index !== -1) escapeLayers.splice(index, 1)
        }
    }, [hasEscapeHandler])

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.isComposing) return
            const current = handlersRef.current
            const isCtrl = event.ctrlKey || event.metaKey
            if (event.key === 'Escape') {
                if (escapeLayers[escapeLayers.length - 1] === escapeLayerRef.current) runShortcut(event, current.onEscape)
                return
            }
            if (isCtrl && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
                runShortcut(event, current.onFocusSearch)
                return
            }
            if (isTypingTarget(event.target)) return
            if (isCtrl && !event.altKey && event.key === '/') {
                runShortcut(event, current.onToggleHelp)
                return
            }
            if (event.altKey && !isCtrl && !event.shiftKey) {
                if (event.key === 'ArrowUp') runShortcut(event, current.onPreviousConversation)
                if (event.key === 'ArrowDown') runShortcut(event, current.onNextConversation)
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])
}
