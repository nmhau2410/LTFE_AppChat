import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import toast from 'react-hot-toast'
import { STICKER_PACKS, type StickerItem, getAllStickers } from '@/data/stickers'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addCustomSticker, removeCustomSticker, toStickerUrl } from '@/store/slices/uiSlice'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
const MY_STICKERS_PACK_ID = '__my_stickers__'
const MAX_STICKER_FILE_SIZE = 10 * 1024 * 1024
interface StickerPickerPopoverProps {
    isOpen: boolean
    onClose: () => void
    onStickerSelect: (sticker: StickerItem) => void
    triggerRef?: React.RefObject<HTMLElement | null>
}

function removeVietnameseTones(str: string): string {
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
}

export default function StickerPickerPopover({
    isOpen,
    onClose,
    onStickerSelect,
    triggerRef,
}: StickerPickerPopoverProps) {
    const dispatch = useAppDispatch()
    const customStickers = useAppSelector((state) => state.ui.customStickers)
    const popoverRef = useRef<HTMLDivElement>(null)
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const navContainerRef = useRef<HTMLDivElement>(null)
    const activePackButtonRef = useRef<HTMLButtonElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [activePackId, setActivePackId] = useState<string>(STICKER_PACKS[0]?.id || '')
    const [searchQuery, setSearchQuery] = useState('')
    const [isUploading, setIsUploading] = useState(false)
    const [canScrollLeft, setCanScrollLeft] = useState(false)
    const [canScrollRight, setCanScrollRight] = useState(false)
    const handleUploadSticker = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn tệp hình ảnh hợp lệ')
            return
        }
        if (file.size > MAX_STICKER_FILE_SIZE) {
            toast.error('Ảnh quá lớn, vui lòng chọn ảnh dưới 10MB')
            return
        }
        setIsUploading(true)
        try {
            const url = await uploadImageToCloudinary(file)
            dispatch(addCustomSticker(toStickerUrl(url)))
            toast.success('Đã thêm nhãn dán')
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Tải nhãn dán thất bại')
        } finally {
            setIsUploading(false)
        }
    }
    const handleClose = () => {
        setSearchQuery('')
        onClose()
    }

    const checkNavScroll = useCallback(() => {
        if (navContainerRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = navContainerRef.current
            setCanScrollLeft(scrollLeft > 4)
            setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4)
        }
    }, [])

    const scrollNav = (direction: 'left' | 'right') => {
        if (navContainerRef.current) {
            const offset = direction === 'left' ? -140 : 140
            navContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' })
        }
    }

    useEffect(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }, [activePackId])

    useEffect(() => {
        if (activePackButtonRef.current && navContainerRef.current) {
            activePackButtonRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center',
            })
        }
        checkNavScroll()
    }, [activePackId, checkNavScroll])

    useEffect(() => {
        if (!isOpen) return

        // Delay checking scroll until after render
        const timer = setTimeout(checkNavScroll, 100)
        window.addEventListener('resize', checkNavScroll)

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
            clearTimeout(timer)
            window.removeEventListener('resize', checkNavScroll)
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [isOpen, onClose, triggerRef, checkNavScroll])

    const displayedStickers = useMemo(() => {
        const query = searchQuery.trim().toLowerCase().normalize('NFC')
        if (!query) {
            const activePack = STICKER_PACKS.find((p) => p.id === activePackId)
            return activePack ? activePack.stickers : []
        }

        const noToneQuery = removeVietnameseTones(query)

        const checkMatch = (target: string): boolean => {
            const targetNFC = target.toLowerCase().normalize('NFC')
            if (targetNFC.includes(query)) return true
            const targetNoTone = removeVietnameseTones(targetNFC)
            return targetNoTone.includes(noToneQuery)
        }

        return getAllStickers().filter((sticker) => {
            if (checkMatch(sticker.name)) return true
            if (sticker.keywords && sticker.keywords.length > 0) {
                return sticker.keywords.some((k) => checkMatch(k))
            }
            return false
        })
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
                        placeholder="Tìm kiếm nhãn dán (ví dụ: mèo, giận, cười)"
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
                {!searchQuery && activePackId === MY_STICKERS_PACK_ID ? (
                    <div className="grid grid-cols-3 gap-3">
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUploadSticker} className="hidden"/>
                        <button type="button" disabled={isUploading} onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 flex flex-col items-center justify-center gap-1 cursor-pointer transition disabled:opacity-50 disabled:cursor-wait" title="Tải ảnh lên làm nhãn dán" aria-label="Tải ảnh lên làm nhãn dán">
                            <i className={`fa-solid ${isUploading ? 'fa-spinner fa-spin' : 'fa-plus'} text-lg`} aria-hidden="true" />
                            <span className="text-[10px] font-medium">{isUploading ? 'Đang tải...' : 'Thêm ảnh'}</span>
                        </button>
                        {customStickers.map((url, idx) => (
                            <div key={url} className="group relative aspect-square p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                                <button type="button" onClick={() => {
                                        onStickerSelect({ id: `custom-${idx}`, name: 'Nhãn dán của tôi', url })
                                        onClose()
                                    }} className="w-full h-full bg-transparent border-0 p-0 flex items-center justify-center cursor-pointer active:scale-95 transition" title="Gửi nhãn dán">
                                    <img src={url} alt={`Nhãn dán của tôi ${idx + 1}`} loading="lazy" className="w-full h-full object-contain group-hover:scale-105 transition duration-150 rounded-lg"/>
                                </button>
                                <button type="button" onClick={(e) => {
                                        e.stopPropagation()
                                        dispatch(removeCustomSticker(url))
                                        toast.success('Đã xóa nhãn dán')
                                    }} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-red-600 text-white border-0 flex items-center justify-center text-[10px] cursor-pointer opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition" title="Xóa nhãn dán" aria-label="Xóa nhãn dán">
                                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                                </button>
                            </div>
                        ))}
                    </div>
                ) : displayedStickers.length === 0 ? (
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
                <div className="relative border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 px-1 py-1.5 flex items-center">
                    {canScrollLeft && (
                        <button
                            type="button"
                            onClick={() => scrollNav('left')}
                            className="absolute left-1 z-10 w-6 h-6 rounded-full bg-white/95 dark:bg-slate-700/95 shadow-md border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition cursor-pointer"
                            title="Xem các bộ trước"
                            aria-label="Xem các bộ trước"
                        >
                            <i className="fa-solid fa-chevron-left text-[10px]" />
                        </button>
                    )}

                    <div
                        ref={navContainerRef}
                        onScroll={checkNavScroll}
                        onWheel={(e) => {
                            if (e.deltaY !== 0 && navContainerRef.current) {
                                navContainerRef.current.scrollLeft += e.deltaY
                            }
                        }}
                        className="flex-1 flex items-center gap-1.5 overflow-x-auto px-2 py-0.5 scroll-smooth [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full"
                    >
                        <button type="button" ref={activePackId === MY_STICKERS_PACK_ID ? activePackButtonRef : undefined} onClick={() => setActivePackId(MY_STICKERS_PACK_ID)} className={`w-9 h-9 p-1 rounded-xl flex items-center justify-center shrink-0 border-0 cursor-pointer transition ${
                                activePackId === MY_STICKERS_PACK_ID ? 'bg-white dark:bg-slate-700 shadow-sm ring-2 ring-blue-500 scale-105 text-blue-600 dark:text-blue-400' : 'bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-700/60 text-slate-500 dark:text-slate-400 opacity-75 hover:opacity-100'
                            }`} title="Của tôi" aria-label="Nhãn dán của tôi">
                            <i className="fa-solid fa-star text-sm" aria-hidden="true" />
                        </button>
                        {STICKER_PACKS.map((pack) => {
                            const isActive = pack.id === activePackId
                            return (
                                <button
                                    key={pack.id}
                                    ref={isActive ? activePackButtonRef : undefined}
                                    type="button"
                                    onClick={() => {
                                        setActivePackId(pack.id)
                                    }}
                                    className={`w-9 h-9 p-1 rounded-xl flex items-center justify-center shrink-0 border-0 cursor-pointer transition ${isActive
                                        ? 'bg-white dark:bg-slate-700 shadow-sm ring-2 ring-blue-500 scale-105'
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

                    {canScrollRight && (
                        <button
                            type="button"
                            onClick={() => scrollNav('right')}
                            className="absolute right-1 z-10 w-6 h-6 rounded-full bg-white/95 dark:bg-slate-700/95 shadow-md border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition cursor-pointer"
                            title="Xem các bộ tiếp theo"
                            aria-label="Xem các bộ tiếp theo"
                        >
                            <i className="fa-solid fa-chevron-right text-[10px]" />
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
