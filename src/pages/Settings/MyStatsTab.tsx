import { useEffect, useMemo } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getPeopleChatMes, getRoomChatMes, refreshConversationList } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName } from '@/store/slices/uiSlice'
import {computeChatStats, loadAllConversationStats, loadStatsCache, mergeChatStats, saveConversationStats, saveStatsCache, type ConversationStatsEntry,} from '@/utils/chatStats'
export default function MyStatsTab() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const messages = useAppSelector((state) => state.chat.messages)
    const conversations = useAppSelector((state) => state.chat.conversations)
    const chatStatus = useAppSelector((state) => state.chat.status)
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const messagesPage = useAppSelector((state) => state.chat.messagesPage)
    const hasMoreMessages = useAppSelector((state) => state.chat.hasMoreMessages)
    const messagesStatus = useAppSelector((state) => state.chat.messagesStatus)
    useEffect(() => {
        if (conversations.length === 0 && chatStatus === 'idle') {
            void dispatch(refreshConversationList())
        }
    }, [conversations.length, chatStatus, dispatch])
    const liveStats = useMemo(() => computeChatStats(messages, { currentUser }), [messages, currentUser])
    const cached = useMemo(() => loadStatsCache(currentUser, 'my'), [currentUser])
    const convStatsMap = useMemo(() => loadAllConversationStats(currentUser), [currentUser, messages.length, currentChatTarget])
    const fallbackTarget = conversations.find((c) => c.type === 1) ?? conversations[0] ?? null
    const activeTarget = currentChatTarget ?? cached?.target ?? (fallbackTarget ? { name: fallbackTarget.name, type: fallbackTarget.type } : null)
    const mergedConvMap = useMemo<Record<string, ConversationStatsEntry>>(() => {
        const copy = { ...convStatsMap }
        if (messages.length > 0 && currentChatTarget) {
            const convKey = getConversationPinKey(currentChatTarget.name, currentChatTarget.type)
            copy[convKey] = {
                name: currentChatTarget.name,
                type: currentChatTarget.type,
                stats: liveStats,
            }
        }
        return copy
    }, [convStatsMap, messages.length, currentChatTarget, liveStats])
    useEffect(() => {
        if (messages.length > 0 && currentChatTarget) {
            const convKey = getConversationPinKey(currentChatTarget.name, currentChatTarget.type)
            saveConversationStats(currentUser, convKey, {
                name: currentChatTarget.name,
                type: currentChatTarget.type,
                stats: liveStats,
            })
            const merged = mergeChatStats(Object.values(mergedConvMap).map((e) => e.stats), currentUser)
            saveStatsCache(currentUser, 'my', {stats: merged, conversationCount: conversations.length > 0 ? conversations.length : cached?.conversationCount, target: currentChatTarget,})
        } else if (conversations.length > 0 && cached) {
            saveStatsCache(currentUser, 'my', {
                stats: cached.stats,
                conversationCount: conversations.length,
                target: cached.target ?? null,
            })
        }
    }, [messages.length, currentUser, liveStats, conversations.length, currentChatTarget, cached, mergedConvMap])
    const stats = useMemo(() => {
        const entries = Object.values(mergedConvMap).map((e) => e.stats)
        if (entries.length > 0) {
            return mergeChatStats(entries, currentUser)
        }
        return messages.length > 0 ? liveStats : (cached?.stats ?? liveStats)
    }, [mergedConvMap, messages.length, liveStats, currentUser, cached])
    const topConversations = useMemo(() => {
        return Object.entries(mergedConvMap).map(([key, entry]) => ({
                key,
                name: entry.name,
                type: entry.type,
                count: entry.stats.totalMessages,
            })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)
    }, [mergedConvMap])
    const conversationCount = conversations.length > 0 ? conversations.length : (cached?.conversationCount ?? 0)
    const maxConvCount = topConversations[0]?.count || 1
    const isLoadingMore = messagesStatus === 'loading'
    const canLoadMore = Boolean(activeTarget) && (messages.length === 0 || hasMoreMessages) && !isLoadingMore
    const handleLoadMore = () => {
        if (!activeTarget || isLoadingMore) return
        const nextPage = messages.length > 0 ? messagesPage + 1 : 1
        if (activeTarget.type === 1) {
            void dispatch(getRoomChatMes({ name: activeTarget.name, page: nextPage }))
        } else {
            void dispatch(getPeopleChatMes({ name: activeTarget.name, page: nextPage }))
        }
    }
    const formatConvName = (name: string, type: 0 | 1) => {
        if (type === 0 && currentUser && name.trim().toLowerCase() === currentUser.trim().toLowerCase()) {
            return 'Cloud của tôi'
        }
        return type === 1 ? name : getDisplayName(nicknames, name)
    }
    return (
        <div className="w-full [max-width:64rem] flex flex-col gap-6">
            <div>
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Thống kê của tôi</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Tổng hợp hoạt động trò chuyện từ dữ liệu đã tải</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Số tin đã gửi</div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.mySentCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Số cuộc trò chuyện</div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{conversationCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Giờ hay nhắn</div>
                    <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                        {stats.peakHour !== null ? `${String(stats.peakHour).padStart(2, '0')}:00` : '--:--'}
                    </div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Emoji hay dùng nhất</div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
                        {stats.topEmoji ? (
                            <>
                                <span>{stats.topEmoji.emoji}</span>
                                <span className="text-xs font-normal text-slate-400">({stats.topEmoji.count} lần)</span>
                            </>
                        ) : (<span className="text-sm font-medium text-slate-400">Chưa có</span>)}
                    </div>
                </div>
            </div>
            <div className="[background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:1.5rem_1.75rem] shadow-xs flex flex-col gap-4">
                <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">
                    Top 5 cuộc trò chuyện nhiều tin nhất
                </h3>
                {topConversations.length === 0 ? (
                    <p className="m-0 text-sm text-slate-400">Chưa có tin nhắn nào được tải. Hãy mở một cuộc trò chuyện hoặc bấm Tải thêm lịch sử bên dưới.</p>
                ) : (
                    <div className="flex flex-col gap-3">
                        {topConversations.map((conv, idx) => {
                            const pct = Math.max(6, Math.round((conv.count / maxConvCount) * 100))
                            return (
                                <div key={conv.key} className="flex items-center gap-3">
                                    <span className="w-6 text-xs font-bold text-slate-400 text-right shrink-0">#{idx + 1}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between text-xs mb-1 gap-2">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                    {formatConvName(conv.name, conv.type)}
                                                </span>
                                                {conv.type === 1 && (<span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-[10px] font-semibold shrink-0">Nhóm</span>)}
                                            </div>
                                            <span className="text-slate-500 dark:text-slate-400 shrink-0">
                                                {conv.count} tin
                                            </span>
                                        </div>
                                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                            <div className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300" style={{ width: `${pct}%` }}/>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Dựa trên {stats.totalMessages} tin gần nhất
                    </span>
                    <button type="button" disabled={!canLoadMore} onClick={handleLoadMore} className="px-4 py-2 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5">
                        {isLoadingMore && <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />}
                        <span>{messages.length === 0 || hasMoreMessages ? 'Tải thêm lịch sử' : 'Đã tải hết lịch sử'}</span>
                    </button>
                </div>
            </div>
        </div>
    )
}