import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/store/hooks'
import QrScanner from './QrScanner'
import { isQrExpired } from '@/utils/messageUtil'
import { joinRoom, getRoomChatMes } from '@/store/slices/chatSlice'
import useOpenConversation from '@/hooks/useOpenConversation'
import useShortcuts from '@/hooks/useShortcuts'

interface JoinRoomModalProps {
    isOpen: boolean
    onClose: () => void
    onJoinRoom?: (roomName: string) => void
}
const getRoomNameFromInput = (value: string) => {
    const text = value.trim()
    const index = text.indexOf('/join/')
    if (index === -1) return text
    const encodedName = text.slice(index + '/join/'.length).split(/[?#/]/)[0]
    try {
        return decodeURIComponent(encodedName).trim()
    } catch {
        return ''
    }
}
export default function JoinRoomModal({
    isOpen,
    onClose,
    onJoinRoom,
}: JoinRoomModalProps) {
    const dispatch = useAppDispatch()
    const [roomName, setRoomName] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isScanning, setIsScanning] = useState(false)
    const navigate = useNavigate()
    const openConversation = useOpenConversation()

    const handleClose = () => {
        setRoomName('')
        setError('')
        setIsScanning(false)
        onClose()
    }
    useShortcuts({ onEscape: isOpen && !isLoading ? handleClose : undefined })
    if (!isOpen) return null
    const handleScan = (text: string) => {
        const name = text.includes('/join/') ? getRoomNameFromInput(text) : ''
        if (!name) {
            setIsScanning(false)
            setError('Mã QR này không phải link mời vào nhóm')
            return
        }
        if (isQrExpired(text)) {
            setIsScanning(false)
            setError('Mã QR đã hết hạn')
            return
        }
        handleClose()
        navigate(`/join/${encodeURIComponent(name)}`)
    }
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const isInviteLink = roomName.includes('/join/')
        const trimmedName = getRoomNameFromInput(roomName)
        if (!trimmedName) {
            setError(isInviteLink ? 'Link mời không hợp lệ' : 'Room not found')
            return
        }
        const canProceed = openConversation({ name: trimmedName, type: 1, action: 'joinRoom' })
        if (!canProceed) {
            handleClose()
            return
        }
        setError('')
        setIsLoading(true)
        try {
            const result = await dispatch(joinRoom(trimmedName)).unwrap()
            dispatch(getRoomChatMes({ name: result.name || trimmedName, page: 1 }))
            onJoinRoom?.(trimmedName)
            handleClose()
        } catch (err) {
            setError(typeof err === 'string' ? err : 'Room not found')
        } finally {
            setIsLoading(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={handleClose}>
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6 border border-slate-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{isScanning ? 'Quét mã QR' : 'Tham gia phòng chat'}</h3>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isLoading}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                        title="Đóng"
                        aria-label="Đóng">
                        <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
                    </button>
                </div>
                {isScanning ? <QrScanner onResult={handleScan} onCancel={() => setIsScanning(false)} /> : (
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                            Tên phòng hoặc link mời
                        </label>
                        <input
                            type="text"
                            value={roomName}
                            onChange={(e) => { setRoomName(e.target.value)
                                 if (error) setError('')
                            }}
                            placeholder="Nhập tên phòng hoặc dán link mời..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                            autoFocus disabled={isLoading}/>
                            {error && (
                            <p className="mt-1.5 text-xs text-red-500 font-medium">
                                {error}
                            </p>
                        )}
                    </div>
                    <button type="button" onClick={() => { setError(''); setIsScanning(true) }} disabled={isLoading} className="w-full mb-4 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl border-0 cursor-pointer disabled:opacity-50">
                        <i className="fa-solid fa-qrcode" aria-hidden="true" />
                        Quét mã QR
                    </button>
                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isLoading}
                            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer disabled:opacity-50">
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer shadow-sm disabled:opacity-70">
                            {isLoading ? 'Đang tham gia...' : 'Tham gia'}
                        </button>
                    </div>
                </form>)}
            </div>
        </div>
    )
}

