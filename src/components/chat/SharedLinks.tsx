import { useState } from 'react'
import toast from 'react-hot-toast'
import { getLinksFromMessages } from '@/utils/messageUtil'

export default function SharedLinks({ messages, isHistoryComplete, onShowAll }: { messages: Array<{ mes: string; name: string; createAt: string; sendFailed?: boolean }>; isHistoryComplete: boolean; onShowAll: () => void }) {
    const [isOpen, setIsOpen] = useState(false)
    const links = getLinksFromMessages(messages)
    const handleCopy = async (url: string) => {
        try {await navigator.clipboard.writeText(url); toast.success('Đã sao chép link')} catch {toast.error('Không thể sao chép link')}
    }
    return (
        <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2.5">
            <button type="button" onClick={() => setIsOpen(!isOpen)} className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left">
                <div className="flex items-center gap-2 [font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100"><i className="fa-solid fa-link text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" /><span>Link đã chia sẻ</span></div>
                <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
            </button>
            {isOpen && (links.length === 0 ? (isHistoryComplete && <div className="text-center py-3 text-xs text-slate-400">Chưa có link nào được chia sẻ</div>) : (
                <div className="flex flex-col gap-1.5">
                    {links.slice(0, 3).map((link) => (
                        <div key={link.url} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition">
                            <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 flex items-center gap-2.5 no-underline" title={link.url}>
                                <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-sm"><i className="fa-solid fa-globe" aria-hidden="true" /></span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{link.label || link.domain}</span>
                                    <span className="block text-[10px] text-blue-600 dark:text-blue-400 truncate mt-0.5">{link.short}</span>
                                </span>
                            </a>
                            <button type="button" onClick={() => void handleCopy(link.url)} className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800" title="Sao chép link" aria-label="Sao chép link"><i className="fa-regular fa-copy" aria-hidden="true" /></button>
                        </div>
                    ))}
                </div>
            ))}
            <button type="button" onClick={onShowAll} className="w-full text-center text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer bg-transparent border-0 mt-1 hover:text-blue-700 dark:hover:text-blue-300">{'Xem tất cả >'}</button>
        </div>
    )
}
