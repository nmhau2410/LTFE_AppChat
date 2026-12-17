import { createAsyncThunk, createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit'
import ws from '@/services/websocket/WebSocketInstance'
import { WsEvent } from '@/types/websocket'
import type { ChatMessageItem } from '@/types/chat'
import { encodeEmoji, parseSystemMessage } from '@/utils/messageUtil'
import { backupRestored, login, logoutUser, restoreSession, sessionExpired } from './userSlice'
import { getPeopleChatMes, getRoomChatMes, messagesFetched, parseDateSafe, receiveChatMessage, retrySendChat, sendChat } from './chatSlice'

export interface CallInfo {
    roomId: string
    isGroup: boolean
    name: string
    isCaller?: boolean
    caller: string
    isVideo?: boolean
}
export interface CallRecord { roomId: string; name: string; type: 0 | 1; caller?: string; video?: boolean; startAt?: string; endAt?: string; joins: Record<string, string>; last?: Record<string, { time: string; inCall: boolean }> }
type CallSignal = 'call_join' | 'call_leave' | 'call_end'
const initialState: { call: CallInfo | null; owner: string | null; history: Record<string, CallRecord>; missedSeenAt: number; chatSeen: Record<string, number> } = { call: null, owner: null, history: {}, missedSeenAt: 0, chatSeen: {} }
const getNow = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
const getEndMessage = (call: CallInfo) => JSON.stringify({ systemAction: 'call_end', roomId: call.roomId, text: call.isVideo ? 'Cuộc gọi video đã kết thúc' : 'Cuộc gọi thoại đã kết thúc' })
export const getCallMessage = (call: CallInfo, action: CallSignal, user: string) => action === 'call_end' ? getEndMessage(call) : JSON.stringify({ systemAction: action, roomId: call.roomId, text: `${user} ${action === 'call_join' ? 'đã tham gia' : 'đã rời'} cuộc gọi` })
export const sendCallMessageNow = (call: CallInfo, mes: string) => {
    try {ws.send(WsEvent.SEND_CHAT, { type: call.isGroup ? 'room' : 'people', to: call.name, mes: encodeEmoji(mes) }); return true} catch {return false}
}
export const sendCallEndNow = (call: CallInfo) => sendCallMessageNow(call, getEndMessage(call))
export const sendCallSignal = createAsyncThunk<boolean, { call: CallInfo; action: CallSignal }, { state: { user: { currentUser: string | null } } }>('call/sendCallSignal', async ({ call, action }, { dispatch, getState }) => {
    const currentUser = getState().user.currentUser
    if (!currentUser) return false
    const mes = getCallMessage(call, action, currentUser)
    if (!sendCallMessageNow(call, mes)) return false
    dispatch(receiveChatMessage({ message: { id: Date.now(), name: currentUser, to: call.name, mes, createAt: getNow(), type: call.isGroup ? 1 : 0 }, currentUser }))
    return true
})
export const sendCallEnd = (call: CallInfo) => sendCallSignal({ call, action: 'call_end' })
export const createRoomId = () => `yumechat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
export const CALL_LIMIT_MS = 2 * 60 * 60 * 1000
export const NO_ANSWER_MS = 60 * 1000
export const getCallStartTime = (roomId: string) => Number(roomId.split('_')[1]) || 0
export const isCallEnded = (roomId: string, now: number, { hasEnd, hasAnswer, allLeft }: { hasEnd: boolean; hasAnswer: boolean; allLeft: boolean }) => {
    const passed = now - getCallStartTime(roomId)
    return hasEnd || allLeft || passed >= CALL_LIMIT_MS || (!hasAnswer && passed >= NO_ANSWER_MS)
}
export const getCallConfig = () => {
    const appId = Number(import.meta.env.VITE_ZEGO_APP_ID)
    const secret = import.meta.env.VITE_ZEGO_SERVER_SECRET
    return appId && secret ? { appId, secret } : null
}
const getHistoryKey = (owner: string) => `yumechat_calls_${owner.trim().toLowerCase()}`
const loadHistory = (owner: string): Record<string, CallRecord> => {
    try {const data = JSON.parse(localStorage.getItem(getHistoryKey(owner)) ?? '{}'); return data && typeof data === 'object' && !Array.isArray(data) ? data : {}} catch {return {}}
}
const saveHistory = (owner: string, history: Record<string, CallRecord>) => {
    const keep = Object.values(history).sort((a, b) => getCallStartTime(b.roomId) - getCallStartTime(a.roomId)).slice(0, 200)
    try {localStorage.setItem(getHistoryKey(owner), JSON.stringify(Object.fromEntries(keep.map((r) => [r.roomId, r]))))} catch {}
}
const getSeenKey = (owner: string) => `yumechat_calls_seen_${owner.trim().toLowerCase()}`
export const getCallKey = (name: string, type: 0 | 1) => `${type}-${name.trim().toLowerCase()}`
const loadSeen = (owner: string) => {
    try {
        const data = JSON.parse(localStorage.getItem(getSeenKey(owner)) ?? '{}')
        if (typeof data === 'number') return { all: data, chats: {} }
        return { all: Number(data?.all) || 0, chats: data?.chats && typeof data.chats === 'object' ? data.chats as Record<string, number> : {} }
    } catch {return { all: 0, chats: {} }}
}
const saveSeen = (state: typeof initialState) => {try {if (state.owner) localStorage.setItem(getSeenKey(state.owner), JSON.stringify({ all: state.missedSeenAt, chats: state.chatSeen }))} catch {}}
const resetCall = (s: typeof initialState) => {s.call = null; s.owner = null; s.history = {}; s.missedSeenAt = 0; s.chatSeen = {}}
const isEarlier = (time: string, old?: string) => !old || parseDateSafe(time) < parseDateSafe(old)
const addCallMessages = (state: typeof initialState, list: ChatMessageItem[]) => {
    const owner = state.owner?.trim().toLowerCase()
    if (!owner) return
    let changed = false
    list.forEach((m) => {
        const sys = parseSystemMessage(m.mes)
        const roomId = sys.raw?.roomId
        if (!sys.isSystem || typeof roomId !== 'string' || !['call', 'call_join', 'call_leave', 'call_end'].includes(sys.action ?? '')) return
        const name = m.type === 1 || m.name.trim().toLowerCase() === owner ? m.to.trim() : m.name.trim()
        const record = state.history[roomId] ?? (state.history[roomId] = { roomId, name, type: m.type, joins: {} })
        if (sys.action === 'call' && !record.caller) {record.caller = m.name.trim(); record.video = sys.raw?.video === true; record.startAt = m.createAt; changed = true}
        if (sys.action === 'call_join' && isEarlier(m.createAt, record.joins[m.name.trim()])) {record.joins[m.name.trim()] = m.createAt; changed = true}
        if (sys.action === 'call_join' || sys.action === 'call_leave') {
            const user = m.name.trim().toLowerCase()
            const inCall = sys.action === 'call_join'
            const old = record.last?.[user]
            const diff = old ? parseDateSafe(m.createAt) - parseDateSafe(old.time) : 1
            if (diff > 0 || (diff === 0 && old?.inCall && !inCall)) {record.last = { ...record.last, [user]: { time: m.createAt, inCall } }; changed = true}
        }
        if (sys.action === 'call_end' && isEarlier(m.createAt, record.endAt)) {record.endAt = m.createAt; changed = true}
    })
    if (changed) saveHistory(state.owner as string, state.history)
}
export const getCallState = (record: CallRecord, user: string | null, now: number) => {
    const me = user?.trim().toLowerCase() ?? ''
    const caller = record.caller?.toLowerCase() ?? ''
    const joins = Object.entries(record.joins)
    const answered = joins.filter(([name]) => name.toLowerCase() !== caller).map(([, time]) => parseDateSafe(time)).filter((t) => t > 0)
    const last = Object.values(record.last ?? {})
    const start = parseDateSafe(record.startAt) || getCallStartTime(record.roomId)
    const end = parseDateSafe(record.endAt)
    const isOut = caller === me
    const isLive = !isCallEnded(record.roomId, now, { hasEnd: Boolean(record.endAt), hasAnswer: answered.length > 0, allLeft: last.length > 0 && last.every((p) => !p.inCall) })
    const isMissed = Boolean(caller) && !isOut && !isLive && !joins.some(([name]) => name.toLowerCase() === me)
    return { start, end, endTime: end || start, answered, isOut, isLive, isMissed }
}
export const getUnseenMissedCalls = (call: typeof initialState, user: string | null, now: number) => Object.values(call.history).map((record) => ({ record, ...getCallState(record, user, now) })).filter((r) => r.isMissed && r.start > call.missedSeenAt && r.endTime > (call.chatSeen[getCallKey(r.record.name, r.record.type)] ?? 0))
export const selectMissedCount = (state: { call: typeof initialState; user: { currentUser: string | null }; ui: { secretChats: string[]; blocked: string[] } }, now: number) => getUnseenMissedCalls(state.call, state.user.currentUser, now).filter(({ record }) => !state.ui.secretChats.includes(getCallKey(record.name, record.type)) && !state.ui.blocked.includes(record.caller?.toLowerCase() ?? '')).length
const callSlice = createSlice({
    name: 'call',
    initialState,
    reducers: {
        startCall: (state, action: PayloadAction<CallInfo>) => {if (!state.call) state.call = action.payload},
        endCall: (state) => {state.call = null},
        markMissedSeen: (state) => {if (state.owner) {state.missedSeenAt = Date.now(); saveSeen(state)}},
        markChatCallsSeen: (state, action: PayloadAction<{ key: string; time: number }>) => {if (state.owner) {state.chatSeen[action.payload.key] = action.payload.time; saveSeen(state)}},
    },
    extraReducers: (b) => {
        b.addCase(logoutUser.pending, resetCall)
            .addCase(sessionExpired, resetCall)
            .addCase(messagesFetched, (s, a) => addCallMessages(s, a.payload))
            .addCase(receiveChatMessage, (s, a) => addCallMessages(s, ['message' in a.payload ? a.payload.message : a.payload]))
            .addMatcher(isAnyOf(login.fulfilled, restoreSession.fulfilled, backupRestored), (s, a) => {s.owner = a.payload.user; s.history = loadHistory(a.payload.user); const seen = loadSeen(a.payload.user); s.missedSeenAt = seen.all; s.chatSeen = seen.chats})
            .addMatcher(isAnyOf(getRoomChatMes.fulfilled, getPeopleChatMes.fulfilled), (s, a) => addCallMessages(s, a.payload.chatMess))
            .addMatcher(isAnyOf(sendChat.fulfilled, retrySendChat.fulfilled), (s, a) => addCallMessages(s, [a.payload.message]))
    },
})
export const { startCall, endCall, markMissedSeen, markChatCallsSeen } = callSlice.actions
export default callSlice.reducer
