import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCurrentChatTarget } from '@/store/slices/chatSlice'
import { cleanNickname, getDisplayName, NICK_MAX, normalizeBlockedName, setNickname, toggleBlock } from '@/store/slices/uiSlice'
import { createContactCardPayload } from '@/utils/messageUtil'
import useCommonGroups from '@/hooks/useCommonGroups'
import useShortcuts from '@/hooks/useShortcuts'
import ForwardModal from './ForwardModal'

interface ProfileMember { name: string; role: string; isYou?: boolean }
interface MemberProfileModalProps {
    member: ProfileMember | null
    isOnline: boolean
    palette: { bg: string; color: string }
    onClose: () => void
    onMessage?: (name: string) => void
}
const rowClass = 'w-full flex items-center gap-3 px-3 py-2 rounded-lg border-0 bg-transparent text-left text-sm cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:cursor-default disabled:hover:bg-transparent'
function ProfileActions({ name, onClose }: { name: string; onClose: () => void }) {
    const dispatch = useAppDispatch()
    const { groups, status } = useCommonGroups(name)
    const isBlocked = useAppSelector((state) => state.ui.blocked.includes(normalizeBlockedName(name)))
    const [showGroups, setShowGroups] = useState(false)
    const [cardMessage, setCardMessage] = useState<string | null>(null)
    const groupText = groups.length > 0 ? `${groups.length} nhóm chung` : status === 'loading' ? 'Đang tìm nhóm chung...' : status === 'error' ? 'Không tải được nhóm chung' : 'Chưa có nhóm chung'
    const handleToggleBlock = () => {
        dispatch(toggleBlock(name))
        toast.success(isBlocked ? `Đã bỏ chặn ${name}` : `Đã chặn ${name}`)
    }
    const openGroup = (group: string) => {
        onClose()
        dispatch(setCurrentChatTarget({ name: group, type: 1 }))
    }
    return (
        <div className="px-3 py-2 text-left border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setShowGroups(!showGroups)} disabled={groups.length === 0} aria-expanded={showGroups} className={`${rowClass} text-slate-700 dark:text-slate-200`}>
                <i className="fa-solid fa-user-group w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span className="flex-1">{groupText}</span>
                {groups.length > 0 && <i className={`fa-solid fa-chevron-right text-xs text-slate-400 transition-transform ${showGroups ? 'rotate-90' : ''}`} aria-hidden="true" />}
            </button>
            {showGroups && <div className="max-h-36 overflow-y-auto pl-8">
                {groups.map((g) => <button key={g.name} type="button" onClick={() => openGroup(g.name)} className={`${rowClass} text-slate-600 dark:text-slate-300`}><span className="flex-1 min-w-0 truncate">{g.name}</span><span className="text-xs text-slate-400">{g.memberCount} người</span></button>)}
            </div>}
            <button type="button" onClick={() => setCardMessage(createContactCardPayload(name))} className={`${rowClass} text-slate-700 dark:text-slate-200`}><i className="fa-regular fa-address-card w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />Gửi danh thiếp</button>
            <button type="button" onClick={handleToggleBlock} className={`${rowClass} ${isBlocked ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}`}><i className={`fa-solid ${isBlocked ? 'fa-unlock' : 'fa-ban'} w-5 text-center`} aria-hidden="true" />{isBlocked ? 'Bỏ chặn người này' : 'Chặn người này'}</button>
            <ForwardModal message={cardMessage} title="Gửi danh thiếp" actionText="gửi danh thiếp" excludeUser={name} onClose={() => setCardMessage(null)} />
        </div>
    )
}
export default function MemberProfileModal({ member, ...props }: MemberProfileModalProps) {
    if (!member) return null
    return <ProfileDialog key={member.name} member={member} {...props} />
}
function ProfileDialog({ member, isOnline, palette, onClose, onMessage }: MemberProfileModalProps & { member: ProfileMember }) {
    const dispatch = useAppDispatch()
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [isEditing, setIsEditing] = useState(false)
    const [nickInput, setNickInput] = useState('')
    useShortcuts({ onEscape: isEditing ? () => setIsEditing(false) : onClose })
    const displayName = getDisplayName(nicknames, member.name)
    const hasNickname = displayName !== member.name.trim()
    const startEditing = () => {
        setNickInput(hasNickname ? displayName : '')
        setIsEditing(true)
    }
    const handleSave = (e: React.FormEvent) => {
        e.preventDefault()
        const nickname = cleanNickname(nickInput)
        dispatch(setNickname({ name: member.name, nickname }))
        setIsEditing(false)
        if (nickname || hasNickname) toast.success(nickname ? 'Đã đặt biệt danh' : 'Đã xóa biệt danh')
    }
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-xs max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-xl text-center" onClick={(e) => e.stopPropagation()}>
                <div className="h-20 bg-gradient-to-r from-blue-500 to-indigo-500" />
                <div className="-mt-10 flex justify-center">
                    <div className="relative">
                        <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white dark:border-slate-900" style={{ backgroundColor: `var(--palette-${palette.bg})`, color: `var(--palette-${palette.color})` }}>{displayName.charAt(0).toUpperCase() || '?'}</div>
                        <span className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </div>
                </div>
                <div className="px-6 pt-3 pb-5">
                    {isEditing ? (
                        <form onSubmit={handleSave} className="flex flex-col gap-2">
                            <input type="text" autoFocus maxLength={NICK_MAX} value={nickInput} onChange={(e) => setNickInput(e.target.value)} placeholder={`Biệt danh cho ${member.name}...`} aria-label="Biệt danh" className="w-full h-9 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500" />
                            <div className="flex items-center gap-2">
                                <span className="flex-1 text-left text-[11px] text-slate-400">{nickInput.length}/{NICK_MAX}</span>
                                <button type="button" onClick={() => setIsEditing(false)} className="px-3 py-1 rounded-lg border-0 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">Hủy</button>
                                <button type="submit" className="px-3 py-1 rounded-lg border-0 bg-blue-600 text-xs font-semibold text-white cursor-pointer hover:bg-blue-700">Lưu</button>
                            </div>
                        </form>
                    ) : (
                        <div className="flex items-center justify-center gap-1.5">
                            <h3 className="min-w-0 text-lg font-bold text-slate-900 dark:text-slate-100 break-words">{displayName}{member.isYou && <span className="ml-1.5 text-xs font-medium text-blue-600">(Bạn)</span>}</h3>
                            {!member.isYou && <button type="button" onClick={startEditing} className="w-7 h-7 shrink-0 rounded-full border-0 bg-transparent text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" title="Đặt biệt danh" aria-label="Đặt biệt danh"><i className="fa-solid fa-pen text-xs" aria-hidden="true" /></button>}
                        </div>
                    )}
                    {hasNickname && !isEditing && <p className="text-xs text-slate-400">@{member.name}</p>}
                    <p className={`mt-1 text-xs ${isOnline ? 'text-emerald-600' : 'text-slate-400'}`}>{isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}</p>
                    {member.role && <span className="inline-block mt-3 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">{member.role}</span>}
                    <div className="flex justify-center gap-2 mt-5">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Đóng</button>
                        {!member.isYou && onMessage && <button type="button" onClick={() => onMessage(member.name)} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer"><i className="fa-regular fa-message mr-1.5" aria-hidden="true" />Nhắn tin</button>}
                    </div>
                </div>
                {!member.isYou && <ProfileActions name={member.name.trim()} onClose={onClose} />}
            </div>
        </div>)
}