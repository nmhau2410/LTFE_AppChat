import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCurrentChatTarget } from '@/store/slices/chatSlice'
import { normalizeText } from '@/utils/chatEffect'
import useCommonGroups from '@/hooks/useCommonGroups'

const TABS = [{ key: 'all', label: 'Tất cả' }, { key: 'mine', label: 'Nhóm của tôi' }] as const
export default function CommonGroupsView({ partner, onBack }: { partner: string; onBack: () => void }) {
    const dispatch = useAppDispatch()
    const { groups, status } = useCommonGroups(partner, true)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const [tab, setTab] = useState<'all' | 'mine'>('all')
    const [keyword, setKeyword] = useState('')
    const word = normalizeText(keyword.trim())
    const shown = groups.filter((g) => (tab === 'all' || g.isMine) && normalizeText(g.name).includes(word))
    const emptyText = word ? 'Không tìm thấy nhóm' : status === 'loading' ? 'Đang tìm nhóm chung...' : status === 'error' ? 'Không tải được nhóm chung' : tab === 'mine' ? 'Không có nhóm chung nào do bạn làm trưởng nhóm' : 'Chưa có nhóm chung'
    return (
        <aside className="w-80 h-screen max-h-screen overflow-hidden shrink-0 [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none" aria-label="Nhóm chung">
            <div className="flex items-center gap-2 px-3 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800">
                <button type="button" onClick={onBack} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Quay lại"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
                <h3 className="flex-1 m-0 text-center text-base font-bold text-slate-900 dark:text-slate-100 pr-8">Nhóm chung{groups.length > 0 && ` (${groups.length})`}</h3>
            </div>
            <div className="flex shrink-0 border-b border-slate-100 dark:border-slate-800" role="tablist">
                {TABS.map((t) => <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`flex-1 py-2.5 border-0 border-b-2 bg-transparent text-sm font-semibold cursor-pointer ${tab === t.key ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'}`}>{t.label}</button>)}
            </div>
            <div className="px-3 py-2.5 shrink-0">
                <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" aria-hidden="true" />
                    <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm nhóm theo tên" aria-label="Tìm nhóm theo tên" className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
                    {keyword && <button type="button" onClick={() => setKeyword('')} className="p-0 border-0 bg-transparent text-slate-400 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300" aria-label="Xóa tìm kiếm"><i className="fa-solid fa-xmark text-xs" aria-hidden="true" /></button>}
                </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3 flex flex-col gap-1">
                {shown.length === 0 ? <p className="py-16 text-center text-xs text-slate-400">{emptyText}</p> : shown.map((g) => (
                    <button key={g.name} type="button" onClick={() => dispatch(setCurrentChatTarget({ name: g.name, type: 1 }))} className="w-full flex items-center gap-3 p-2 rounded-lg border-0 bg-transparent text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                        {groupAvatars[g.name] ? <img src={groupAvatars[g.name]} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" /> : <span className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-sm"><i className="fa-solid fa-user-group" aria-hidden="true" /></span>}
                        <span className="flex-1 min-w-0 flex flex-col">
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{g.name}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{g.memberCount} thành viên</span>
                        </span>
                    </button>
                ))}
            </div>
        </aside>
    )
}
