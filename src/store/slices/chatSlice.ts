import type { MessageEffect } from '@/utils/chatEffect'
import { createAction, createAsyncThunk, createSlice, isAnyOf, type PayloadAction, type ThunkAction, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit'
import ws, { WsConnectionError, WsServerError } from '@/services/websocket/WebSocketInstance'
import { WsEvent, type SendChatPayload } from '@/types/websocket'
import type { ConversationItem, ChatTarget ,ChatMessageItem, RoomUser, RoomChatMesResponseData, GetRoomChatMesPayload,GetPeopleChatMesPayload,} from '@/types/chat'
import { loadSession } from '@/utils/session'
import { backupRestored, login, logoutUser, restoreSession, sessionExpired } from './userSlice'
import { isUserBlockedForOwner } from './uiSlice'
import { isUserMentioned } from '@/utils/richText'
import { isClearedFromHistory, isHiddenMessage, type HiddenMessage } from './uiSlice'
import { createMessagePayload, decodeEmoji, encodeEmoji, extractMessageContent, formatPreviewMessage, isCallSignal, isPinAction, parseSystemMessage, type ReplyToData } from '@/utils/messageUtil'
import { uploadImageToCloudinary, uploadVideoToCloudinary, uploadRawFileToCloudinary, type UploadedFileInfo } from '@/services/upload/uploadService'
import { deleteOutgoingMessage, loadOutgoingMessage, loadOutgoingMessages, saveOutgoingMessage, type StoredOutgoingMessage } from '@/utils/outboxStorage'
import toast from 'react-hot-toast'
function getNowFormatted(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
}
export function normalizeServerTimeToLocal(timeStr?: string): string {
    if (!timeStr) return ''
    const cleanStr = String(timeStr).trim()
    if (!cleanStr) return ''
    let date: Date
    if (cleanStr.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(cleanStr)) {
        date = new Date(cleanStr)
    } else {
        const withoutMs = cleanStr.replace(/\.\d+$/, '')
        date = new Date(withoutMs.replace(' ', 'T') + 'Z')
    }
    if (Number.isNaN(date.getTime())) {
        return cleanStr
    }
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}
export function isWithinTimeWindow(timeAStr: string, timeBStr: string, windowMs = 10000): boolean {
    const timeA = new Date(timeAStr).getTime()
    const timeB = new Date(timeBStr).getTime()
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB)) {
        return Math.abs(timeA - timeB) < windowMs
    }
    return timeAStr === timeBStr
}
export function parseDateSafe(timeStr?: string): number {
    if (!timeStr) return 0
    const parsed = new Date(timeStr.replace(' ', 'T')).getTime()
    if (!Number.isNaN(parsed)) return parsed
    const fallback = new Date(timeStr).getTime()
    return Number.isNaN(fallback) ? 0 : fallback
}
export function sortConversations(conversations: ConversationItem[]): ConversationItem[] {
    return [...conversations].sort((a, b) => {
        const timeA = parseDateSafe(a.actionTime)
        const timeB = parseDateSafe(b.actionTime)
        if (timeA !== timeB) {
            return timeB - timeA
        }
        return a.name.localeCompare(b.name)
    })
}
const CACHED_GROUP_AVATARS_KEY = 'yumechat_group_avatars'
export function loadCachedGroupAvatars(): Record<string, string> {
    try {
        const raw = localStorage.getItem(CACHED_GROUP_AVATARS_KEY)
        if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
        }
    } catch {}
    return {}
}
export function saveCachedGroupAvatars(avatars: Record<string, string>): void {
    try {
        localStorage.setItem(CACHED_GROUP_AVATARS_KEY, JSON.stringify(avatars))
    } catch {}
}
const getUnreadStorageKey = (owner: string) => `yumechat_unread_${owner}`

function loadUnreadCounts(owner: string): Record<string, number> {
    try {
        const raw = localStorage.getItem(getUnreadStorageKey(owner))
        if (!raw) return {}
        const parsed: unknown = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        return Object.fromEntries(
            Object.entries(parsed).filter(([, count]) => Number.isInteger(count) && count > 0),
        ) as Record<string, number>
    } catch (error) {
        console.error('Không thể đọc số tin chưa đọc:', error)
        return {}
    }
}

function saveUnreadCounts(owner: string | null, unread: Record<string, number>): void {
    if (!owner) return
    try {
        localStorage.setItem(getUnreadStorageKey(owner), JSON.stringify(unread))
    } catch (error) {
        console.error('Không thể lưu số tin chưa đọc:', error)
    }
}
const getReadMarksStorageKey = (owner: string) => `yumechat_read_marks_${owner}`

function loadReadMarks(owner: string): Record<string, number> {
    try {
        const raw = localStorage.getItem(getReadMarksStorageKey(owner))
        if (!raw) return {}
        const parsed: unknown = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        return Object.fromEntries(
            Object.entries(parsed).filter(([, time]) => Number.isFinite(time) && time > 0),
        ) as Record<string, number>
    } catch (error) {
        console.error('Không thể đọc mốc tin đã xem:', error)
        return {}
    }
}

function saveReadMarks(owner: string | null, readMarks: Record<string, number>): void {
    if (!owner) return
    try {
        localStorage.setItem(getReadMarksStorageKey(owner), JSON.stringify(readMarks))
    } catch (error) {
        console.error('Không thể lưu mốc tin đã xem:', error)
    }
}

export const countsAsUnread = (message: ChatMessageItem, owner: string | null) => {
    const isSelf = Boolean(owner && message.name.trim().toLowerCase() === owner.trim().toLowerCase())
    const system = parseSystemMessage(message.mes)
    const isCountedKind = !system.isSystem || system.action === 'call' || isPinAction(system.action) || system.action === 'poll' || system.action === 'contact_card' || system.action === 'location'
    return !isSelf && !isUserBlockedForOwner(owner, message.name) && isCountedKind
}

export function updateConversationList(conversations: ConversationItem[], targetName: string, targetType: 0 | 1, lastMessage: string, actionTime: string, lastSender?: string,): ConversationItem[] {
    const trimmedTarget = targetName.trim()
    if (!trimmedTarget) return conversations
    const existingIndex = conversations.findIndex((c) => c.type === targetType && c.name.trim().toLowerCase() === trimmedTarget.toLowerCase(),)
    const updatedItem: ConversationItem = existingIndex !== -1 ? {...conversations[existingIndex], name: conversations[existingIndex].name, actionTime, lastMessage, lastMessageAt: actionTime, lastSender,} : {name: trimmedTarget, type: targetType, actionTime, lastMessage, lastMessageAt: actionTime, lastSender,}
    return [updatedItem, ...conversations.filter((c) => !(c.type === targetType && c.name.trim().toLowerCase() === trimmedTarget.toLowerCase()),),]
}
export function sortChatMessages(messages: ChatMessageItem[]): ChatMessageItem[] {
    return [...messages].sort((a, b) => {
        const timeA = new Date(a.createAt).getTime()
        const timeB = new Date(b.createAt).getTime()
        if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
            return timeA - timeB
        }
        return a.id - b.id
    })
}
export const isPendingMessage = (message: ChatMessageItem) => message.id < 0

export const SEND_CHAT_DELIVERY_FAILED = 'Không thể gửi tin nhắn'

export function mergeChatMessages(
    existing: ChatMessageItem[],
    incoming: ChatMessageItem[],
): ChatMessageItem[] {
    const map = new Map<number, ChatMessageItem>()
    for (const msg of existing) {
        map.set(msg.id, msg)
    }
    for (const msg of incoming) {
        map.set(msg.id, msg)
    }
    return sortChatMessages(Array.from(map.values()))
}
const parseRoomChatMessages = (rawData: Record<string, unknown>, roomName: string): ChatMessageItem[] => {
    const rawMess = rawData.chatMess ?? rawData.chatData ?? []
    if (!Array.isArray(rawMess)) return []
    return (rawMess as Array<Record<string, unknown>>).map((m, idx) => ({
        id: Number(m.id ?? idx),
        name: String(m.name ?? m.own ?? ''),
        to: String(m.to ?? roomName),
        mes: decodeEmoji(String(m.mes ?? m.message ?? '')),
        createAt: normalizeServerTimeToLocal(String(m.createAt ?? m.createTime ?? '')),
        type: 1 as const,
    }))
}

const parsePeopleChatMessages = (rawData: unknown, partnerName: string): ChatMessageItem[] => {
    const data = rawData as Record<string, unknown> | undefined
    const rawMess = Array.isArray(rawData)
        ? rawData
        : Array.isArray(data?.chatData)
            ? data.chatData
            : Array.isArray(data?.chatMess)
                ? data.chatMess
                : []
    return (rawMess as Array<Record<string, unknown>>).map((m, idx) => ({
        id: Number(m.id ?? idx),
        name: String(m.name ?? m.sender ?? ''),
        to: String(m.to ?? partnerName),
        mes: decodeEmoji(String(m.mes ?? m.message ?? '')),
        createAt: normalizeServerTimeToLocal(String(m.createAt ?? m.createTime ?? '')),
        type: 0 as const,
    }))
}

