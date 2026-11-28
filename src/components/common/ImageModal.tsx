import { useState, useEffect, useCallback } from 'react'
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
    onClose
}: ImageModalProps) {
    const [prevInitialIndex, setPrevInitialIndex] = useState(initialIndex)
    const [currentIndex, setCurrentIndex] = useState(initialIndex)
    if (initialIndex !== prevInitialIndex) {
        setPrevInitialIndex(initialIndex)
        setCurrentIndex(initialIndex)
    }
    const handlePrev = useCallback(() => {
        if (images.length <= 1) return
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
    }, [images.length])
    const handleNext = useCallback(() => {
        if (images.length <= 1) return
        setCurrentIndex((prev) => (prev + 1) % images.length)
    }, [images.length])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                handlePrev()
            } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                handleNext()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
        }
    }, [isOpen, onClose, handlePrev, handleNext])
    if (!isOpen || images.length === 0) {
        return null
    }
    const currentItem = images[currentIndex] || images[0]
    const isVideo = typeof currentItem === 'object' ? currentItem.type === 'video' : isVideoUrl(currentItem)
    const currentUrl = typeof currentItem === 'object' ? currentItem.url : currentItem
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm select-none p-4 animate-in fade-in duration-150" onClick={onClose} role="dialog" aria-modal="true" aria-label="Xem tệp đa phương tiện">
            <button type="button" onClick={onClose} className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center text-lg cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Đóng" aria-label="Đóng">
                <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            {images.length > 1 && (
                <div className="absolute top-5 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-full bg-black/50 text-white text-xs font-medium backdrop-blur-md tracking-wider">
                    {currentIndex + 1} / {images.length}
                </div>
            )}
            {images.length > 1 && (
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    handlePrev()
                }} className="absolute left-4 z-50 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center text-lg cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Mục trước" aria-label="Mục trước">
                    <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </button>
            )}
            <div className="relative max-w-[90vw] max-h-[88vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {isVideo ? (<video key={currentUrl} src={currentUrl} controls autoPlay playsInline className="max-w-full max-h-[88vh] w-auto h-auto rounded-lg shadow-2xl bg-black"/>) : (<img src={currentUrl} alt={`Ảnh phóng to ${currentIndex + 1}`} className="max-w-full max-h-[88vh] w-auto h-auto object-contain rounded-lg shadow-2xl transition duration-150"/>)}
            </div>
            {images.length > 1 && (
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    handleNext()
                }} className="absolute right-4 z-50 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center text-lg cursor-pointer transition border-0 outline-none backdrop-blur-md" title="Mục tiếp theo" aria-label="Mục tiếp theo">
                    <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
            )}
        </div>
    )
}