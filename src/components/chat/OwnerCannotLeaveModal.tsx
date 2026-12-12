import useShortcuts from '@/hooks/useShortcuts'

interface OwnerCannotLeaveModalProps {
    isOpen: boolean
    roomName: string
    onClose: () => void
}

export default function OwnerCannotLeaveModal({ isOpen, roomName, onClose }: OwnerCannotLeaveModalProps) {
    useShortcuts({ onEscape: isOpen ? onClose : undefined })
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6 text-center">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Không thể rời nhóm</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Chủ phòng không thể rời nhóm "{roomName}".</p>
                <button type="button" onClick={onClose} className="mt-5 px-6 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">
                    Đã hiểu
                </button>
            </div>
        </div>
    )
}