const findLatestMessage = (messages: ChatMessageItem[]) =>
    messages.reduce<ChatMessageItem | undefined>(
        (latest, message) => (!latest || parseDateSafe(message.createAt) >= parseDateSafe(latest.createAt) ? message : latest),
        undefined,
    )

export const getUserList = createAsyncThunk<
    ConversationItem[], void, { rejectValue: string; state: { chat: ChatState } }
>('chat/getUserList', async (_, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<Array<Record<string, unknown>>>(WsEvent.GET_USER_LIST, {})
        const rawList = res.data ?? []
        return rawList.map((item) => ({
            name: String(item.name ?? ''),
            type: (item.type === 1 || item.type === '1' ? 1 : 0) as 0 | 1,
            actionTime: item.actionTime ? normalizeServerTimeToLocal(String(item.actionTime)) : undefined,
            lastMessage: item.lastMessage ? decodeEmoji(String(item.lastMessage)) : item.mes ? decodeEmoji(String(item.mes)) : item.message ? decodeEmoji(String(item.message)) : undefined,
        }))
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể lấy danh sách hội thoại')
    }
}, {
        condition: (_, {getState}) => {
            const {chat} = getState()
            if (chat.status === 'loading') {
                return false
            }
        }
})
const parseRoomUsers = (rawData: Record<string, unknown>): RoomUser[] => {
    const rawUsers = (rawData.user ?? rawData.userList ?? []) as Array<{ id: number; name: string }>
    if (!Array.isArray(rawUsers)) return []
    const users = rawUsers.map((u) => ({ id: Number(u.id), name: String(u.name ?? '') })).reverse()
    const ownerName = typeof rawData.own === 'string' ? rawData.own.trim().toLowerCase() : ''
    const owner = ownerName ? users.find((u) => u.name.trim().toLowerCase() === ownerName) : undefined
    return owner ? [owner, ...users.filter((u) => u !== owner)] : users
}
export const roomMembersLoaded = createAction<{ name: string; users: RoomUser[] }>('chat/roomMembersLoaded')
export const getRoomChatMes = createAsyncThunk<
    {
        name: string
        user: RoomUser[]
        chatMess: ChatMessageItem[]
        page: number
    },
    GetRoomChatMesPayload,
    { rejectValue: string }
>('chat/getRoomChatMes', async ({ name, page = 1 }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<RoomChatMesResponseData>(WsEvent.GET_ROOM_CHAT_MES, {
            name,
            page,
        })
        const rawData = (res.data ?? {}) as Record<string, unknown>
        const users = parseRoomUsers(rawData)
        const messages = parseRoomChatMessages(rawData, name)
        return {
            name: String(rawData.name ?? name),
            user: users,
            chatMess: messages,
            page,
        }
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Room not found or You not in room',
        )
    }
})
export const getPeopleChatMes = createAsyncThunk<
    {
        name: string
        chatMess: ChatMessageItem[]
        page: number
    },
    GetPeopleChatMesPayload,
    { rejectValue: string }
>('chat/getPeopleChatMes', async ({ name, page = 1 }, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<ChatMessageItem[] | Record<string, unknown>>(
            WsEvent.GET_PEOPLE_CHAT_MES,
            { name, page },
        )
        const messages = parsePeopleChatMessages(res.data, name)

        return {
            name,
            chatMess: messages,
            page,
        }
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Không thể tải tin nhắn trò chuyện',
        )
    }
})
export const getConversationKey = (conversation: Pick<ConversationItem, 'name' | 'type'>) =>
    `${conversation.type}-${conversation.name.trim().toLowerCase()}`

export const messagesFetched = createAction<ChatMessageItem[]>('chat/messagesFetched')
const fetchLatestConversationMessage = async (conversation: ConversationItem, hidden: HiddenMessage[] = [], clearedAt?: number) => {
    const name = conversation.name.trim()
    const room = conversation.type === 1 ? (await ws.request<Record<string, unknown>>(WsEvent.GET_ROOM_CHAT_MES, { name, page: 1 })).data ?? {} : null
    const all = room
        ? parseRoomChatMessages(room, name)
        : parsePeopleChatMessages((await ws.request<unknown>(WsEvent.GET_PEOPLE_CHAT_MES, { name, page: 1 })).data, name)
    const messages = all.filter((m) => !isCallSignal(m.mes))
    const latest = findLatestMessage(messages)
    const latestShown = findLatestMessage(messages.filter((m) => !isHiddenMessage(hidden, m) && !isClearedFromHistory(clearedAt, m.createAt)))
    return { all, users: room ? parseRoomUsers(room) : null, latest: latestShown, isLatestHidden: Boolean(latest && latest !== latestShown) }
}

const UNREAD_PAGE_SIZE = 50
const MAX_COUNTED_UNREAD = 100
const isConversationViewed = (chat: ChatState, key: string) =>
    chat.isChatOpen && chat.currentChatTarget !== null && getConversationKey(chat.currentChatTarget) === key
const isCloudConversation = (conversation: ConversationItem, owner: string) =>
    conversation.type === 0 && conversation.name.trim().toLowerCase() === owner.trim().toLowerCase()

const countUnreadSinceReadMark = async (
    conversation: ConversationItem,
    firstPage: ChatMessageItem[],
    { dispatch, getState }: { dispatch: ThunkDispatch<ChatThunkConfig['state'], unknown, UnknownAction>; getState: () => ChatThunkConfig['state'] },
) => {
    const key = getConversationKey(conversation)
    const { chat } = getState()
    const owner = chat.unreadOwner
    if (!owner || isCloudConversation(conversation, owner) || isConversationViewed(chat, key)) return
    const readMark = chat.readMarks[key]
    if (readMark === undefined) {
        const latest = findLatestMessage(firstPage)
        if (latest) dispatch(chatSlice.actions.readMarkInitialized({ key, createAt: latest.createAt }))
        return
    }
    const name = conversation.name.trim()
    const countedIds = new Set<number>()
    let pageMessages = firstPage
    let count = 0
    for (let page = 1; ; page++) {
        const hidden = getState().ui?.hidden ?? []
        const clearedAt = getState().ui?.historyClearedAt[key]
        let hasReachedReadMark = false
        for (const message of pageMessages) {
            if (countedIds.has(message.id)) continue
            countedIds.add(message.id)
            if (parseDateSafe(message.createAt) <= readMark) {
                hasReachedReadMark = true
                continue
            }
            if (!isHiddenMessage(hidden, message) && !isClearedFromHistory(clearedAt, message.createAt) && countsAsUnread(message, owner)) count += 1
        }
        if (hasReachedReadMark || pageMessages.length < UNREAD_PAGE_SIZE || count >= MAX_COUNTED_UNREAD) break
        const nextPage = conversation.type === 1
            ? await dispatch(getRoomChatMes({ name, page: page + 1 })).unwrap()
            : await dispatch(getPeopleChatMes({ name, page: page + 1 })).unwrap()
        pageMessages = nextPage.chatMess
    }
    dispatch(chatSlice.actions.unreadCountSynced({ key, count, readMark }))
}

export const loadConversationPreviews = createAsyncThunk<void, ConversationItem[], ChatThunkConfig>(
    'chat/loadConversationPreviews',
    async (conversations, { dispatch, getState }) => {
        await ws.connect()
        for (const conversation of conversations) {
            if (!getState().user.currentUser) return
            let firstPage: ChatMessageItem[]
            try {
                const { all, users, latest, isLatestHidden } = await fetchLatestConversationMessage(conversation, getState().ui?.hidden, getState().ui?.historyClearedAt[getConversationKey(conversation)])
                firstPage = all
                dispatch(messagesFetched(all))
                if (users) dispatch(roomMembersLoaded({ name: conversation.name, users }))
                if (isLatestHidden) {
                    dispatch(chatSlice.actions.conversationPreviewReplaced({ conversation, message: latest }))
                } else if (latest) {
                    dispatch(chatSlice.actions.conversationPreviewLoaded({ conversation, message: latest }))
                }
            } catch (error) {
                console.error(`Không thể tải tin nhắn mới nhất của ${conversation.name}:`, error)
                continue
            }
            try {
                await countUnreadSinceReadMark(conversation, firstPage, { dispatch, getState })
            } catch (error) {
                console.error(`Không thể đếm tin chưa đọc của ${conversation.name}:`, error)
            }
        }
    },
)

export const refreshConversationList = createAsyncThunk<void, void, ChatThunkConfig>(
    'chat/refreshConversationList',
    async (_, { dispatch, getState }) => {
        const previousActionTimes = new Map(
            getState().chat.conversations.map((c) => [getConversationKey(c), c.actionTime]),
        )
        await dispatch(getUserList())
        const outdatedConversations = getState().chat.conversations.filter((c) =>
            c.name.trim() && (!c.lastMessage || previousActionTimes.get(getConversationKey(c)) !== c.actionTime),
        )
        if (outdatedConversations.length > 0) {
            await dispatch(loadConversationPreviews(outdatedConversations))
        }
    },
)

