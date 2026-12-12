import { useState } from 'react'
import { useAppSelector } from '@/store/hooks'
import LabelManagerModal from './LabelManagerModal'
import useShortcuts from '@/hooks/useShortcuts'
interface LabelDropdownProps {
    value: string[]
    onChange: (ids: string[]) => void
    status: string[]
    onStatusChange: (status: string[]) => void
    canReset?: boolean
    onReset?: () => void
}
export default function LabelDropdown({ value, onChange, status, onStatusChange, canReset, onReset }: LabelDropdownProps) {
    const labels = useAppSelector((state) => state.ui.labels)
    const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null)
    const [showManager, setShowManager] = useState(false)
    useShortcuts({ onEscape: menuPos ? () => setMenuPos(null) : undefined })
    const toggleLabel = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
    const toggleStatus = (key: string) => onStatusChange(status.includes(key) ? status.filter((s) => s !== key) : [...status, key])
    const total = value.length + status.length
    return (<>
        <button type="button" onClick={(e) => { const rect = e.currentTarget.getBoundingClientRect(); setMenuPos(menuPos ? null : { top: rect.bottom + 6, left: rect.left }) }} className={`shrink-0 whitespace-nowrap flex items-center gap-1 [padding:0.35rem_0.625rem] rounded-full text-xs font-medium border-0 cursor-pointer [transition:all_0.15s] ${total > 0 ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            Lọc<i className="fa-solid fa-chevron-down text-[10px]" aria-hidden="true" />
        </button>
        {menuPos && (<>
            <div className="fixed inset-0 z-40" onClick={() => setMenuPos(null)} />
            <div style={menuPos} className="fixed z-50 w-60 py-2 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
                <p className="px-4 pb-1.5 text-xs text-slate-500 dark:text-slate-400">Theo trạng thái</p>
                {[{ key: 'online', name: 'Đang hoạt động', color: 'bg-emerald-500' }, { key: 'offline', name: 'Ngoại tuyến', color: 'bg-slate-300 dark:bg-slate-600' }].map((item) => (<label key={item.key} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                    <input type="checkbox" checked={status.includes(item.key)} onChange={() => toggleStatus(item.key)} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                    <span className={`w-2.5 h-2.5 mx-0.5 rounded-full ${item.color}`} />
                    <span className="flex-1">{item.name}</span>
                </label>))}
                <div className="my-1.5 border-t border-slate-200 dark:border-slate-700" />
                <p className="px-4 pb-1.5 text-xs text-slate-500 dark:text-slate-400">Theo thẻ phân loại</p>
                {labels.length === 0 && <p className="px-4 py-2 text-sm text-slate-400">Chưa có thẻ phân loại nào</p>}
                {labels.map((label) => (<label key={label.id} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                    <input type="checkbox" checked={value.includes(label.id)} onChange={() => toggleLabel(label.id)} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                    <i className="fa-solid fa-bookmark" style={{ color: label.color }} aria-hidden="true" />
                    <span className="flex-1 truncate">{label.name}</span>
                </label>))}
                <div className="my-1.5 border-t border-slate-200 dark:border-slate-700" />
                {canReset && <button type="button" onClick={() => { onReset?.(); setMenuPos(null) }} className="w-full px-4 py-2 bg-transparent border-0 text-center text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer">Xóa bộ lọc</button>}
                <button type="button" onClick={() => { setMenuPos(null); setShowManager(true) }} className="w-full px-4 py-2 bg-transparent border-0 text-center text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">Quản lý thẻ phân loại</button>
            </div>
        </>)}
        <LabelManagerModal isOpen={showManager} onClose={() => setShowManager(false)} />
    </>)
}