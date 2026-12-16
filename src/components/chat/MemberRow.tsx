import { useState } from 'react'
import { useAppSelector } from '@/store/hooks'
import { getDisplayName } from '@/store/slices/uiSlice'

export interface Member {
    id: string
    name: string
    role: 'Trưởng nhóm' | 'Phó nhóm' | 'Thành viên'
    isYou: boolean
    isOnline: boolean
    palette: { bg: string; color: string }
}
interface MemberRowProps { member: Member; onMessage: (name: string) => void; onViewProfile: (member: Member) => void; onRemove: () => void }
const MENU_HEIGHT = 130
const itemClass = 'w-full flex items-center gap-2 px-2.5 py-2 rounded-md border-0 bg-transparent text-xs text-left cursor-pointer'
const normalItem = `${itemClass} text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800`
export default function MemberRow({ member, onMessage, onViewProfile, onRemove }: MemberRowProps) {
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [menu, setMenu] = useState<'up' | 'down' | null>(null)
    const displayName = getDisplayName(nicknames, member.name)
    const hasNickname = displayName !== member.name.trim()
    const isOwner = member.role === 'Trưởng nhóm'
    const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
        const { bottom } = e.currentTarget.getBoundingClientRect()
        setMenu(window.innerHeight - bottom < MENU_HEIGHT ? 'up' : 'down')
    }
    return (
        <div className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-950">
            <button type="button" onClick={() => onViewProfile(member)} className="flex-1 min-w-0 flex items-center gap-2.5 p-0 border-0 bg-transparent text-left cursor-pointer" title="Xem trang cá nhân" aria-label={`Xem trang cá nhân của ${displayName}`}>
                <span className="relative shrink-0">
                <span className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs" style={{ backgroundColor: `var(--palette-${member.palette.bg})`, color: `var(--palette-${member.palette.color})` }}>{displayName.charAt(0).toUpperCase() || '?'}</span>
                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${member.isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} title={member.isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'} />
                </span>
                <span className="flex flex-col flex-1 min-w-0">
                <span className="[font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100 truncate">{displayName}</span>
                <span className="[font-size:0.6875rem] text-slate-500 dark:text-slate-400 truncate">{hasNickname && `@${member.name}`}{hasNickname && isOwner && ' · '}{(isOwner || !hasNickname) && <span className={isOwner ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}>{member.role}</span>}</span>
                </span>
            </button>
            {member.isYou && <span className="[font-size:0.625rem] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded">Bạn</span>}
            <div className="relative">
                <button type="button" onClick={openMenu} className="w-7 h-7 rounded border-0 bg-transparent text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700" title="Tùy chọn" aria-label={`Tùy chọn cho ${displayName}`}><i className="fa-solid fa-ellipsis" aria-hidden="true" /></button>
                {menu && <>
                    <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
                    <div role="menu" onClick={() => setMenu(null)} className={`absolute right-0 z-40 w-44 p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg ${menu === 'up' ? 'bottom-full' : 'top-full'}`}>
                        {!member.isYou && <button type="button" role="menuitem" onClick={() => onMessage(member.name)} className={normalItem}><i className="fa-regular fa-message" aria-hidden="true" />Nhắn tin riêng</button>}
                        <button type="button" role="menuitem" onClick={() => onViewProfile(member)} className={normalItem}><i className="fa-regular fa-user" aria-hidden="true" />Xem trang cá nhân</button>
                        {!isOwner && <button type="button" role="menuitem" onClick={onRemove} className={`${itemClass} text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30`}><i className="fa-solid fa-user-xmark" aria-hidden="true" />Xóa khỏi nhóm</button>}
                    </div>
                </>}
            </div>
        </div>
    )
}