export const loadRoomMembers = createAsyncThunk<void, { names: string[]; refresh: boolean }, ChatThunkConfig>('chat/loadRoomMembers', async ({ names, refresh }, { dispatch, getState, signal }) => {
    await ws.connect()
    for (const name of names) {
        if (signal.aborted || !getState().user.currentUser) return
        if (!refresh && getState().chat.roomMembers[name.trim().toLowerCase()]) continue
        try {
            const res = await ws.request<Record<string, unknown>>(WsEvent.GET_ROOM_CHAT_MES, { name, page: 1 })
            dispatch(roomMembersLoaded({ name, users: parseRoomUsers(res.data ?? {}) }))
        } catch (error) {
            if (!(error instanceof WsServerError)) throw error
            dispatch(roomMembersLoaded({ name, users: [] }))
        }
    }
})
export const createRoom = createAsyncThunk<
    { name: string; actionTime: string }, string,
    { rejectValue: string }
>('chat/createRoom', async (roomName: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{
            id?: number
            name: string
            own?: string
            createTime?: string
            user?: Array<{ id: number; name: string }>
            userList?: Array<{ id: number; name: string }>
            chatMess?: unknown[]
        }>(WsEvent.CREATE_ROOM, { name: roomName })
        const actionTime = getNowFormatted()
        return {
            name: res.data?.name ?? roomName,
            actionTime,
        }
    } catch (e) {
        return rejectWithValue(
            e instanceof Error ? e.message : 'Room Exist or Error',)
    }
})
export const joinRoom = createAsyncThunk<
    { name: string; actionTime: string },string,
    { rejectValue: string } >('chat/joinRoom', async (roomName: string, { rejectWithValue }) => {
    try {
        await ws.connect()
        const res = await ws.request<{
            name: string
            user?: Array<{ id: number; name: string }>
            chatMess?: unknown[]
            createTime?: string
        }>(WsEvent.JOIN_ROOM, { name: roomName })
        const actionTime = getNowFormatted()
        return {
            name: res.data?.name ?? roomName,
            actionTime,
        }
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Room not found')
    }
})
export const leaveRoom = createAsyncThunk<string, string, { rejectValue: string }>('chat/leaveRoom', async (roomName, { rejectWithValue }) => {
    try {
        await ws.connect()
        await ws.request(WsEvent.OUT_ROOM, { name: roomName })
        return roomName
    } catch (e) {
        return rejectWithValue(e instanceof Error ? e.message : 'Không thể rời nhóm')
    }
})
interface ChatThunkConfig {
    state: {
        chat: ChatState
        user: {
            currentUser: string | null
        }
        ui?: {
            hidden: HiddenMessage[]
            historyClearedAt: Record<string, number>
        }
    }
    rejectValue: string
}
export interface OutgoingChatContent {
    text: string
    images?: File[]
    videos?: File[]
    files?: File[]
    replyTo?: ReplyToData
    target?: ChatTarget
    effect?: MessageEffect
}

interface PendingAttachments {
    text: string
    images: File[]
    videos: File[]
    files: File[]
    imagePreviewUrls: string[]
    videoPreviewUrls: string[]
    filePreviewUrls: string[]
    replyTo?: ReplyToData
}

interface SentChatResult {
    message: ChatMessageItem
    tempId: number
}

type DeliveryMode = 'send' | 'retry' | 'resume'

class AlreadyDeliveredError extends Error {}
class DeliveryFailedElsewhereError extends Error {}

export const SEND_CHAT_ALREADY_DELIVERED = 'Tin nhắn đã được gửi từ một tab khác'

const pendingAttachments = new Map<number, PendingAttachments>()
const persistedOutgoingIds = new Set<number>()
interface RecentSentChat {
    tempId: number
    deliveredId?: number
    to: string
    type: 0 | 1
    mes: string
    timestamp: number
}
let recentSentChats: RecentSentChat[] = []
let lastTempId = 0

const nextTempId = () => {
    lastTempId = Math.min(lastTempId - 1, -Date.now())
    return lastTempId
}

const waitUntilOnline = () =>
    navigator.onLine
        ? Promise.resolve()
        : new Promise<void>((resolve) => window.addEventListener('online', () => resolve(), { once: true }))

const withOutgoingMessageLock = <T,>(tempId: number, task: () => Promise<T>): Promise<T> =>
    navigator.locks ? navigator.locks.request(`yumechat-outbox-${tempId}`, task) : task()

const buildAttachmentPayload = (text: string, imageUrls: string[], videoUrls: string[], files: UploadedFileInfo[], replyTo?: ReplyToData) =>
    createMessagePayload(text, [
        ...imageUrls.map((url) => ({ type: 'image' as const, url })),
        ...videoUrls.map((url) => ({ type: 'video' as const, url })),
        ...files.map((file) => ({ type: 'file' as const, url: file.url, name: file.name, size: file.size })),
    ], replyTo)

const createPendingAttachments = (text: string, images: File[], videos: File[], files: File[], replyTo?: ReplyToData): PendingAttachments => ({
    text,
    images,
    videos,
    files,
    imagePreviewUrls: images.map((file) => URL.createObjectURL(file)),
    videoPreviewUrls: videos.map((file) => URL.createObjectURL(file)),
    filePreviewUrls: files.map((file) => URL.createObjectURL(file)),
    replyTo,
})

const buildLocalPreviewPayload = (attachments: PendingAttachments) =>
    buildAttachmentPayload(
        attachments.text,
        attachments.imagePreviewUrls,
        attachments.videoPreviewUrls,
        attachments.files.map((file, index) => ({ url: attachments.filePreviewUrls[index], name: file.name, size: file.size })),
        attachments.replyTo,
    )

const containsLocalPreview = (mes: string) =>
    extractMessageContent(mes).attachments.some((attachment) => attachment.url.startsWith('blob:'))

const uploadPendingAttachments = async (attachments: PendingAttachments, tempId?: number, dispatch?: ThunkDispatch<ChatThunkConfig['state'], unknown, UnknownAction>,) => {
    await waitUntilOnline()
    const allFiles = [...attachments.images, ...attachments.videos, ...attachments.files]
    const totalBytes = allFiles.reduce((sum, f) => sum + (f.size || 0), 0)
    const loadedMap = new Map<number, number>()
    const updateProgress = (fileIdx: number, loaded: number) => {
        if (!tempId || !dispatch || totalBytes <= 0) return
        loadedMap.set(fileIdx, loaded)
        let currentTotal = 0
        loadedMap.forEach((bytes) => {
            currentTotal += bytes
        })
        const pct = Math.min(99, Math.round((currentTotal / totalBytes) * 100))
        dispatch(chatSlice.actions.setUploadProgress({ tempId, progress: pct }))
    }
    if (tempId && dispatch && totalBytes > 0) {
        dispatch(chatSlice.actions.setUploadProgress({ tempId, progress: 0 }))
    }
    try {
        let globalIndex = 0
        const imagePromises = attachments.images.map((file) => {
            const idx = globalIndex++
            return uploadImageToCloudinary(file, {
                onProgress: (loaded) => updateProgress(idx, loaded),
            })
        })
        const videoPromises = attachments.videos.map((file) => {
            const idx = globalIndex++
            return uploadVideoToCloudinary(file, (loaded) => updateProgress(idx, loaded))
        })
        const filePromises = attachments.files.map((file) => {
            const idx = globalIndex++
            return uploadRawFileToCloudinary(file, (loaded) => updateProgress(idx, loaded))
        })
    const [imageUrls, videoUrls, uploadedFiles] = await Promise.all([
            Promise.all(imagePromises),
            Promise.all(videoPromises),
            Promise.all(filePromises),
    ])
        if (tempId && dispatch) {
            dispatch(chatSlice.actions.clearUploadProgress(tempId))
        }
    return buildAttachmentPayload(attachments.text, imageUrls, videoUrls, uploadedFiles, attachments.replyTo)
    } catch (err) {
        if (tempId && dispatch) {
            dispatch(chatSlice.actions.clearUploadProgress(tempId))
        }
        throw err
    }
}

const releasePendingAttachments = (tempId: number) => {
    const attachments = pendingAttachments.get(tempId)
    if (!attachments) return
    const previewUrls = [...attachments.imagePreviewUrls, ...attachments.videoPreviewUrls, ...attachments.filePreviewUrls]
    previewUrls.forEach((url) => URL.revokeObjectURL(url))
    pendingAttachments.delete(tempId)
}

let restoredOutboxOwner: string | null = null

export const releasePendingMessageFiles = () => {
    Array.from(pendingAttachments.keys()).forEach(releasePendingAttachments)
    persistedOutgoingIds.clear()
    restoredOutboxOwner = null
}

const reportOutboxStorageError = (error: unknown) => {
    console.error('Không thể lưu hàng chờ tin nhắn:', error)
}

