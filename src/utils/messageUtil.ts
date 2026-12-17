import { LIKE_EMOJI_CHAR, LIKE_EMOJI_UNIFIED, LIKE_EMOJI_LABEL } from '@/constants/chatConstants'
import type { ChatEffectName, EffectStyle, MessageEffect } from '@/utils/chatEffect'

export interface MessageAttachment {
    type: 'image' | 'video' | 'file' | 'sticker' | 'audio'
    url: string
    name?: string
    size?: number
    duration?: number
}
export interface MediaItem {
    type: 'image' | 'video'
    url: string
    name?: string
}
export const formatVoiceTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
export function isVideoUrl(url?: string): boolean {
    if (!url || typeof url !== 'string') return false
    return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url) || url.includes('/video/upload/')
}
export type SystemActionType = 'update_group_avatar' | 'reaction' | 'pin_message' | 'unpin_message' | string
export interface ReactionTarget {
    name: string
    createAt: string
    preview: string
}
export interface PinData extends ReactionTarget {
    pinId: string
}
export const isPinAction = (action?: string) => action === 'pin_message' || action === 'unpin_message'
export interface PollData {
    pollId: string
    question: string
    options: string[]
    multi: boolean
    anonymous: boolean
}
export interface PollVoteData {
    pollId: string
    choices: number[]
}
export interface SystemMessageData {
    isSystem: boolean
    action?: SystemActionType
    text?: string
    avatarUrl?: string
    emoji?: string
    target?: ReactionTarget
    pin?: PinData
    poll?: PollData
    vote?: PollVoteData
    closedPollId?: string
    inviteRoom?: string
    contactUser?: string
    location?: { lat: number; lng: number }
    raw?: Record<string, unknown>
}
export function parseSystemMessage(mes?: string): SystemMessageData {
    if (!mes || typeof mes !== 'string') {
        return { isSystem: false }
    }
    const trimmed = mes.trim()
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
        return { isSystem: false }
    }
    try {
        const parsed = JSON.parse(trimmed)
        if (parsed && typeof parsed === 'object') {
            const systemAction = typeof parsed.systemAction === 'string' ? parsed.systemAction : undefined
            const text = typeof parsed.text === 'string' ? parsed.text : ''
            const avatarUrl = typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : undefined
            if (systemAction === 'reaction') {
                const emoji = typeof parsed.emoji === 'string' ? parsed.emoji : ''
                const rawTarget = parsed.target
                const target: ReactionTarget | undefined = rawTarget && typeof rawTarget === 'object' ? {
                              name: typeof rawTarget.name === 'string' ? rawTarget.name : '',
                              createAt: typeof rawTarget.createAt === 'string' ? rawTarget.createAt : '',
                              preview: typeof rawTarget.preview === 'string' ? rawTarget.preview : '',
                          }
                        : undefined
                return {
                    isSystem: true,
                    action: 'reaction',
                    text: text || (emoji ? `Đã thả ${emoji} vào một tin nhắn` : 'Đã gỡ cảm xúc khỏi một tin nhắn'),
                    emoji,
                    target,
                    raw: parsed,
                }
            }
            if (isPinAction(systemAction) && typeof parsed.pinId === 'string' && parsed.pinId) {
                return {
                    isSystem: true,
                    action: systemAction,
                    text: text || (systemAction === 'pin_message' ? 'Đã ghim một tin nhắn' : 'Đã bỏ ghim một tin nhắn'),
                    pin: {
                        pinId: parsed.pinId,
                        name: typeof parsed.name === 'string' ? parsed.name : '',
                        createAt: typeof parsed.createAt === 'string' ? parsed.createAt : '',
                        preview: typeof parsed.preview === 'string' ? parsed.preview : '',
                    },
                    raw: parsed,
                }
            }
            if (systemAction === 'poll' && typeof parsed.pollId === 'string' && typeof parsed.question === 'string' && Array.isArray(parsed.options)) {
                const options = parsed.options.filter((option: unknown): option is string => typeof option === 'string')
                return {
                    isSystem: true,
                    action: 'poll',
                    text: text || 'Đã tạo bình chọn',
                    poll: { pollId: parsed.pollId, question: parsed.question, options, multi: parsed.multi === true, anonymous: parsed.anonymous === true },
                    raw: parsed,
                }
            }
            if (systemAction === 'poll_vote' && typeof parsed.pollId === 'string' && Array.isArray(parsed.choices)) {
                const choices = parsed.choices.filter((choice: unknown): choice is number => Number.isInteger(choice) && (choice as number) >= 0)
                return {
                    isSystem: true,
                    action: 'poll_vote',
                    text: text || 'Đã bình chọn',
                    vote: { pollId: parsed.pollId, choices },
                    raw: parsed,
                }
            }
            if (systemAction === 'poll_close' && typeof parsed.pollId === 'string') {
                return {
                    isSystem: true,
                    action: 'poll_close',
                    text: text || 'Đã kết thúc bình chọn',
                    closedPollId: parsed.pollId,
                    raw: parsed,
                }
            }
            if (systemAction === 'group_invite' && typeof parsed.room === 'string' && parsed.room.trim()) {
                return { isSystem: true, action: 'group_invite', text: text || `Lời mời vào nhóm ${parsed.room}`, inviteRoom: parsed.room.trim(), raw: parsed }
            }
            if (systemAction === 'contact_card' && typeof parsed.user === 'string' && parsed.user.trim()) return { isSystem: true, action: 'contact_card', text: text || `Danh thiếp: ${parsed.user.trim()}`, contactUser: parsed.user.trim(), raw: parsed }
            if (systemAction === 'location' && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) return { isSystem: true, action: 'location', text: text || 'Đã chia sẻ vị trí', location: { lat: parsed.lat, lng: parsed.lng }, raw: parsed }
            if (systemAction) {
                return {
                    isSystem: true,
                    action: systemAction,
                    text: text || (systemAction === 'update_group_avatar' ? (avatarUrl ? 'Đã cập nhật ảnh nhóm' : 'Đã xóa ảnh nhóm') : 'Thông báo'),
                    avatarUrl,
                    raw: parsed,
                }
            }
            if (avatarUrl && (text.includes('ảnh nhóm') || text.includes('ảnh đại diện nhóm'))) {
                return {
                    isSystem: true,
                    action: 'update_group_avatar',
                    text: text || 'Đã cập nhật ảnh nhóm',
                    avatarUrl,
                    raw: parsed,
                }
            }
        }
    } catch {}
    return { isSystem: false }
}
export interface ReplyToData {
    name: string
    preview: string
}
export interface ExtractedMessage {
    text: string
    attachments: MessageAttachment[]
    hasAttachments: boolean
    isImageMessage: boolean
    isVideoMessage: boolean
    isFileMessage: boolean
    isStickerMessage: boolean
    isEmojiMessage: boolean
    unifiedEmoji?: string
    effect?: MessageEffect
    replyTo?: ReplyToData
}
const EFFECT_NAMES = ['confetti', 'birthday', 'love', 'snow', 'fireworks']
const EFFECT_STYLE_IDS = ['burst', 'rain', 'fireworks', 'float']
const parseEffect = (raw: unknown): MessageEffect | undefined => {
    if (!raw || typeof raw !== 'object') return undefined
    const e = raw as Record<string, unknown>
    if (typeof e.name === 'string' && EFFECT_NAMES.includes(e.name)) return { name: e.name as ChatEffectName }
    if (typeof e.icon !== 'string' || !e.icon.trim() || e.icon.length > 16) return undefined
    return { icon: e.icon.trim(), style: typeof e.style === 'string' && EFFECT_STYLE_IDS.includes(e.style) ? e.style as EffectStyle : 'burst' }
}
const ASTRAL_CHAR_REGEX = /[\u{10000}-\u{10FFFF}]/gu
const ENCODED_EMOJI_REGEX = /\[e:([0-9a-f]{1,6})\]/gi
const isEncodableCodePoint = (codePoint: number) => codePoint <= 0x10ffff && (codePoint < 0xd800 || codePoint > 0xdfff)
export const encodeEmoji = (text: string) => text.replace(ASTRAL_CHAR_REGEX, (char) => `[e:${char.codePointAt(0)!.toString(16)}]`)
export const decodeEmoji = (text: string) => text.replace(ENCODED_EMOJI_REGEX, (token, hex: string) => {
    const codePoint = parseInt(hex, 16)
    return isEncodableCodePoint(codePoint) ? String.fromCodePoint(codePoint) : token
})
export function createMessagePayload(text: string, attachments?: Array<string | MessageAttachment>, replyTo?: ReplyToData, effect?: MessageEffect): string {
    const trimmedText = text.trim()
    const hasAttachments = Boolean(attachments && attachments.length > 0)
    if (!hasAttachments && !replyTo && !effect) {
        return trimmedText
    }
    const normalizedAttachments: MessageAttachment[] = (attachments ?? []).map((att) => {
        if (typeof att === 'string') {
            return {
                type: isVideoUrl(att) ? 'video' : 'image',
                url: att,
            }
        }
        return att
    })
    return JSON.stringify({
        text: trimmedText,
        ...(normalizedAttachments.length > 0 ? { attachments: normalizedAttachments } : {}), ...(replyTo ? { replyTo } : {}), ...(effect ? { effect } : {}),
    })
}
export function getReactionTargetPreview(mes?: string): string {
    if (!mes) return 'Tin nhắn'
    const extracted = extractMessageContent(mes)
    if (extracted.isStickerMessage && !extracted.text.trim()) {
        return '[Nhãn dán]'
    }
    const preview = formatPreviewMessage(mes)
    return (preview || 'Tin nhắn').slice(0, 80)
}
export function createReactionPayload(senderName: string, emoji: string, target: ReactionTarget,): string {
    const actor = senderName.trim() || 'Người dùng'
    const text = emoji ? `${actor} đã thả ${emoji} vào một tin nhắn` : `${actor} đã gỡ cảm xúc khỏi một tin nhắn`
    return JSON.stringify({systemAction: 'reaction', emoji, target, text,})
}
export function createPinPayload(senderName: string, pin: PinData): string {
    const actor = senderName.trim() || 'Người dùng'
    return JSON.stringify({ systemAction: 'pin_message', ...pin, text: `${actor} đã ghim một tin nhắn` })
}
export function createUnpinPayload(senderName: string, pinId: string): string {
    const actor = senderName.trim() || 'Người dùng'
    return JSON.stringify({ systemAction: 'unpin_message', pinId, text: `${actor} đã bỏ ghim một tin nhắn` })
}

