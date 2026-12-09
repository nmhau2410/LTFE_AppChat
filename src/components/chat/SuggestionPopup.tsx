import { useEffect, useRef } from 'react'

export interface SuggestionItem {
    id: string
    label: string
    detail?: string
    badge?: string
}

interface SuggestionPopupProps {
    title: string
    items: SuggestionItem[]
    activeIndex: number
    onActiveIndexChange: (index: number) => void
    onSelect: (item: SuggestionItem) => void
}

export default function SuggestionPopup({ title, items, activeIndex, onActiveIndexChange, onSelect }: SuggestionPopupProps) {
    const activeItemRef = useRef<HTMLLIElement>(null)

    useEffect(() => {
        activeItemRef.current?.scrollIntoView({ block: 'nearest' })
    }, [activeIndex])

    return (<div className="absolute bottom-full left-4 right-4 mb-2 z-30 max-w-sm bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
            <p className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
            <ul role="listbox" aria-label={title} className="max-h-60 overflow-y-auto pb-1">
                {items.map((item, index) => {
                    const isActive = index === activeIndex
                    return (
                        <li key={item.id} ref={isActive ? activeItemRef : undefined} role="option" aria-selected={isActive}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => onActiveIndexChange(index)}
                            onClick={() => onSelect(item)}
                            className={`flex items-center gap-3 px-3.5 py-2 cursor-pointer ${isActive ? 'bg-blue-50 dark:bg-blue-950/40' : ''}`}>
                            {item.badge && <span className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm">{item.badge}</span>}
                            <span className="flex-1 min-w-0">
                                <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">{item.label}</span>
                                {item.detail && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.detail}</span>}
                            </span>
                        </li>
                    )
                })}
            </ul>
        </div>)
}