const toStoredOutgoingMessage = (message: ChatMessageItem, sentAt?: number): StoredOutgoingMessage => {
    const attachments = pendingAttachments.get(message.id)
    return {
        id: message.id,
        owner: message.name,
        to: message.to,
        type: message.type,
        createAt: message.createAt,
        text: attachments ? attachments.text : message.mes,
        images: attachments?.images ?? [],
        videos: attachments?.videos ?? [],
        files: attachments?.files ?? [],
        sendFailed: Boolean(message.sendFailed),
        ...(sentAt ? { sentAt } : {}),
    }
}

type OutboxSyncEvent =
    | { kind: 'saved' | 'removed'; id: number }
    | { kind: 'delivered'; id: number; message: ChatMessageItem }

const outboxChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('yumechat-outbox')

const notifyOtherTabs = (event: OutboxSyncEvent) => {
    outboxChannel?.postMessage(event)
}

const persistOutgoingMessage = async (message: ChatMessageItem, sentAt?: number) => {
    try {
        await saveOutgoingMessage(toStoredOutgoingMessage(message, sentAt))
        persistedOutgoingIds.add(message.id)
        notifyOtherTabs({ kind: 'saved', id: message.id })
    } catch (error) {
        reportOutboxStorageError(error)
    }
}

const forgetOutgoingMessage = async (tempId: number) => {
    releasePendingAttachments(tempId)
    persistedOutgoingIds.delete(tempId)
    try {
        await deleteOutgoingMessage(tempId)
    } catch (error) {
        reportOutboxStorageError(error)
    }
}

const readStoredOutgoingMessage = async (tempId: number) => {
    try {
        return { available: true as const, stored: await loadOutgoingMessage(tempId) }
    } catch (error) {
        reportOutboxStorageError(error)
        return { available: false as const }
    }
}

const ensureStillUndelivered = async (tempId: number, mode: DeliveryMode) => {
    if (!persistedOutgoingIds.has(tempId)) return
    const record = await readStoredOutgoingMessage(tempId)
    if (!record.available) return
    if (!record.stored || record.stored.sentAt) throw new AlreadyDeliveredError()
    if (mode === 'resume' && record.stored.sendFailed) throw new DeliveryFailedElsewhereError()
}

const restoreOutgoingMessage = (stored: StoredOutgoingMessage): ChatMessageItem => {
    let mes = stored.text
    if (stored.images.length > 0 || (stored.videos && stored.videos.length > 0) || stored.files.length > 0) {
        const attachments = createPendingAttachments(stored.text, stored.images, stored.videos ?? [], stored.files)
        pendingAttachments.set(stored.id, attachments)
        mes = buildLocalPreviewPayload(attachments)
    }
    persistedOutgoingIds.add(stored.id)
    return {
        id: stored.id,
        name: stored.owner,
        to: stored.to,
        mes,
        createAt: stored.createAt,
        type: stored.type,
        ...(stored.sendFailed ? { sendFailed: true } : {}),
    }
}

const sendUntilServerReceives = async (
    pending: ChatMessageItem,
    payload: SendChatPayload,
    getCurrentUser: () => string | null,
) => {
    const isPersisted = persistedOutgoingIds.has(pending.id)
    for (;;) {
        await ws.connect()
        if (getCurrentUser() !== pending.name) throw new Error('Phiên đăng nhập đã thay đổi')
        if (isPersisted) await persistOutgoingMessage(pending, Date.now())
        try {
            ws.send(WsEvent.SEND_CHAT, { ...payload, mes: encodeEmoji(payload.mes) })
            return
        } catch (error) {
            if (!(error instanceof WsConnectionError)) throw error
        }
        if (isPersisted) await persistOutgoingMessage(pending)
        await new Promise((resolve) => setTimeout(resolve, 1000))
    }
}

const deliverChatMessage = (pending: ChatMessageItem, mode: DeliveryMode, getCurrentUser: () => string | null, dispatch?: ThunkDispatch<ChatThunkConfig['state'], unknown, UnknownAction>,) =>
    withOutgoingMessageLock(pending.id, async (): Promise<SentChatResult> => {
        if (mode === 'send') await persistOutgoingMessage(pending)
        await ensureStillUndelivered(pending.id, mode)
        if (mode === 'retry') await persistOutgoingMessage({ ...pending, sendFailed: undefined })
        const attachments = pendingAttachments.get(pending.id)
        const mes = attachments ? await uploadPendingAttachments(attachments, pending.id, dispatch) : pending.mes
        if (containsLocalPreview(mes)) throw new Error('Tệp đính kèm không còn trong bộ nhớ')
        const payload: SendChatPayload = {
            type: pending.type === 1 ? 'room' : 'people',
            to: pending.to,
            mes,
        }
        const recentEntry: RecentSentChat = {
            tempId: pending.id,
            to: pending.to,
            type: pending.type,
            mes,
            timestamp: Date.now(),
        }
        recentSentChats.push(recentEntry)
        if (recentSentChats.length > 20) {
            recentSentChats = recentSentChats.slice(-20)
        }
        await sendUntilServerReceives({ ...pending, sendFailed: undefined }, payload, getCurrentUser)
        await forgetOutgoingMessage(pending.id)
        const message: ChatMessageItem = { id: Date.now(), name: pending.name, to: pending.to, mes, createAt: pending.createAt, type: pending.type }
        recentEntry.deliveredId = message.id
        notifyOtherTabs({ kind: 'delivered', id: pending.id, message })
        return { message, tempId: pending.id }
    })

const mergePage1Messages = (
    currentMessages: ChatMessageItem[],
    incoming: ChatMessageItem[],
    outbox: ChatMessageItem[],
): ChatMessageItem[] => {
    const map = new Map<string, ChatMessageItem>()
    const getMsgKey = (m: ChatMessageItem) => (m.id > 0 ? `id_${m.id}` : `temp_${m.id}`)

    incoming.forEach((m) => {
        map.set(getMsgKey(m), m)
    })

    currentMessages.forEach((m) => {
        const isAlreadyInMap = Array.from(map.values()).some(
            (existing) =>
                (m.id > 0 && existing.id === m.id) ||
                (m.name.trim().toLowerCase() === existing.name.trim().toLowerCase() &&
                    m.to.trim().toLowerCase() === existing.to.trim().toLowerCase() &&
                    m.mes === existing.mes &&
                    isWithinTimeWindow(m.createAt, existing.createAt)),
        )
        if (!isAlreadyInMap) {
            map.set(getMsgKey(m), m)
        }
    })

    outbox.forEach((m) => {
        const isAlreadyInMap = Array.from(map.values()).some(
            (existing) =>
                (m.id > 0 && existing.id === m.id) ||
                (m.name.trim().toLowerCase() === existing.name.trim().toLowerCase() &&
                    m.to.trim().toLowerCase() === existing.to.trim().toLowerCase() &&
                    m.mes === existing.mes),
        )
        if (!isAlreadyInMap) {
            map.set(getMsgKey(m), m)
        }
    })

    return sortChatMessages(Array.from(map.values()))
}

const findOutgoingMessage = (state: ChatState, tempId: number) => state.outbox.find((m) => m.id === tempId)

const deliverOutgoingMessage = async (
    pending: ChatMessageItem,
    mode: DeliveryMode,
    getState: () => ChatThunkConfig['state'],
    dispatch: ThunkDispatch<ChatThunkConfig['state'], unknown, UnknownAction>,
): Promise<SentChatResult | string> => {
    try {
        return await deliverChatMessage(pending, mode, () => getState().user.currentUser, dispatch)
    } catch (error) {
        dispatch(chatSlice.actions.clearUploadProgress(pending.id))
        if (error instanceof AlreadyDeliveredError) {
            forgetOutgoingMessage(pending.id)
            const isStillShownAsPending = Boolean(findOutgoingMessage(getState().chat, pending.id))
            dispatch(chatSlice.actions.removeOptimisticMessage(pending.id))
            const target = getState().chat.currentChatTarget
            if (isStillShownAsPending && target && isInConversation(pending, target)) {
                const loadMessages = target.type === 1 ? getRoomChatMes : getPeopleChatMes
                void dispatch(loadMessages({ name: target.name.trim(), page: 1 }))
            }
            return SEND_CHAT_ALREADY_DELIVERED
        }
        dispatch(chatSlice.actions.markMessageSendFailed(pending.id))
        const failedMessage = findOutgoingMessage(getState().chat, pending.id)
        if (failedMessage && !(error instanceof DeliveryFailedElsewhereError) && persistedOutgoingIds.has(pending.id)) {
            await persistOutgoingMessage(failedMessage)
        }
        return SEND_CHAT_DELIVERY_FAILED
    }
}

