export interface StickerItem {
    id: string
    name: string
    url: string
    keywords?: string[]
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
        icon: 'https://media.giphy.com/media/vFKqnCdLPNOKc/giphy.gif',
        stickers: [
            {
                id: 'cat-hello',
                name: 'Chào bạn',
                url: 'https://media.giphy.com/media/vFKqnCdLPNOKc/giphy.gif',
                keywords: ['chào', 'chao', 'hello', 'hi', 'bạn', 'ban', 'mèo', 'meo', 'cat', 'vẫy tay', 'vay tay'],
            },
            {
                id: 'cat-love',
                name: 'Thả tim',
                url: 'https://media.giphy.com/media/C5pM0lwPUzDws/giphy.gif',
                keywords: ['tim', 'thả tim', 'tha tim', 'yêu', 'yeu', 'love', 'thương', 'thuong', 'mèo', 'meo', 'cat', 'crush', 'thích', 'thich'],
            },
            {
                id: 'cat-hug',
                name: 'Ôm một cái',
                url: 'https://media.giphy.com/media/axdG5dnKJ9MtO/giphy.gif',
                keywords: ['ôm', 'om', 'hug', 'thương', 'thuong', 'an ủi', 'an ui', 'mèo', 'meo', 'cat', 'nhớ', 'nho'],
            },
            {
                id: 'cat-dance',
                name: 'Nhảy múa',
                url: 'https://media.giphy.com/media/Lq0h93752f6J9tijrh/giphy.gif',
                keywords: ['nhảy', 'nhay', 'múa', 'mua', 'dance', 'vui', 'quẩy', 'quay', 'party', 'mèo', 'meo', 'cat'],
            },
            {
                id: 'cat-popcorn',
                name: 'Hóng biến',
                url: 'https://media.giphy.com/media/EBDXQI8mRX1u0/giphy.gif',
                keywords: ['hóng', 'hong', 'biến', 'bien', 'bỏng ngô', 'bong ngo', 'popcorn', 'drama', 'xem kịch', 'mèo', 'meo'],
            },
            {
                id: 'cat-sleepy',
                name: 'Buồn ngủ',
                url: 'https://media.giphy.com/media/1BeZZaPuW3QyVnvm1N/giphy.gif',
                keywords: ['buồn ngủ', 'buon ngu', 'ngủ', 'ngu', 'sleep', 'khò', 'kho', 'mệt', 'met', 'tired', 'mèo', 'meo'],
            },
            {
                id: 'cat-typing',
                name: 'Đang gõ phím',
                url: 'https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif',
                keywords: ['gõ phím', 'go phim', 'code', 'làm việc', 'lam viec', 'typing', 'chat', 'nhắn tin', 'nhan tin', 'mèo', 'meo'],
            },
            {
                id: 'cat-vibe',
                name: 'Chill chill',
                url: 'https://media.giphy.com/media/c95D7H2fR2aUi51MUV/giphy.gif',
                keywords: ['chill', 'relax', 'thư thái', 'thu thai', 'nghe nhạc', 'nghe nhac', 'music', 'phiêu', 'phieu', 'mèo', 'meo'],
            },
            {
                id: 'cat-angry',
                name: 'Mèo giận dỗi',
                url: 'https://media.giphy.com/media/b2U2Y2l3nbKSSiFDdx/giphy.gif',
                keywords: ['giận', 'gian', 'giân', 'dỗi', 'doi', 'tức', 'tuc', 'quạu', 'quau', 'bực', 'buc', 'bực mình', 'angry', 'mad', 'mèo', 'meo', 'cat'],
            },
        ],
    },
    {
        id: 'capybara-vibe',
        name: 'Bộ Trưởng Capybara',
        icon: 'https://media.giphy.com/media/kyBlK3QF0lqn5NWA15/giphy.gif',
        stickers: [
            {
                id: 'capy-orange',
                name: 'Đội quả cam',
                url: 'https://media.giphy.com/media/kyBlK3QF0lqn5NWA15/giphy.gif',
                keywords: ['capybara', 'cam', 'quả cam', 'chill', 'vô tri', 'vo tri', 'dễ thương', 'de thuong', 'cute'],
            },
            {
                id: 'capy-boba',
                name: 'Uống trà sữa',
                url: 'https://media.giphy.com/media/KLJ7SjfW6hOoaGm6eE/giphy.gif',
                keywords: ['capybara', 'trà sữa', 'tra sua', 'boba', 'uống', 'uong', 'uống nước', 'ngon', 'chill'],
            },
            {
                id: 'capy-bath',
                name: 'Tắm bồn vịt vàng',
                url: 'https://media.giphy.com/media/kc1qe57aesZgI/giphy.gif',
                keywords: ['capybara', 'tắm', 'tam', 'vịt', 'vit', 'ngâm nước', 'ngam nuoc', 'thư giãn', 'chill', 'mát'],
            },
            {
                id: 'capy-eating',
                name: 'Nhai nhồm nhoàm',
                url: 'https://media.giphy.com/media/y4EiW9iac7PrYzeA2n/giphy.gif',
                keywords: ['capybara', 'ăn', 'an', 'nhai', 'munch', 'đói', 'doi', 'măm măm', 'ngon'],
            },
            {
                id: 'capy-sleep',
                name: 'Nằm nghỉ ngơi',
                url: 'https://media.giphy.com/media/jeCSe7Qqc7NwKUzxH7/giphy.gif',
                keywords: ['capybara', 'ngủ', 'ngu', 'nằm', 'nam', 'lười', 'luoi', 'chill', 'kệ đời', 'nghỉ ngơi'],
            },
        ],
    },
    {
        id: 'anime-chibi',
        name: 'Chibi Anime',
        icon: 'https://media.giphy.com/media/XMVsIvkUjZUqc/giphy.gif',
        stickers: [
            {
                id: 'anime-happy',
                name: 'Vui sướng',
                url: 'https://media.giphy.com/media/XMVsIvkUjZUqc/giphy.gif',
                keywords: ['anime', 'vui', 'sướng', 'happy', 'yay', 'cười', 'cuoi', 'chibi', 'dễ thương'],
            },
            {
                id: 'anime-cry',
                name: 'Khóc ròng',
                url: 'https://media.giphy.com/media/CFJzEKHnTknlqG01Hr/giphy.gif',
                keywords: ['anime', 'khóc', 'khoc', 'buồn', 'buon', 'nước mắt', 'nuoc mat', 'cry', 'sad', 'tủi thân'],
            },
            {
                id: 'anime-angry',
                name: 'Tức giận xì khói',
                url: 'https://media.giphy.com/media/pqxLe5whFwZKngOnym/giphy.gif',
                keywords: ['anime', 'giận', 'gian', 'tức', 'tuc', 'angry', 'quạu', 'quau', 'bực mình', 'đấm', 'chibi'],
            },
            {
                id: 'anime-kiss',
                name: 'Hôn yêu',
                url: 'https://media.giphy.com/media/MfhUoRSp05AxeSIoSW/giphy.gif',
                keywords: ['anime', 'hôn', 'hon', 'kiss', 'yêu', 'yeu', 'love', 'tim', 'thả tim', 'thương', 'chibi'],
            },
            {
                id: 'anime-blush',
                name: 'Ngại ngùng đỏ mặt',
                url: 'https://media.giphy.com/media/XNJVeuHEQ8uCoc4zz5/giphy.gif',
                keywords: ['anime', 'ngại', 'ngai', 'đỏ mặt', 'do mat', 'blush', 'xấu hổ', 'xau ho', 'thẹn', 'miku'],
            },
            {
                id: 'anime-thumbsup',
                name: 'Like tuyệt vời',
                url: 'https://media.giphy.com/media/HejHWx3cK7acqiN0Db/giphy.gif',
                keywords: ['anime', 'like', 'thích', 'thich', 'tuyệt', 'tuyet', 'good', 'chúc mừng', 'số 1', 'thumbs up'],
            },
        ],
    },
    {
        id: 'panda-cute',
        name: 'Gấu Trúc Panda',
        icon: 'https://media.giphy.com/media/Hx3S5ELfCXme8OqfL2/giphy.gif',
        stickers: [
            {
                id: 'panda-hi',
                name: 'Panda vẫy tay',
                url: 'https://media.giphy.com/media/Hx3S5ELfCXme8OqfL2/giphy.gif',
                keywords: ['gấu', 'gau', 'gấu trúc', 'gau truc', 'panda', 'chào', 'chao', 'hi', 'hello', 'vẫy tay'],
            },
            {
                id: 'panda-roll',
                name: 'Panda lăn tròn',
                url: 'https://media.giphy.com/media/j9ktGGi1AQXFC/giphy.gif',
                keywords: ['gấu', 'gau', 'panda', 'lăn', 'lan', 'lăn lộn', 'tròn', 'dễ thương', 'ngã', 'vui'],
            },
            {
                id: 'panda-eating',
                name: 'Ăn lá trúc',
                url: 'https://media.giphy.com/media/bMSMRrBm9vLfa/giphy.gif',
                keywords: ['gấu', 'gau', 'panda', 'ăn', 'an', 'nhai', 'lá trúc', 'đói', 'doi', 'ngon miệng', 'bamboo'],
            },
            {
                id: 'panda-shock',
                name: 'Giật mình hốt hoảng',
                url: 'https://media.giphy.com/media/P8gqZQp6fG111SJmEn/giphy.gif',
                keywords: ['gấu', 'gau', 'panda', 'sốc', 'soc', 'hết hồn', 'het hon', 'ngạc nhiên', 'wow', 'omg', 'bất ngờ'],
            },
        ],
    },
    {
        id: 'doge-pets',
        name: 'Cún Cưng Hài Hước',
        icon: 'https://media.giphy.com/media/33yjs8bqBna6wl8b7P/giphy.gif',
        stickers: [
            {
                id: 'dog-smile',
                name: 'Cún cười toe toét',
                url: 'https://media.giphy.com/media/33yjs8bqBna6wl8b7P/giphy.gif',
                keywords: ['chó', 'cho', 'cún', 'cun', 'dog', 'cười', 'cuoi', 'nhe răng', 'smile', 'happy', 'hài'],
            },
            {
                id: 'dog-run',
                name: 'Chạy tung tăng',
                url: 'https://media.giphy.com/media/13ByqbM0hgfN7y/giphy.gif',
                keywords: ['chó', 'cho', 'cún', 'cun', 'dog', 'chạy', 'chay', 'hớn hở', 'nhảy', 'tung tăng', 'vui'],
            },
            {
                id: 'dog-please',
                name: 'Mắt cún xin xỏ',
                url: 'https://media.giphy.com/media/K6WIhJ07gwGkIAQfwN/giphy.gif',
                keywords: ['chó', 'cho', 'cún', 'cun', 'corgi', 'năn nỉ', 'nan ni', 'xin', 'please', 'đáng yêu', 'dễ thương'],
            },
            {
                id: 'dog-highfive',
                name: 'Đập tay yeah',
                url: 'https://media.giphy.com/media/l0ExgFoUtST2Q65yw/giphy.gif',
                keywords: ['chó', 'cho', 'cún', 'cun', 'dog', 'đập tay', 'dap tay', 'high five', 'đồng ý', 'chốt', 'yeah'],
            },
            {
                id: 'doge-cool',
                name: 'Ngầu lòi',
                url: 'https://media.giphy.com/media/ZIHPcum8vBonMjJSoM/giphy.gif',
                keywords: ['ngầu', 'ngau', 'cool', 'kính râm', 'kinh ram', 'chó', 'cho', 'dog', 'doge', 'chất', 'chat'],
            },
        ],
    },
    {
        id: 'qoobee-dragon',
        name: 'Khủng Long & Rồng Con',
        icon: 'https://media.giphy.com/media/P9vYpoABMtykBLtYiH/giphy.gif',
        stickers: [
            {
                id: 'dragon-love',
                name: 'Yêu thương',
                url: 'https://media.giphy.com/media/P9vYpoABMtykBLtYiH/giphy.gif',
                keywords: ['yêu', 'yeu', 'thương', 'thuong', 'love', 'tim', 'thả tim', 'tha tim', 'rồng', 'rong', 'khủng long', 'khung long'],
            },
            {
                id: 'dragon-cry',
                name: 'Khóc nhè',
                url: 'https://media.giphy.com/media/AbQ8FvqjQ4lVOhkrvi/giphy.gif',
                keywords: ['khóc', 'khoc', 'cry', 'sad', 'buồn', 'buon', 'mếu', 'meu', 'nước mắt', 'nuoc mat', 'tủi thân', 'tui than'],
            },
            {
                id: 'dragon-angry',
                name: 'Giận dỗi',
                url: 'https://media.giphy.com/media/4tTXEUxGe6auvKRXDY/giphy.gif',
                keywords: ['giận', 'gian', 'giân', 'dỗi', 'doi', 'tức', 'tuc', 'bực', 'buc', 'bực mình', 'quạu', 'quau', 'dậm chân', 'angry', 'mad', 'furious'],
            },
            {
                id: 'dragon-celebrate',
                name: 'Ăn mừng',
                url: 'https://media.giphy.com/media/UWf940UzAApfW/giphy.gif',
                keywords: ['ăn mừng', 'an mung', 'chúc mừng', 'chuc mung', 'hoan hô', 'hoan ho', 'yess', 'yay', 'win', 'vui'],
            },
            {
                id: 'dragon-wow',
                name: 'Ngạc nhiên',
                url: 'https://media.giphy.com/media/ivD10WQ57K1wtjgxva/giphy.gif',
                keywords: ['ngạc nhiên', 'ngac nhien', 'wow', 'bất ngờ', 'bat ngo', 'sốc', 'soc', 'omg'],
            },
            {
                id: 'dragon-party',
                name: 'Tiệc tùng',
                url: 'https://media.giphy.com/media/s4LzrsdXzm9MYVSzw8/giphy.gif',
                keywords: ['tiệc', 'tiec', 'party', 'nhảy', 'nhay', 'quẩy', 'quay', 'vui', 'dance'],
            },
        ],
    },
    {
        id: 'pepe-memes',
        name: 'Meme Hài Hước',
        icon: 'https://media.giphy.com/media/LLV4gp2uW5sbs02BCI/giphy.gif',
        stickers: [
            {
                id: 'pepe-clap',
                name: 'Vỗ tay',
                url: 'https://media.giphy.com/media/5n7V4L5sIbnkpHwUZr/giphy.gif',
                keywords: ['vỗ tay', 'vo tay', 'clap', 'khen', 'tuyệt vời', 'tuyet voi', 'good', 'pepe', 'ếch', 'ech'],
            },
            {
                id: 'pepe-laugh',
                name: 'Cười ngất',
                url: 'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif',
                keywords: ['cười', 'cuoi', 'laugh', 'haha', 'hài', 'hai', 'vui', 'lol', 'ngất', 'ngat', 'khoái', 'pepe', 'ếch', 'ech'],
            },
            {
                id: 'pepe-smug',
                name: 'Đắc thắng',
                url: 'https://media.giphy.com/media/LLV4gp2uW5sbs02BCI/giphy.gif',
                keywords: ['đắc thắng', 'dac thang', 'smug', 'tự mãn', 'tu man', 'ngầu', 'ngau', 'pepe', 'ếch', 'ech'],
            },
            {
                id: 'meme-dance',
                name: 'Quẩy lên',
                url: 'https://media.giphy.com/media/l0HlFZ3c4NENSLQRi/giphy.gif',
                keywords: ['quẩy', 'quay', 'nhảy', 'nhay', 'dance', 'vui', 'lắc lư', 'lac lu', 'meme'],
            },
            {
                id: 'meme-mindblown',
                name: 'Ủa luôn',
                url: 'https://media.giphy.com/media/Um3ljJl8jrnHy/giphy.gif',
                keywords: ['ủa', 'ua', 'hả', 'ha', 'sốc', 'soc', 'lú', 'lu', 'mind blown', 'não', 'khó hiểu'],
            },
        ],
    },
    {
        id: 'cute-friends',
        name: 'Gấu & Thỏ Vui Vẻ',
        icon: 'https://media.giphy.com/media/yUThmGwfT1hrORu84T/giphy.gif',
        stickers: [
            {
                id: 'bear-hug',
                name: 'Ôm ấm áp',
                url: 'https://media.giphy.com/media/yUThmGwfT1hrORu84T/giphy.gif',
                keywords: ['ôm', 'om', 'hug', 'ấm áp', 'am ap', 'yêu', 'yeu', 'gấu', 'gau', 'bear', 'thương', 'thuong'],
            },
            {
                id: 'rabbit-dance',
                name: 'Nhún nhảy',
                url: 'https://media.giphy.com/media/iefRRw6jIAvIs/giphy.gif',
                keywords: ['nhún nhảy', 'nhun nhay', 'nhảy', 'nhay', 'múa', 'mua', 'dance', 'thỏ', 'tho', 'rabbit', 'vui'],
            },
            {
                id: 'friends-cheer',
                name: 'Cổ vũ',
                url: 'https://media.giphy.com/media/3FQ1YRBV0TnTi6eG4g/giphy.gif',
                keywords: ['cổ vũ', 'co vu', 'cheer', 'fighting', 'cố lên', 'co len', 'ủng hộ', 'ung ho', 'bạn bè', 'ban be'],
            },
            {
                id: 'friends-heart',
                name: 'Bắn tim',
                url: 'https://media.giphy.com/media/4N1wOi78ZGzSB6H7vK/giphy.gif',
                keywords: ['bắn tim', 'ban tim', 'tim', 'heart', 'love', 'yêu', 'yeu', 'thương', 'thuong', 'bạn bè', 'ban be'],
            },
            {
                id: 'friends-hi',
                name: 'Vẫy tay',
                url: 'https://media.giphy.com/media/x28Xk6nxOl4ytJRPUR/giphy.gif',
                keywords: ['vẫy tay', 'vay tay', 'chào', 'chao', 'hi', 'hello', 'tạm biệt', 'tam biet', 'bạn bè', 'ban be'],
            },
            {
                id: 'friends-happy',
                name: 'Vui vẻ',
                url: 'https://media.giphy.com/media/Jq11rmNqtsYvDy5cHo/giphy.gif',
                keywords: ['vui vẻ', 'vui ve', 'hạnh phúc', 'hanh phuc', 'happy', 'cười', 'cuoi', 'nụ cười', 'nu cuoi', 'bạn bè', 'ban be'],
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
