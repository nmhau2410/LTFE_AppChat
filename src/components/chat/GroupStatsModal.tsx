import { useMemo, useState } from 'react'
import { useAppSelector } from '@/store/hooks'
import { isPendingMessage, parseDateSafe } from '@/store/slices/chatSlice'
import { getDisplayName } from '@/store/slices/uiSlice'
import { computeChatStats } from '@/utils/chatStats'
import type { ChatMessageItem } from '@/types/chat'
import useShortcuts from '@/hooks/useShortcuts'
interface GroupStatsModalProps {
    isOpen: boolean
    groupName: string
    title?: string
    messages: ChatMessageItem[]
    onClose: () => void
}
type StatsRange = 'all' | 'today' | '7' | '30' | 'custom'
const RANGE_LABELS: Record<Exclude<StatsRange, 'custom'>, string> = { all: 'từ trước đến nay', today: 'hôm nay', '7': 'trong 7 ngày qua', '30': 'trong 30 ngày qua' }
const toDateValue = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const formatDateValue = (value: string) => value.split('-').reverse().join('/')
const dateInputClass = 'flex-1 min-w-0 h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none'
export default function GroupStatsModal({
    isOpen,
    groupName,
    title = `Thống kê nhóm ${groupName}`,
    messages,
    onClose,
}: GroupStatsModalProps) {
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    useShortcuts({ onEscape: isOpen ? onClose : undefined })
    const [range, setRange] = useState<StatsRange>('all')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [now, setNow] = useState(() => Date.now())
    const todayStart = new Date(now).setHours(0, 0, 0, 0)
    const rangeStart = range === 'today' ? todayStart : range === '7' ? todayStart - 6 * 86400000 : range === '30' ? todayStart - 29 * 86400000 : range === 'custom' && from ? new Date(`${from}T00:00`).getTime() : 0
    const rangeEnd = range === 'custom' && to ? new Date(`${to}T23:59:59.999`).getTime() : Infinity
    const todayValue = toDateValue(now)
    const stats = useMemo(() => computeChatStats(messages.filter((m) => {
        if (isPendingMessage(m)) return false
        if (rangeStart === 0 && rangeEnd === Infinity) return true
        const time = parseDateSafe(m.createAt)
        return time >= rangeStart && time <= rangeEnd
    }), { currentUser }), [messages, currentUser, rangeStart, rangeEnd])
    const changeRange = (next: StatsRange) => {
        setNow(Date.now())
        setRange(next)
    }
    const rangeLabel = range !== 'custom' ? RANGE_LABELS[range]
        : from && to ? `từ ${formatDateValue(from)} đến ${formatDateValue(to)}`
        : from ? `từ ${formatDateValue(from)} đến nay`
        : to ? `đến hết ${formatDateValue(to)}`
        : RANGE_LABELS.all
    if (!isOpen) return null
    const maxSenderCount = stats.topSenders[0]?.count || 1
    const maxHourCount = Math.max(...stats.hourlyCounts, 1)
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="group-stats-title" onClick={onClose}>
            <div className="w-full max-w-lg max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <i className="fa-solid fa-chart-simple text-blue-600 dark:text-blue-400 text-sm" aria-hidden="true" />
                        <h3 id="group-stats-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {title}
                        </h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    <select value={range} onChange={(e) => changeRange(e.target.value as StatsRange)} aria-label="Lọc thống kê theo ngày" className={`h-8 px-3 rounded-full border text-xs outline-none cursor-pointer ${range !== 'all' ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
                        <option value="all" className="font-normal">Tất cả thời gian</option>
                        <option value="today" className="font-normal">Hôm nay</option>
                        <option value="7" className="font-normal">7 ngày qua</option>
                        <option value="30" className="font-normal">30 ngày qua</option>
                        <option value="custom" className="font-normal">Tự chọn…</option>
                    </select>
                    {range === 'custom' && (
                        <div className="flex flex-1 min-w-60 items-center gap-1.5">
                            Từ<input type="date" value={from} max={to || todayValue} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" className={dateInputClass} />
                            đến<input type="date" value={to} min={from} max={todayValue} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" className={dateInputClass} />
                        </div>
                    )}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-5 [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40">
                            <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">Tổng số tin</div>
                            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{stats.totalMessages}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40">
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Ảnh</div>
                            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{stats.imageCount}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40">
                            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">Tệp</div>
                            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{stats.fileCount}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40">
                            <div className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">Nhãn dán</div>
                            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">{stats.stickerCount}</div>
                        </div>
                    </div>
                    <div>
                        <h4 className="m-0 mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Bảng xếp hạng nhắn nhiều nhất</h4>
                        {stats.topSenders.length === 0 ? (<p className="m-0 text-xs text-slate-400">Chưa có tin nhắn nào.</p>) : (
                            <div className="flex flex-col gap-2">
                                {stats.topSenders.map((sender, idx) => {
                                    const pct = Math.max(6, Math.round((sender.count / maxSenderCount) * 100))
                                    return (
                                        <div key={sender.name} className="flex items-center gap-2.5">
                                            <span className="w-5 text-xs font-bold text-slate-400 text-right shrink-0">
                                                #{idx + 1}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between text-xs mb-1">
                                                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                        {getDisplayName(nicknames, sender.name)}
                                                    </span>
                                                    <span className="text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                                                        {sender.count} tin
                                                    </span>
                                                </div>
                                                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    <div className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300" style={{ width: `${pct}%` }}/>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                    <div>
                        <h4 className="m-0 mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Hoạt động theo 24 giờ
                        </h4>
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className="flex items-end gap-1 h-24">
                                {stats.hourlyCounts.map((count, hour) => {
                                    const heightPct = count > 0 ? Math.max(8, Math.round((count / maxHourCount) * 100)) : 0
                                    return (
                                        <div key={hour} className="flex-1 h-full flex flex-col justify-end items-center group" title={`${hour}h: ${count} tin nhắn`}>
                                            <div className="w-full rounded-t bg-blue-500/85 dark:bg-blue-400/85 group-hover:bg-blue-600 transition-all" style={{ height: `${heightPct}%` }}/>
                                        </div>
                                    )
                                })}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                                <span>0h</span>
                                <span>6h</span>
                                <span>12h</span>
                                <span>18h</span>
                                <span>23h</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    Dựa trên {stats.totalMessages} tin {rangeLabel}
                </div>
            </div>
        </div>
    )
}