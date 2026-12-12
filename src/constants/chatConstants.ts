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
