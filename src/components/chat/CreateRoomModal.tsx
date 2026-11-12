import { useState } from 'react'

interface CreateRoomModalProps {
    isOpen: boolean
    onClose: () => void
    onCreateRoom?: (roomName: string) => void
}

export default function CreateRoomModal({ isOpen, onClose, onCreateRoom }: CreateRoomModalProps) {
    const [roomName, setRoomName] = useState('')
    const [error, setError] = useState('')

    if (!isOpen) return null

    const handleCreate = (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        const trimmed = roomName.trim()

        // 1. Kiểm tra để trống
        if (!trimmed) {
            setError('Tên phòng chat không được để trống')
            return
        }

        // 2. Kiểm tra ký tự đặc biệt (chỉ cho phép chữ, số, dấu cách, gạch dưới, gạch ngang)
        const validPattern = /^[a-zA-Z0-9_\sÀ-ỹ-]+$/
        if (!validPattern.test(trimmed)) {
            setError('Tên phòng không được chứa ký tự đặc biệt')
            return
        }

        // Hợp lệ -> gọi tạo phòng và đóng modal
        setError('')
        onCreateRoom?.(trimmed)
        setRoomName('')
        onClose()
    }

    const handleCancel = () => {
        setRoomName('')
        setError('')
        onClose()
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={handleCancel}
        >
            <div
                className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-lg font-bold text-slate-800">Tạo phòng chat mới</h3>
                    <button
                        type="button"
                        onClick={handleCancel}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                        aria-label="Đóng"
                    >
                        <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
                    </button>
                </div>

                <form onSubmit={handleCreate}>
                    <div className="mt-4">
                        <label htmlFor="roomName" className="block text-xs font-semibold text-slate-700">
                            Tên phòng chat
                        </label>
                        <input
                            id="roomName"
                            type="text"
                            autoFocus
                            value={roomName}
                            onChange={(e) => {
                                setRoomName(e.target.value)
                                if (error) setError('')
                            }}
                            placeholder="Nhập tên phòng chat..."
                            className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none ${
                                error ? 'border-red-500 focus:border-red-500' : 'border-slate-200 focus:border-blue-500'
                            }`}
                        />
                        {error && (
                            <p className="mt-1.5 text-xs text-red-600">
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                            Tạo phòng
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
