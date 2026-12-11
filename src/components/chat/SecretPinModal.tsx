import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { hashSecretPin, setSecretPinHash } from '@/store/slices/uiSlice'
interface SecretPinModalProps {
    isOpen: boolean
    mode: 'setup' | 'verify'
    targetName?: string
    onVerified: () => void
    onClose: () => void
}
export default function SecretPinModal({
    isOpen,
    mode,
    targetName,
    onVerified,
    onClose,
}: SecretPinModalProps) {
    const dispatch = useAppDispatch()
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const [pin, setPin] = useState('')
    const [confirmPin, setConfirmPin] = useState('')
    const [error, setError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    useEffect(() => {
        if (!isOpen) return
        setPin('')
        setConfirmPin('')
        setError('')
        setIsSubmitting(false)
    }, [isOpen, mode])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])
    if (!isOpen) return null
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!/^\d{4}$/.test(pin)) {
            setError('Mã PIN phải gồm đúng 4 chữ số')
            return
        }
        if (mode === 'setup') {
            if (pin !== confirmPin) {
                setError('Mã PIN xác nhận không khớp')
                return
            }
            setIsSubmitting(true)
            try {
                const hashed = await hashSecretPin(pin)
                dispatch(setSecretPinHash(hashed))
                onVerified()
            } catch {
                setError('Không thể mã hóa mã PIN')
            } finally {
                setIsSubmitting(false)
            }
            return
        }
        if (!secretPinHash) {
            setError('Chưa thiết lập mã PIN')
            return
        }
        setIsSubmitting(true)
        try {
            const hashed = await hashSecretPin(pin)
            if (hashed !== secretPinHash) {
                setError('Mã PIN không đúng')
                setPin('')
                return
            }
            onVerified()
        } catch {
            setError('Không thể xác thực mã PIN')
        } finally {
            setIsSubmitting(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="secret-pin-title" onClick={onClose}>
            <form onSubmit={handleSubmit} className="w-full max-w-xs rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-lock text-blue-600 dark:text-blue-400 text-sm" aria-hidden="true" />
                        <h3 id="secret-pin-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                            {mode === 'setup' ? 'Đặt mã PIN ẩn trò chuyện' : 'Nhập mã PIN'}
                        </h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="p-4 flex flex-col gap-3">
                    <p className="m-0 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {mode === 'setup' ? 'Lần đầu ẩn trò chuyện, hãy tạo mã PIN 4 số để bảo vệ và mở lại cuộc trò chuyện sau này.' : targetName ? `Nhập mã PIN 4 số để mở cuộc trò chuyện "${targetName}".` : 'Nhập mã PIN 4 số để mở cuộc trò chuyện đã ẩn.'}
                    </p>
                    <div className="flex flex-col gap-1">
                        <label htmlFor="secret-pin-input" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Mã PIN (4 số)
                        </label>
                        <input id="secret-pin-input" type="password" inputMode="numeric" autoFocus maxLength={4} value={pin} onChange={(e) => {
                                setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                setError('')
                            }} placeholder="••••" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-base tracking-[0.5em] font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"/>
                    </div>
                    {mode === 'setup' && (
                        <div className="flex flex-col gap-1">
                            <label htmlFor="secret-pin-confirm" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                Nhập lại mã PIN
                            </label>
                            <input id="secret-pin-confirm" type="password" inputMode="numeric" maxLength={4} value={confirmPin} onChange={(e) => {
                                    setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    setError('')
                                }} placeholder="••••" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-base tracking-[0.5em] font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"/>
                        </div>
                    )}
                    {error && (
                        <div className="text-xs text-red-600 dark:text-red-400 font-medium" role="alert">
                            {error}
                        </div>
                    )}
                </div>
                <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                        Hủy
                    </button>
                    <button type="submit" disabled={isSubmitting || pin.length < 4 || (mode === 'setup' && confirmPin.length < 4)} className="px-4 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed">
                        {mode === 'setup' ? 'Lưu & Ẩn' : 'Mở khóa'}
                    </button>
                </div>
            </form>
        </div>
    )
}