import type { ConversationItem } from '@/types/chat'

interface SearchPanelProps {
    searchQuery: string
    onSelectConversation: (item: ConversationItem) => void
    conversations: ConversationItem[]
    getAvatarPalette: (name: string) => { bg: string; color: string }
    getInitial: (name: string) => string
    formatActionTime: (time?: string) => string
}

export default function SearchPanel({
    searchQuery,
    onSelectConversation,
    conversations,
    getAvatarPalette,
    getInitial,
    formatActionTime,
}: SearchPanelProps) {
    const trimmedQuery = searchQuery.trim().toLowerCase()

    const matchingDirect = conversations.filter(
        (c) => c.type === 0 && c.name.toLowerCase().includes(trimmedQuery)
    )
    const matchingGroups = conversations.filter(
        (c) => c.type === 1 && c.name.toLowerCase().includes(trimmedQuery)
    )

    const hasResults = matchingDirect.length > 0 || matchingGroups.length > 0

    return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
            {!trimmedQuery ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400 mb-4 shadow-sm">
                        <i className="fa-solid fa-magnifying-glass text-3xl" />
                    </div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-[240px] leading-relaxed">
                        Tìm kiếm tin nhắn, bạn bè hoặc nhóm trò chuyện
                    </p>
                </div>
            ) : !hasResults ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400 mb-4 shadow-sm">
                        <i className="fa-solid fa-magnifying-glass text-3xl" />
                    </div>
                    <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
                        Không tìm thấy kết quả
                    </p>
                    <p className="text-sm text-slate-400 mt-1 max-w-[240px] leading-relaxed">
                        Không có cuộc trò chuyện nào khớp với &ldquo;{searchQuery}&rdquo;
                    </p>
                </div>
            ) : (
                <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full dark:[&::-webkit-scrollbar-thumb]:bg-slate-700">
                    {matchingDirect.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between mb-1.5 px-1">
                                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    Cá nhân ({matchingDirect.length})
                                </span>
                            </div>
                            <div className="space-y-1">
                                {matchingDirect.map((item) => {
                                    const palette = getAvatarPalette(item.name)
                                    const initial = getInitial(item.name)
                                    return (
                                        <button
                                            key={item.name}
                                            type="button"
                                            onClick={() => onSelectConversation(item)}
                                            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left border-0 bg-transparent cursor-pointer transition"
                                        >
                                            <div
                                                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                                style={{
                                                    backgroundColor: `var(--palette-${palette.bg})`,
                                                    color: `var(--palette-${palette.color})`,
                                                }}
                                            >
                                                {initial}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                        {item.name}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        {formatActionTime(item.actionTime)}
                                                    </span>
                                                </div>
                                                <span className="text-xs text-slate-400 truncate block">
                                                    Tin nhắn riêng
                                                </span>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {matchingGroups.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between mb-1.5 px-1">
                                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    Nhóm ({matchingGroups.length})
                                </span>
                            </div>
                            <div className="space-y-1">
                                {matchingGroups.map((item) => {
                                    const displayName = item.name?.trim() || '(Phòng chưa đặt tên)'
                                    const palette = getAvatarPalette(displayName)
                                    const initial = getInitial(displayName)
                                    return (
                                        <button
                                            key={item.name}
                                            type="button"
                                            onClick={() => onSelectConversation(item)}
                                            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left border-0 bg-transparent cursor-pointer transition"
                                        >
                                            <div
                                                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                                style={{
                                                    backgroundColor: `var(--palette-${palette.bg})`,
                                                    color: `var(--palette-${palette.color})`,
                                                }}
                                            >
                                                {initial}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                        {displayName}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        {formatActionTime(item.actionTime)}
                                                    </span>
                                                </div>
                                                <span className="text-xs text-slate-400 truncate block">
                                                    Phòng trò chuyện nhóm
                                                </span>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
