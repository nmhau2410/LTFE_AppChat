import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { sendChat } from '@/store/slices/chatSlice'
import { normalizeBlockedName } from '@/store/slices/uiSlice'
import { createGroupInvitePayload } from '@/utils/messageUtil'

interface InviteMemberModalProps {
    isOpen: boolean
    groupName: string
    memberNames: string[]
    onClose: () => void
}

export default function InviteMemberModal({ isOpen, groupName, memberNames, onClose }: InviteMemberModalProps) {
    if (!isOpen) return null
    return <InviteDialog groupName={groupName} memberNames={memberNames} onClose={onClose} />
}

function InviteDialog({ groupName, memberNames, onClose }: Omit<InviteMemberModalProps, 'isOpen'>) {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const [keyword, setKeyword] = useState('')
    const [selected, setSelected] = useState<string[]>([])
    const [isSending, setIsSending] = useState(false)

    const people = useMemo(() => {
        const skip = new Set([...memberNames, currentUser ?? ''].map((name) => name.trim().toLowerCase()))
        return conversations.filter((item) => item.type === 0 && item.name.trim() && !skip.has(item.name.trim().toLowerCase()) && !blockedUsers.includes(normalizeBlockedName(item.name))).map((item) => item.name.trim())
    }, [conversations, memberNames, currentUser, blockedUsers])
    const word = keyword.trim().toLowerCase()
    const shown = word ? people.filter((name) => name.toLowerCase().includes(word)) : people

    const toggle = (name: string) => setSelected((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]))

    const handleSend = async () => {
        if (selected.length === 0) return
        setIsSending(true)
        const text = createGroupInvitePayload(currentUser || 'Người dùng', groupName)
        const results = await Promise.allSettled(selected.map((name) => dispatch(sendChat({ text, target: { name, type: 0 } })).unwrap()))
        setIsSending(false)
        const failed = results.filter((r) => r.status === 'rejected').length
        if (failed === 0) toast.success(`Đã gửi lời mời đến ${selected.length} người`)
        else toast.error(`Không gửi được lời mời đến ${failed}/${selected.length} người`)
        onClose()
    }

    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={isSending ? undefined : onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="invite-modal-title" className="w-full max-w-md max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h3 id="invite-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">Mời vào nhóm {groupName}</h3>
                    <button type="button" onClick={onClose} disabled={isSending} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="px-5 pb-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-sm" aria-hidden="true" />
                        <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm người đã nhắn tin" autoFocus className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto px-3">
                    {shown.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{people.length === 0 ? 'Không còn ai để mời' : 'Không tìm thấy người nào'}</p>
                    ) : shown.map((name) => (
                        <label key={name} className="flex items-center gap-3 px-2 py-2 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                            <input type="checkbox" checked={selected.includes(name)} onChange={() => toggle(name)} disabled={isSending} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                            <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm shrink-0">{name.charAt(0).toUpperCase()}</span>
                            <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{name}</span>
                        </label>
                    ))}
                </div>
                <div className="flex items-center justify-between gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-sm text-slate-500 dark:text-slate-400">Đã chọn {selected.length}</span>
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} disabled={isSending} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer disabled:cursor-not-allowed">Hủy bỏ</button>
                        <button type="button" onClick={() => void handleSend()} disabled={isSending || selected.length === 0} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">{isSending ? 'Đang gửi...' : 'Gửi lời mời'}</button>
                    </div>
                </div>
            </div>
        </div>)
}