export function createPollPayload(senderName: string, poll: PollData): string {
    const actor = senderName.trim() || 'Người dùng'
    return JSON.stringify({ systemAction: 'poll', ...poll, text: `${actor} đã tạo bình chọn` })
}
export function createPollVotePayload(senderName: string, vote: PollVoteData): string {
    const actor = senderName.trim() || 'Người dùng'
    const text = vote.choices.length > 0 ? `${actor} đã bình chọn` : `${actor} đã rút lại phiếu bình chọn`
    return JSON.stringify({ systemAction: 'poll_vote', ...vote, text })
}
export function createPollClosePayload(senderName: string, poll: Pick<PollData, 'pollId' | 'question'>): string {
    const actor = senderName.trim() || 'Người dùng'
    return JSON.stringify({ systemAction: 'poll_close', pollId: poll.pollId, text: `${actor} đã kết thúc bình chọn: ${poll.question}` })
}
export const QR_EXPIRE_MS = 10 * 60 * 1000
export const isQrExpired = (link: string) => {
    const time = Number(link.match(/[?&]t=(\d+)/)?.[1] ?? 0)
    return time > 0 && Date.now() - time >= QR_EXPIRE_MS
}
export function createGroupInvitePayload(senderName: string, room: string): string {
    const actor = senderName.trim() || 'Người dùng'
    return JSON.stringify({ systemAction: 'group_invite', room, text: `${actor} đã gửi lời mời vào nhóm ${room}` })
}
export const toMineText = (text: string, sender: string | undefined, me: string | null | undefined) => sender && me && sender.trim().toLowerCase() === me.trim().toLowerCase() && text.startsWith(sender.trim()) ? `Bạn${text.slice(sender.trim().length)}` : text
export const formatCallDuration = (ms: number) => {
    const sec = Math.max(0, Math.round(ms / 1000))
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
    return h > 0 ? `${h} giờ ${m} phút` : m > 0 ? `${m} phút ${s} giây` : `${s} giây`
}
export const createCallPayload = (user: string, roomId: string, isVideo: boolean) => JSON.stringify({ systemAction: 'call', roomId, video: isVideo, text: `${user} đã bắt đầu cuộc gọi ${isVideo ? 'video' : 'thoại'}` })
export const isCallSignal = (mes?: string) => {
    const sys = parseSystemMessage(mes)
    return sys.isSystem && (sys.action === 'call_join' || sys.action === 'call_leave')
}
export const createLocationPayload = (senderName: string, lat: number, lng: number) => JSON.stringify({ systemAction: 'location', lat, lng, text: `Vị trí của ${senderName.trim() || 'Người dùng'}` })
export const createContactCardPayload = (user: string) => JSON.stringify({ systemAction: 'contact_card', user: user.trim(), text: `Danh thiếp: ${user.trim()}` })

