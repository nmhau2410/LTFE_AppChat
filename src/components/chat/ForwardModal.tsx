import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getConversationKey, sendChat } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName, normalizeBlockedName } from '@/store/slices/uiSlice'
import { getForwardMessage } from '@/utils/messageUtil'
import type { ConversationItem } from '@/types/chat'
import useShortcuts from '@/hooks/useShortcuts'

interface ForwardModalProps {
    message: string | null
    title?: string
    actionText?: string
    excludeUser?: string
    onClose: () => void
}

export default function ForwardModal({ message, ...props }: ForwardModalProps) {
    if (message === null) return null
    return <ForwardDialog message={message} {...props} />
}

function ForwardDialog({ message, title = 'Chuyển tiếp tin nhắn', actionText = 'chuyển tiếp', excludeUser, onClose }: ForwardModalProps & { message: string }) {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const [keyword, setKeyword] = useState('')
    const [selectedKeys, setSelectedKeys] = useState<string[]>([])
    const [isSending, setIsSending] = useState(false)
    useShortcuts({ onEscape: isSending ? undefined : onClose })

    const isSelfConversation = (item: ConversationItem) => item.type === 0 && item.name.toLowerCase() === currentUser?.toLowerCase()
    const getItemName = (item: ConversationItem) => (isSelfConversation(item) ? 'Cloud của tôi' : item.type === 1 ? item.name.trim() : getDisplayName(nicknames, item.name))

    const forwardableConversations = useMemo(
        () => conversations.filter((item) => item.name.trim() && !(item.type === 0 && (blockedUsers.includes(normalizeBlockedName(item.name)) || (excludeUser && normalizeBlockedName(item.name) === normalizeBlockedName(excludeUser)))) && !secretChats.includes(getConversationPinKey(item.name, item.type))),
        [conversations, blockedUsers, secretChats, excludeUser],
    )
    const normalizedKeyword = keyword.trim().toLowerCase()
    const matchedConversations = normalizedKeyword
        ? forwardableConversations.filter((item) => getItemName(item).toLowerCase().includes(normalizedKeyword) || item.name.toLowerCase().includes(normalizedKeyword))
        : forwardableConversations

    const toggleSelected = (key: string) => {
        setSelectedKeys((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]))
    }

    const handleSend = async () => {
        const targets = forwardableConversations.filter((item) => selectedKeys.includes(getConversationKey(item)))
        if (targets.length === 0) return
        setIsSending(true)
        const text = getForwardMessage(message)
        const results = await Promise.allSettled(
            targets.map((item) => dispatch(sendChat({ text, target: { name: item.name.trim(), type: item.type } })).unwrap()),
        )
        setIsSending(false)
        const failedCount = results.filter((r) => r.status === 'rejected').length
        if (failedCount === 0) {
            toast.success(`Đã ${actionText} đến ${targets.length} cuộc trò chuyện`)
        } else {
            toast.error(`Không thể ${actionText} đến ${failedCount}/${targets.length} cuộc trò chuyện`)
        }
        onClose()
    }

    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={isSending ? undefined : onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="forward-modal-title" className="w-full max-w-md max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h3 id="forward-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
                    <button type="button" onClick={onClose} disabled={isSending} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-not-allowed" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="px-5 pb-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-sm" aria-hidden="true" />
                        <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm cuộc trò chuyện" autoFocus className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto px-3">
                    {matchedConversations.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Không tìm thấy cuộc trò chuyện nào</p>
                    ) : (
                        matchedConversations.map((item) => {
                            const key = getConversationKey(item)
                            const displayName = getItemName(item)
                            const isSelected = selectedKeys.includes(key)
                            const groupAvatar = item.type === 1 ? groupAvatars[item.name] : undefined
                            return (
                                <label key={key} className="flex items-center gap-3 px-2 py-2 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                                    <input type="checkbox" checked={isSelected} onChange={() => toggleSelected(key)} disabled={isSending} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                                    {isSelfConversation(item) ? (
                                        <span className="w-9 h-9 rounded-full flex items-center justify-center bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shrink-0"><i className="fa-solid fa-cloud" aria-hidden="true" /></span>
                                    ) : groupAvatar ? (
                                        <img src={groupAvatar} alt={displayName} className="w-9 h-9 rounded-full object-cover shrink-0" />
                                    ) : (
                                        <span className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm shrink-0">{displayName.charAt(0).toUpperCase()}</span>
                                    )}
                                    <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{displayName}</span>
                                    {item.type === 1 && <i className="fa-solid fa-user-group text-xs text-slate-400" title="Nhóm" aria-hidden="true" />}
                                </label>
                            )
                        })
                    )}
                </div>
                <div className="flex items-center justify-between gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-sm text-slate-500 dark:text-slate-400">Đã chọn {selectedKeys.length}</span>
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} disabled={isSending} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer disabled:cursor-not-allowed">Hủy bỏ</button>
                        <button type="button" onClick={() => void handleSend()} disabled={isSending || selectedKeys.length === 0} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">{isSending ? 'Đang gửi...' : 'Gửi'}</button>
                    </div>
                </div>
            </div>
        </div>)
}
