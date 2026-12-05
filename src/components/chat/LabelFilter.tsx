import { useAppSelector } from '@/store/hooks'
export interface LabelFilterProps {
    value: string
    onChange: (id: string) => void
    className?: string
}
export default function LabelFilter({ value, onChange, className = '' }: LabelFilterProps) {
    const labels = useAppSelector((state) => state.ui.labels)
    return (
        <div className={`flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`} role="tablist" aria-label="Lọc theo thẻ phân loại">
            <button type="button" role="tab" aria-selected={value === ''} onClick={() => onChange('')} className={`shrink-0 whitespace-nowrap [padding:0.35rem_0.875rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${
                    value === '' ? 'active' : ''
                }`}>Tất cả</button>
            {labels.map((label) => {
                const isActive = value === label.id
                return (
                    <button key={label.id} type="button" role="tab" aria-selected={isActive} onClick={() => onChange(isActive ? '' : label.id)} className={`shrink-0 whitespace-nowrap flex items-center gap-1.5 [padding:0.35rem_0.875rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${
                            isActive ? 'active' : ''
                        }`}>
                        <i className="fa-solid fa-bookmark text-[11px] shrink-0" style={{ color: label.color }} aria-hidden="true"/>
                        <span>{label.name}</span>
                    </button>
                )
            })}
        </div>
    )
}