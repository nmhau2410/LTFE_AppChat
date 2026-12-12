import { createAsyncThunk, createSlice, isAnyOf, type PayloadAction, type ThunkAction, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit'
import ws, { WsConnectionError } from '@/services/websocket/WebSocketInstance'
import { WsEvent, type SendChatPayload } from '@/types/websocket'
import type { ConversationItem, ChatTarget ,ChatMessageItem, RoomUser, RoomChatMesResponseData, GetRoomChatMesPayload,GetPeopleChatMesPayload,} from '@/types/chat'
import { getConversationCacheKey, loadSession } from '@/utils/session'
import { login, logoutUser, restoreSession, sessionExpired } from './userSlice'
import { isUserBlockedForOwner } from './uiSlice'
import { isUserMentioned } from '@/utils/richText'
import { isClearedFromHistory, isHiddenMessage, type HiddenMessage } from './uiSlice'
import { createMessagePayload, extractMessageContent, formatPreviewMessage, isPinAction, parseSystemMessage, type ReplyToData } from '@/utils/messageUtil'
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
try { localStorage.removeItem('yumechat_cached_conversations') } catch {}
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
export function loadCachedConversations(owner?: string | null): ConversationItem[] {
    if (!owner?.trim()) return []
    try {
        const raw = localStorage.getItem(getConversationCacheKey(owner))
        if (raw) {
            const parsed = JSON.parse(raw)
            if (Array.isArray(parsed) && parsed.length > 0) return parsed
        }
    } catch {}
    return []
}
export function saveCachedConversations(owner: string | null, conversations: ConversationItem[]): void {
    if (!owner?.trim()) return
    try {
        localStorage.setItem(getConversationCacheKey(owner), JSON.stringify(conversations))
    } catch {}
}
export function clearCachedConversations(owner?: string | null): void {
    if (!owner?.trim()) return
    try {
        localStorage.removeItem(getConversationCacheKey(owner))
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
        mes: String(m.mes ?? m.message ?? ''),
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
        mes: String(m.mes ?? m.message ?? ''),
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
            lastMessage: item.lastMessage ? String(item.lastMessage) : item.mes ? String(item.mes) : item.message ? String(item.message) : undefined,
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
        const rawUsers = (rawData.user ?? rawData.userList ?? []) as Array<{ id: number; name: string }>
        const ownerName = typeof rawData.own === 'string' ? rawData.own.trim() : ''

        let users: RoomUser[] = Array.isArray(rawUsers)
            ? rawUsers.map((u) => ({ id: Number(u.id), name: String(u.name ?? '') })).reverse()
            : []

        if (ownerName && users.length > 1) {
            const ownerIdx = users.findIndex(
                (u) => u.name.trim().toLowerCase() === ownerName.toLowerCase(),
            )
            if (ownerIdx > 0) {
                const [ownerUser] = users.splice(ownerIdx, 1)
                users = [ownerUser, ...users]
            }
        }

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

const fetchLatestConversationMessage = async (conversation: ConversationItem, hidden: HiddenMessage[] = [], clearedAt?: number) => {
    const name = conversation.name.trim()
    const messages = conversation.type === 1
        ? parseRoomChatMessages((await ws.request<Record<string, unknown>>(WsEvent.GET_ROOM_CHAT_MES, { name, page: 1 })).data ?? {}, name)
        : parsePeopleChatMessages((await ws.request<unknown>(WsEvent.GET_PEOPLE_CHAT_MES, { name, page: 1 })).data, name)
    const latest = findLatestMessage(messages)
    const latestShown = findLatestMessage(messages.filter((m) => !isHiddenMessage(hidden, m) && !isClearedFromHistory(clearedAt, m.createAt)))
    return { latest: latestShown, isLatestHidden: Boolean(latest && latest !== latestShown) }
}

export const loadConversationPreviews = createAsyncThunk<void, ConversationItem[], ChatThunkConfig>(
    'chat/loadConversationPreviews',
    async (conversations, { dispatch, getState }) => {
        await ws.connect()
        for (const conversation of conversations) {
            if (!getState().user.currentUser) return
            try {
                const { latest, isLatestHidden } = await fetchLatestConversationMessage(conversation, getState().ui?.hidden, getState().ui?.historyClearedAt[getConversationKey(conversation)])
                if (isLatestHidden) {
                    dispatch(chatSlice.actions.conversationPreviewReplaced({ conversation, message: latest }))
                } else if (latest) {
                    dispatch(chatSlice.actions.conversationPreviewLoaded({ conversation, message: latest }))
                }
            } catch (error) {
                console.error(`Không thể tải tin nhắn mới nhất của ${conversation.name}:`, error)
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
            ws.send(WsEvent.SEND_CHAT, payload)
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
    const { text, images = [], videos = [], files = [], replyTo, target: explicitTarget } = typeof content === 'string' ? { text: content } : content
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
    let mes = replyTo ? createMessagePayload(trimmed, undefined, replyTo) : trimmed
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
    messagesStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    messagesError: string | null
    messagesPage: number
    hasMoreMessages: boolean
    sendingStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
    sendingError: string | null
    groupAvatars: Record<string, string>
    unread: Record<string, number>
    unreadOwner: string | null
    isChatOpen: boolean
    uploadProgressMap: Record<number, number>
}
const resetAccountData = (state: ChatState) => {
    state.conversations = []
    state.currentChatTarget = null
    state.messages = []
    state.roomUsers = []
    state.status = 'idle'
    state.messagesStatus = 'idle'
    state.messagesError = null
    state.isChatOpen = false
}
const initialOwner = loadSession()?.user ?? null
const cachedConversations = loadCachedConversations(initialOwner)
const initialState: ChatState = {
    conversations: cachedConversations,
    currentChatTarget: null,
    status: cachedConversations.length > 0 ? 'succeeded' : 'idle',
    error: null,
    messages: [],
    outbox: [],
    roomUsers: [],
    messagesStatus: 'idle',
    messagesError: null,
    messagesPage: 1,
    hasMoreMessages: true,
    sendingStatus: 'idle',
    sendingError: null,
    groupAvatars: loadCachedGroupAvatars(),
    unread: {},
    unreadOwner: initialOwner,
    isChatOpen: false,
    uploadProgressMap: {},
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
    saveCachedConversations(state.unreadOwner, state.conversations)
}

export const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        setCurrentChatTarget: (state, action: PayloadAction<ChatTarget | null>) => {
            state.currentChatTarget = action.payload
            if (action.payload) {
                delete state.unread[getConversationKey(action.payload)]
                saveUnreadCounts(state.unreadOwner, state.unread)
            }
            state.messages = getVisibleOutbox(state)
            state.roomUsers = []
            state.messagesStatus = 'idle'
            state.messagesError = null
            state.messagesPage = 1
            state.hasMoreMessages = true
            state.sendingStatus = 'idle'
            state.sendingError = null
            if (action.payload?.name) {
                const targetName = action.payload.name.trim()
                const targetType = action.payload.type
                const exists = state.conversations.some(
                    (c) => c.name.toLowerCase() === targetName.toLowerCase() && c.type === targetType,
                )
                if (!exists) {
                    state.conversations.unshift({
                        name: targetName,
                        type: targetType,
                        actionTime: '',
                    })
                }
            }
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
            saveCachedConversations(state.unreadOwner, state.conversations)
        },
        conversationPreviewReplaced: (state, action: PayloadAction<{ conversation: ConversationItem; message?: ChatMessageItem }>) => {
            const { conversation, message } = action.payload
            const existing = state.conversations.find((c) => getConversationKey(c) === getConversationKey(conversation))
            if (!existing) return
            existing.lastMessage = message?.mes ?? ''
            existing.lastSender = message?.name
            if (message) existing.lastMessageAt = message.createAt
            saveCachedConversations(state.unreadOwner, state.conversations)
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
            }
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
            state.conversations = updateConversationList(state.conversations, targetConversationName, incoming.type, incoming.mes, incoming.createAt, incoming.name,)
            saveCachedConversations(state.unreadOwner, state.conversations)
            const target = state.currentChatTarget
            const isTargetConversation = target !== null && target.type === incoming.type && target.name.trim().toLowerCase() === targetConversationName.toLowerCase()
            const isCloud = incoming.type === 0 && Boolean(currentLoggedInUser && targetConversationName.toLowerCase() === currentLoggedInUser.toLowerCase())
            const isBlockedSender = isUserBlockedForOwner(currentLoggedInUser, incoming.name)
            const incomingSystem = parseSystemMessage(incoming.mes)
            const countsAsUnread = !incomingSystem.isSystem || isPinAction(incomingSystem.action) || incomingSystem.action === 'poll' || incomingSystem.action === 'contact_card'
            if (!isSelf && !isCloud && !isBlockedSender && countsAsUnread && !(state.isChatOpen && isTargetConversation)) {
                const unreadKey = getConversationKey({ name: targetConversationName, type: incoming.type })
                state.unread[unreadKey] = (state.unread[unreadKey] ?? 0) + 1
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
                    const remainingInTarget = state.messages.filter((m) => isInConversation(m, target))
                    const lastRemaining = remainingInTarget[remainingInTarget.length - 1]
                    const conv = state.conversations.find((c) => c.type === target.type && c.name.trim().toLowerCase() === target.name.trim().toLowerCase(),)
                    if (conv) {
                        conv.lastMessage = lastRemaining ? lastRemaining.mes : ''
                        conv.lastMessageAt = lastRemaining ? lastRemaining.createAt : ''
                        conv.lastSender = lastRemaining?.name
                        saveCachedConversations(state.unreadOwner, state.conversations)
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
                state.conversations = loadCachedConversations(action.payload.user)
                state.unread = loadUnreadCounts(action.payload.user)
                state.outbox = []
                recentSentChats = []
            })
            .addCase(restoreSession.fulfilled, (state, action) => {
                if (state.unreadOwner?.toLowerCase() !== action.payload.user.toLowerCase()) {
                    resetAccountData(state)
                    state.conversations = loadCachedConversations(action.payload.user)
                }
                state.unreadOwner = action.payload.user
                state.unread = loadUnreadCounts(action.payload.user)
            })
            .addCase(sessionExpired, (state) => {
                resetAccountData(state)
                state.unread = {}
                state.unreadOwner = null
                state.outbox = []
                recentSentChats = []
            })
            .addCase(logoutUser.pending, (state) => {
                resetAccountData(state)
                state.unread = {}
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
                const sourceList = incoming.length > 0 ? incoming : state.conversations
                const mergedList = sourceList.map((item) => {
                    const existing = existingMap.get(`${item.type}-${item.name.toLowerCase()}`)
                    return item.lastMessage
                        ? { ...item, lastMessageAt: item.actionTime }
                        : { ...item, lastMessage: existing?.lastMessage, lastMessageAt: existing?.lastMessageAt, lastSender: existing?.lastSender }
                })
                const sortedList = sortConversations(mergedList)
                state.conversations = sortedList
                saveCachedConversations(state.unreadOwner, sortedList)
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
            .addCase(getRoomChatMes.fulfilled, (state, action) => {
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
                saveCachedConversations(state.unreadOwner, state.conversations)
                if (state.currentChatTarget?.type === 1 && state.currentChatTarget.name === roomName) {
                    const first = state.conversations[0]
                    state.currentChatTarget = first ? { name: first.name, type: first.type } : null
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
            if (sys.action !== 'call' && sys.action !== 'poll' && sys.action !== 'contact_card' && !isPinAction(sys.action) && (!isReactionNotice || !sys.emoji)) return null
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
        const mes = String(raw.mes ?? raw.message ?? '').trim()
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
