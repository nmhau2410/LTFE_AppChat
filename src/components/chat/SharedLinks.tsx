import { getLinksFromMessages } from '@/utils/messageUtil'

export default function SharedLinks({messages, onShowAll}: { messages: Array<{ mes: string; name: string; createAt: string; sendFailed?: boolean }>; isHistoryComplete?: boolean; onShowAll: () => void }) {
    const links = getLinksFromMessages(messages)
    return (
        <div className="px-4 py-2 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))]">
            <button type="button" onClick={onShowAll} className="w-full flex items-center gap-2 py-1.5 border-0 bg-transparent text-left cursor-pointer [font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400">
                <i className="fa-solid fa-link text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                <span className="flex-1">
                    {links.length > 0 ? `Link đã chia sẻ (${links.length})` : 'Link đã chia sẻ'}
                </span>
                <i className="fa-solid fa-chevron-right text-slate-400 text-xs" aria-hidden="true" />
            </button>
        </div>
    )
}
