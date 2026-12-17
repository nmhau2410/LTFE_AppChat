import type { ChatMessageItem } from '@/types/chat'
import { extractMessageContent, parseSystemMessage } from '@/utils/messageUtil'
import { parseDateSafe } from '@/store/slices/chatSlice'
export interface ChatStatsResult {
    totalMessages: number
    mySentCount: number
    imageCount: number
    fileCount: number
    stickerCount: number
    hourlyCounts: number[]
    peakHour: number | null
    topSenders: Array<{ name: string; count: number }>
    topOtherSenders: Array<{ name: string; count: number }>
    topEmoji: { emoji: string; count: number } | null
    emojiCounts?: Record<string, number>
}
export interface ConversationStatsEntry {
    name: string
    type: 0 | 1
    stats: ChatStatsResult
    /** Số tin theo từng ngày (khóa YYYY-MM-DD giờ địa phương), mỗi ngày là mảng 24 ô đếm theo giờ. */
    daily?: Record<string, number[]>
}
const toLocalDayKey = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
export function computeDailyHourlyCounts(messages: ChatMessageItem[]): Record<string, number[]> {
    const daily: Record<string, number[]> = {}
    for (const msg of messages) {
        if (parseSystemMessage(msg.mes).isSystem) continue
        const time = parseDateSafe(msg.createAt)
        if (time <= 0) continue
        const day = toLocalDayKey(time)
        const hours = daily[day] ?? (daily[day] = Array.from({ length: 24 }, () => 0))
        hours[new Date(time).getHours()] += 1
    }
    return daily
}
const EMOJI_REGEX = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu
function finalizeStats(
    totals: {
        totalMessages: number
        mySentCount: number
        imageCount: number
        fileCount: number
        stickerCount: number
    },
    hourlyCounts: number[],
    senderCounts: Map<string, { name: string; count: number }>,
    emojiCounts: Map<string, number>,
    currentUser?: string | null
): ChatStatsResult {
    const currentLower = currentUser?.trim().toLowerCase() ?? ''
    const topSenders = Array.from(senderCounts.values()).sort((a, b) => b.count - a.count)
    const topOtherSenders = currentLower ? topSenders.filter((s) => s.name.trim().toLowerCase() !== currentLower) : topSenders
    let peakHour: number | null = null
    let maxHourCount = 0
    for (let h = 0; h < 24; h++) {
        if (hourlyCounts[h] > maxHourCount) {
            maxHourCount = hourlyCounts[h]
            peakHour = h
        }
    }
    let topEmoji: { emoji: string; count: number } | null = null
    const emojiRecord: Record<string, number> = {}
    emojiCounts.forEach((count, emoji) => {
        emojiRecord[emoji] = count
        if (!topEmoji || count > topEmoji.count) {
            topEmoji = { emoji, count }
        }
    })
    return {
        ...totals,
        hourlyCounts,
        peakHour,
        topSenders,
        topOtherSenders,
        topEmoji,
        emojiCounts: emojiRecord,
    }
}
export function computeChatStats(messages: ChatMessageItem[], options?: { currentUser?: string | null }): ChatStatsResult {
    const currentLower = options?.currentUser?.trim().toLowerCase() ?? ''
    const senderCounts = new Map<string, { name: string; count: number }>()
    const emojiCounts = new Map<string, number>()
    const hourlyCounts = Array.from({ length: 24 }, () => 0)
    const totals = messages.reduce((acc, msg) => {
            if (parseSystemMessage(msg.mes).isSystem) {
                return acc
            }
            acc.totalMessages += 1
            const senderName = msg.name?.trim() || 'Người dùng'
            const senderLower = senderName.toLowerCase()
            if (currentLower && senderLower === currentLower) {
                acc.mySentCount += 1
            }
            const existingSender = senderCounts.get(senderLower)
            if (existingSender) {
                existingSender.count += 1
            } else {
                senderCounts.set(senderLower, { name: senderName, count: 1 })
            }
            const time = parseDateSafe(msg.createAt)
            if (time > 0) {
                const hour = new Date(time).getHours()
                if (hour >= 0 && hour < 24) {
                    hourlyCounts[hour] += 1
                }
            }
            const extracted = extractMessageContent(msg.mes)
            for (const att of extracted.attachments) {
                if (att.type === 'image') acc.imageCount += 1
                else if (att.type === 'file') acc.fileCount += 1
                else if (att.type === 'sticker') acc.stickerCount += 1
            }
            if (extracted.text) {
                const matches = extracted.text.match(EMOJI_REGEX)
                if (matches) {
                    for (const emoji of matches) {
                        emojiCounts.set(emoji, (emojiCounts.get(emoji) ?? 0) + 1)
                    }
                }
            }
            return acc
        },
        {totalMessages: 0, mySentCount: 0, imageCount: 0, fileCount: 0, stickerCount: 0,})
    return finalizeStats(totals, hourlyCounts, senderCounts, emojiCounts, options?.currentUser)
}
export function mergeChatStats(items: ChatStatsResult[], currentUser?: string | null): ChatStatsResult {
    const senderCounts = new Map<string, { name: string; count: number }>()
    const emojiCounts = new Map<string, number>()
    const hourlyCounts = Array.from({ length: 24 }, () => 0)
    const totals = {
        totalMessages: 0,
        mySentCount: 0,
        imageCount: 0,
        fileCount: 0,
        stickerCount: 0,
    }
    for (const item of items) {
        totals.totalMessages += item.totalMessages || 0
        totals.mySentCount += item.mySentCount || 0
        totals.imageCount += item.imageCount || 0
        totals.fileCount += item.fileCount || 0
        totals.stickerCount += item.stickerCount || 0
        if (Array.isArray(item.hourlyCounts)) {
            for (let h = 0; h < 24; h++) {
                hourlyCounts[h] += item.hourlyCounts[h] || 0
            }
        }
        for (const sender of item.topSenders || []) {
            const lower = sender.name.trim().toLowerCase()
            const existing = senderCounts.get(lower)
            if (existing) {
                existing.count += sender.count
            } else {
                senderCounts.set(lower, { name: sender.name, count: sender.count })
            }
        }
        if (item.emojiCounts) {
            for (const [emoji, count] of Object.entries(item.emojiCounts)) {
                emojiCounts.set(emoji, (emojiCounts.get(emoji) ?? 0) + count)
            }
        } else if (item.topEmoji) {
            emojiCounts.set(
                item.topEmoji.emoji,
                (emojiCounts.get(item.topEmoji.emoji) ?? 0) + item.topEmoji.count,
            )
        }
    }
    return finalizeStats(totals, hourlyCounts, senderCounts, emojiCounts, currentUser)
}
const getStatsStorageKey = (owner: string, scope: string) => `yumechat_stats_${owner.trim().toLowerCase()}_${scope}`
export function loadAllConversationStats(owner: string | null | undefined): Record<string, ConversationStatsEntry> {
    if (!owner?.trim()) return {}
    try {
        const raw = localStorage.getItem(getStatsStorageKey(owner, 'my_convs'))
        if (!raw) return {}
        const parsed = JSON.parse(raw) as unknown
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const result: Record<string, ConversationStatsEntry> = {}
        for (const [key, val] of Object.entries(parsed)) {
            if (!val || typeof val !== 'object') continue
            const candidate = val as Partial<ConversationStatsEntry>
            if (candidate.stats && typeof candidate.name === 'string' && (candidate.type === 0 || candidate.type === 1)) {
                const daily = candidate.daily && typeof candidate.daily === 'object' && !Array.isArray(candidate.daily) ? candidate.daily : undefined
                result[key] = { name: candidate.name, type: candidate.type, stats: candidate.stats, ...(daily ? { daily } : {}) }
            }
        }
        return result
    } catch {
        return {}
    }
}
export function saveConversationStats(owner: string | null | undefined, conversationKey: string, entry: ConversationStatsEntry): void {
    if (!owner?.trim() || !conversationKey) return
    try {
        const all = loadAllConversationStats(owner)
        all[conversationKey] = entry
        localStorage.setItem(getStatsStorageKey(owner, 'my_convs'), JSON.stringify(all))
        localStorage.removeItem(getStatsStorageKey(owner, 'convs'))
        localStorage.removeItem(getStatsStorageKey(owner, 'my'))
    } catch {
    }
}