import { LIKE_EMOJI_CHAR, LIKE_EMOJI_UNIFIED } from '@/constants/chatConstants'

export interface MessageAttachment {
    type: 'image' | 'file' | 'sticker'
    url: string
    name?: string
}
export interface ExtractedMessage {
    text: string
    attachments: MessageAttachment[]
    hasAttachments: boolean
    isImageMessage: boolean
    isStickerMessage: boolean
    isEmojiMessage: boolean
    unifiedEmoji?: string
}
export function createMessagePayload(text: string, attachments?: Array<string | MessageAttachment>): string {
    const trimmedText = text.trim()
    if (!attachments || attachments.length === 0) {
        return trimmedText
    }
    const normalizedAttachments: MessageAttachment[] = attachments.map((att) => {
        if (typeof att === 'string') {
            return {
                type: 'image',
                url: att,
            }
        }
        return att
    })
    return JSON.stringify({
        text: trimmedText,
        attachments: normalizedAttachments,
    })
}

export function createStickerPayload(stickerUrl: string, stickerName?: string): string {
    return JSON.stringify({
        text: '',
        attachments: [
            {
                type: 'sticker',
                url: stickerUrl,
                name: stickerName,
            },
        ],
    })
}

export function createEmojiPayload(
    emoji: string = LIKE_EMOJI_CHAR,
    unified: string = LIKE_EMOJI_UNIFIED
): string {
    return JSON.stringify({
        text: emoji.trim(),
        type: 'emoji',
        emoji: emoji.trim(),
        unified: unified || '',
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
                let attachments: MessageAttachment[] = []
                if (Array.isArray(parsed.attachments)) {
                    const rawAttachments: unknown[] = parsed.attachments
                    attachments = rawAttachments.map((item: unknown): MessageAttachment | null => {
                        if (typeof item === 'string' && item.trim()) {
                            return { type: 'image', url: item.trim() }
                        }
                        if (item && typeof item === 'object' && 'url' in item) {
                            const obj = item as { type?: string; url: string; name?: string }
                            const type = obj.type === 'sticker' ? 'sticker' : obj.type === 'file' ? 'file' : 'image'
                            return {
                                type,
                                url: String(obj.url),
                                name: obj.name ? String(obj.name) : undefined,
                            }
                        }
                        return null
                    }).filter((a: MessageAttachment | null): a is MessageAttachment => a !== null && Boolean(a.url))
                } else if (Array.isArray(parsed.images)) {
                    const rawImages: unknown[] = parsed.images
                    attachments = rawImages.filter((url: unknown): url is string => typeof url === 'string' && Boolean(url.trim())).map((url: string) => ({ type: 'image' as const, url: url.trim() }))
                } else if (parsed.url && typeof parsed.url === 'string') {
                    const type = parsed.type === 'sticker' ? 'sticker' : parsed.type === 'file' ? 'file' : 'image'
                    attachments = [
                        {
                            type,
                            url: parsed.url.trim(),
                            name: parsed.name ? String(parsed.name) : undefined,
                        },
                    ]
                }
                if (attachments.length > 0) {
                    return {
                        text,
                        attachments,
                        hasAttachments: true,
                        isImageMessage: attachments.some((a) => a.type === 'image'),
                        isStickerMessage: attachments.some((a) => a.type === 'sticker'),
                        isEmojiMessage: false,
                    }
                }
                if (isEmoji) {
                    const emojiChar = text || String(parsed.emoji || LIKE_EMOJI_CHAR)
                    const unified = typeof parsed.unified === 'string' && parsed.unified
                        ? parsed.unified
                        : (emojiChar === LIKE_EMOJI_CHAR ? LIKE_EMOJI_UNIFIED : undefined)
                    return {
                        text: emojiChar,
                        attachments: [],
                        hasAttachments: false,
                        isImageMessage: false,
                        isStickerMessage: false,
                        isEmojiMessage: true,
                        unifiedEmoji: unified,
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
        isStickerMessage: false,
        isEmojiMessage: emojiCheck.isOnlyEmoji || isLikeEmoji,
        unifiedEmoji: isLikeEmoji ? LIKE_EMOJI_UNIFIED : undefined,
    }
}
export function getMediaFromMessages(messages: Array<{ mes: string } | string>, options?: { reverse?: boolean }): string[] {
    const urls: string[] = []
    const shouldReverse = options?.reverse ?? true
    for (const item of messages) {
        const rawMes = typeof item === 'string' ? item : item?.mes
        if (!rawMes) continue
        const extracted = extractMessageContent(rawMes)
        for (const att of extracted.attachments) {
            if (att.type === 'image' && att.url) {
                urls.push(att.url)
            }
        }
    }
    return shouldReverse ? urls.reverse() : urls
}