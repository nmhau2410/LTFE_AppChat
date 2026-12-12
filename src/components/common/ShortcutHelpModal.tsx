import { useState } from 'react'
import useShortcuts, { SHORTCUT_LIST } from '@/hooks/useShortcuts'

export default function ShortcutHelpModal() {
    const [isOpen, setIsOpen] = useState(false)
    const close = () => setIsOpen(false)

    useShortcuts({
        onToggleHelp: () => setIsOpen((open) => !open),
        onEscape: isOpen ? close : undefined,
    })

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={close}>
            <div role="dialog" aria-modal="true" aria-labelledby="shortcut-help-title" className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                    <h3 id="shortcut-help-title" className="text-lg font-bold text-slate-900 dark:text-slate-100 m-0">Phím tắt</h3>
                    <button type="button" onClick={close} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng bảng phím tắt">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <ul className="flex flex-col gap-1 m-0 p-0 list-none">
                    {SHORTCUT_LIST.map((shortcut) => (
                        <li key={shortcut.description} className="flex items-center justify-between gap-4 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                            <span className="text-sm text-slate-700 dark:text-slate-200">{shortcut.description}</span>
                            <span className="flex items-center gap-1 shrink-0">
                                {shortcut.keys.map((key) => (
                                    <kbd key={key} className="min-w-7 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-center text-slate-700 dark:text-slate-200">{key}</kbd>
                                ))}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )
}
