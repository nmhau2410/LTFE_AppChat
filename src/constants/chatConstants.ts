export const LIKE_EMOJI_CHAR = '\u{1F44D}'

export const LIKE_EMOJI_UNIFIED = '1f44d'

export const LIKE_EMOJI_LABEL = 'Thích'

export const MAX_PINNED_MESSAGES = 5

export const QUICK_REPLY_MAX_LENGTH = 500

export interface QuickReply {
    id: string
    text: string
}

export const DEFAULT_QUICK_REPLIES: QuickReply[] = [
    { id: 'quick_xin_chao', text: 'Xin chào, mình có thể giúp gì cho bạn?' },
    { id: 'quick_cam_on', text: 'Cảm ơn bạn nhiều nhé!' },
    { id: 'quick_dang_ban', text: 'Mình đang bận, lát nữa mình trả lời bạn sau nhé.' },
    { id: 'quick_da_nhan', text: 'Mình đã nhận được, cảm ơn bạn.' },
    { id: 'quick_hen_gap', text: 'Hẹn gặp lại bạn sau nhé!' },
]

export const LIKE_ICON = {
    char: LIKE_EMOJI_CHAR,
    unified: LIKE_EMOJI_UNIFIED,
    label: LIKE_EMOJI_LABEL,
} as const
export const emojiFromUnified = (unified: string): string => String.fromCodePoint(...unified.split('-').map((code) => parseInt(code, 16)))
export const EMOJI_SHORTCUTS: Record<string, string> = {
    ':)': emojiFromUnified('1f642'),
    ':-)': emojiFromUnified('1f642'),
    ':D': emojiFromUnified('1f604'),
    ':-D': emojiFromUnified('1f604'),
    ':(': emojiFromUnified('1f622'),
    ':-(': emojiFromUnified('1f622'),
    ":'(": emojiFromUnified('1f62d'),
    ':P': emojiFromUnified('1f61b'),
    ':p': emojiFromUnified('1f61b'),
    ';)': emojiFromUnified('1f609'),
    ';-)': emojiFromUnified('1f609'),
    ':O': emojiFromUnified('1f62e'),
    ':o': emojiFromUnified('1f62e'),
    ':*': emojiFromUnified('1f618'),
    '<3': emojiFromUnified('2764-fe0f'),
    '</3': emojiFromUnified('1f494'),
    ':v': emojiFromUnified('1f606'),
    '^^': emojiFromUnified('1f60a'),
    '-_-': emojiFromUnified('1f611'),
    'o_O': emojiFromUnified('1f928'),
    '(y)': emojiFromUnified('1f44d'),
    '(n)': emojiFromUnified('1f44e'),
}