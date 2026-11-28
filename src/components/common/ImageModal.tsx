import { useState, useEffect, useCallback, useRef } from 'react'
import { isVideoUrl, type MediaItem } from '@/utils/messageUtil'

export interface ImageModalProps {
    isOpen: boolean
    images: Array<string | MediaItem>
    initialIndex?: number
    onClose: () => void
}
export default function ImageModal({
    isOpen,
    images,
    initialIndex = 0,
    onClose,
}: ImageModalProps) {
    const [prevInitialIndex, setPrevInitialIndex] = useState(initialIndex)
    const [currentIndex, setCurrentIndex] = useState(initialIndex)
    const [scale, setScale] = useState(1)
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const [isDownloading, setIsDownloading] = useState(false)
    const dragStartRef = useRef<{
        startX: number
        startY: number
        posX: number
        posY: number
        isMoved: boolean
    } | null>(null)
    const thumbnailRefs = useRef<(HTMLDivElement | null)[]>([])
    if (initialIndex !== prevInitialIndex) {
        setPrevInitialIndex(initialIndex)
        setCurrentIndex(initialIndex)
        setScale(1)
        setPosition({ x: 0, y: 0 })
    }
    const resetZoom = useCallback(() => {
        setScale(1)
        setPosition({ x: 0, y: 0 })
    }, [])
    const handleSelectIndex = useCallback((index: number) => {
            setCurrentIndex(index)
            resetZoom()
        },
        [resetZoom],
    )
    const handlePrev = useCallback(() => {
        if (images.length <= 1) return
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
        resetZoom()
    }, [images.length, resetZoom])
    const handleNext = useCallback(() => {
        if (images.length <= 1) return
        setCurrentIndex((prev) => (prev + 1) % images.length)
        resetZoom()
    }, [images.length, resetZoom])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                if (scale > 1) {
                    resetZoom()
                } else {
                onClose()
                }
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                handlePrev()
            } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                handleNext()
            } else if (e.key === '+' || e.key === '=') {
                e.preventDefault()
                setScale((prev) => Math.min(4, prev + 0.5))
            } else if (e.key === '-') {
                e.preventDefault()
                setScale((prev) => {
                    const next = Math.max(1, prev - 0.5)
                    if (next === 1) setPosition({x: 0, y: 0})
                    return next
                })
            } else if (e.key === '0') {
                e.preventDefault()
                resetZoom()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
        }
    }, [isOpen, onClose, handlePrev, handleNext, scale, resetZoom])
    useEffect(() => {
        if (!isOpen) {
            resetZoom()
        }
    }, [isOpen, resetZoom])
    useEffect(() => {
        if (isOpen && thumbnailRefs.current[currentIndex]) {
            thumbnailRefs.current[currentIndex]?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center',
            })
        }
    }, [currentIndex, isOpen])
    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return
        dragStartRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            posX: position.x,
            posY: position.y,
            isMoved: false,
        }
    }
    const handleMouseMove = (e: React.MouseEvent) => {
        if (!dragStartRef.current) return
        const dx = e.clientX - dragStartRef.current.startX
        const dy = e.clientY - dragStartRef.current.startY
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            dragStartRef.current.isMoved = true
            setIsDragging(true)
            if (scale > 1) {
                setPosition({
                    x: dragStartRef.current.posX + dx,
                    y: dragStartRef.current.posY + dy,
                })
            }
        }
    }
    const handleMouseUp = () => {
        if (dragStartRef.current && !dragStartRef.current.isMoved) {
            if (scale === 1) {
                setScale(2)
            } else {
                resetZoom()
            }
        }
        dragStartRef.current = null
        setIsDragging(false)
    }
    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault()
        setScale((prev) => {
            const delta = e.deltaY < 0 ? 0.3 : -0.3
            const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))))
            if (next === 1) {
                setPosition({ x: 0, y: 0 })
            }
            return next
        })
    }
    if (!isOpen || images.length === 0) {
        return null
    }
    const currentItem = images[currentIndex] || images[0]
    const isVideo = typeof currentItem === 'object' ? currentItem.type === 'video' : isVideoUrl(currentItem)
    const currentUrl = typeof currentItem === 'object' ? currentItem.url : currentItem
    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation()
        if (isDownloading) return
        setIsDownloading(true)
        try {
            const res = await fetch(currentUrl)
            const blob = await res.blob()
            const blobUrl = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = blobUrl
            const ext = isVideo ? 'mp4' : 'jpg'
            a.download = `yumechat-${Date.now()}.${ext}`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(blobUrl)
        } catch {
            const a = document.createElement('a')
            a.href = currentUrl
            a.target = '_blank'
            a.download = `yumechat-${Date.now()}`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
        } finally {
            setIsDownloading(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/90 backdrop-blur-md select-none p-4 animate-in fade-in duration-150" onClick={onClose} role="dialog" aria-modal="true" aria-label="Xem tệp đa phương tiện">
            <div className="w-full flex items-center justify-between z-50 px-2 sm:px-4 shrink-0" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                    {images.length > 1 && (
                        <div className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-medium backdrop-blur-md tracking-wider border border-white/10">
                            {currentIndex + 1} / {images.length}
                        </div>
                    )}
                    {!isVideo && scale > 1 && (<button type="button" onClick={resetZoom} className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition cursor-pointer border border-white/10" title="Đặt lại kích thước (Phím 0)">Thu nhỏ (100%)</button>)}
                </div>
                <div className="flex items-center gap-2">
                    {!isVideo && (
                        <>
                            <button type="button" onClick={() =>
                                    setScale((prev) => {
                                        const next = Math.max(1, prev - 0.5)
                                        if (next === 1) setPosition({ x: 0, y: 0 })
                                        return next
                                    })
                                } disabled={scale <= 1} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center text-sm cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Thu nhỏ (-)" aria-label="Thu nhỏ">
                                <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => setScale((prev) => Math.min(4, prev + 0.5))} disabled={scale >= 4} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center text-sm cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Phóng to (+)" aria-label="Phóng to">
                                <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
                            </button>
                        </>
                    )}
                    <button type="button" onClick={handleDownload} disabled={isDownloading} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-50 text-white flex items-center justify-center text-sm cursor-pointer transition border-0 outline-none backdrop-blur-md" title={isVideo ? 'Tải video về máy' : 'Tải ảnh về máy'} aria-label="Tải về máy">
                        <i className={`fa-solid ${isDownloading ? 'fa-spinner fa-spin' : 'fa-download'}`} aria-hidden="true" />
                    </button>
                    <button type="button" onClick={onClose} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center text-base cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Đóng (Esc)" aria-label="Đóng">
                         <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
            </div>
            <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden my-2" onClick={(e) => {
                    if (e.target === e.currentTarget) onClose()
                }}>
                {images.length > 1 && (
                    <button type="button" onClick={(e) => {
                            e.stopPropagation()
                            handlePrev()
                        }} className="absolute left-2 sm:left-4 z-40 w-11 h-11 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center text-base cursor-pointer transition border border-white/15 outline-none backdrop-blur-md shadow-lg" title="Mục trước (Mũi tên trái)" aria-label="Mục trước">
                        <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                    </button>
                )}
                <div className="relative max-w-[92vw] max-h-[72vh] sm:max-h-[76vh] flex items-center justify-center transition-transform" onClick={(e) => e.stopPropagation()}>
                    {isVideo ? (<video key={currentUrl} src={currentUrl} controls autoPlay playsInline className="max-w-[90vw] max-h-[70vh] sm:max-h-[75vh] w-auto h-auto rounded-lg shadow-2xl bg-black"/>) : (
                        <div className={`flex items-center justify-center ${
                                scale > 1 ? isDragging ? 'cursor-grabbing' : 'cursor-grab' : 'cursor-zoom-in'
                            }`} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onWheel={handleWheel} style={{
                                transform: `translate3d(${position.x}px, ${position.y}px, 0px) scale(${scale})`,
                                transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                            }}>
                            <img src={currentUrl} alt={`Ảnh phóng to ${currentIndex + 1}`} onDragStart={(e) => e.preventDefault()} className="max-w-[88vw] max-h-[70vh] sm:max-h-[74vh] w-auto h-auto object-contain rounded-lg shadow-2xl pointer-events-none select-none"/>
                        </div>
                    )}
            </div>
            {images.length > 1 && (
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    handleNext()
                }} className="absolute right-2 sm:right-4 z-40 w-11 h-11 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center text-base cursor-pointer transition border border-white/15 outline-none backdrop-blur-md shadow-lg" title="Mục tiếp theo (Mũi tên phải)" aria-label="Mục tiếp theo">
                    <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
            )}
        </div>
            {images.length > 1 && (<div className="z-50 max-w-[90vw] overflow-x-auto p-2 bg-black/60 backdrop-blur-md rounded-2xl flex items-center gap-2 border border-white/10 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {images.map((item, idx) => {
                        const isItemVideo = typeof item === 'object' ? item.type === 'video' : isVideoUrl(item)
                        const itemUrl = typeof item === 'object' ? item.url : item
                        const isActive = idx === currentIndex
                        return (
                            <div key={idx} ref={(el) => {
                                    thumbnailRefs.current[idx] = el
                                }} onClick={() => handleSelectIndex(idx)} className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 cursor-pointer transition-all duration-150 bg-black/50 ${
                                    isActive ? 'ring-2 ring-blue-500 scale-105 opacity-100 shadow-md' : 'opacity-50 hover:opacity-90 hover:scale-102'
                                }`} title={`Mục ${idx + 1}`}>
                                {isItemVideo ? (
                                    <>
                                        <video src={itemUrl} className="w-full h-full object-cover" preload="metadata"/>
                                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                            <i className="fa-solid fa-play text-white text-[10px]" aria-hidden="true" />
                                        </div>
                                    </>) : (<img src={itemUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" loading="lazy"/>)}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}