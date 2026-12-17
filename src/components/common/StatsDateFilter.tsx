import type { StatsDateRange, StatsRange } from '@/hooks/useStatsDateRange'

const dateInputClass = 'flex-1 min-w-0 h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none'

export default function StatsDateFilter({ filter, className = '' }: { filter: StatsDateRange; className?: string }) {
    const { range, setRange, from, setFrom, to, setTo, todayValue } = filter
    return (
        <div className={`flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ${className}`}>
            <select value={range} onChange={(e) => setRange(e.target.value as StatsRange)} aria-label="Lọc thống kê theo ngày" className={`h-8 px-3 rounded-full border text-xs outline-none cursor-pointer ${range !== 'all' ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
                <option value="all" className="font-normal">Tất cả thời gian</option>
                <option value="today" className="font-normal">Hôm nay</option>
                <option value="7" className="font-normal">7 ngày qua</option>
                <option value="30" className="font-normal">30 ngày qua</option>
                <option value="custom" className="font-normal">Tự chọn…</option>
            </select>
            {range === 'custom' && (
                <div className="flex flex-1 min-w-60 max-w-sm items-center gap-1.5">
                    Từ<input type="date" value={from} max={to || todayValue} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" className={dateInputClass} />
                    đến<input type="date" value={to} min={from} max={todayValue} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" className={dateInputClass} />
                </div>
            )}
        </div>
    )
}
