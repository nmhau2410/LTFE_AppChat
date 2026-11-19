export interface StickerItem {
    id: string
    name: string
    url: string
}

export interface StickerPack {
    id: string
    name: string
    icon: string
    stickers: StickerItem[]
}

export const STICKER_PACKS: StickerPack[] = [
    {
        id: 'cute-cats',
        name: 'Mèo Cute',
        icon: 'https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif',
        stickers: [
            {
                id: 'cat-hello',
                name: 'Chào bạn',
                url: 'https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif',
            },
            {
                id: 'cat-love',
                name: 'Thả tim',
                url: 'https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif',
            },
            {
                id: 'cat-hug',
                name: 'Ôm một cái',
                url: 'https://media.giphy.com/media/BzyTuYCmvSORqs1ABM/giphy.gif',
            },
            {
                id: 'cat-dance',
                name: 'Nhảy múa',
                url: 'https://media.giphy.com/media/Lq0h93752f6J9tijrh/giphy.gif',
            },
            {
                id: 'cat-popcorn',
                name: 'Hóng biến',
                url: 'https://media.giphy.com/media/mlvseq9yvZhba/giphy.gif',
            },
            {
                id: 'cat-sleepy',
                name: 'Buồn ngủ',
                url: 'https://media.giphy.com/media/LHZyixOnHwDDy/giphy.gif',
            },
            {
                id: 'cat-typing',
                name: 'Đang gõ phím',
                url: 'https://media.giphy.com/media/ule4vhcY1xEKQ/giphy.gif',
            },
            {
                id: 'cat-vibe',
                name: 'Chill chill',
                url: 'https://media.giphy.com/media/MeIucAjx0BGnU3oxaM/giphy.gif',
            },
        ],
    },
    {
        id: 'qoobee-dragon',
        name: 'Khủng Long & Rồng Con',
        icon: 'https://media.giphy.com/media/C9x8gX02SnMIoAClXa/giphy.gif',
        stickers: [
            {
                id: 'dragon-love',
                name: 'Yêu thương',
                url: 'https://media.giphy.com/media/C9x8gX02SnMIoAClXa/giphy.gif',
            },
            {
                id: 'dragon-cry',
                name: 'Khóc nhè',
                url: 'https://media.giphy.com/media/13gvXfEVlxQjDO/giphy.gif',
            },
            {
                id: 'dragon-angry',
                name: 'Giận dỗi',
                url: 'https://media.giphy.com/media/ZqlvCTNHpqrio/giphy.gif',
            },
            {
                id: 'dragon-celebrate',
                name: 'Ăn mừng',
                url: 'https://media.giphy.com/media/3o7TKTDnU76u2EPjNQ/giphy.gif',
            },
            {
                id: 'dragon-wow',
                name: 'Ngạc nhiên',
                url: 'https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif',
            },
            {
                id: 'dragon-party',
                name: 'Tiệc tùng',
                url: 'https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/giphy.gif',
            },
        ],
    },
    {
        id: 'pepe-memes',
        name: 'Meme Hài Hước',
        icon: 'https://media.giphy.com/media/kEdBEtNgSD36ReUAnN/giphy.gif',
        stickers: [
            {
                id: 'pepe-clap',
                name: 'Vỗ tay',
                url: 'https://media.giphy.com/media/kEdBEtNgSD36ReUAnN/giphy.gif',
            },
            {
                id: 'pepe-laugh',
                name: 'Cười ngất',
                url: 'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif',
            },
            {
                id: 'pepe-smug',
                name: 'Đắc thắng',
                url: 'https://media.giphy.com/media/ISOckXUybVfQ4/giphy.gif',
            },
            {
                id: 'doge-cool',
                name: 'Ngầu lòi',
                url: 'https://media.giphy.com/media/WXB88TeARFVvi/giphy.gif',
            },
            {
                id: 'meme-dance',
                name: 'Quẩy lên',
                url: 'https://media.giphy.com/media/l0HlFZ3c4NENSLQRi/giphy.gif',
            },
            {
                id: 'meme-mindblown',
                name: 'Ủa luôn',
                url: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif',
            },
        ],
    },
    {
        id: 'cute-friends',
        name: 'Gấu & Thỏ Vui Vẻ',
        icon: 'https://media.giphy.com/media/du3J3cXyzhj75IOgv4/giphy.gif',
        stickers: [
            {
                id: 'bear-hug',
                name: 'Ôm ấm áp',
                url: 'https://media.giphy.com/media/du3J3cXyzhj75IOgv4/giphy.gif',
            },
            {
                id: 'rabbit-dance',
                name: 'Nhún nhảy',
                url: 'https://media.giphy.com/media/TdfyKrN7HGTIY/giphy.gif',
            },
            {
                id: 'friends-cheer',
                name: 'Cổ vũ',
                url: 'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif',
            },
            {
                id: 'friends-heart',
                name: 'Bắn tim',
                url: 'https://media.giphy.com/media/3oriO0OEd9QIDdllqo/giphy.gif',
            },
            {
                id: 'friends-hi',
                name: 'Vẫy tay',
                url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif',
            },
            {
                id: 'friends-happy',
                name: 'Vui vẻ',
                url: 'https://media.giphy.com/media/3o7aD2d7hy9ktXNDP2/giphy.gif',
            },
        ],
    },
]

export function getAllStickers(): StickerItem[] {
    return STICKER_PACKS.flatMap((pack) => pack.stickers)
}

export function findStickerByUrl(url: string): StickerItem | undefined {
    return getAllStickers().find((s) => s.url === url)
}

