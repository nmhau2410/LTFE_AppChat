import { useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

interface GroupQrModalProps {
    isOpen: boolean
    groupName: string
    link: string
    onClose: () => void
}

export default function GroupQrModal({ isOpen, groupName, link, onClose }: GroupQrModalProps) {
    const boxRef = useRef<HTMLDivElement>(null)
    if (!isOpen) return null
    const handleDownload = () => {
        const canvas = boxRef.current?.querySelector('canvas')
        if (!canvas) return
        const a = document.createElement('a')
        a.href = canvas.toDataURL('image/png')
        a.download = `qr-nhom-${groupName.replace(/[^\w-]+/g, '_')}.png`
        a.click()
    }
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="qr-modal-title" className="w-full max-w-sm flex flex-col items-center bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="w-full flex items-center justify-between mb-4">
                    <h3 id="qr-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">Mã QR nhóm</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div ref={boxRef} className="p-3 bg-white rounded-xl border border-slate-200 dark:border-slate-700">
                    <QRCodeCanvas value={link} size={220} marginSize={2} level="M" />
                </div>
                <p className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100 text-center break-all">{groupName}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 text-center">Quét mã để tham gia nhóm</p>
                <button type="button" onClick={handleDownload} className="mt-5 w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">
                    <i className="fa-solid fa-download" aria-hidden="true" />
                    Tải ảnh
                </button>
            </div>
        </div>)
}
