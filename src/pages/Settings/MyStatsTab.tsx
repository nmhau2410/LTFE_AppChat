import { useEffect, useMemo, useState } from 'react'
import { useStore } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getPeopleChatMes, getRoomChatMes, refreshConversationList } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName, isClearedFromHistory, isHiddenMessage } from '@/store/slices/uiSlice'
import { computeChatStats, countStatsInRange, getDayKey, loadAllConversationStats, mergeChatStats, saveConversationStats } from '@/utils/chatStats'
import type { ChatMessageItem, ConversationItem } from '@/types/chat'
const PAGE_SIZE = 50
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 3000
interface StatsConversation {
    key: string
    name: string
    type: 0 | 1
}
const getStatsConversations = (conversations: ConversationItem[], secretChats: string[], owner: string | null): StatsConversation[] => {
    const ownerLower = owner?.trim().toLowerCase() ?? ''
    const items = conversations.filter((c) => c.name.trim()).map((c) => ({ key: getConversationPinKey(c.name, c.type), name: c.name, type: c.type }))
    const hasCloud = items.some((c) => c.type === 0 && c.name.trim().toLowerCase() === ownerLower)
    if (owner && ownerLower && !hasCloud) {
        items.push({ key: getConversationPinKey(owner, 0), name: owner.trim(), type: 0 })
    }
    return items.filter((c) => !secretChats.includes(c.key))
}
type StatsRange = 'all' | 'today' | '7' | '30' | 'custom'
const RANGES: { key: StatsRange; label: string }[] = [{ key: 'all', label: 'Tất cả' }, { key: 'today', label: 'Hôm nay' }, { key: '7', label: '7 ngày qua' }, { key: '30', label: '30 ngày qua' }, { key: 'custom', label: 'Tự chọn' }]
const getPeakHour = (hours: number[]) => hours.reduce<number | null>((peak, n, h) => (n > 0 && (peak === null || n > hours[peak]) ? h : peak), null)
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fetchAllConversationMessages = async (dispatch: AppDispatch, conversation: StatsConversation, isCancelled: () => boolean) => {
    const messagesById = new Map<number, ChatMessageItem>()
    for (let page = 1; !isCancelled(); page++) {
        const pageMessages = conversation.type === 1
            ? (await dispatch(getRoomChatMes({ name: conversation.name, page })).unwrap()).chatMess
            : (await dispatch(getPeopleChatMes({ name: conversation.name, page })).unwrap()).chatMess
        for (const message of pageMessages) messagesById.set(message.id, message)
        if (pageMessages.length < PAGE_SIZE) break
    }
    return Array.from(messagesById.values())
}
const fetchWithRetry = async (dispatch: AppDispatch, conversation: StatsConversation, isCancelled: () => boolean) => {
    for (let attempt = 0; ; attempt++) {
        try {
            return await fetchAllConversationMessages(dispatch, conversation, isCancelled)
        } catch (error) {
            if (attempt >= MAX_RETRIES || isCancelled()) throw error
            await wait(RETRY_DELAY_MS)
        }
    }
}
export default function MyStatsTab() {
    const dispatch = useAppDispatch()
    const store = useStore<RootState>()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const conversations = useAppSelector((state) => state.chat.conversations)
    const chatStatus = useAppSelector((state) => state.chat.status)
    const [isListReady, setIsListReady] = useState(false)
    const [savedStats, setSavedStats] = useState(() => ({ owner: currentUser, entries: loadAllConversationStats(currentUser) }))
    const [finishedOwner, setFinishedOwner] = useState<string | null>(null)
    const [range, setRange] = useState<StatsRange>('all')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [today] = useState(() => getDayKey(Date.now()))
    if (!isListReady && chatStatus === 'succeeded') setIsListReady(true)
    if (savedStats.owner !== currentUser) setSavedStats({ owner: currentUser, entries: loadAllConversationStats(currentUser) })
    useEffect(() => {
        if (conversations.length === 0 && chatStatus === 'idle') {
            void dispatch(refreshConversationList())
        }
    }, [conversations.length, chatStatus, dispatch])
    useEffect(() => {
        if (!isListReady || !currentUser) return
        let cancelled = false
        const isCancelled = () => cancelled || store.getState().user.currentUser !== currentUser
        const ownerLower = currentUser.trim().toLowerCase()
        const scanConversations = async () => {
            const snapshot = store.getState()
            const targets = getStatsConversations(snapshot.chat.conversations, snapshot.ui.secretChats, currentUser)
            for (const conversation of targets) {
                if (isCancelled()) return
                try {
                    const messages = await fetchWithRetry(dispatch, conversation, isCancelled)
                    if (isCancelled()) return
                    const { hidden, historyClearedAt } = store.getState().ui
                    const myMessages = messages.filter((m) => m.name.trim().toLowerCase() === ownerLower && !isHiddenMessage(hidden, m) && !isClearedFromHistory(historyClearedAt[conversation.key], m.createAt))
                    saveConversationStats(currentUser, conversation.key, {
                        name: conversation.name,
                        type: conversation.type,
                        stats: computeChatStats(myMessages, { currentUser }),
                    })
                    setSavedStats({ owner: currentUser, entries: loadAllConversationStats(currentUser) })
                } catch (error) {
                    console.error(`Không thể thống kê tin nhắn của ${conversation.name}:`, error)
                }
            }
            if (!isCancelled()) setFinishedOwner(currentUser)
        }
        void scanConversations()
        return () => {
            cancelled = true
        }
    }, [isListReady, currentUser, dispatch, store])
    const statsConversations = useMemo(() => getStatsConversations(conversations, secretChats, currentUser), [conversations, secretChats, currentUser])
    const conversationEntries = useMemo(() => statsConversations.flatMap((c) => savedStats.entries[c.key] ? [{ key: c.key, ...savedStats.entries[c.key] }] : []), [statsConversations, savedStats])
    const stats = useMemo(() => mergeChatStats(conversationEntries.map((e) => e.stats), currentUser), [conversationEntries, currentUser])
    const daysBack = (n: number) => getDayKey(new Date(`${today}T00:00`).getTime() - n * 86400000)
    const rangeFrom = range === 'today' ? today : range === '7' ? daysBack(6) : range === '30' ? daysBack(29) : range === 'custom' ? from || '0000' : '0000'
    const rangeTo = range === 'custom' && to ? to : '9999'
    const rangeEntries = useMemo(() => conversationEntries.map((e) => ({ ...e, ...(range === 'all' ? { count: e.stats.totalMessages, hourlyCounts: e.stats.hourlyCounts } : countStatsInRange(e.stats, rangeFrom, rangeTo)) })), [conversationEntries, range, rangeFrom, rangeTo])
    const sentCount = rangeEntries.reduce((sum, e) => sum + e.count, 0)
    const peakHour = getPeakHour(rangeEntries.reduce((sum, e) => sum.map((n, h) => n + (e.hourlyCounts[h] ?? 0)), Array.from({ length: 24 }, () => 0)))
    const topConversations = useMemo(() => {
        return rangeEntries.map((entry) => ({
                key: entry.key,
                name: entry.name,
                type: entry.type,
                count: entry.count,
            })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)
    }, [rangeEntries])
    const conversationCount = range === 'all' ? statsConversations.length : rangeEntries.filter((e) => e.count > 0).length
    const maxConvCount = topConversations[0]?.count || 1
    const isScanning = Boolean(currentUser) && finishedOwner !== currentUser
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
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Tổng hợp tin nhắn bạn đã gửi trong các cuộc trò chuyện</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {RANGES.map((r) => <button key={r.key} type="button" onClick={() => setRange(r.key)} aria-pressed={range === r.key} className={`h-8 px-3.5 rounded-full border text-xs font-semibold cursor-pointer ${range === r.key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 dark:border-slate-700 bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{r.label}</button>)}
                {range === 'custom' && <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">Từ<input type="date" value={from} max={to || today} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" className="h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none" />đến<input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" className="h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none" /></div>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Số tin đã gửi</div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{range === 'all' ? stats.mySentCount : sentCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{range === 'all' ? 'Số cuộc trò chuyện' : 'Cuộc trò chuyện đã nhắn'}</div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{conversationCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Giờ hay nhắn</div>
                    <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                        {peakHour !== null ? `${String(peakHour).padStart(2, '0')}:00` : '--:--'}
                    </div>
                </div>
            </div>
            <div className="[background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:1.5rem_1.75rem] shadow-xs flex flex-col gap-4">
                <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">
                    Top 5 cuộc trò chuyện nhiều tin nhất
                </h3>
                {topConversations.length === 0 ? (
                    <p className="m-0 text-sm text-slate-400">{isScanning ? 'Đang tổng hợp tin nhắn của bạn...' : range === 'all' ? 'Bạn chưa gửi tin nhắn nào.' : 'Không có tin nhắn nào trong khoảng thời gian này.'}</p>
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
            </div>
        </div>
    )
}
