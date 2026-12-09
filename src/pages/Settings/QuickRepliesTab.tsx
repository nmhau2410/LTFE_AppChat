import { useState, type FormEvent } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addQuickReply, removeQuickReply, updateQuickReply } from '@/store/slices/uiSlice'
import { QUICK_REPLY_MAX_LENGTH, type QuickReply } from '@/constants/chatConstants'

const validateQuickReply = (text: string, quickReplies: QuickReply[], editingId?: string) => {
    if (!text) return 'Vui lòng nhập nội dung câu mẫu'
    if (text.length > QUICK_REPLY_MAX_LENGTH) return `Câu mẫu tối đa ${QUICK_REPLY_MAX_LENGTH} ký tự`
    const isDuplicate = quickReplies.some((item) => item.id !== editingId && item.text.toLowerCase() === text.toLowerCase())
    return isDuplicate ? 'Câu mẫu này đã có' : null
}

export default function QuickRepliesTab() {
    const dispatch = useAppDispatch()
    const quickReplies = useAppSelector((state) => state.ui.quickReplies)
    const [newText, setNewText] = useState('')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingText, setEditingText] = useState('')

    const handleAdd = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const text = newText.trim()
        const error = validateQuickReply(text, quickReplies)
        if (error) {
            toast.error(error)
            return
        }
        dispatch(addQuickReply(text))
        setNewText('')
        toast.success('Đã thêm câu mẫu')
    }

    const startEditing = (quickReply: QuickReply) => {
        setEditingId(quickReply.id)
        setEditingText(quickReply.text)
    }

    const handleSaveEdit = (id: string) => {
        const text = editingText.trim()
        const error = validateQuickReply(text, quickReplies, id)
        if (error) {
            toast.error(error)
            return
        }
        dispatch(updateQuickReply({ id, text }))
        setEditingId(null)
        toast.success('Đã cập nhật câu mẫu')
    }

    const handleRemove = (quickReply: QuickReply) => {
        if (!window.confirm(`Xóa câu mẫu "${quickReply.text}"?`)) return
        dispatch(removeQuickReply(quickReply.id))
        if (editingId === quickReply.id) setEditingId(null)
    }

    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border [transition:background-color_0.2s,_border-color_0.2s]">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Câu trả lời nhanh</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Gõ / ở đầu ô nhập tin nhắn để chèn nhanh các câu mẫu dưới đây.</p>
            </div>

            <form onSubmit={handleAdd} className="flex gap-2 mb-6">
                <input type="text" value={newText} onChange={(e) => setNewText(e.target.value)} maxLength={QUICK_REPLY_MAX_LENGTH} placeholder="Nhập câu mẫu mới" className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-300" />
                <button type="submit" className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl border-0 bg-blue-600 text-sm font-medium text-white cursor-pointer hover:bg-blue-700">
                    <i className="fa-solid fa-plus" aria-hidden="true" />
                    Thêm
                </button>
            </form>

            {quickReplies.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Bạn chưa có câu mẫu nào</p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {quickReplies.map((quickReply) => (
                        <li key={quickReply.id} className="flex items-start gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
                            {editingId === quickReply.id ? (
                                <div className="flex-1 flex flex-col gap-2">
                                    <textarea value={editingText} onChange={(e) => setEditingText(e.target.value)} maxLength={QUICK_REPLY_MAX_LENGTH} rows={2} autoFocus aria-label="Nội dung câu mẫu" className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent outline-none text-sm text-slate-800 dark:text-slate-100 resize-y focus:border-blue-300" />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" onClick={() => setEditingId(null)} className="px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg border-0 cursor-pointer">Hủy</button>
                                        <button type="button" onClick={() => handleSaveEdit(quickReply.id)} className="px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg border-0 cursor-pointer">Lưu</button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <p className="flex-1 min-w-0 m-0 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">{quickReply.text}</p>
                                    <div className="flex shrink-0 gap-1">
                                        <button type="button" onClick={() => startEditing(quickReply)} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100" title="Sửa" aria-label="Sửa câu mẫu">
                                            <i className="fa-solid fa-pen text-xs" aria-hidden="true" />
                                        </button>
                                        <button type="button" onClick={() => handleRemove(quickReply)} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600" title="Xóa" aria-label="Xóa câu mẫu">
                                            <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                                        </button>
                                    </div>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
