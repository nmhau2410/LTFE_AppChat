import { useEffect, useRef } from 'react'
import EmojiPicker, { type EmojiClickData, Theme, EmojiStyle } from 'emoji-picker-react'

interface EmojiPickerPopoverProps {
    isOpen: boolean
    onClose: () => void
    onEmojiSelect: (emoji: string) => void
    triggerRef?: React.RefObject<HTMLElement | null>
}

export default function EmojiPickerPopover({
    isOpen,
    onClose,
    onEmojiSelect,
    triggerRef,
}: EmojiPickerPopoverProps) {
    const popoverRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node
            if (
                popoverRef.current &&
                !popoverRef.current.contains(target) &&
                (!triggerRef?.current || !triggerRef.current.contains(target))
            ) {
                onClose()
            }
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose()
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [isOpen, onClose, triggerRef])

    if (!isOpen) return null

    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

    return (
        <div ref={popoverRef} className="absolute bottom-full right-2 mb-3 z-50 shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150" role="dialog" aria-label="Chọn biểu cảm emoji"
        >
            <EmojiPicker
                onEmojiClick={(emojiData: EmojiClickData) => {
                    onEmojiSelect(emojiData.emoji)
                }}
                theme={isDark ? Theme.DARK : Theme.LIGHT}
                emojiStyle={EmojiStyle.NATIVE}
                searchPlaceHolder="Tìm kiếm emoji..."
                width={330}
                height={380}
                lazyLoadEmojis={true}
                previewConfig={{
                    showPreview: false,
                }}
            />
        </div>
    )
}

