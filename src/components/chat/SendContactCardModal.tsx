import { useMemo, useState } from 'react'
import { useAppSelector } from '@/store/hooks'
import { getConversationPinKey, getDisplayName, normalizeBlockedName } from '@/store/slices/uiSlice'
import useShortcuts from '@/hooks/useShortcuts'

interface SendContactCardModalProps { isOpen: boolean; partner?: string; onClose: () => void; onSend: (user: string) => void }

export default function SendContactCardModal({ isOpen, ...props }: SendContactCardModalProps) {
    if (!isOpen) return null
    return <ContactPicker {...props} />
}

function ContactPicker({ partner, onClose, onSend }: Omit<SendContactCardModalProps, 'isOpen'>) {
    useShortcuts({ onEscape: onClose })
    const conversations = useAppSelector((state) => state.chat.conversations)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const [keyword, setKeyword] = useState('')
    const [selected, setSelected] = useState('')

    const people = useMemo(() => {
        const skip = new Set([currentUser ?? '', partner ?? ''].map((name) => name.trim().toLowerCase()))
        return conversations.filter((item) => item.type === 0 && item.name.trim() && !skip.has(item.name.trim().toLowerCase()) && !blockedUsers.includes(normalizeBlockedName(item.name)) && !secretChats.includes(getConversationPinKey(item.name, item.type))).map((item) => item.name.trim())
    }, [conversations, currentUser, partner, blockedUsers, secretChats])
    const word = keyword.trim().toLowerCase()
    const shown = word ? people.filter((name) => name.toLowerCase().includes(word) || getDisplayName(nicknames, name).toLowerCase().includes(word)) : people

    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="contact-card-modal-title" className="w-full max-w-md max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h3 id="contact-card-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">Gửi danh thiếp</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="px-5 pb-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-sm" aria-hidden="true" />
                        <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm người cần giới thiệu" autoFocus className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto px-3">
                    {shown.length === 0 ? <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{people.length === 0 ? 'Chưa có ai để giới thiệu' : 'Không tìm thấy người nào'}</p> : shown.map((name) => (
                        <label key={name} className="flex items-center gap-3 px-2 py-2 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                            <input type="radio" name="contact-card-user" checked={selected === name} onChange={() => setSelected(name)} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                            <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm shrink-0">{getDisplayName(nicknames, name).charAt(0).toUpperCase()}</span>
                            <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{getDisplayName(nicknames, name)}</span>
                        </label>
                    ))}
                </div>
                <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Hủy bỏ</button>
                    <button type="button" onClick={() => selected && onSend(selected)} disabled={!selected} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">Gửi</button>
                </div>
            </div>
        </div>)
}
