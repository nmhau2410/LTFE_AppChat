import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import MainSidebar from '@/components/layout/MainSidebar'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { parseDateSafe, refreshConversationList, sendChat, setCurrentChatTarget } from '@/store/slices/chatSlice'
import { createRoomId, getCallConfig, getCallKey, getCallStartTime, isCallEnded, markMissedSeen, startCall, type CallRecord } from '@/store/slices/callSlice'
import { getConversationPinKey, getDisplayName } from '@/store/slices/uiSlice'
import { createCallPayload, formatCallDuration } from '@/utils/messageUtil'

const PALETTES = [{ bg: '#dbe4ff', color: '#1d4ed8' }, { bg: '#dbeafe', color: '#2563eb' }, { bg: '#d1fae5', color: '#059669' }, { bg: '#e0e7ff', color: '#3730a3' }, { bg: '#fef3c7', color: '#b45309' }, { bg: '#fce7f3', color: '#be185d' }]
const getPalette = (name: string) => {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    return PALETTES[Math.abs(hash) % PALETTES.length]
}
const pad = (n: number) => String(n).padStart(2, '0')
const formatClock = (time: number) => { const d = new Date(time); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const getDayLabel = (time: number) => {
    const d = new Date(time)
    const today = new Date()
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
    if (d.toDateString() === today.toDateString()) return 'Hôm nay'
    if (d.toDateString() === yesterday.toDateString()) return 'Hôm qua'
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
type CallTab = 'all' | 'missed' | 'out' | 'in'
const TABS: { key: CallTab; label: string; icon: string }[] = [{ key: 'all', label: 'Tất cả cuộc gọi', icon: 'fa-clock-rotate-left' }, { key: 'missed', label: 'Cuộc gọi nhỡ', icon: 'fa-phone-slash' }, { key: 'out', label: 'Cuộc gọi đi', icon: 'fa-arrow-right -rotate-45' }, { key: 'in', label: 'Cuộc gọi đến', icon: 'fa-arrow-left -rotate-45' }]
const KINDS: { key: 'all' | 'voice' | 'video'; label: string; icon: string }[] = [{ key: 'all', label: 'Tất cả', icon: '' }, { key: 'voice', label: 'Thoại', icon: 'fa-phone' }, { key: 'video', label: 'Video', icon: 'fa-video' }]
const getCallRow = (record: CallRecord, me: string, now: number) => {
    const caller = record.caller?.toLowerCase() ?? ''
    const joins = Object.entries(record.joins)
    const others = joins.filter(([name]) => name.toLowerCase() !== caller).map(([, time]) => parseDateSafe(time)).filter((t) => t > 0)
    const start = parseDateSafe(record.startAt) || getCallStartTime(record.roomId)
    const isOut = caller === me
    const last = Object.values(record.last ?? {})
    const isLive = !isCallEnded(record.roomId, now, { hasEnd: Boolean(record.endAt), hasAnswer: others.length > 0, allLeft: last.length > 0 && last.every((p) => !p.inCall) })
    const isMissed = !isOut && !isLive && !joins.some(([name]) => name.toLowerCase() === me)
    const end = parseDateSafe(record.endAt)
    const note = isLive ? 'Đang diễn ra' : others.length === 0 ? (isOut ? 'Không ai trả lời' : '') : end > 0 ? formatCallDuration(end - Math.min(...others)) : ''
    return { start, isOut, isLive, isMissed, note, endTime: end || start }
}
export default function Calls() {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const history = useAppSelector((state) => state.call.history)
    const missedSeenAt = useAppSelector((state) => state.call.missedSeenAt)
    const chatSeen = useAppSelector((state) => state.call.chatSeen)
    const activeCall = useAppSelector((state) => state.call.call)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const authStatus = useAppSelector((state) => state.user.authStatus)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const [tab, setTab] = useState<CallTab>('all')
    const [kind, setKind] = useState<'all' | 'voice' | 'video'>('all')
    const [keyword, setKeyword] = useState('')
    const [now, setNow] = useState(() => Date.now())
    const listRef = useRef<HTMLDivElement>(null)
    useEffect(() => {listRef.current?.scrollTo({ top: 0 })}, [tab, kind, keyword])
    useEffect(() => {if (authStatus === 'authenticated') void dispatch(refreshConversationList())}, [authStatus, dispatch])
    const rows = useMemo(() => {
        const me = currentUser?.trim().toLowerCase() ?? ''
        return Object.values(history).filter((r) => r.caller && !secretChats.includes(getConversationPinKey(r.name, r.type))).map((r) => ({ record: r, ...getCallRow(r, me, now) })).sort((a, b) => b.start - a.start)
    }, [history, currentUser, now, secretChats])
    const hasLiveCall = rows.some((r) => r.isLive)
    useEffect(() => {const timer = setInterval(() => setNow(Date.now()), hasLiveCall ? 10000 : 30000); return () => clearInterval(timer)}, [hasLiveCall])
    const unseenMissed = rows.filter((r) => r.isMissed && r.start > missedSeenAt && r.endTime > (chatSeen[getCallKey(r.record.name, r.record.type)] ?? 0)).length
    useEffect(() => {if (tab === 'missed' && unseenMissed > 0) dispatch(markMissedSeen())}, [tab, unseenMissed, dispatch])
    const inTab = (row: (typeof rows)[number], key: CallTab) => key === 'all' || (key === 'missed' && row.isMissed) || (key === 'out' && row.isOut) || (key === 'in' && !row.isOut && !row.isMissed)
    const getCallName = (record: CallRecord) => record.type === 1 ? record.name : getDisplayName(nicknames, record.name)
    const word = keyword.trim().toLowerCase()
    const shown = rows.filter((r) => inTab(r, tab) && (kind === 'all' || (kind === 'video') === Boolean(r.record.video)) && (!word || r.record.name.toLowerCase().includes(word) || getCallName(r.record).toLowerCase().includes(word)))
    const groups = shown.reduce<{ label: string; items: typeof shown }[]>((list, row) => {
        const label = getDayLabel(row.start)
        const last = list[list.length - 1]
        if (last?.label === label) last.items.push(row)
        else list.push({ label, items: [row] })
        return list
    }, [])
    const handleCallBack = (record: CallRecord) => {
        if (!currentUser) return
        if (activeCall) return toast.error('Bạn đang trong một cuộc gọi khác')
        if (!getCallConfig()) return toast.error('Chưa cấu hình dịch vụ gọi thoại')
        const target = { name: record.name, type: record.type }
        const roomId = createRoomId()
        const isVideo = Boolean(record.video)
        dispatch(setCurrentChatTarget(target))
        dispatch(sendChat({ text: createCallPayload(currentUser, roomId, isVideo), target })).unwrap().catch(() => toast.error('Không thể bắt đầu cuộc gọi'))
        dispatch(startCall({ roomId, isGroup: record.type === 1, name: record.name, isCaller: true, caller: currentUser, isVideo }))
        navigate('/chat')
    }
    const tabTitle = TABS.find((t) => t.key === tab)?.label ?? 'Tất cả cuộc gọi'
    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            <MainSidebar />
            <aside className="w-72 lg:w-80 shrink-0 bg-white border-r border-slate-200 flex flex-col dark:bg-slate-900 dark:border-slate-800">
                <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-2.5 h-9 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 dark:bg-slate-800 dark:focus-within:bg-slate-900">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" aria-hidden="true" />
                        <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm theo tên người, nhóm..." aria-label="Tìm cuộc gọi" className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-slate-800 placeholder:text-slate-400 dark:text-slate-100" />
                        {keyword && <button type="button" onClick={() => setKeyword('')} className="text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer p-0" aria-label="Xóa tìm kiếm"><i className="fa-solid fa-xmark text-xs" aria-hidden="true" /></button>}
                    </div>
                </div>
                <nav className="flex-1 py-2 flex flex-col gap-0.5" aria-label="Lọc cuộc gọi">
                    {TABS.map((t) => {
                        return <button key={t.key} type="button" onClick={() => setTab(t.key)} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium border-0 cursor-pointer text-left transition ${tab === t.key ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' : 'bg-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'}`}><i className={`fa-solid ${t.icon} w-5 text-center ${t.key === 'missed' ? 'text-red-500' : ''}`} aria-hidden="true" /><span className="flex-1">{t.label}</span>{t.key === 'missed' && unseenMissed > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">{unseenMissed}</span>}</button>
                    })}
                </nav>
            </aside>
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
                <header className="shrink-0 px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 dark:bg-slate-900 dark:border-slate-800">
                    <div className="flex items-center gap-2.5"><i className="fa-solid fa-phone text-slate-600 dark:text-slate-300" aria-hidden="true" /><h1 className="text-base font-bold m-0">{tabTitle}</h1><span className="text-sm text-slate-400">({shown.length})</span></div>
                    <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800" role="tablist" aria-label="Loại cuộc gọi">
                        {KINDS.map((k) => <button key={k.key} type="button" role="tab" aria-selected={kind === k.key} onClick={() => setKind(k.key)} className={`flex items-center gap-1.5 px-3 py-1 rounded-md border-0 text-xs font-semibold cursor-pointer ${kind === k.key ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm' : 'bg-transparent text-slate-500 dark:text-slate-400'}`}>{k.icon && <i className={`fa-solid ${k.icon}`} aria-hidden="true" />}{k.label}</button>)}
                    </div>
                </header>
                <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-5">
                    {groups.length === 0 ? <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-400"><span className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-phone-slash text-2xl" aria-hidden="true" /></span><span className="text-sm">{word ? 'Không tìm thấy cuộc gọi nào' : tab === 'missed' ? 'Không có cuộc gọi nhỡ' : 'Chưa có cuộc gọi nào'}</span></div> : groups.map((group) => (
                        <section key={group.label} className="mb-5">
                            <h2 className="m-0 mb-2 px-1 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{group.label}</h2>
                            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                                {group.items.map(({ record, start, isOut, isLive, isMissed, note }) => {
                                    const palette = getPalette(record.name)
                                    const callName = getCallName(record)
                                    const label = isMissed ? 'Cuộc gọi nhỡ' : isOut ? 'Cuộc gọi đi' : 'Cuộc gọi đến'
                                    return (
                                        <button key={record.roomId} type="button" onClick={() => handleCallBack(record)} title={`Gọi lại ${callName}`} className="group w-full flex items-center gap-3 px-4 py-3 border-0 border-b border-slate-100 last:border-b-0 dark:border-slate-800 bg-transparent text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                                            <span className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-sm" style={{ backgroundColor: palette.bg, color: palette.color }}>{record.type === 1 ? <i className="fa-solid fa-user-group text-xs" aria-hidden="true" /> : callName.charAt(0).toUpperCase()}</span>
                                            <span className="flex-1 min-w-0 flex flex-col">
                                                <span className={`text-sm font-semibold truncate ${isMissed ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>{callName}</span>
                                                <span className={`text-xs flex items-center gap-1.5 ${isMissed ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                                                    <i className={`fa-solid ${isMissed ? 'fa-phone-slash' : isOut ? 'fa-arrow-right -rotate-45' : 'fa-arrow-left -rotate-45'} text-[10px]`} aria-hidden="true" />
                                                    {label} · {record.video ? 'Video' : 'Thoại'}{note && <span className={isLive ? 'text-emerald-600 dark:text-emerald-400 font-medium' : ''}>· {note}</span>}
                                                </span>
                                            </span>
                                            <span className="text-xs text-slate-400 shrink-0">{formatClock(start)}</span>
                                            <span className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/40"><i className={`fa-solid ${record.video ? 'fa-video' : 'fa-phone'} text-sm`} aria-hidden="true" /></span>
                                        </button>
                                    )
                                })}
                            </div>
                        </section>
                    ))}
                </div>
            </main>
        </div>
    )
}