export function createStickerPayload(stickerUrl: string, stickerName?: string, replyTo?: ReplyToData): string {
    return JSON.stringify({
        text: '',
        attachments: [
            {
                type: 'sticker',
                url: stickerUrl,
                name: stickerName,
            },
        ],
        ...(replyTo ? { replyTo } : {}),
    })
}

export function createEmojiPayload(
    unified: string = LIKE_EMOJI_UNIFIED,
    name: string = LIKE_EMOJI_LABEL,
    replyTo?: ReplyToData
): string {
    return JSON.stringify({
        type: 'emoji',
        unified: unified || LIKE_EMOJI_UNIFIED,
        name: name || LIKE_EMOJI_LABEL,
        ...(replyTo ? { replyTo } : {}),
    })
}

export function isOnlyEmojiMessage(text?: string): { isOnlyEmoji: boolean; count: number } {
    if (!text) return { isOnlyEmoji: false, count: 0 }
    const trimmed = text.trim()
    if (!trimmed) return { isOnlyEmoji: false, count: 0 }
    const withoutEmojis = trimmed.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').trim()
    if (withoutEmojis.length > 0) {
        return { isOnlyEmoji: false, count: 0 }
    }
    const emojis = trimmed.match(/\p{Extended_Pictographic}/gu) || []
    return {
        isOnlyEmoji: emojis.length > 0 && emojis.length <= 3,
        count: emojis.length,
    }
}

