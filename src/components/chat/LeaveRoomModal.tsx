interface LeaveRoomModalProps {
    isOpen: boolean
    isLoading?: boolean
    roomName: string
    onClose: () => void
    onConfirm: () => void
}

export default function LeaveRoomModal({ isOpen, isLoading = false, roomName, onClose, onConfirm }: LeaveRoomModalProps) {
    if (!isOpen) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 border border-slate-200 text-center" role="dialog" aria-modal="true" aria-labelledby="leave-room-title" onClick={(e) => e.stopPropagation()}>
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-red-50 text-red-600 flex items-center justify-center text-lg">
                    <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                </div>
                <h3 id="leave-room-title" className="text-lg font-bold text-slate-900">Rời nhóm?</h3>
                <p className="mt-2 text-sm text-slate-500 break-words">
                    Bạn có chắc muốn rời nhóm <span className="font-semibold text-slate-700">"{roomName}"</span> không?
                </p>
                <div className="flex items-center justify-center gap-2.5 mt-5">
                    <button type="button" onClick={onClose} disabled={isLoading} className="disabled:opacity-50 px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl border-0 transition cursor-pointer">
                        Hủy bỏ
                    </button>
                    <button type="button" onClick={onConfirm} disabled={isLoading} className="disabled:opacity-70 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl border-0 transition cursor-pointer shadow-sm">
                        {isLoading ? 'Đang rời...' : 'Rời nhóm'}
                    </button>
                </div>
            </div>
        </div>
    )
}
