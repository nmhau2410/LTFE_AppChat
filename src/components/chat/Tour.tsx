import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppSelector } from '@/store/hooks'
interface TourStep {
    selector: string
    fallbackSelector?: string
    title: string
    description: string
}
const TOUR_STEPS: TourStep[] = [
    {
        selector: '[data-tour="search"]',
        title: 'Tìm kiếm',
        description: 'Tìm bạn bè hoặc nhóm. Gõ đúng tên tài khoản để nhắn với người chưa từng chat.',
    },
    {
        selector: '[data-tour="room-actions"]',
        title: 'Tạo & Tham gia phòng',
        description: 'Tạo nhóm mới hoặc vào nhóm có sẵn bằng tên phòng.',
    },
    {
        selector: '[data-tour="filters"]',
        title: 'Thanh Lọc',
        description: 'Lọc nhanh tin chưa đọc, nhóm, tin đã ghim…',
    },
    {
        selector: '[data-tour="chat-item"]',
        fallbackSelector: '[data-tour="chat-list"]',
        title: 'Cuộc trò chuyện',
        description: 'Bấm để mở chat. Chuột phải hoặc nút ⋯ để ghim, tắt chuông, gắn nhãn.',
    },
    {
        selector: '[data-tour="cloud"]',
        title: 'Cloud của tôi',
        description: 'Chỗ gửi ghi chú, ảnh, file cho chính mình.',
    },
    {
        selector: '[data-tour="contacts-calls"]',
        title: 'Danh bạ & Cuộc gọi',
        description: 'Xem lịch sử cuộc gọi (gọi nhỡ có chấm đỏ) và danh sách bạn bè.',
    },
    {
        selector: '[data-tour="settings"]',
        title: 'Cài đặt',
        description: 'Đổi hồ sơ, giao diện. Muốn xem lại hướng dẫn thì vào đây.',
    }
]
const getTourDoneKey = (owner: string) => `yumechat_tour_done_${owner.trim().toLowerCase()}`
export function isTourDone(owner?: string | null): boolean {
    if (!owner?.trim()) return true
    try {
        return localStorage.getItem(getTourDoneKey(owner)) === '1'
    } catch {
        return true
    }
}
export function markTourDone(owner?: string | null): void {
    if (!owner?.trim()) return
    try {
        localStorage.setItem(getTourDoneKey(owner), '1')
    } catch {
    }
}
export function clearTourDone(owner?: string | null): void {
    if (!owner?.trim()) return
    try {
        localStorage.removeItem(getTourDoneKey(owner))
    } catch {
    }
}
export default function Tour() {
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const [isOpen, setIsOpen] = useState(false)
    const [stepIndex, setStepIndex] = useState(0)
    const [targetRect, setTargetRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null)
    const [cardSize, setCardSize] = useState<{ width: number; height: number }>({ width: 320, height: 180 })
    const cardRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (!currentUser) {
            setIsOpen(false)
            return
        }
        if (!isTourDone(currentUser)) {
            setStepIndex(0)
            setIsOpen(true)
        }
    }, [currentUser])
    const measureTarget = useCallback(() => {
        if (!isOpen) return
        const step = TOUR_STEPS[stepIndex]
        if (!step) return
        const el = (document.querySelector(step.selector) as HTMLElement | null) ?? (step.fallbackSelector ? (document.querySelector(step.fallbackSelector) as HTMLElement | null) : null)
        if (!el) return
        const rect = el.getBoundingClientRect()
        setTargetRect({top: rect.top, left: rect.left, width: rect.width, height: rect.height})
    }, [isOpen, stepIndex])
    useLayoutEffect(() => {
        if (!isOpen) return
        const raf = requestAnimationFrame(measureTarget)
        const timer = window.setTimeout(measureTarget, 120)
        window.addEventListener('resize', measureTarget)
        window.addEventListener('scroll', measureTarget, true)
        return () => {
            cancelAnimationFrame(raf)
            window.clearTimeout(timer)
            window.removeEventListener('resize', measureTarget)
            window.removeEventListener('scroll', measureTarget, true)
        }
    }, [isOpen, measureTarget])
    useLayoutEffect(() => {
        if (!isOpen || !cardRef.current) return
        setCardSize({width: cardRef.current.offsetWidth || 320, height: cardRef.current.offsetHeight || 180})
    }, [isOpen, stepIndex, targetRect])
    const finishTour = useCallback(() => {
        markTourDone(currentUser)
        setIsOpen(false)
    }, [currentUser])
    const handleNext = useCallback(() => {
        if (stepIndex >= TOUR_STEPS.length - 1) {
            finishTour()
            return
        }
        setStepIndex((prev) => prev + 1)
    }, [stepIndex, finishTour])
    const handlePrev = useCallback(() => {
        setStepIndex((prev) => Math.max(0, prev - 1))
    }, [])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                finishTour()
            } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                handleNext()
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                handlePrev()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, finishTour, handleNext, handlePrev])
    if (!isOpen || !targetRect) return null
    const step = TOUR_STEPS[stepIndex]
    const pad = 6
    const spotlight = {
        top: targetRect.top - pad,
        left: targetRect.left - pad,
        width: targetRect.width + pad * 2,
        height: targetRect.height + pad * 2,
    }
    const vw = window.innerWidth
    const vh = window.innerHeight
    const margin = 12
    const gap = 16
    const cardW = Math.min(320, vw - margin * 2)
    const cardH = cardSize.height
    let cardLeft = spotlight.left + spotlight.width + gap
    let cardTop = Math.min(Math.max(spotlight.top, margin), Math.max(margin, vh - cardH - margin))
    if (cardLeft + cardW > vw - margin) {
        cardLeft = Math.min(Math.max(spotlight.left, margin), Math.max(margin, vw - cardW - margin))
        if (spotlight.top + spotlight.height + gap + cardH <= vh - margin) {
            cardTop = spotlight.top + spotlight.height + gap
        } else {
            cardTop = Math.max(margin, spotlight.top - gap - cardH)
        }
    }
    const isLast = stepIndex === TOUR_STEPS.length - 1
    return (
        <>
            <div className="fixed inset-0 z-[90] bg-transparent select-none" aria-hidden="true" onClick={(e) => e.stopPropagation()}/>
            <div className="fixed z-[91] pointer-events-none rounded-xl transition-all duration-300 ease-out" style={{
                    top: spotlight.top,
                    left: spotlight.left,
                    width: spotlight.width,
                    height: spotlight.height,
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6)',
                }} aria-hidden="true"/>
            <div ref={cardRef} role="dialog" aria-modal="true" aria-label={step.title} className="fixed z-[92] w-80 max-w-[calc(100vw-24px)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-4 select-none transition-all duration-300 ease-out" style={{ top: cardTop, left: cardLeft }}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {step.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                        Bước {stepIndex + 1}/{TOUR_STEPS.length}
                    </span>
                </div>
                <p className="m-0 text-xs leading-relaxed text-slate-600 dark:text-slate-300 mb-4">
                    {step.description}
                </p>
                <div className="flex items-center justify-between gap-2">
                    <button type="button" onClick={finishTour} className="px-2.5 py-1.5 rounded-lg border-0 bg-transparent text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
                        Bỏ qua
                    </button>
                    <div className="flex items-center gap-1.5">
                        {stepIndex > 0 && (<button type="button" onClick={handlePrev} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition">Quay lại</button>)}
                        <button type="button" onClick={handleNext} className="px-3.5 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition">
                            {isLast ? 'Xong' : 'Tiếp'}
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}