export function extractMessageContent(rawMessage?: string): ExtractedMessage {
    if (!rawMessage || typeof rawMessage !== 'string') {
        return {
            text: '',
            attachments: [],
            hasAttachments: false,
            isImageMessage: false,
            isVideoMessage: false,
            isFileMessage: false,
            isStickerMessage: false,
            isEmojiMessage: false,
        }
    }
    const sys = parseSystemMessage(rawMessage)
    if (sys.isSystem) {
        return {
            text: sys.text || 'Thông báo',
            attachments: [],
            hasAttachments: false,
            isImageMessage: false,
            isVideoMessage: false,
            isFileMessage: false,
            isStickerMessage: false,
            isEmojiMessage: false,
        }
    }
    const trimmed = rawMessage.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
            const parsed = JSON.parse(trimmed)
            if (parsed && typeof parsed === 'object') {
                const text = typeof parsed.text === 'string' ? parsed.text : typeof parsed.content === 'string' ? parsed.content : typeof parsed.mes === 'string' ? parsed.mes : ''
                const isEmoji = parsed.type === 'emoji' || Boolean(parsed.emoji)
                const rawReply = parsed.replyTo
                const replyTo: ReplyToData | undefined = rawReply && typeof rawReply === 'object' && typeof rawReply.name === 'string' && typeof rawReply.preview === 'string' ? { name: rawReply.name, preview: rawReply.preview } : undefined
                const effect = parseEffect(parsed.effect)
                let attachments: MessageAttachment[] = []
                if (Array.isArray(parsed.attachments)) {
                    const rawAttachments: unknown[] = parsed.attachments
                    attachments = rawAttachments.map((item: unknown): MessageAttachment | null => {
                        if (typeof item === 'string' && item.trim()) {
                            const url = item.trim()
                            return { type: isVideoUrl(url) ? 'video' : 'image', url }
                        }
                        if (item && typeof item === 'object' && 'url' in item) {
                            const obj = item as { type?: string; url: string; name?: string; size?: number; duration?: number }
                            const url = String(obj.url)
                            const type: MessageAttachment['type'] = obj.type === 'audio' ? 'audio' : obj.type === 'sticker' ? 'sticker' : obj.type === 'video' ? 'video' : obj.type === 'file' ? 'file' : isVideoUrl(url) ? 'video' : 'image'
                            return {
                                type,
                                url,
                                name: obj.name ? String(obj.name) : undefined,
                                size: typeof obj.size === 'number' ? obj.size : undefined,
                                duration: typeof obj.duration === 'number' ? obj.duration : undefined,
                            }
                        }
                        return null
                    }).filter((a: MessageAttachment | null): a is MessageAttachment => a !== null && Boolean(a.url))
                } else if (Array.isArray(parsed.images)) {
                    const rawImages: unknown[] = parsed.images
                    attachments = rawImages.filter((url: unknown): url is string => typeof url === 'string' && Boolean(url.trim())).map((url: string) => {
                        const trimmedUrl = url.trim()
                        return { type: isVideoUrl(trimmedUrl) ? 'video' : 'image' as const, url: trimmedUrl }
                    })
                } else if (parsed.url && typeof parsed.url === 'string') {
                    const url = parsed.url.trim()
                    const type: 'image' | 'video' | 'file' | 'sticker' = parsed.type === 'sticker' ? 'sticker' : parsed.type === 'video' ? 'video' : parsed.type === 'file' ? 'file' : isVideoUrl(url) ? 'video' : 'image'
                    attachments = [
                        {
                            type,
                            url,
                            name: parsed.name ? String(parsed.name) : undefined,
                            size: typeof parsed.size === 'number' ? parsed.size : undefined,
                        },
                    ]
                }
                if (attachments.length > 0) {
                    return {
                        text,
                        attachments,
                        hasAttachments: true,
                        isImageMessage: attachments.some((a) => a.type === 'image'),
                        isVideoMessage: attachments.some((a) => a.type === 'video'),
                        isFileMessage: attachments.some((a) => a.type === 'file'),
                        isStickerMessage: attachments.some((a) => a.type === 'sticker'),
                        isEmojiMessage: false,
                        replyTo,
                    }
                }
                if (isEmoji) {
                    const unified = typeof parsed.unified === 'string' && parsed.unified
                        ? parsed.unified
                        : LIKE_EMOJI_UNIFIED
                    const label = typeof parsed.name === 'string' && parsed.name
                        ? parsed.name
                        : typeof parsed.text === 'string' && parsed.text
                        ? parsed.text
                        : LIKE_EMOJI_LABEL
                    return {
                        text: label,
                        attachments: [],
                        hasAttachments: false,
                        isImageMessage: false,
                        isVideoMessage: false,
                        isFileMessage: false,
                        isStickerMessage: false,
                        isEmojiMessage: true,
                        unifiedEmoji: unified,
                        replyTo,
                    }
                }
                if (replyTo || effect) {
                    const emojiCheck = isOnlyEmojiMessage(text)
                    const isLikeEmoji = text.trim() === LIKE_EMOJI_CHAR
                    return {
                        text,
                        attachments: [],
                        hasAttachments: false,
                        isImageMessage: false,
                        isVideoMessage: false,
                        isFileMessage: false,
                        isStickerMessage: false,
                        isEmojiMessage: emojiCheck.isOnlyEmoji || isLikeEmoji,
                        unifiedEmoji: isLikeEmoji ? LIKE_EMOJI_UNIFIED : undefined,
                        replyTo,
                        effect,
                    }
                }
            }
        } catch {
        }
    }
    const emojiCheck = isOnlyEmojiMessage(rawMessage)
    const isLikeEmoji = trimmed === LIKE_EMOJI_CHAR
    return {
        text: rawMessage,
        attachments: [],
        hasAttachments: false,
        isImageMessage: false,
        isVideoMessage: false,
        isFileMessage: false,
        isStickerMessage: false,
        isEmojiMessage: emojiCheck.isOnlyEmoji || isLikeEmoji,
        unifiedEmoji: isLikeEmoji ? LIKE_EMOJI_UNIFIED : undefined,
    }
}
export function getMediaFromMessages(messages: Array<{ mes: string; sendFailed?: boolean } | string>, options?: { reverse?: boolean }): MediaItem[] {
    const items: MediaItem[] = []
    const shouldReverse = options?.reverse ?? true
    for (const item of messages) {
        if (typeof item === 'object' && item?.sendFailed) continue
        const rawMes = typeof item === 'string' ? item : item?.mes
        if (!rawMes) continue
        const extracted = extractMessageContent(rawMes)
        for (const att of extracted.attachments) {
            if ((att.type === 'image' || att.type === 'video') && att.url) {
                items.push({
                    type: att.type,
                    url: att.url,
                    name: att.name,
                })
            }
        }
    }
    return shouldReverse ? items.reverse() : items
}
export function formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return ''
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0
    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024
        unitIndex++
    }
    return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}