export const sendChat = createAsyncThunk<
    SentChatResult,
    string | OutgoingChatContent,
    ChatThunkConfig>('chat/sendChat', async (content, { getState, dispatch, rejectWithValue }) => {
    const { text, images = [], videos = [], files = [], replyTo, effect, target: explicitTarget } = typeof content === 'string' ? { text: content } : content
    const trimmed = text.trim()
    const hasAttachments = images.length > 0 || videos.length > 0 || files.length > 0
    if (!trimmed && !hasAttachments) {
        return rejectWithValue('Nội dung tin nhắn không được để trống')
    }
    const state = getState()
    const target = explicitTarget ?? state.chat.currentChatTarget
    const currentUser = state.user.currentUser
    if (!currentUser) {
        return rejectWithValue('Chưa đăng nhập')
    }
    if (!target || !target.name?.trim()) {
        return rejectWithValue('Chưa chọn cuộc trò chuyện')
    }
    const sendTo = target.name.trim()
    const tempId = nextTempId()
    let mes = replyTo || effect ? createMessagePayload(trimmed, undefined, replyTo, effect) : trimmed
    if (hasAttachments) {
        const attachments = createPendingAttachments(trimmed, images, videos, files, replyTo)
        pendingAttachments.set(tempId, attachments)
        mes = buildLocalPreviewPayload(attachments)
    }
    const optimisticMessage: ChatMessageItem = {
        id: tempId,
        name: currentUser,
        to: sendTo,
        mes,
        createAt: getNowFormatted(),
        type: target.type,
    }
    dispatch(chatSlice.actions.addOptimisticMessage(optimisticMessage))
    const outcome = await deliverOutgoingMessage(optimisticMessage, 'send', getState, dispatch)
    return typeof outcome === 'string' ? rejectWithValue(outcome) : outcome
})

const redeliverOutgoingMessage = (mode: Exclude<DeliveryMode, 'send'>) =>
    createAsyncThunk<SentChatResult, number, ChatThunkConfig>(
        mode === 'retry' ? 'chat/retrySendChat' : 'chat/resumeSendChat',
        async (tempId, { getState, dispatch, rejectWithValue }) => {
            const outgoingMessage = findOutgoingMessage(getState().chat, tempId)
            if (!outgoingMessage) {
                return rejectWithValue('Không tìm thấy tin nhắn cần gửi lại')
            }
            if (mode === 'retry') {
                dispatch(chatSlice.actions.markMessageSending(tempId))
                dispatch(chatSlice.actions.setUploadProgress({ tempId, progress: 0 }))
            }
            const outcome = await deliverOutgoingMessage(outgoingMessage, mode, getState, dispatch)
            return typeof outcome === 'string' ? rejectWithValue(outcome) : outcome
        },
    )

export const retrySendChat = redeliverOutgoingMessage('retry')
const resumeSendChat = redeliverOutgoingMessage('resume')

export const discardFailedMessage = createAsyncThunk<void, number, ChatThunkConfig>(
    'chat/discardFailedMessage',
    async (tempId, { dispatch }) => {
        forgetOutgoingMessage(tempId)
        dispatch(chatSlice.actions.clearUploadProgress(tempId))
        dispatch(chatSlice.actions.removeOptimisticMessage(tempId))
        notifyOtherTabs({ kind: 'removed', id: tempId })
    },
)

const applyOutboxSyncEvent = async (
    event: OutboxSyncEvent,
    dispatch: ThunkDispatch<ChatThunkConfig['state'], unknown, UnknownAction>,
    getState: () => ChatThunkConfig['state'],
) => {
    const localCopy = findOutgoingMessage(getState().chat, event.id)
    if (event.kind === 'delivered') {
        releasePendingAttachments(event.id)
        persistedOutgoingIds.delete(event.id)
        if (event.message.name !== getState().user.currentUser) return
        dispatch(chatSlice.actions.outgoingMessageDelivered({ message: event.message, tempId: event.id }))
        return
    }
    if (event.kind === 'removed') {
        if (!localCopy) return
        releasePendingAttachments(event.id)
        persistedOutgoingIds.delete(event.id)
        dispatch(chatSlice.actions.removeOptimisticMessage(event.id))
        return
    }
    const record = await readStoredOutgoingMessage(event.id)
    if (!record.available || !record.stored || record.stored.sentAt) return
    if (record.stored.owner !== getState().user.currentUser) return
    if (!localCopy) {
        dispatch(chatSlice.actions.addOptimisticMessage(restoreOutgoingMessage(record.stored)))
        if (!record.stored.sendFailed) void dispatch(resumeSendChat(event.id))
        return
    }
    if (record.stored.sendFailed) {
        dispatch(chatSlice.actions.markMessageSendFailed(event.id))
    } else if (localCopy.sendFailed) {
        dispatch(chatSlice.actions.markMessageSending(event.id))
        void dispatch(resumeSendChat(event.id))
    }
}

export const startOutboxSync = (): ThunkAction<() => void, ChatThunkConfig['state'], unknown, UnknownAction> =>
    (dispatch, getState) => {
        if (!outboxChannel) return () => {}
        const channel = outboxChannel
        const handleMessage = (message: MessageEvent<OutboxSyncEvent>) => {
            void applyOutboxSyncEvent(message.data, dispatch, getState)
        }
        channel.addEventListener('message', handleMessage)
        return () => channel.removeEventListener('message', handleMessage)
    }

export const restorePendingMessages = createAsyncThunk<void, void, ChatThunkConfig>(
    'chat/restorePendingMessages',
    async (_, { getState, dispatch }) => {
        const owner = getState().user.currentUser
        if (!owner || restoredOutboxOwner === owner) return
        restoredOutboxOwner = owner
        const stored = await loadOutgoingMessages(owner)
        const delivered = stored.filter((message) => message.sentAt)
        delivered.forEach((message) => deleteOutgoingMessage(message.id).catch(reportOutboxStorageError))
        const restored = stored
            .filter((message) => !message.sentAt)
            .sort((a, b) => b.id - a.id)
            .map(restoreOutgoingMessage)
        dispatch(chatSlice.actions.outboxRestored(restored))
        restored
            .filter((message) => !message.sendFailed)
            .forEach((message) => void dispatch(resumeSendChat(message.id)))
    },
)
interface ChatState {
    conversations: ConversationItem[]
    currentChatTarget: ChatTarget | null
    status: 'idle' | 'loading' | 'succeeded' | 'failed'
    error: string | null
    messages: ChatMessageItem[]
    outbox: ChatMessageItem[]
    roomUsers: RoomUser[]
    roomMembers: Record<string, string[]>
    messagesStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    messagesError: string | null
    messagesPage: number
    hasMoreMessages: boolean
    sendingStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    sendingError: string | null
    groupAvatars: Record<string, string>
    unread: Record<string, number>
    readMarks: Record<string, number>
    unreadOwner: string | null
    isChatOpen: boolean
    uploadProgressMap: Record<number, number>
}
const resetAccountData = (state: ChatState) => {
    state.conversations = []
    state.currentChatTarget = null
    state.messages = []
    state.roomUsers = []
    state.roomMembers = {}
    state.status = 'idle'
    state.messagesStatus = 'idle'
    state.messagesError = null
    state.isChatOpen = false
}
const initialState: ChatState = {
    conversations: [],
    currentChatTarget: null,
    status: 'idle',
    error: null,
    messages: [],
    outbox: [],
    roomUsers: [],
    roomMembers: {},
    messagesStatus: 'idle',
    messagesError: null,
    messagesPage: 1,
    hasMoreMessages: true,
    sendingStatus: 'idle',
    sendingError: null,
    groupAvatars: loadCachedGroupAvatars(),
    unread: {},
    readMarks: {},
    unreadOwner: null,
    isChatOpen: false,
    uploadProgressMap: {},
}
const markConversationRead = (state: ChatState, key: string, createAt?: string) => {
    const time = parseDateSafe(createAt)
    if (!state.unreadOwner || time <= 0 || time <= (state.readMarks[key] ?? 0)) return
    state.readMarks[key] = time
    saveReadMarks(state.unreadOwner, state.readMarks)
}
const markTargetRead = (state: ChatState, target: ChatTarget) => {
    const key = getConversationKey(target)
    markConversationRead(state, key, state.conversations.find((c) => getConversationKey(c) === key)?.lastMessageAt)
}
const isOpenConversation = (state: ChatState, name: string, type: 0 | 1) => {
    const target = state.currentChatTarget
    if (!target || target.type !== type) return false
    return target.name.trim().toLowerCase() === name.trim().toLowerCase()
}

const isInConversation = (message: ChatMessageItem, target: ChatTarget | null) => {
    if (!target || target.type !== message.type) return false
    return target.name.trim().toLowerCase() === message.to.trim().toLowerCase()
}

const getVisibleOutbox = (state: ChatState) =>
    state.outbox.filter((m) => isInConversation(m, state.currentChatTarget)).map((m) => ({ ...m }))

const updateOutgoingMessage = (state: ChatState, tempId: number, update: (message: ChatMessageItem) => void) => {
    ;[state.outbox, state.messages].forEach((list) => {
        const message = list.find((m) => m.id === tempId)
        if (message) update(message)
    })
}

