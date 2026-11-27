interface OwnerCannotLeaveModalProps {
    isOpen: boolean
    roomName: string
    onClose: () => void
}

export default function OwnerCannotLeaveModal({ isOpen, roomName, onClose }: OwnerCannotLeaveModalProps) {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 border border-slate-200 text-center" role="alertdialog" aria-modal="true" aria-labelledby="owner-leave-title" onClick={(e) => e.stopPropagation()}>
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-lg">
                    <i className="fa-solid fa-crown" aria-hidden="true" />
                </div>
                <h3 id="owner-leave-title" className="text-lg font-bold text-slate-900">Không thể rời nhóm</h3>
                <p className="mt-2 text-sm text-slate-500 break-words">
                    Chủ phòng không thể tự rời phòng <span className="font-semibold text-slate-700">"{roomName}"</span>. Nếu bạn không phải chủ phòng, có thể bạn không còn là thành viên của nhóm này.
                </p>
                <button type="button" onClick={onClose} className="mt-5 px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 transition cursor-pointer shadow-sm">
                    Đã hiểu
                </button>
            </div>
        </div>
    )
}
