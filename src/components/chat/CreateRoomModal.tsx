import { useState, useRef } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { createRoom, setGroupAvatar, sendChat } from '@/store/slices/chatSlice'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
import toast from 'react-hot-toast'
import useShortcuts from '@/hooks/useShortcuts'

interface CreateRoomModalProps {
    isOpen: boolean
    onClose: () => void
    onCreateRoom?: (roomName: string) => void
}
export default function CreateRoomModal({
    isOpen,
    onClose,
    onCreateRoom,
}: CreateRoomModalProps) {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const [roomName, setRoomName] = useState('')
    const [avatarFile, setAvatarFile] = useState<File | null>(null)
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const handleClose = () => {
        setRoomName('')
        setAvatarFile(null)
        setAvatarPreview(null)
        setError('')
        onClose()
    }
    useShortcuts({ onEscape: isOpen && !isLoading ? handleClose : undefined })
    if (!isOpen) return null
    const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn file hình ảnh')
            return
        }
        setAvatarFile(file)
        const previewUrl = URL.createObjectURL(file)
        setAvatarPreview(previewUrl)
    }
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const trimmedName = roomName.trim()
        if (!trimmedName) {
            setError('Vui lòng nhập tên nhóm')
            return}
        setError('')
        setIsLoading(true)
        try {
            await dispatch(createRoom(trimmedName)).unwrap()
            if (avatarFile) {
                try {
                    const url = await uploadImageToCloudinary(avatarFile, { maxWidth: 800, maxHeight: 800, quality: 0.85 })
                    dispatch(setGroupAvatar({ groupName: trimmedName, avatarUrl: url }))
                    try {
                        const payload = JSON.stringify({
                            text: `${currentUser?.trim() || 'Người dùng'} đã cập nhật ảnh nhóm`,
                            avatarUrl: url,
                            systemAction: 'update_group_avatar',
                        })
                        dispatch(sendChat({ text: payload, target: { name: trimmedName, type: 1 } }))
                    } catch {}
                } catch {
                    toast.error('Không thể cập nhật ảnh đại diện nhóm')
                }
            }
            onCreateRoom?.(trimmedName)
            handleClose()
        } catch (err) {
            setError(
                typeof err === 'string' ? err : 'Room Exist or Error')
        } finally {
            setIsLoading(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={handleClose}>
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6 border border-slate-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Tạo nhóm chat mới</h3>
                    <button type="button" onClick={handleClose}
                            disabled={isLoading}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Đóng" aria-label="Đóng">
                        <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="flex flex-col items-center mb-5">
                        <input type="file" ref={fileInputRef} onChange={handleAvatarSelect} accept="image/*" className="hidden"/>
                        <div onClick={() => fileInputRef.current?.click()} className="relative w-20 h-20 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center cursor-pointer overflow-hidden transition group" title="Chọn ảnh đại diện cho nhóm">
                            {avatarPreview ? (<img src={avatarPreview} alt="Xem trước ảnh nhóm" className="w-full h-full object-cover" />) : (
                                <>
                                    <i className="fa-solid fa-camera text-slate-400 group-hover:text-blue-500 text-xl mb-1 transition" />
                                    <span className="text-[10px] text-slate-400 group-hover:text-blue-500 font-medium">Ảnh nhóm</span>
                                </>
                            )}
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition font-medium">Đổi ảnh</div>
                        </div>
                        {avatarPreview && (<button type="button" onClick={(e) => {
                                    e.stopPropagation()
                                    setAvatarFile(null)
                                    setAvatarPreview(null)
                                    if (fileInputRef.current) fileInputRef.current.value = ''
                                }} className="mt-1.5 text-xs text-red-500 hover:underline bg-transparent border-0 cursor-pointer font-medium">Xóa ảnh</button>)}
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Tên nhóm
                        </label>
                        <input type="text" value={roomName}
                            onChange={(e) =>{ setRoomName(e.target.value)
                            if (error) setError('')
                        }}
                            placeholder="Nhập tên nhóm..." maxLength={50}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20" autoFocus />
                        <div className="mt-1.5 flex items-start gap-2">
                            {error && <p className="flex-1 m-0 text-xs text-red-500 font-medium">{error}</p>}
                            <span className="ml-auto text-xs text-slate-400">{roomName.length}/50</span>
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button type="button" onClick={handleClose} disabled={isLoading}
                            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer disabled:opacity-50">
                            Hủy bỏ </button>
                        <button type="submit" disabled={isLoading}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer shadow-sm  disabled:opacity-70">
                            {isLoading ? 'Đang tạo...' : 'Tạo nhóm'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}