const applySentMessage = (state: ChatState, { message, tempId }: SentChatResult) => {
    delete state.uploadProgressMap[tempId]
    state.outbox = state.outbox.filter((m) => m.id !== tempId)
    if (isInConversation(message, state.currentChatTarget)) {
        const tempIndex = state.messages.findIndex((m) => m.id === tempId)
        if (tempIndex !== -1) {
            state.messages[tempIndex] = message
        } else {
            const exists = state.messages.some((m) => (message.id > 0 && m.id === message.id) || (m.name.trim().toLowerCase() === message.name.trim().toLowerCase() && m.to.trim().toLowerCase() === message.to.trim().toLowerCase() && m.mes === message.mes && isWithinTimeWindow(m.createAt, message.createAt)),)
            if (!exists) {
                state.messages.push(message)
            }
        }
    }
    state.conversations = updateConversationList(state.conversations, message.to, message.type, message.mes, message.createAt, message.name,)
}

export const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        setCurrentChatTarget: (state, action: PayloadAction<ChatTarget | null>) => {
            const same = Boolean(action.payload && state.currentChatTarget && getConversationKey(action.payload) === getConversationKey(state.currentChatTarget))
            state.currentChatTarget = action.payload
            if (action.payload) {
                delete state.unread[getConversationKey(action.payload)]
                saveUnreadCounts(state.unreadOwner, state.unread)
                markTargetRead(state, action.payload)
            }
            if (same) return
            state.messages = getVisibleOutbox(state)
            state.roomUsers = []
            state.messagesStatus = 'idle'
            state.messagesError = null
            state.messagesPage = 1
            state.hasMoreMessages = true
            state.sendingStatus = 'idle'
            state.sendingError = null
        },
        clearMessages: (state) => {
            state.messages = getVisibleOutbox(state)
            state.roomUsers = []
            state.messagesStatus = 'idle'
            state.messagesError = null
            state.messagesPage = 1
            state.hasMoreMessages = true
        },
        addOptimisticMessage: (state, action: PayloadAction<ChatMessageItem>) => {
            const target = state.currentChatTarget
            if (!target) return
            const msg = action.payload
            state.outbox.push(msg)
            if (isInConversation(msg, target)) {
                state.messages.push({ ...msg })
            }
            state.conversations = updateConversationList(state.conversations, msg.to, msg.type, msg.mes, msg.createAt, msg.name,)
        },
        removeOptimisticMessage: (state, action: PayloadAction<number>) => {
            delete state.uploadProgressMap[action.payload]
            state.messages = state.messages.filter((m) => m.id !== action.payload)
            state.outbox = state.outbox.filter((m) => m.id !== action.payload)
        },
        setUploadProgress: (state, action: PayloadAction<{ tempId: number; progress: number }>) => {
            state.uploadProgressMap[action.payload.tempId] = action.payload.progress
        },
        clearUploadProgress: (state, action: PayloadAction<number>) => {
            delete state.uploadProgressMap[action.payload]
        },
        markMessageSendFailed: (state, action: PayloadAction<number>) => {
            updateOutgoingMessage(state, action.payload, (message) => {
                message.sendFailed = true
            })
        },
        markMessageSending: (state, action: PayloadAction<number>) => {
            updateOutgoingMessage(state, action.payload, (message) => {
                delete message.sendFailed
            })
        },
        outgoingMessageDelivered: (state, action: PayloadAction<SentChatResult>) => {
            applySentMessage(state, action.payload)
        },
        conversationPreviewLoaded: (state, action: PayloadAction<{ conversation: ConversationItem; message: ChatMessageItem }>) => {
            const { conversation, message } = action.payload
            const key = getConversationKey(conversation)
            const existing = state.conversations.find((c) => getConversationKey(c) === key)
            if (!existing) return
            if (existing.lastMessage && parseDateSafe(existing.lastMessageAt) > parseDateSafe(message.createAt)) return
            existing.lastMessage = message.mes
            existing.lastMessageAt = message.createAt
            existing.lastSender = message.name
        },
        conversationPreviewReplaced: (state, action: PayloadAction<{ conversation: ConversationItem; message?: ChatMessageItem }>) => {
            const { conversation, message } = action.payload
            const existing = state.conversations.find((c) => getConversationKey(c) === getConversationKey(conversation))
            if (!existing) return
            existing.lastMessage = message?.mes ?? ''
            existing.lastSender = message?.name
            if (message) existing.lastMessageAt = message.createAt
        },
        outboxRestored: (state, action: PayloadAction<ChatMessageItem[]>) => {
            state.outbox = action.payload
            state.messages = sortChatMessages([...state.messages.filter((m) => !isPendingMessage(m)), ...getVisibleOutbox(state)])
        },
        setChatOpen: (state, action: PayloadAction<boolean>) => {
            state.isChatOpen = action.payload
            if (action.payload && state.currentChatTarget) {
                delete state.unread[getConversationKey(state.currentChatTarget)]
                saveUnreadCounts(state.unreadOwner, state.unread)
                markTargetRead(state, state.currentChatTarget)
            }
        },
        readMarkInitialized: (state, action: PayloadAction<{ key: string; createAt: string }>) => {
            if (state.readMarks[action.payload.key] !== undefined) return
            markConversationRead(state, action.payload.key, action.payload.createAt)
        },
        unreadCountSynced: (state, action: PayloadAction<{ key: string; count: number; readMark: number }>) => {
            const { key, count, readMark } = action.payload
            if (state.readMarks[key] !== readMark || isConversationViewed(state, key)) return
            if (count <= (state.unread[key] ?? 0)) return
            state.unread[key] = count
            saveUnreadCounts(state.unreadOwner, state.unread)
        },
        receiveChatMessage: (state, action: PayloadAction<ChatMessageItem | {
            message: ChatMessageItem;
            currentUser?: string | null
        }>,) => {
            const incoming = 'message' in action.payload ? action.payload.message : action.payload
            const currentLoggedInUser = 'currentUser' in action.payload && action.payload.currentUser ? action.payload.currentUser : loadSession()?.user ?? null
            const isSelf = Boolean(currentLoggedInUser && incoming.name.trim().toLowerCase() === currentLoggedInUser.trim().toLowerCase(),)
            let targetConversationName = ''
            if (incoming.type === 1) {
                targetConversationName = incoming.to.trim()
                const sys = parseSystemMessage(incoming.mes)
                if (sys.isSystem && sys.action === 'update_group_avatar') {
                    if (sys.avatarUrl) {
                    state.groupAvatars[targetConversationName] = sys.avatarUrl
                    } else {
                        delete state.groupAvatars[targetConversationName]
                    }
                    saveCachedGroupAvatars(state.groupAvatars)
                }
            } else {
                targetConversationName = isSelf ? incoming.to.trim() : incoming.name.trim()
            }
            if (!isCallSignal(incoming.mes)) state.conversations = updateConversationList(state.conversations, targetConversationName, incoming.type, incoming.mes, incoming.createAt, incoming.name,)
            const target = state.currentChatTarget
            const isTargetConversation = target !== null && target.type === incoming.type && target.name.trim().toLowerCase() === targetConversationName.toLowerCase()
            const isCloud = incoming.type === 0 && Boolean(currentLoggedInUser && targetConversationName.toLowerCase() === currentLoggedInUser.toLowerCase())
            const conversationKey = getConversationKey({ name: targetConversationName, type: incoming.type })
            if (state.isChatOpen && isTargetConversation) {
                markConversationRead(state, conversationKey, incoming.createAt)
            } else if (!isCloud && countsAsUnread(incoming, currentLoggedInUser)) {
                state.unread[conversationKey] = (state.unread[conversationKey] ?? 0) + 1
                saveUnreadCounts(state.unreadOwner, state.unread)
            }
            if (!isTargetConversation) {
                return
            }
            const existingOptIndex = state.messages.findIndex((m) => (m.id > 0 && incoming.id > 0 && m.id === incoming.id) || (m.id < 0 && m.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() && m.mes === incoming.mes),)
            if (existingOptIndex !== -1) {
                state.messages[existingOptIndex] = incoming
                return
            }
            const isDuplicate = state.messages.some((m) => {
                if (incoming.id > 0 && m.id === incoming.id) return true
                if (m.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() && m.to.trim().toLowerCase() === incoming.to.trim().toLowerCase() && m.mes === incoming.mes) {
                    return isWithinTimeWindow(m.createAt, incoming.createAt)
                }
                return false
            })
            if (!isDuplicate) {
                state.messages.push(incoming)
            }
        },
        setGroupAvatar: (state, action: PayloadAction<{ groupName: string; avatarUrl: string }>,) => {
            const {groupName, avatarUrl} = action.payload
            state.groupAvatars[groupName] = avatarUrl
            saveCachedGroupAvatars(state.groupAvatars)
        },
        removeGroupAvatar: (state, action: PayloadAction<string>) => {
            delete state.groupAvatars[action.payload]
            saveCachedGroupAvatars(state.groupAvatars)
        },
        removeFailedSentMessage: (state, action: PayloadAction<{
                tempId?: number
                deliveredId?: number
                to?: string
                mes?: string
                errorMsg?: string
            } | undefined>,) => {
            const { tempId, deliveredId, to, mes, errorMsg } = action.payload || {}
            state.sendingStatus = 'failed'
            if (tempId) {
                delete state.uploadProgressMap[tempId]
                state.outbox = state.outbox.filter((m) => m.id !== tempId)
            }
            if (errorMsg) {
                state.sendingError = errorMsg
                if (errorMsg.toLowerCase().includes('not in this room') || errorMsg.toLowerCase().includes('not in room')) {
                    state.messagesError = 'You are not in this room'
                }
            }
            const currentTargetName = state.currentChatTarget?.name?.trim().toLowerCase()
            const failedToName = to?.trim().toLowerCase()
            const isSameConversation = Boolean(currentTargetName && failedToName && currentTargetName === failedToName)
            if (isSameConversation) {
            let indexToRemove = -1
            if (deliveredId) {
                indexToRemove = state.messages.findIndex((m) => m.id === deliveredId)
            }
            if (indexToRemove === -1 && tempId) {
                indexToRemove = state.messages.findIndex((m) => m.id === tempId)
            }
            if (indexToRemove === -1 && mes) {
                for (let i = state.messages.length - 1; i >= 0; i--) {
                    const m = state.messages[i]
                    if (m.mes === mes) {
                        indexToRemove = i
                        break
                    }
                }
            }
            if (indexToRemove !== -1) {
                const removedMsg = state.messages[indexToRemove]
                state.messages.splice(indexToRemove, 1)
                state.outbox = state.outbox.filter((m) => m.id !== removedMsg.id && (tempId ? m.id !== tempId : true))
                const target = state.currentChatTarget
                if (target) {
                    const remainingInTarget = state.messages.filter((m) => isInConversation(m, target) && !isCallSignal(m.mes))
                    const lastRemaining = remainingInTarget[remainingInTarget.length - 1]
                    const conv = state.conversations.find((c) => c.type === target.type && c.name.trim().toLowerCase() === target.name.trim().toLowerCase(),)
                    if (conv) {
                        conv.lastMessage = lastRemaining ? lastRemaining.mes : ''
                        conv.lastMessageAt = lastRemaining ? lastRemaining.createAt : ''
                        conv.lastSender = lastRemaining?.name
                    }
                }
            }
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(login.fulfilled, (state, action) => {
                resetAccountData(state)
                state.unreadOwner = action.payload.user
                state.unread = loadUnreadCounts(action.payload.user)
                state.readMarks = loadReadMarks(action.payload.user)
                state.outbox = []
                recentSentChats = []
            })
            .addCase(restoreSession.fulfilled, (state, action) => {
                if (state.unreadOwner?.toLowerCase() !== action.payload.user.toLowerCase()) resetAccountData(state)
                state.unreadOwner = action.payload.user
                state.unread = loadUnreadCounts(action.payload.user)
                state.readMarks = loadReadMarks(action.payload.user)
            })
            .addCase(backupRestored, (state, action) => {
                state.unread = loadUnreadCounts(action.payload.user)
                state.groupAvatars = loadCachedGroupAvatars()
            })
            .addCase(sessionExpired, (state) => {
                resetAccountData(state)
                state.unread = {}
                state.readMarks = {}
                state.unreadOwner = null
                state.outbox = []
                recentSentChats = []
            })
            .addCase(logoutUser.pending, (state) => {
                resetAccountData(state)
                state.unread = {}
                state.readMarks = {}
                state.unreadOwner = null
                state.outbox = []
                recentSentChats = []
            })
            .addCase(getUserList.pending, (state) => {
                state.status = 'loading'
                state.error = null
            })
            .addCase(getUserList.fulfilled, (state, action) => {
                state.status = 'succeeded'
                const existingMap = new Map(state.conversations.map((c) => [`${c.type}-${c.name.toLowerCase()}`, c]),)
                const incoming = action.payload
                const mergedList = incoming.map((item) => {
                    const existing = existingMap.get(`${item.type}-${item.name.toLowerCase()}`)
                    return item.lastMessage
                        ? { ...item, lastMessageAt: item.actionTime }
                        : { ...item, lastMessage: existing?.lastMessage, lastMessageAt: existing?.lastMessageAt, lastSender: existing?.lastSender }
                })
                const sortedList = sortConversations(mergedList)
                state.conversations = sortedList
                incoming.forEach((item) => {
                    if (item.type === 1 && item.lastMessage) {
                        const sys = parseSystemMessage(item.lastMessage)
                        if (sys.isSystem && sys.action === 'update_group_avatar') {
                            if (sys.avatarUrl) {
                            state.groupAvatars[item.name] = sys.avatarUrl
                            } else {
                                delete state.groupAvatars[item.name]
                            }
                        }
                    }
                })
                saveCachedGroupAvatars(state.groupAvatars)
            })
            .addCase(getUserList.rejected, (state, action) => {
                state.status = 'failed'
                state.error = action.payload ?? 'Có lỗi xảy ra'
            })
            .addCase(getRoomChatMes.pending, (state, action) => {
                if (!isOpenConversation(state, action.meta.arg.name, 1)) return
                if ((action.meta.arg.page ?? 1) > 1) return
                state.messagesStatus = 'loading'
                state.messagesError = null
                if (state.messages.length === 0) {
                    state.messages = getVisibleOutbox(state)
                }
                state.roomUsers = []
            })
            .addCase(roomMembersLoaded, (state, action) => {state.roomMembers[action.payload.name.trim().toLowerCase()] = action.payload.users.map((u) => u.name.trim().toLowerCase())})
            .addCase(getRoomChatMes.fulfilled, (state, action) => {
                state.roomMembers[action.meta.arg.name.trim().toLowerCase()] = action.payload.user.map((u) => u.name.trim().toLowerCase())
                if (!isOpenConversation(state, action.meta.arg.name, 1)) return
                state.messagesStatus = 'succeeded'
                state.messagesError = null
                state.roomUsers = action.payload.user
                const incoming = action.payload.chatMess
                if (action.payload.page === 1) {
                    state.messages = mergePage1Messages(state.messages, incoming, getVisibleOutbox(state))
                } else {
                    state.messages = mergeChatMessages(state.messages, incoming)
                }
                state.messagesPage = action.payload.page
                state.hasMoreMessages = incoming.length >= 50
                if (action.payload.page === 1 && state.isChatOpen) markConversationRead(state, getConversationKey({ name: action.meta.arg.name, type: 1 }), findLatestMessage(incoming)?.createAt)
                const roomName = action.payload.name
                for (let i = state.messages.length - 1; i >= 0; i--) {
                    const msg = state.messages[i]
                    if (msg.type === 1 && msg.to.trim().toLowerCase() === roomName.trim().toLowerCase()) {
                        const sys = parseSystemMessage(msg.mes)
                        if (sys.isSystem && sys.action === 'update_group_avatar') {
                            if (sys.avatarUrl) {
                            state.groupAvatars[roomName] = sys.avatarUrl
                            } else {
                                delete state.groupAvatars[roomName]
                            }
                            saveCachedGroupAvatars(state.groupAvatars)
                            break
                        }
                    }
                }
            })
            .addCase(getRoomChatMes.rejected, (state, action) => {
                if (!isOpenConversation(state, action.meta.arg.name, 1)) return
                if ((action.meta.arg.page ?? 1) > 1) return
                state.messagesStatus = 'failed'
                state.messagesError = action.payload ?? 'Room not found or You not in room'
                if (state.messages.length === 0) {
                    state.messages = getVisibleOutbox(state)
                }
                state.roomUsers = []
            })
            .addCase(getPeopleChatMes.pending, (state, action) => {
                if (!isOpenConversation(state, action.meta.arg.name, 0)) return
                if ((action.meta.arg.page ?? 1) > 1) return
                state.messagesStatus = 'loading'
                state.messagesError = null
                if (state.messages.length === 0) {
                    state.messages = getVisibleOutbox(state)
                }
                state.roomUsers = []
            })
            .addCase(getPeopleChatMes.fulfilled, (state, action) => {
                if (!isOpenConversation(state, action.meta.arg.name, 0)) return
                state.messagesStatus = 'succeeded'
                state.messagesError = null
                state.roomUsers = []
                const incoming = action.payload.chatMess
                if (action.payload.page === 1) {
                    state.messages = mergePage1Messages(state.messages, incoming, getVisibleOutbox(state))
                } else {
                    state.messages = mergeChatMessages(state.messages, incoming)
                }
                state.messagesPage = action.payload.page
                state.hasMoreMessages = incoming.length >= 50
                if (action.payload.page === 1 && state.isChatOpen) markConversationRead(state, getConversationKey({ name: action.meta.arg.name, type: 0 }), findLatestMessage(incoming)?.createAt)
            })
            .addCase(getPeopleChatMes.rejected, (state, action) => {
                if (!isOpenConversation(state, action.meta.arg.name, 0)) return
                if ((action.meta.arg.page ?? 1) > 1) return
                state.messagesStatus = 'failed'
                state.messagesError = action.payload ?? 'Không thể tải tin nhắn trò chuyện'
                if (state.messages.length === 0) {
                    state.messages = getVisibleOutbox(state)
                }
                state.roomUsers = []
            })
            .addCase(createRoom.fulfilled, (state, action) => {
                const newRoom: ConversationItem = {
                    name: action.payload.name, type: 1,
                    actionTime: action.payload.actionTime,}
                state.conversations = [
                    newRoom,
                    ...state.conversations.filter((c) => c.name !== action.payload.name),]
                state.currentChatTarget = {
                    name: action.payload.name, type: 1,}
                state.messages = getVisibleOutbox(state)
                state.roomUsers = []
                state.messagesStatus = 'idle'
                state.messagesError = null
                state.messagesPage = 1
                state.hasMoreMessages = true})
            .addCase(createRoom.rejected, (state, action) => {
                state.error = action.payload ?? 'Room Exist or Error'
            })
            .addCase(joinRoom.pending, (state) => {
                state.error = null
            })
            .addCase(joinRoom.fulfilled, (state, action) => {
                const targetName = action.payload.name
                const existingRoom = state.conversations.find((c) => c.name === targetName)
                const roomItem: ConversationItem = existingRoom
                    ? { ...existingRoom, actionTime: action.payload.actionTime }
                    : {name: targetName,type: 1,actionTime: action.payload.actionTime}
                state.conversations = [
                    roomItem,
                    ...state.conversations.filter((c) => c.name !== targetName),]
                state.currentChatTarget = {
                    name: targetName,
                    type: 1,}
                state.error = null
                state.messages = getVisibleOutbox(state)
                state.roomUsers = []
                state.messagesStatus = 'idle'
                state.messagesError = null
                state.messagesPage = 1
                state.hasMoreMessages = true
            })
            .addCase(joinRoom.rejected, (state, action) => {
                state.error = action.payload ?? 'Room not found'
            })
            .addCase(leaveRoom.fulfilled, (state, action) => {
                const roomName = action.payload
                state.conversations = state.conversations.filter((c) => !(c.type === 1 && c.name === roomName))
                delete state.roomMembers[roomName.trim().toLowerCase()]
                delete state.unread[getConversationKey({ name: roomName, type: 1 })]
                saveUnreadCounts(state.unreadOwner, state.unread)
                if (state.currentChatTarget?.type === 1 && state.currentChatTarget.name === roomName) {
                    state.currentChatTarget = null
                    state.messages = []
                    state.roomUsers = []
                    state.messagesStatus = 'idle'
                    state.messagesError = null
                    state.messagesPage = 1
                    state.hasMoreMessages = true
                }
            })
            .addMatcher(isAnyOf(sendChat.pending, retrySendChat.pending, resumeSendChat.pending), (state) => {
                state.sendingStatus = 'loading'
                state.sendingError = null
            })
            .addMatcher(isAnyOf(sendChat.fulfilled, retrySendChat.fulfilled, resumeSendChat.fulfilled), (state, action) => {
                state.sendingStatus = 'succeeded'
                state.sendingError = null
                applySentMessage(state, action.payload)
            })
            .addMatcher(isAnyOf(sendChat.rejected, retrySendChat.rejected, resumeSendChat.rejected), (state, action) => {
                state.sendingStatus = 'failed'
                const errorMsg = action.payload ?? 'Gửi tin nhắn thất bại'
                state.sendingError = errorMsg
                if (errorMsg.toLowerCase().includes('not in this room') || errorMsg.toLowerCase().includes('not in room')) {
                    state.messagesError = 'You are not in this room'
                }
            })
    },
})
export interface IncomingMessageNotice {
    title: string
    preview: string
    target: ChatTarget
    isReaction?: boolean
    isMention?: boolean
}

