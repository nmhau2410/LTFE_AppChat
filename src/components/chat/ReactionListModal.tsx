import { useEffect, useState } from 'react'
import { Emoji, EmojiStyle } from 'emoji-picker-react'
import { useAppSelector } from '@/store/hooks'
import { getDisplayName } from '@/store/slices/uiSlice'
export interface ReactionGroupItem {
    emoji: string
    unified?: string
    count: number
    users: string[]
    reactedByMe: boolean
}
interface ReactionListModalProps {
    isOpen: boolean
    groups: ReactionGroupItem[]
    initialEmoji?: string
    onClose: () => void
}
const AVATAR_PALETTES = [
    { bg: 'dbe4ff', color: '1d4ed8' },
    { bg: 'dbeafe', color: '2563eb' },
    { bg: 'd1fae5', color: '059669' },
    { bg: 'e0e7ff', color: '3730a3' },
    { bg: 'fef3c7', color: 'b45309' },
    { bg: 'fce7f3', color: 'be185d' },
]
function getAvatarPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}
function getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?'
}
export default function ReactionListModal({
    isOpen,
    groups,
    initialEmoji,
    onClose,
}: ReactionListModalProps) {
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const currentLower = currentUser?.trim().toLowerCase() ?? ''
    const [activeTab, setActiveTab] = useState<string>('all')
    useEffect(() => {
        if (!isOpen) return
        if (initialEmoji && groups.some((g) => g.emoji === initialEmoji)) {
            setActiveTab(initialEmoji)
        } else {
            setActiveTab('all')
        }
    }, [isOpen, initialEmoji, groups])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])
    if (!isOpen || groups.length === 0) return null
    const totalCount = groups.reduce((sum, g) => sum + g.count, 0)
    const activeGroup = activeTab === 'all' ? null : groups.find((g) => g.emoji === activeTab)
    const visibleEntries = activeGroup ? activeGroup.users.map((user) => ({
              user,
              emoji: activeGroup.emoji,
              unified: activeGroup.unified,
          })) : groups.flatMap((g) =>
              g.users.map((user) => ({
                  user,
                  emoji: g.emoji,
                  unified: g.unified,
              })),
          )
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="reaction-list-title" onClick={onClose}>
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <h3 id="reaction-list-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                        Biểu cảm ({totalCount})
                    </h3>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div role="tablist" aria-label="Lọc theo biểu cảm" className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 overflow-x-auto shrink-0 [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700">
                    <button type="button" role="tab" aria-selected={activeTab === 'all'} onClick={() => setActiveTab('all')} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition shrink-0 ${
                            activeTab === 'all' ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-300' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}>
                        Tất cả ({totalCount})
                    </button>
                    {groups.map((group) => {
                        const isSelected = activeTab === group.emoji
                        return (
                            <button key={group.emoji} type="button" role="tab" aria-selected={isSelected} onClick={() => setActiveTab(group.emoji)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition shrink-0 ${
                                    isSelected ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-300' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                                }`}>
                                {group.unified ? (<Emoji unified={group.unified} emojiStyle={EmojiStyle.NATIVE} size={15} />) : (<span>{group.emoji}</span>)}
                                <span>{group.count}</span>
                            </button>
                        )
                    })}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-1.5 [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600">
                    {visibleEntries.map((entry, idx) => {
                        const displayName = getDisplayName(nicknames, entry.user)
                        const hasNick = displayName !== entry.user.trim()
                        const isMe = Boolean(currentLower && entry.user.trim().toLowerCase() === currentLower)
                        const palette = getAvatarPalette(entry.user)
                        return (
                            <div key={`${entry.user}-${entry.emoji}-${idx}`} className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold" style={{
                                            backgroundColor: `var(--palette-${palette.bg})`,
                                            color: `var(--palette-${palette.color})`,
                                        }}>
                                        {getInitial(entry.user)}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                                            {displayName}
                                            {isMe && (<span className="ml-1.5 text-[11px] font-normal text-slate-400">(Bạn)</span>)}
                                        </span>
                                        {hasNick && (<span className="text-[11px] text-slate-400 truncate">@{entry.user}</span>)}
                                    </div>
                                </div>
                                <span className="shrink-0 flex items-center justify-center">
                                    {entry.unified ? (<Emoji unified={entry.unified} emojiStyle={EmojiStyle.NATIVE} size={18} />) : (<span className="text-base">{entry.emoji}</span>)}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}