export function getFileIconInfo(fileName?: string) {
    if (!fileName) {
        return { icon: 'fa-solid fa-file-lines', color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800' }
    }
    const ext = fileName.split('.').pop()?.toLowerCase() || ''
    switch (ext) {
        case 'pdf':
            return { icon: 'fa-solid fa-file-pdf', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-950/30' }
        case 'doc':
        case 'docx':
            return { icon: 'fa-solid fa-file-word', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30' }
        case 'xls':
        case 'xlsx':
        case 'csv':
            return { icon: 'fa-solid fa-file-excel', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/30' }
        case 'ppt':
        case 'pptx':
            return { icon: 'fa-solid fa-file-powerpoint', color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30' }
        case 'zip':
        case 'rar':
        case '7z':
        case 'tar':
        case 'gz':
            return { icon: 'fa-solid fa-file-zipper', color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-950/30' }
        case 'mp3':
        case 'wav':
        case 'ogg':
        case 'flac':
            return { icon: 'fa-solid fa-file-audio', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-950/30' }
        case 'mp4':
        case 'mov':
        case 'avi':
        case 'mkv':
            return { icon: 'fa-solid fa-file-video', color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-950/30' }
        case 'txt':
        case 'json':
        case 'js':
        case 'ts':
        case 'html':
        case 'css':
        case 'py':
            return { icon: 'fa-solid fa-file-code', color: 'text-cyan-600', bg: 'bg-cyan-50 dark:bg-cyan-950/30' }
        default:
            return { icon: 'fa-solid fa-file-lines', color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800' }
    }
}
export function getFilesFromMessages(messages: Array<{ mes: string; sendFailed?: boolean } | string>, options?: { reverse?: boolean }): MessageAttachment[] {
    const files: MessageAttachment[] = []
    const shouldReverse = options?.reverse ?? true
    for (const item of messages) {
        if (typeof item === 'object' && item?.sendFailed) continue
        const rawMes = typeof item === 'string' ? item : item?.mes
        if (!rawMes) continue
        const extracted = extractMessageContent(rawMes)
        for (const att of extracted.attachments) {
            if (att.type === 'file' && att.url) {
                files.push(att)
            }
        }
    }
    return shouldReverse ? files.reverse() : files
}
const LINK_PATTERN = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|((?:https?:\/\/|www\.)[^\s<>()[\]]+[^\s<>()[\].,!?;:'"])/gi
export const normalizeLink = (input: string) => /^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`
export const isValidLink = (input: string) => /^(https?:\/\/)?[^\s./]+(\.[^\s./]+)+(\/\S*)?$/i.test(input.trim()) || /^https?:\/\/localhost(:\d+)?(\/\S*)?$/i.test(input.trim())
export function getLinksFromMessages(messages: Array<{ mes: string; name: string; createAt: string; sendFailed?: boolean }>) {
    const map = new Map<string, { url: string; label: string; domain: string; short: string; sender: string; createAt: string }>()
    messages.forEach((m) => {
        if (m.sendFailed || parseSystemMessage(m.mes).isSystem) return
        for (const match of extractMessageContent(m.mes).text.matchAll(LINK_PATTERN)) {
            const raw = match[2] ?? match[3]
            const url = normalizeLink(raw)
            let domain = raw
            try {domain = new URL(url).host.replace(/^www\./, '')} catch {}
            map.delete(url)
            map.set(url, { url, label: match[1] && match[1] !== raw ? match[1] : '', domain, short: url.replace(/^https?:\/\/(www\.)?/i, ''), sender: m.name, createAt: m.createAt })
        }
    })
    return [...map.values()].reverse()
}
export async function downloadFile(url: string, fileName?: string): Promise<void> {
    try {
        const res = await fetch(url)
        const blob = await res.blob()
        const blobUrl = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = fileName || 'file'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(blobUrl)
    } catch {
        const a = document.createElement('a')
        a.href = url
        a.download = fileName || 'file'
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
    }
}
export const formatUnreadCount = (count: number) => (count > 99 ? '99+' : String(count))

export function getForwardMessage(mes: string): string {
    if (!extractMessageContent(mes).replyTo) return mes
    const content = JSON.parse(mes.trim())
    delete content.replyTo
    const isPlainText = Object.keys(content).length === 1 && typeof content.text === 'string'
    return isPlainText ? content.text : JSON.stringify(content)
}
export function getMessageCopyText(mes?: string): string {
    if (!mes || parseSystemMessage(mes).isSystem) return ''
    const extracted = extractMessageContent(mes)
    if (extracted.unifiedEmoji) return ''
    const text = extracted.hasAttachments || extracted.replyTo || extracted.effect ? extracted.text : mes
    return text
        .replace(/\[([^\]]+)\]\s*url\(([^)]*)\)/gi, '$1')
        .replace(/url\(([^)]*)\)/gi, '$1')
        .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/?(?:center|div|u|s|del|strong|em|code|a|h3|p)(?:\s+[^>]*)?>/gi, '')
        .replace(/```\n?([\s\S]*?)\n?```/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/^(?:#{1,6}|>)\s+/gm, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}
export function getMessageSearchText(mes?: string): string {
    if (!mes || parseSystemMessage(mes).isSystem) return ''
    const extracted = extractMessageContent(mes)
    if (extracted.unifiedEmoji) return ''
    if (extracted.hasAttachments && !extracted.text.trim()) return ''
    return formatPreviewMessage(extracted.hasAttachments || extracted.replyTo || extracted.effect ? extracted.text : mes)
}
export function formatPreviewMessage(mes?: string): string {
    if (!mes) return ''
    const sys = parseSystemMessage(mes)
    if (sys.poll) {
        return `[Bình chọn] ${sys.poll.question}`
    }
    if (sys.contactUser) return `[Danh thiếp] ${sys.contactUser}`
    if (sys.location) return '[Vị trí]'
    if (sys.isSystem) {
        return sys.text || 'Thông báo'
    }
    const extracted = extractMessageContent(mes)
    if (extracted.unifiedEmoji) {
        return String.fromCodePoint(...extracted.unifiedEmoji.split('-').map((code) => parseInt(code, 16)))
    }
    const textToClean = extracted.hasAttachments || extracted.replyTo || extracted.effect ? extracted.text : mes
    const cleanText = textToClean
        .replace(/\[([^\]]+)\]\s*url\(([^)]*)\)/gi, '$1')
        .replace(/url\(([^)]*)\)/gi, '$1')
        .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1')
        .replace(/<\/?(?:center|div|u|s|del|strong|em|code|a|h3)(?:\s+[^>]*)?>/gi, '')
        .replace(/```([\s\S]*?)```/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/^(?:#{1,6}|>|-)\s+/gm, '')
        .replace(/\s+/g, ' ')
        .trim()
    if (extracted.isStickerMessage) return '[Nhãn dán]'
    if (extracted.attachments.some((a) => a.type === 'audio')) return '[Tin nhắn thoại]'
    if (extracted.isVideoMessage) {
        return cleanText ? `[Video] ${cleanText}` : '[Video]'
    }
    if (extracted.isImageMessage) {
        return cleanText ? `[Hình ảnh] ${cleanText}` : '[Hình ảnh]'
    }
    if (extracted.isFileMessage) {
        return cleanText ? `[Tệp tin] ${cleanText}` : '[Tệp tin]'
    }
    return cleanText
}