export const getIncomingMessageNotice = (
    message: ChatMessageItem,
): ThunkAction<IncomingMessageNotice | null, { chat: ChatState; user: { currentUser: string | null }; ui: { muted: string[]; blocked?: string[] } }, unknown, UnknownAction> =>
    (_, getState) => {
        const { chat, user, ui } = getState()
        if (!user.currentUser || message.name.trim().toLowerCase() === user.currentUser.trim().toLowerCase()) return null
        if (ui.blocked?.includes(message.name.trim().toLowerCase())) return null
        const conversationName = message.type === 1 ? message.to.trim() : message.name.trim()
        if (message.type === 0 && conversationName.toLowerCase() === user.currentUser.trim().toLowerCase()) return null
        const sys = parseSystemMessage(message.mes)
        const isReactionNotice = sys.isSystem && sys.action === 'reaction'
        if (sys.isSystem) {
            if (sys.action !== 'call' && sys.action !== 'poll' && sys.action !== 'contact_card' && sys.action !== 'location' && !isPinAction(sys.action) && (!isReactionNotice || !sys.emoji)) return null
            if (isReactionNotice && (!sys.target?.name || sys.target.name.trim().toLowerCase() !== user.currentUser.trim().toLowerCase())) {
                return null
            }
        }
        const conversationKey = getConversationKey({ name: conversationName, type: message.type })
        const isMention = !sys.isSystem && message.type === 1 && isUserMentioned(extractMessageContent(message.mes).text, user.currentUser)
        if (!isMention && ui.muted.includes(conversationKey)) return null
        const target = chat.currentChatTarget
        const isViewing = chat.isChatOpen
            && target !== null
            && getConversationKey(target) === conversationKey
        if (isViewing) return null
        return {
            title: message.type === 1 ? `${message.name} · ${conversationName}` : message.name,
            preview: isMention ? `${message.name} đã nhắc bạn: ${formatPreviewMessage(message.mes)}` : isReactionNotice ? (sys.text || `${message.name} đã thả ${sys.emoji} vào một tin nhắn`) : (formatPreviewMessage(message.mes) || 'Tin nhắn mới'),
            target: { name: conversationName, type: message.type },
            isReaction: isReactionNotice,
            isMention,
        }
    }

