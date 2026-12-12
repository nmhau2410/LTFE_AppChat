import { useEffect, useMemo } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getRoomChatMes } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName } from '@/store/slices/uiSlice'
import { computeChatStats, loadStatsCache, saveConversationStats, saveStatsCache } from '@/utils/chatStats'
import type { ChatMessageItem } from '@/types/chat'
interface GroupStatsModalProps {
    isOpen: boolean
    groupName: string
    messages: ChatMessageItem[]
    onClose: () => void
}
export default function GroupStatsModal({
    isOpen,
    groupName,
    messages,
    onClose,
}: GroupStatsModalProps) {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const messagesPage = useAppSelector((state) => state.chat.messagesPage)
    const hasMoreMessages = useAppSelector((state) => state.chat.hasMoreMessages)
    const messagesStatus = useAppSelector((state) => state.chat.messagesStatus)
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])
    const scopeKey = `group_${groupName.trim().toLowerCase()}`
    const liveStats = useMemo(() => computeChatStats(messages, { currentUser }), [messages, currentUser])
    const cached = useMemo(() => loadStatsCache(currentUser, scopeKey), [currentUser, scopeKey])
    useEffect(() => {
        if (messages.length > 0) {
            saveStatsCache(currentUser, scopeKey, { stats: liveStats })
            saveConversationStats(currentUser, getConversationPinKey(groupName, 1), {
                name: groupName,
                type: 1,
                stats: liveStats,
            })
        }}, [messages.length, currentUser, scopeKey, groupName, liveStats])
    if (!isOpen) return null
    const stats = messages.length > 0 ? liveStats : (cached?.stats ?? liveStats)
    const maxSenderCount = stats.topSenders[0]?.count || 1
    const maxHourCount = Math.max(...stats.hourlyCounts, 1)
    const isLoadingMore = messagesStatus === 'loading'
    const handleLoadMore = () => {
        if (!groupName.trim() || !hasMoreMessages || isLoadingMore) return
        void dispatch(getRoomChatMes({ name: groupName.trim(), page: messagesPage + 1 }))
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="group-stats-title" onClick={onClose}>
            <div className="w-full max-w-lg max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <i className="fa-solid fa-chart-simple text-blue-600 dark:text-blue-400 text-sm" aria-hidden="true" />
                        <h3 id="group-stats-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            Thống kê nhóm {groupName}
                        </h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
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
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Dựa trên {stats.totalMessages} tin gần nhất
                    </span>
                    <button type="button" disabled={!hasMoreMessages || isLoadingMore} onClick={handleLoadMore} className="px-3.5 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5">
                        {isLoadingMore && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
                        <span>{hasMoreMessages ? 'Tải thêm lịch sử' : 'Đã tải hết lịch sử'}</span>
                    </button>
                </div>
            </div>
        </div>
    )
}