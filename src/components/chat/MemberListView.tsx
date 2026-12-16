import { useState } from 'react'
import { useAppSelector } from '@/store/hooks'
import { getDisplayName } from '@/store/slices/uiSlice'
import { normalizeText } from '@/utils/chatEffect'
import MemberRow, { type Member } from './MemberRow'

interface MemberListViewProps { members: Member[]; onBack: () => void; onMessage: (name: string) => void; onViewProfile: (member: Member) => void; onRemove: () => void }
export default function MemberListView({ members, onBack, onMessage, onViewProfile, onRemove }: MemberListViewProps) {
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [keyword, setKeyword] = useState('')
    const word = normalizeText(keyword.trim())
    const shown = members.filter((m) => normalizeText(m.name).includes(word) || normalizeText(getDisplayName(nicknames, m.name)).includes(word))
    return (
        <aside className="[width:21.5rem] h-screen max-h-screen overflow-hidden shrink-0 [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none" aria-label="Thành viên nhóm">
            <div className="flex items-center gap-2 px-3 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800">
                <button type="button" onClick={onBack} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Quay lại"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
                <h3 className="flex-1 m-0 text-center text-base font-bold text-slate-900 dark:text-slate-100 pr-8">Thành viên ({members.length})</h3>
            </div>
            <div className="px-3 py-2.5 shrink-0">
                <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" aria-hidden="true" />
                    <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm thành viên" aria-label="Tìm thành viên" className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" />
                    {keyword && <button type="button" onClick={() => setKeyword('')} className="p-0 border-0 bg-transparent text-slate-400 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300" aria-label="Xóa tìm kiếm"><i className="fa-solid fa-xmark text-xs" aria-hidden="true" /></button>}
                </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3 flex flex-col gap-1">
                {shown.length === 0 ? <p className="py-16 text-center text-xs text-slate-400">Không tìm thấy thành viên</p> : shown.map((m) => <MemberRow key={m.id} member={m} onMessage={onMessage} onViewProfile={onViewProfile} onRemove={onRemove} />)}
            </div>
        </aside>
    )
}
