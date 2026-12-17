import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { hashSecretPin, hideSecretChat, requestSecretPinReset, setSecretPinHash } from '@/store/slices/uiSlice'
import { logoutUser } from '@/store/slices/userSlice'
import useShortcuts from '@/hooks/useShortcuts'
interface SecretPinModalProps {
    isOpen: boolean
    mode: 'setup' | 'verify' | 'change'
    conversationKey?: string
    targetName?: string
    onVerified: () => void
    onClose: () => void
}
interface PinBoxesProps { id: string; value: string; autoFocus?: boolean; nextId?: string; onChange: (value: string) => void }
function PinBoxes({ id, value, autoFocus, nextId, onChange }: PinBoxesProps) {
    const refs = useRef<Array<HTMLInputElement | null>>([])
    const valueRef = useRef(value)
    valueRef.current = value
    const focusAt = (i: number) => {
        const idx = Math.max(0, Math.min(3, i))
        requestAnimationFrame(() => refs.current[idx]?.focus())
    }
    const update = (next: string, focusIndex: number) => {
        valueRef.current = next
        onChange(next)
        if (next.length === 4 && nextId) {
            requestAnimationFrame(() => document.getElementById(`${nextId}-0`)?.focus())
        } else {
            focusAt(focusIndex)
        }
    }
    return (
        <div className="flex justify-center gap-3">
            {[0, 1, 2, 3].map((i) => (
                <input key={i} id={`${id}-${i}`} ref={(el) => { refs.current[i] = el }} type="password" inputMode="numeric" autoComplete="off" autoFocus={autoFocus && i === 0} value={value[i] ?? ''} aria-label={`Số thứ ${i + 1}`} onFocus={(e) => {
                        if (i > valueRef.current.length) {
                            focusAt(valueRef.current.length)
                        } else {
                            e.currentTarget.select()
                        }
                    }}
                    onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '')
                        if (!digits) return
                        const d = digits.slice(-1)
                        const pos = Math.min(i, valueRef.current.length)
                        const next = (valueRef.current.slice(0, pos) + d + valueRef.current.slice(pos + 1)).slice(0, 4)
                        update(next, Math.min(3, pos + 1))
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft') {
                            e.preventDefault()
                            focusAt(i - 1)
                            return
                        }
                        if (e.key === 'ArrowRight') {
                            e.preventDefault()
                            focusAt(Math.min(i + 1, valueRef.current.length))
                            return
                        }
                        if (e.key !== 'Backspace') return
                        e.preventDefault()
                        const cur = valueRef.current
                        const at = cur[i] ? i : i - 1
                        if (at < 0) return
                        const next = cur.slice(0, at) + cur.slice(at + 1)
                        valueRef.current = next
                        onChange(next)
                        focusAt(at)
                    }}
                    onPaste={(e) => {
                        e.preventDefault()
                        const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
                        if (p) update(p, Math.min(3, p.length))
                    }} className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-xl font-bold text-slate-900 dark:text-slate-100 outline-none caret-transparent focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"/>
            ))}
        </div>
    )
}
export default function SecretPinModal({
    isOpen,
    mode,
    conversationKey,
    targetName,
    onVerified,
    onClose,
}: SecretPinModalProps) {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const [activeMode, setActiveMode] = useState<'setup' | 'verify' | 'change'>(mode)
    const [showForgotConfirm, setShowForgotConfirm] = useState(false)
    const [currentPin, setCurrentPin] = useState('')
    const [pin, setPin] = useState('')
    const [confirmPin, setConfirmPin] = useState('')
    const [error, setError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    useEffect(() => {
        if (!isOpen) return
        setActiveMode(mode)
        setShowForgotConfirm(false)
        setCurrentPin('')
        setPin('')
        setConfirmPin('')
        setError('')
        setIsSubmitting(false)
    }, [isOpen, mode, conversationKey])
    useShortcuts({ onEscape: isOpen ? onClose : undefined })
    if (!isOpen) return null
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (isSubmitting) return
        if (activeMode === 'change') {
            if (!secretPinHash) {
                setError('Chưa thiết lập mã PIN')
                return
            }
            if (!/^\d{4}$/.test(currentPin)) {
                setError('Mã PIN hiện tại phải gồm đúng 4 chữ số')
                return
            }
            if (!/^\d{4}$/.test(pin)) {
                setError('Mã PIN mới phải gồm đúng 4 chữ số')
                return
            }
            if (pin !== confirmPin) {
                setError('Mã PIN mới xác nhận không khớp')
                return
            }
            if (pin === currentPin) {
                setError('Mã PIN mới phải khác mã PIN hiện tại')
                return
            }
            setIsSubmitting(true)
            try {
                const currentHashed = await hashSecretPin(currentPin)
                if (currentHashed !== secretPinHash) {
                    setError('Mã PIN hiện tại không đúng')
                    setCurrentPin('')
                    return
                }
                const newHashed = await hashSecretPin(pin)
                dispatch(setSecretPinHash(newHashed))
                if (mode === 'change') {
                    onVerified()
                } else {
                    toast.success('Đã đổi mã PIN thành công')
                    setActiveMode('verify')
                    setCurrentPin('')
                    setPin('')
                    setConfirmPin('')
                    setError('')
                }
            } catch {
                setError('Không thể đổi mã PIN')
            } finally {
                setIsSubmitting(false)
            }
            return
        }
        if (!/^\d{4}$/.test(pin)) {
            setError('Mã PIN phải gồm đúng 4 chữ số')
            return
        }
        if (activeMode === 'setup') {
            if (!conversationKey) return
            if (pin !== confirmPin) {
                setError('Mã PIN xác nhận không khớp')
                return
            }
            setIsSubmitting(true)
            try {
                const hashed = await hashSecretPin(pin)
                dispatch(hideSecretChat({ conversationKey, pinHash: hashed }))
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
    const handleConfirmForgotPin = () => {
        if (currentUser) {
            requestSecretPinReset(currentUser, conversationKey)
        }
        setShowForgotConfirm(false)
        onClose()
        void dispatch(logoutUser())
    }
    if (showForgotConfirm) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="forgot-pin-title" onClick={() => setShowForgotConfirm(false)}>
                <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                            <i className="fa-solid fa-triangle-exclamation text-amber-500 text-sm" aria-hidden="true" />
                            <h3 id="forgot-pin-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                                Quên mã PIN
                            </h3>
                        </div>
                        <button type="button" onClick={() => setShowForgotConfirm(false)} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                            <i className="fa-solid fa-xmark" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="p-4 flex flex-col gap-2">
                        <p className="m-0 text-sm font-semibold text-slate-800 dark:text-slate-100">
                            Bạn sẽ phải đăng nhập lại
                        </p>
                        <p className="m-0 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Sau khi đăng nhập lại đúng tài khoản này, mã PIN cũ sẽ được xóa và các cuộc trò chuyện đã ẩn sẽ được mở lại.
                        </p>
                    </div>
                    <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                        <button type="button" onClick={() => setShowForgotConfirm(false)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                            Hủy
                        </button>
                        <button type="button" onClick={handleConfirmForgotPin} className="px-4 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition">
                            Đồng ý
                        </button>
                    </div>
                </div>
            </div>
        )
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="secret-pin-title" onClick={onClose}>
            <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-lock text-blue-600 dark:text-blue-400 text-sm" aria-hidden="true" />
                        <h3 id="secret-pin-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                            {activeMode === 'setup' ? 'Đặt mã PIN ẩn trò chuyện' : activeMode === 'change' ? 'Đổi mã PIN ẩn trò chuyện' : 'Nhập mã PIN'}
                        </h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="p-4 flex flex-col gap-3">
                    <p className="m-0 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {activeMode === 'setup' ? 'Tạo mã PIN cho cuộc trò chuyện này' : activeMode === 'change' ? 'Nhập mã PIN hiện tại và mã PIN 4 số mới.' : targetName ? `Nhập mã PIN 4 số để mở cuộc trò chuyện "${targetName}".` : 'Nhập mã PIN 4 số để mở cuộc trò chuyện đã ẩn.'}
                    </p>
                    {activeMode === 'change' && (
                        <div className="flex flex-col gap-2">
                            <label htmlFor="secret-pin-current-0" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                Mã PIN hiện tại
                            </label>
                            <PinBoxes id="secret-pin-current" value={currentPin} autoFocus nextId="secret-pin-input" onChange={(v) => { setCurrentPin(v); setError('') }} />
                        </div>
                    )}
                    <div className="flex flex-col gap-2">
                        <label htmlFor="secret-pin-input-0" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {activeMode === 'change' ? 'Mã PIN mới (4 số)' : 'Mã PIN (4 số)'}
                        </label>
                        <PinBoxes id="secret-pin-input" value={pin} autoFocus={activeMode !== 'change'} nextId={activeMode !== 'verify' ? 'secret-pin-confirm' : undefined} onChange={(v) => { setPin(v); setError('') }} />
                    </div>
                    {(activeMode === 'setup' || activeMode === 'change') && (
                        <div className="flex flex-col gap-2">
                            <label htmlFor="secret-pin-confirm-0" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {activeMode === 'change' ? 'Nhập lại mã PIN mới' : 'Nhập lại mã PIN'}
                            </label>
                            <PinBoxes id="secret-pin-confirm" value={confirmPin} onChange={(v) => { setConfirmPin(v); setError('') }} />
                        </div>
                    )}
                    {error && (
                        <div className="text-xs text-red-600 dark:text-red-400 font-medium" role="alert">
                            {error}
                        </div>
                    )}
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <div className="flex items-center gap-2">
                        {activeMode === 'verify' && secretPinHash && (
                            <button type="button" onClick={() => {
                                    setActiveMode('change')
                                    setCurrentPin('')
                                    setPin('')
                                    setConfirmPin('')
                                    setError('')
                                }} className="px-2 py-1 rounded-lg border-0 bg-transparent text-blue-600 dark:text-blue-400 hover:underline text-xs font-medium cursor-pointer">
                                Đổi mã PIN
                            </button>
                        )}
                        {(activeMode === 'verify' || activeMode === 'change') && secretPinHash && (
                            <button type="button" onClick={() => setShowForgotConfirm(true)} className="px-2 py-1 rounded-lg border-0 bg-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline text-xs font-medium cursor-pointer">
                                Quên mã PIN?
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                    <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                        Hủy
                    </button>
                    <button type="submit" disabled={isSubmitting || pin.length < 4 || ((activeMode === 'setup' || activeMode === 'change') && confirmPin.length < 4) || (activeMode === 'change' && currentPin.length < 4)} className="px-4 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed">
                        {activeMode === 'setup' ? 'Lưu & Ẩn' : activeMode === 'change' ? 'Đổi mã PIN' : 'Mở khóa'}
                    </button>
                    </div>
                </div>
            </form>
        </div>
    )
}