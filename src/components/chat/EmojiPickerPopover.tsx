import { useState, useEffect, useRef } from 'react'
import EmojiPicker, {
    type EmojiClickData,
    type CategoryHeaderRenderProps,
    type CategoryButtonRenderProps,
    type EmojiData,
    Theme,
    EmojiStyle,
    Categories,
} from 'emoji-picker-react'

interface EmojiPickerPopoverProps {
    isOpen: boolean
    onClose: () => void
    onEmojiSelect: (emoji: string) => void
    triggerRef?: React.RefObject<HTMLElement | null>
}

const CATEGORY_NAMES_VI: Record<string, string> = {
    suggested: 'Thường dùng',
    suggested_recent: 'Gần đây',
    smileys_people: 'Mặt cười & Con người',
    animals_nature: 'Động vật & Tự nhiên',
    food_drink: 'Đồ ăn & Thức uống',
    travel_places: 'Du lịch & Địa điểm',
    activities: 'Hoạt động & Thể thao',
    objects: 'Đồ vật',
    symbols: 'Ký hiệu & Biểu tượng',
    flags: 'Lá cờ',
    custom: 'Tùy chỉnh',
}

function getVietnameseCategoryName(id?: string, name?: string): string {
    if (id && CATEGORY_NAMES_VI[id.toLowerCase()]) {
        return CATEGORY_NAMES_VI[id.toLowerCase()]
    }
    const lowerName = (name || '').toLowerCase()
    if (lowerName.includes('frequently') || lowerName.includes('suggested')) return 'Thường dùng'
    if (lowerName.includes('recent')) return 'Gần đây'
    if (lowerName.includes('smileys') || lowerName.includes('people') || lowerName.includes('người')) return 'Mặt cười & Con người'
    if (lowerName.includes('animals') || lowerName.includes('nature') || lowerName.includes('động vật')) return 'Động vật & Tự nhiên'
    if (lowerName.includes('food') || lowerName.includes('drink') || lowerName.includes('thức ăn')) return 'Đồ ăn & Thức uống'
    if (lowerName.includes('travel') || lowerName.includes('places') || lowerName.includes('du lịch')) return 'Du lịch & Địa điểm'
    if (lowerName.includes('activities') || lowerName.includes('hoạt động')) return 'Hoạt động & Thể thao'
    if (lowerName.includes('objects') || lowerName.includes('đồ vật')) return 'Đồ vật'
    if (lowerName.includes('symbols') || lowerName.includes('ký hiệu')) return 'Ký hiệu & Biểu tượng'
    if (lowerName.includes('flags') || lowerName.includes('cờ')) return 'Lá cờ'
    return name || ''
}

function CustomCategoryHeader(props: CategoryHeaderRenderProps) {
    const label = getVietnameseCategoryName(props.category?.id, props.category?.name)
    return (
        <h2
            className={props.className}
            style={props.style}
            id={props.id}
            data-epr-part="category-label"
        >
            {label}
        </h2>
    )
}

function CustomCategoryButton(props: CategoryButtonRenderProps) {
    const label = getVietnameseCategoryName(props.category?.id, props.category?.name)
    return (
        <button
            type={props.type || 'button'}
            className={props.className}
            style={props.style}
            onClick={props.onClick}
            tabIndex={props.tabIndex}
            title={label}
            aria-label={label}
        >
            {props.children}
        </button>
    )
}

const VIETNAMESE_CATEGORIES = [
    {
        category: Categories.SUGGESTED,
        name: 'Thường dùng',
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

function removeVietnameseTones(str: string): string {
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
}

const loadVietnameseEmojiData = async (): Promise<EmojiData> => {
    const mod = await import('emoji-picker-react/data/emojis-vi')
    const rawData = (mod.default || mod) as {
        categories: Record<string, { category: Categories; name: string }>
        emojis: Record<string, Array<{ n: string[]; u: string; a?: string; v?: string[] }>>
    }

    const categories: Record<string, { category: Categories; name: string }> = Object.assign(
        {},
        rawData.categories,
        {
            suggested: { category: Categories.SUGGESTED, name: 'Thường dùng' },
            suggested_recent: { category: Categories.SUGGESTED, name: 'Gần đây' },
            smileys_people: { category: Categories.SMILEYS_PEOPLE, name: 'Mặt cười & Con người' },
            animals_nature: { category: Categories.ANIMALS_NATURE, name: 'Động vật & Tự nhiên' },
            food_drink: { category: Categories.FOOD_DRINK, name: 'Đồ ăn & Thức uống' },
            travel_places: { category: Categories.TRAVEL_PLACES, name: 'Du lịch & Địa điểm' },
            activities: { category: Categories.ACTIVITIES, name: 'Hoạt động & Thể thao' },
            objects: { category: Categories.OBJECTS, name: 'Đồ vật' },
            symbols: { category: Categories.SYMBOLS, name: 'Ký hiệu & Biểu tượng' },
            flags: { category: Categories.FLAGS, name: 'Lá cờ' },
        }
    )

    const enrichedEmojis: typeof rawData.emojis = {}
    for (const [cat, list] of Object.entries(rawData.emojis)) {
        enrichedEmojis[cat] = list.map((item) => {
            const extraNames: string[] = []
            if (Array.isArray(item.n)) {
                for (const name of item.n) {
                    const noTone = removeVietnameseTones(name)
                    if (noTone !== name && !item.n.includes(noTone)) {
                        extraNames.push(noTone)
                    }
                }
            }
            const combinedNames = extraNames.length > 0 ? item.n.concat(extraNames) : item.n
            return Object.assign({}, item, {
                n: combinedNames,
            })
        })
    }

    return Object.assign({}, rawData, {
        categories: categories as unknown as EmojiData['categories'],
        emojis: enrichedEmojis as unknown as EmojiData['emojis'],
    }) as EmojiData
}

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
                emojiData={loadVietnameseEmojiData}
                categories={VIETNAMESE_CATEGORIES}
                components={{
                    CategoryHeader: CustomCategoryHeader,
                    CategoryButton: CustomCategoryButton,
                }}
                labels={{
                    searchPlaceholder: 'Tìm kiếm emoji (ví dụ: cười, tim, khóc)',
                    searchLabel: 'Tìm kiếm biểu cảm emoji',
                    searchClear: 'Xóa tìm kiếm',
                    searchResultsNone: 'Không tìm thấy emoji nào',
                    searchResultsOne: 'Tìm thấy 1 kết quả',
                    searchResultsMany: 'Tìm thấy %n kết quả',
                    categoryNavigation: 'Điều hướng danh mục',
                    loading: 'Đang tải emoji',
                    loadingError: 'Không thể tải emoji.',
                    retryLoading: 'Thử lại',
                }}
                previewConfig={{
                    showPreview: false,
                }}
            />
        </div>
    )
}
