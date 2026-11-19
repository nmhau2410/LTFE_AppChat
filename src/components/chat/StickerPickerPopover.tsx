import { useState, useEffect, useRef, useMemo } from 'react'
import { STICKER_PACKS, type StickerItem, getAllStickers } from '@/data/stickers'

interface StickerPickerPopoverProps {
    isOpen: boolean
    onClose: () => void
    onStickerSelect: (sticker: StickerItem) => void
    triggerRef?: React.RefObject<HTMLElement | null>
}

export default function StickerPickerPopover({
    isOpen,
    onClose,
    onStickerSelect,
    triggerRef,
}: StickerPickerPopoverProps) {
    const popoverRef = useRef<HTMLDivElement>(null)
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const [activePackId, setActivePackId] = useState<string>(STICKER_PACKS[0]?.id || '')
    const [searchQuery, setSearchQuery] = useState('')

    const handleClose = () => {
        setSearchQuery('')
        onClose()
    }

    useEffect(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }, [activePackId])

    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node
            if (
                popoverRef.current &&
                !popoverRef.current.contains(target) &&
                (!triggerRef?.current || !triggerRef.current.contains(target))
            ) {
                setSearchQuery('')
                onClose()
            }
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSearchQuery('')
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

    const displayedStickers = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        if (query) {
            return getAllStickers().filter((s) => s.name.toLowerCase().includes(query))
        }
        const activePack = STICKER_PACKS.find((p) => p.id === activePackId)
        return activePack ? activePack.stickers : []
    }, [searchQuery, activePackId])

    if (!isOpen) return null

    return (
        <div
            ref={popoverRef}
            onKeyDown={(e) => {
                if (e.key !== 'Escape') {
                    e.stopPropagation()
                }
            }}
            className="absolute bottom-full right-2 sm:right-8 mb-3 z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-label="Chọn nhãn dán sticker"
        >
            <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <div className="flex-1 relative flex items-center">
                    <i className="fa-solid fa-magnifying-glass absolute left-3 text-xs text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm kiếm nhãn dán..."
                        className="w-full bg-slate-100 dark:bg-slate-800 text-xs rounded-xl pl-8 pr-3 py-1.5 text-slate-800 dark:text-slate-100 outline-none border border-transparent focus:border-blue-400 dark:focus:border-blue-500 transition"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer"
                        >
                            <i className="fa-solid fa-xmark" />
                        </button>
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleClose}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition border-0 bg-transparent cursor-pointer"
                    title="Đóng"
                >
                    <i className="fa-solid fa-xmark text-sm" />
                </button>
            </div>

            <div
                ref={scrollContainerRef}
                className="p-3 h-72 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full"
            >
                {displayedStickers.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
                        <i className="fa-regular fa-face-frown text-3xl mb-2 text-slate-300 dark:text-slate-600" />
                        <span className="text-xs">Không tìm thấy nhãn dán phù hợp</span>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-3">
                        {displayedStickers.map((sticker) => (
                            <button
                                key={sticker.id}
                                type="button"
                                onClick={() => {
                                    onStickerSelect(sticker)
                                    onClose()
                                }}
                                className="group relative aspect-square p-1.5 rounded-xl bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 border-0 flex flex-col items-center justify-center cursor-pointer transition transform active:scale-95"
                                title={sticker.name}
                            >
                                <img
                                    src={sticker.url}
                                    alt={sticker.name}
                                    loading="lazy"
                                    className="w-full h-full object-contain group-hover:scale-110 transition duration-150"
                                />
                                <span className="sr-only">{sticker.name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {!searchQuery && (
                <div className="px-2 py-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                    {STICKER_PACKS.map((pack) => {
                        const isActive = pack.id === activePackId
                        return (
                            <button
                                key={pack.id}
                                type="button"
                                onClick={() => setActivePackId(pack.id)}
                                className={`w-9 h-9 p-1 rounded-xl flex items-center justify-center shrink-0 border-0 cursor-pointer transition ${isActive
                                    ? 'bg-white dark:bg-slate-700 shadow-sm ring-1 ring-blue-500'
                                    : 'bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-700/60 opacity-60 hover:opacity-100'
                                    }`}
                                title={pack.name}
                            >
                                <img
                                    src={pack.icon}
                                    alt={pack.name}
                                    className="w-6 h-6 object-contain"
                                />
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}