export const initChatWebSocketListener = (
    dispatch: (action: unknown) => void,
    onIncomingMessage: (message: ChatMessageItem) => void,
    owner?: string,
) => {
    return ws.setChatListener((res) => {
        if (res.event !== WsEvent.SEND_CHAT) {
            return
        }
        if (res.status === 'error') {
            const errorMsg = res.mes || 'Gửi tin nhắn thất bại'
            toast.error(errorMsg)
            const recent = recentSentChats.pop()
            if (recent?.tempId) {
                void forgetOutgoingMessage(recent.tempId)
            }
            dispatch(chatSlice.actions.removeFailedSentMessage(recent ? {
                              tempId: recent.tempId,
                              deliveredId: recent.deliveredId,
                              to: recent.to,
                              mes: recent.mes,
                              errorMsg,
                          } : { errorMsg },),)
            return
        }
        if (res.status !== 'success' || !res.data) {
            return
        }
        const raw = res.data as Record<string, unknown>
        if (!raw || typeof raw !== 'object') return
        const mes = decodeEmoji(String(raw.mes ?? raw.message ?? '')).trim()
        if (!mes) return
        const isRoom = raw.type === 'room' || raw.type === 1 || raw.type === '1'
        const rawTime = raw.createAt ?? raw.createTime
        const createAt = rawTime ? normalizeServerTimeToLocal(String(rawTime)) : getNowFormatted()
        const messageItem: ChatMessageItem = {
            id: Number(raw.id ?? Date.now()),
            name: String(raw.name ?? raw.sender ?? raw.own ?? '').trim(),
            to: String(raw.to ?? '').trim(),
            mes,
            createAt,
            type: isRoom ? 1 : 0,
        }
        const currentUser = owner ?? loadSession()?.user ?? null
        const isSelf = Boolean(currentUser && messageItem.name.trim().toLowerCase() === currentUser.trim().toLowerCase())
        if (isSelf) {
            const successIdx = recentSentChats.findIndex((r) => (messageItem.to ? r.to.toLowerCase() === messageItem.to.toLowerCase() : true) && (messageItem.mes ? r.mes === messageItem.mes : true),)
            if (successIdx !== -1) {
                recentSentChats.splice(successIdx, 1)
            }
        }
        dispatch(receiveChatMessage({ message: messageItem, currentUser }))
        onIncomingMessage(messageItem)
    })
}
export const selectTotalUnread = (state: { chat: ChatState }) =>
    Object.values(state.chat.unread).reduce((total, count) => total + count, 0)
export const {setCurrentChatTarget, conversationPreviewReplaced, setChatOpen, clearMessages, addOptimisticMessage, removeOptimisticMessage, removeFailedSentMessage, receiveChatMessage, setGroupAvatar, removeGroupAvatar, setUploadProgress, clearUploadProgress,} = chatSlice.actions
export default chatSlice.reducer
