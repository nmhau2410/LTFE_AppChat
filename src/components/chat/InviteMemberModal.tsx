import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { createRoom, sendChat } from '@/store/slices/chatSlice'
import { getConversationPinKey, normalizeBlockedName } from '@/store/slices/uiSlice'
import { createGroupInvitePayload } from '@/utils/messageUtil'
import useShortcuts from '@/hooks/useShortcuts'

interface InviteMemberModalProps {
    isOpen: boolean
    groupName?: string
    memberNames?: string[]
    partner?: string
    onClose: () => void
}

export default function InviteMemberModal({ isOpen, ...props }: InviteMemberModalProps) {
    if (!isOpen) return null
    return <InviteDialog {...props} />
}

function InviteDialog({ groupName, memberNames = [], partner, onClose }: Omit<InviteMemberModalProps, 'isOpen'>) {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const isCreate = !groupName
    const [roomName, setRoomName] = useState('')
    const [error, setError] = useState('')
    const [keyword, setKeyword] = useState('')
    const [selected, setSelected] = useState<string[]>(partner ? [partner] : [])
    const [isSending, setIsSending] = useState(false)
    useShortcuts({ onEscape: isSending ? undefined : onClose })

    const people = useMemo(() => {
        const skip = new Set([...memberNames, currentUser ?? ''].map((name) => name.trim().toLowerCase()))
        const list = conversations.filter((item) => item.type === 0 && item.name.trim() && !skip.has(item.name.trim().toLowerCase()) && !blockedUsers.includes(normalizeBlockedName(item.name)) && !secretChats.includes(getConversationPinKey(item.name, item.type))).map((item) => item.name.trim())
        return partner && !list.some((name) => name.toLowerCase() === partner.toLowerCase()) ? [partner, ...list] : list
    }, [conversations, memberNames, currentUser, blockedUsers, partner, secretChats])
    const word = keyword.trim().toLowerCase()
    const shown = word ? people.filter((name) => name.toLowerCase().includes(word)) : people

    const toggle = (name: string) => setSelected((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]))

    const handleSend = async () => {
        let room = groupName ?? ''
        if (isCreate) {
            room = roomName.trim()
            if (!room) {
                setError('Vui lòng nhập tên nhóm')
                return
            }
        }
        if (!isCreate && selected.length === 0) return
        setIsSending(true)
        if (isCreate) {
            try {
                room = (await dispatch(createRoom(room)).unwrap()).name
            } catch (err) {
                setIsSending(false)
                setError(typeof err === 'string' && !err.includes('Room Exist') ? err : 'Tên nhóm đã tồn tại, hãy chọn tên khác')
                return
            }
        }
        const text = createGroupInvitePayload(currentUser || 'Người dùng', room)
        const results = await Promise.allSettled(selected.map((name) => dispatch(sendChat({ text, target: { name, type: 0 } })).unwrap()))
        setIsSending(false)
        const failed = results.filter((r) => r.status === 'rejected').length
        if (failed > 0) toast.error(`Không gửi được lời mời đến ${failed}/${selected.length} người`)
        else if (isCreate) toast.success(selected.length > 0 ? `Đã tạo nhóm và gửi lời mời đến ${selected.length} người` : 'Đã tạo nhóm')
        else toast.success(`Đã gửi lời mời đến ${selected.length} người`)
        onClose()
    }

    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={isSending ? undefined : onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="invite-modal-title" className="w-full max-w-md max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h3 id="invite-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">{isCreate ? 'Tạo nhóm mới' : `Mời vào nhóm ${groupName}`}</h3>
                    <button type="button" onClick={onClose} disabled={isSending} className="w-8 h-8 shrink-0 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                {isCreate && (
                    <div className="px-5 pb-3">
                        <label htmlFor="invite-room-name" className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Tên nhóm</label>
                        <input id="invite-room-name" type="text" value={roomName} maxLength={50} onChange={(e) => { setRoomName(e.target.value); setError('') }} placeholder="Nhập tên nhóm..." disabled={isSending} autoFocus className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20" />
                        {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
                        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Người được chọn sẽ nhận lời mời và bấm "Tham gia" để vào nhóm</p>
                    </div>
                )}
                <div className="px-5 pb-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-sm" aria-hidden="true" />
                        <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm người đã nhắn tin" autoFocus={!isCreate} className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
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
                        <button type="button" onClick={() => void handleSend()} disabled={isSending || (isCreate ? !roomName.trim() : selected.length === 0)} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">{isSending ? (isCreate ? 'Đang tạo...' : 'Đang gửi...') : (isCreate ? 'Tạo nhóm' : 'Gửi lời mời')}</button>
                    </div>
                </div>
            </div>
        </div>)
}
