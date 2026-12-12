import useShortcuts from '@/hooks/useShortcuts'

interface MemberProfileModalProps {
    member: { name: string; role: string; isYou?: boolean } | null
    isOnline: boolean
    palette: { bg: string; color: string }
    onClose: () => void
    onMessage: (name: string) => void
}
export default function MemberProfileModal({ member, isOnline, palette, onClose, onMessage }: MemberProfileModalProps) {
    useShortcuts({ onEscape: member ? onClose : undefined })
    if (!member) return null
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden text-center" onClick={(e) => e.stopPropagation()}>
                <div className="h-20 bg-gradient-to-r from-blue-500 to-indigo-500" />
                <div className="-mt-10 flex justify-center">
                    <div className="relative">
                        <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white dark:border-slate-900" style={{ backgroundColor: `var(--palette-${palette.bg})`, color: `var(--palette-${palette.color})` }}>{member.name.trim().charAt(0).toUpperCase() || '?'}</div>
                        <span className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </div>
                </div>
                <div className="px-6 pt-3 pb-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 break-words">{member.name}{member.isYou && <span className="ml-1.5 text-xs font-medium text-blue-600">(Bạn)</span>}</h3>
                    <p className={`mt-1 text-xs ${isOnline ? 'text-emerald-600' : 'text-slate-400'}`}>{isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}</p>
                    <span className="inline-block mt-3 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">{member.role}</span>
                    <div className="flex justify-center gap-2 mt-5">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Đóng</button>
                        {!member.isYou && <button type="button" onClick={() => onMessage(member.name)} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer"><i className="fa-regular fa-message mr-1.5" aria-hidden="true" />Nhắn tin</button>}
                    </div>
                </div>
            </div>
        </div>)
}