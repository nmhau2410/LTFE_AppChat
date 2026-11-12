import { useState } from 'react'
import { useAppDispatch } from '@/store/hooks'
import { createRoom } from '@/store/slices/chatSlice'

interface CreateRoomModalProps {
    isOpen: boolean
    onClose: () => void
    onCreateRoom?: (roomName: string) => void}
const FORBIDDEN_CHARS_REGEX = /[@#$%^&*+=[\]{}|\\/<>~`!?;:'"]/
export default function CreateRoomModal({isOpen, onClose, onCreateRoom,}: CreateRoomModalProps) {
    const dispatch = useAppDispatch()
    const [roomName, setRoomName] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    if (!isOpen) return null
    const handleClose = () => {
        setRoomName('')
        setError('')
        onClose()
    }
    const handleSubmit =async (e: React.FormEvent) => {
        e.preventDefault()
        if (isLoading) return
        const trimmedName = roomName.trim()
        if (!trimmedName) {
            setError('Tên phòng chat không được để trống')
            return
        }
        if (FORBIDDEN_CHARS_REGEX.test(trimmedName)) {
            setError('Tên phòng chat không được chứa ký tự đặc biệt cấm')
            return
        }
        setError('')
        try {
        setIsLoading(true)
        await dispatch(createRoom(trimmedName)).unwrap()
        onCreateRoom?.(trimmedName)
        handleClose()
        } catch (err) {
            setError(typeof err === 'string' ? err : 'Tên phòng này đã tồn tại hoặc không hợp lệ')
        } finally {
            setIsLoading(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
             onClick={handleClose}>
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 border border-slate-200"
                 onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                    <h3 className="text-lg font-bold text-slate-900">Tạo phòng chat mới</h3>
                    <button type="button" onClick={handleClose}
                            className="text-slate-400 hover:text-slate-600 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition hover:bg-slate-100">
                        <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Tên phòng chat </label>
                        <input type="text" value={roomName}
                               onChange={(e) => { setRoomName(e.target.value); if (error) setError('') }}
                               placeholder="Nhập tên phòng chat..."
                               className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                               autoFocus />
                        {error && (
                            <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>
                        )}
                    </div>
                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button type="button" onClick={handleClose}
                                className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer">
                            Hủy bỏ </button>
                        <button type="submit" disabled={isLoading}
                                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer shadow-sm disabled:opacity-50">
                            {isLoading ? 'Đang tạo...' : ' Tạo phòng '}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}