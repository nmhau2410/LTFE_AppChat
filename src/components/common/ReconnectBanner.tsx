import { useEffect, useState } from 'react'
import { useAppSelector } from '@/store/hooks'

export default function ReconnectBanner() {
    const currentUser = useAppSelector((s) => s.user.currentUser)
    const { status, isReLoginRejected } = useAppSelector((s) => s.socket)
    const [isBrowserOnline, setIsBrowserOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))

    useEffect(() => {
        const handleOnline = () => setIsBrowserOnline(true)
        const handleOffline = () => setIsBrowserOnline(false)
        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)
        return () => {
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    if (!currentUser) return null

    const isOffline = !isBrowserOnline
    const shouldShow = isOffline || status === 'reconnecting' || status === 'disconnected'
    if (!shouldShow || (status === 'connected' && isBrowserOnline)) return null

    const statusText = isOffline
        ? 'Không có kết nối mạng'
        : isReLoginRejected
            ? 'Đang chờ máy chủ khôi phục phiên…'
            : 'Đang kết nối lại máy chủ…'

    return (
        <div
            className={`fixed top-3 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-md transition-all duration-200 select-none ${
                isOffline
                    ? 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-950/90 dark:text-red-200 dark:border-red-900/50'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100'
            }`}
            role="status" aria-live="polite"
        >
            {isOffline ? (
                <i className="fa-solid fa-wifi text-sm text-red-600 dark:text-red-400 opacity-80" aria-hidden="true" />
            ) : (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" aria-hidden="true" />
            )}
            <span>{statusText}</span>
        </div>
    )
}
