import useShortcuts from '@/hooks/useShortcuts'

interface DeleteConversationModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
}
export default function DeleteConversationModal({ isOpen, onClose, onConfirm }: DeleteConversationModalProps) {
    useShortcuts({ onEscape: isOpen ? onClose : undefined })
    if (!isOpen) return null
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6 text-center">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Xóa cuộc trò chuyện?</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Chỉ xóa trên thiết bị này. Cuộc trò chuyện sẽ biến khỏi danh sách và các tin nhắn hiện có không hiển thị nữa. Người khác vẫn thấy đầy đủ. Khi có tin nhắn mới, cuộc trò chuyện sẽ xuất hiện lại.</p>
                <div className="flex justify-center gap-2 mt-5">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Hủy bỏ</button>
                    <button type="button" onClick={onConfirm} className="px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-xl border-0 cursor-pointer">Xóa trò chuyện</button>
                </div>
            </div>
        </div>)
}
