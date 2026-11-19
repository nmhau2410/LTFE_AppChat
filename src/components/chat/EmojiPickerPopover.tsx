import { useState, useEffect, useRef } from 'react'
import EmojiPicker, { type EmojiClickData, Theme, EmojiStyle, Categories } from 'emoji-picker-react'

interface EmojiPickerPopoverProps {
    isOpen: boolean
    onClose: () => void
    onEmojiSelect: (emoji: string) => void
    triggerRef?: React.RefObject<HTMLElement | null>
}

const VIETNAMESE_CATEGORIES = [
    {
        category: Categories.SUGGESTED,
        name: 'Hay dùng',
    },
    {
        category: Categories.SMILEYS_PEOPLE,
        name: 'Mặt cười & Con người',
    },
    {
        category: Categories.ANIMALS_NATURE,
        name: 'Động vật & Tự nhiên',
    },
    {
        category: Categories.FOOD_DRINK,
        name: 'Đồ ăn & Thức uống',
    },
    {
        category: Categories.TRAVEL_PLACES,
        name: 'Du lịch & Địa điểm',
    },
    {
        category: Categories.ACTIVITIES,
        name: 'Hoạt động & Thể thao',
    },
    {
        category: Categories.OBJECTS,
        name: 'Đồ vật',
    },
    {
        category: Categories.SYMBOLS,
        name: 'Ký hiệu & Biểu tượng',
    },
    {
        category: Categories.FLAGS,
        name: 'Lá cờ',
    },
]

export default function EmojiPickerPopover({
    isOpen,
    onClose,
    onEmojiSelect,
    triggerRef,
}: EmojiPickerPopoverProps) {
    const popoverRef = useRef<HTMLDivElement>(null)
    const [pickerWidth, setPickerWidth] = useState(330)

    useEffect(() => {
        const updateWidth = () => {
            if (typeof window !== 'undefined') {
                const maxW = Math.min(340, window.innerWidth - 32)
                setPickerWidth(maxW > 280 ? maxW : 280)
            }
        }
        updateWidth()
        window.addEventListener('resize', updateWidth)
        return () => window.removeEventListener('resize', updateWidth)
    }, [])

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
        <div
            ref={popoverRef}
            onKeyDown={(e) => {
                if (e.key !== 'Escape') {
                    e.stopPropagation()
                }
            }}
            className="absolute bottom-full right-2 mb-3 z-50 shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-label="Chọn biểu cảm emoji"
        >
            <EmojiPicker
                onEmojiClick={(emojiData: EmojiClickData) => {
                    onEmojiSelect(emojiData.emoji)
                }}
                theme={isDark ? Theme.DARK : Theme.LIGHT}
                emojiStyle={EmojiStyle.NATIVE}
                searchPlaceHolder="Tìm kiếm emoji..."
                width={pickerWidth}
                height={380}
                lazyLoadEmojis={true}
                categories={VIETNAMESE_CATEGORIES}
                previewConfig={{
                    showPreview: false,
                }}
            />
        </div>
    )
}

