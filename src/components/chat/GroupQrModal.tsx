import { useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { QR_EXPIRE_MS } from '@/utils/messageUtil'
import useShortcuts from '@/hooks/useShortcuts'

interface GroupQrModalProps {
    isOpen: boolean
    groupName: string
    link: string
    onClose: () => void
}

const formatLeft = (ms: number) => {
    const sec = Math.ceil(ms / 1000)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`
}

export default function GroupQrModal({ isOpen, ...props }: GroupQrModalProps) {
    if (!isOpen) return null
    return <QrDialog {...props} />
}

function QrDialog({ groupName, link, onClose }: Omit<GroupQrModalProps, 'isOpen'>) {
    useShortcuts({ onEscape: onClose })
    const boxRef = useRef<HTMLDivElement>(null)
    const [createdAt, setCreatedAt] = useState(() => Date.now())
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [])
    const expireAt = createdAt + QR_EXPIRE_MS
    const isExpired = now >= expireAt
    const qrLink = `${link}?t=${createdAt}`
    const handleDownload = () => {
        const canvas = boxRef.current?.querySelector('canvas')
        if (!canvas) return
        const a = document.createElement('a')
        a.href = canvas.toDataURL('image/png')
        a.download = `qr-nhom-${groupName.replace(/[^\w-]+/g, '_')}.png`
        a.click()
    }
    const handleNewCode = () => {
        const time = Date.now()
        setCreatedAt(time)
        setNow(time)
    }
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="qr-modal-title" className="w-full max-w-sm flex flex-col items-center bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="w-full flex items-center justify-between mb-4">
                    <h3 id="qr-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">Mã QR nhóm</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div ref={boxRef} className="relative p-3 bg-white rounded-xl border border-slate-200 dark:border-slate-700">
                    <QRCodeCanvas value={qrLink} size={220} marginSize={2} level="M" />
                    {isExpired && <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/90 text-sm font-semibold text-red-600">Mã đã hết hạn</div>}
                </div>
                <p className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100 text-center break-all">{groupName}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 text-center">Quét mã để tham gia nhóm</p>
                <p className={`mt-1 text-xs text-center ${isExpired ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>{isExpired ? 'Mã đã hết hạn, hãy tạo mã mới' : `Mã hết hạn sau ${formatLeft(expireAt - now)}`}</p>
                <div className="mt-5 w-full flex gap-2">
                    <button type="button" onClick={handleNewCode} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">
                        <i className="fa-solid fa-rotate" aria-hidden="true" />
                        Tạo mã mới
                    </button>
                    <button type="button" onClick={handleDownload} disabled={isExpired} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">
                        <i className="fa-solid fa-download" aria-hidden="true" />
                        Tải ảnh
                    </button>
                </div>
            </div>
        </div>)
}
