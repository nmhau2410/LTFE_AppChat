import { useEffect, useMemo, useState } from 'react'
import { useStore } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getPeopleChatMes, getRoomChatMes, refreshConversationList } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName, isClearedFromHistory, isHiddenMessage } from '@/store/slices/uiSlice'
import { computeChatStats, computeDailyHourlyCounts, loadAllConversationStats, mergeChatStats, saveConversationStats, toDayKey } from '@/utils/chatStats'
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
const daysAgoKey = (now: number, days: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - days)
    return toDayKey(d.getTime())
}
const formatDayKey = (key: string) => key.split('-').reverse().join('/')
const dateInputClass = 'flex-1 min-w-0 h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none'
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
                        daily: computeDailyHourlyCounts(myMessages),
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
    const [range, setRange] = useState<StatsRange>('all')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [now, setNow] = useState(() => Date.now())
    const todayKey = toDayKey(now)
    const fromKey = range === 'today' ? todayKey : range === '7' ? daysAgoKey(now, 6) : range === '30' ? daysAgoKey(now, 29) : range === 'custom' ? from : ''
    const toKey = range === 'custom' ? to : ''
    const isFiltered = fromKey !== '' || toKey !== ''
    const rangeLabel = range === 'today' ? 'hôm nay' : range === '7' ? 'trong 7 ngày qua' : range === '30' ? 'trong 30 ngày qua' : from && to ? `từ ${formatDayKey(from)} đến ${formatDayKey(to)}` : from ? `từ ${formatDayKey(from)} đến nay` : to ? `đến hết ${formatDayKey(to)}` : ''
    const changeRange = (next: StatsRange) => {
        setNow(Date.now())
        setRange(next)
    }
    const { stats, counts } = useMemo(() => {
        if (!isFiltered) return { stats: mergeChatStats(conversationEntries.map((e) => e.stats), currentUser), counts: conversationEntries.map((e) => ({ key: e.key, name: e.name, type: e.type, count: e.stats.totalMessages })) }
        const hourlyCounts = Array.from({ length: 24 }, () => 0)
        const filteredCounts = conversationEntries.map((entry) => {
            let count = 0
            for (const [day, hours] of Object.entries(entry.daily ?? {})) {
                if ((fromKey && day < fromKey) || (toKey && day > toKey)) continue
                hours.forEach((n, h) => { hourlyCounts[h] += n; count += n })
            }
            return { key: entry.key, name: entry.name, type: entry.type, count }
        })
        const peakHour = hourlyCounts.reduce<number | null>((best, n, h) => (n > 0 && (best === null || n > hourlyCounts[best]) ? h : best), null)
        return { stats: { mySentCount: filteredCounts.reduce((sum, c) => sum + c.count, 0), peakHour }, counts: filteredCounts }
    }, [conversationEntries, currentUser, isFiltered, fromKey, toKey])
    const topConversations = useMemo(() => counts.filter((item) => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 5), [counts])
    const conversationCount = isFiltered ? counts.filter((item) => item.count > 0).length : statsConversations.length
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
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Tổng hợp tin nhắn bạn đã gửi trong các cuộc trò chuyện{rangeLabel && ` ${rangeLabel}`}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <select value={range} onChange={(e) => changeRange(e.target.value as StatsRange)} aria-label="Lọc thống kê theo ngày" className={`h-8 px-3 rounded-full border text-xs outline-none cursor-pointer ${range !== 'all' ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
                    <option value="all" className="font-normal">Tất cả thời gian</option>
                    <option value="today" className="font-normal">Hôm nay</option>
                    <option value="7" className="font-normal">7 ngày qua</option>
                    <option value="30" className="font-normal">30 ngày qua</option>
                    <option value="custom" className="font-normal">Tự chọn…</option>
                </select>
                {range === 'custom' && <div className="flex flex-1 min-w-60 max-w-sm items-center gap-1.5">Từ<input type="date" value={from} max={to || todayKey} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" className={dateInputClass} />đến<input type="date" value={to} min={from} max={todayKey} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" className={dateInputClass} /></div>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Số tin đã gửi</div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.mySentCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{isFiltered ? 'Số cuộc trò chuyện đã nhắn' : 'Số cuộc trò chuyện'}</div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{conversationCount}</div>
                </div>
                <div className="p-4 rounded-2xl [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] shadow-xs">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Giờ hay nhắn</div>
                    <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                        {stats.peakHour !== null ? `${String(stats.peakHour).padStart(2, '0')}:00` : '--:--'}
                    </div>
                </div>
            </div>
            <div className="[background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:1.5rem_1.75rem] shadow-xs flex flex-col gap-4">
                <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">
                    Top 5 cuộc trò chuyện nhiều tin nhất
                </h3>
                {topConversations.length === 0 ? (
                    <p className="m-0 text-sm text-slate-400">{isScanning ? 'Đang tổng hợp tin nhắn của bạn...' : isFiltered ? 'Bạn không gửi tin nhắn nào trong khoảng thời gian này.' : 'Bạn chưa gửi tin nhắn nào.'}</p>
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
