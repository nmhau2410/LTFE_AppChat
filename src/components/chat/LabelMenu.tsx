import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setConversationLabel } from '@/store/slices/uiSlice'
import LabelManagerModal from './LabelManagerModal'
import useShortcuts from '@/hooks/useShortcuts'
interface LabelMenuProps { conversationKey: string }
export default function LabelMenu({ conversationKey }: LabelMenuProps) {
    const dispatch = useAppDispatch()
    const labels = useAppSelector((state) => state.ui.labels)
    const labelId = useAppSelector((state) => state.ui.conversationLabels[conversationKey])
    const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null)
    const [showManager, setShowManager] = useState(false)
    const current = labels.find((l) => l.id === labelId)
    const closeMenu = () => setMenuPos(null)
    useShortcuts({ onEscape: menuPos ? closeMenu : undefined })
    const handleSelect = (id: string) => {
        const isRemove = id === labelId
        dispatch(setConversationLabel({ key: conversationKey, labelId: isRemove ? null : id }))
        toast.success(isRemove ? 'Đã bỏ phân loại' : 'Đã phân loại cuộc trò chuyện')
        closeMenu()
    }
    return (<div className="relative flex items-center pl-1.5 ml-0.5 border-l border-slate-200 dark:border-slate-700">
        <button type="button" onClick={(e) => { const rect = e.currentTarget.getBoundingClientRect(); setMenuPos(menuPos ? null : { top: rect.bottom + 8, left: rect.left }) }} className="flex items-center gap-1 px-1 py-0.5 rounded bg-transparent border-0 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Phân loại" aria-label="Phân loại"><i className={`${current ? 'fa-solid' : 'fa-regular'} fa-bookmark`} style={current ? { color: current.color } : undefined} aria-hidden="true" />{current && <span className="max-w-24 truncate">{current.name}</span>}</button>
        {menuPos && (<>
            <div className="fixed inset-0 z-40" onClick={closeMenu} />
            <div style={menuPos} className="fixed z-50 w-56 py-1.5 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
                {labels.map((label) => (<button key={label.id} type="button" onClick={() => handleSelect(label.id)} className="w-full flex items-center gap-3 px-4 py-2 bg-transparent border-0 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><i className="fa-solid fa-bookmark" style={{ color: label.color }} aria-hidden="true" /><span className="flex-1 truncate">{label.name}</span>{label.id === labelId && <i className="fa-solid fa-check text-blue-600" aria-hidden="true" />}</button>))}
                <div className="my-1.5 border-t border-slate-200 dark:border-slate-700" />
                <button type="button" onClick={() => { closeMenu(); setShowManager(true) }} className="w-full px-4 py-2 bg-transparent border-0 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">Quản lý thẻ phân loại</button>
            </div>
        </>)}
        <LabelManagerModal isOpen={showManager} onClose={() => setShowManager(false)} />
    </div>)
}