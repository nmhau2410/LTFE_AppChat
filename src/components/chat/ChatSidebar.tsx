import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCurrentChatTarget, refreshConversationList, getConversationKey } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName, isConversationCleared } from '@/store/slices/uiSlice'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import CreateRoomModal from './CreateRoomModal'
import JoinRoomModal from './JoinRoomModal'
import SearchPanel from './SearchPanel'
import LabelDropdown from './LabelDropdown'
import SecretPinModal from './SecretPinModal'
import type { ConversationItem, ChatTarget } from '@/types/chat'
import { formatPreviewMessage, formatUnreadCount, parseSystemMessage, toMineText } from '@/utils/messageUtil'
export type { ConversationItem, ChatTarget }
const AVATAR_PALETTES = [
    { bg: 'dbe4ff', color: '1d4ed8' },
    { bg: 'dbeafe', color: '2563eb' },
    { bg: 'd1fae5', color: '059669' },
    { bg: 'e0e7ff', color: '3730a3' },
    { bg: 'fef3c7', color: 'b45309' },
    { bg: 'fce7f3', color: 'be185d' }]
function getAvatarPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}
function getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?'
}
function formatActionTime(actionTime?: string): string {
    if (!actionTime) return ''
    try {
        const parts = actionTime.trim().split(/[ T]/)
        if (parts.length >= 2 && parts[1].length >= 5) {
            return parts[1].slice(0, 5)
        }
        const d = new Date(actionTime)
        if (!Number.isNaN(d.getTime())) {
            const h = String(d.getHours()).padStart(2, '0')
            const m = String(d.getMinutes()).padStart(2, '0')
            return `${h}:${m}`
        }
        return actionTime
    } catch {
        return actionTime
    }
}
interface ChatSidebarProps {
    selectedName?: string
    selectedId?: string
    onSelectConversation?: (conv: ConversationItem) => void
}
export default function ChatSidebar({
    selectedName,
    selectedId,
    onSelectConversation,
}: ChatSidebarProps) {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const openComingSoon = (feature: string) => navigate(`/coming-soon?feature=${encodeURIComponent(feature)}`)
    const conversations = useAppSelector((state) => state.chat.conversations)
    const unreadCounts = useAppSelector((state) => state.chat.unread)
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const status = useAppSelector((state) => state.chat.status)
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const [searchQuery, setSearchQuery] = useState('')
    const [isSearching, setIsSearching] = useState(false)
    const [currentFilter, setCurrentFilter] = useState<'all' | 'group' | 'direct'>('all')
    const [labelChecks, setLabelChecks] = useState<string[]>([])
    const [statusChecks, setStatusChecks] = useState<string[]>([])
    const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
    const [isJoinRoomOpen, setIsJoinRoomOpen] = useState(false)

    const directUsers = useMemo(
        () => conversations.filter((c) => c.type === 0 && (!currentUser || c.name.toLowerCase() !== currentUser.toLowerCase())).map((c) => c.name),
        [conversations, currentUser],
    )
    useOnlineStatusPolling(directUsers)

    const selectedTarget = currentChatTarget?.name ?? selectedName ?? selectedId
    const pinnedKeys = useAppSelector((state) => state.ui.pinned)
    const mutedKeys = useAppSelector((state) => state.ui.muted)
    const savedKeys = useAppSelector((state) => state.ui.saved)
    const labels = useAppSelector((state) => state.ui.labels)
    const conversationLabels = useAppSelector((state) => state.ui.conversationLabels)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const [secretUnlocked, setSecretUnlocked] = useState(false)
    const [showSecretUnlockModal, setShowSecretUnlockModal] = useState(false)
    useEffect(() => {
        setSecretUnlocked(false)
        setShowSecretUnlockModal(false)
    }, [currentUser])
    const activeLabelChecks = useMemo(() => labelChecks.filter((id) => labels.some((l) => l.id === id)), [labelChecks, labels])
    const [searchParams] = useSearchParams()
    const isSavedView = searchParams.get('saved') === '1'
    const hasActiveFilter = currentFilter !== 'all' || activeLabelChecks.length > 0 || statusChecks.length > 0
    const resetFilters = () => {
        setCurrentFilter('all')
        setLabelChecks([])
        setStatusChecks([])
    }
    const prevSavedViewRef = useRef(isSavedView)
    useEffect(() => {
        if (prevSavedViewRef.current !== isSavedView) {
            prevSavedViewRef.current = isSavedView
            resetFilters()
            setIsSearching(false)
            setSearchQuery('')
            setSecretUnlocked(false)
        }
    }, [isSavedView])
    useEffect(() => {
        const handleResetEvent = () => {
            resetFilters()
            setIsSearching(false)
            setSearchQuery('')
            setSecretUnlocked(false)
        }
        window.addEventListener('yumechat:reset-sidebar-filters', handleResetEvent)
        return () => window.removeEventListener('yumechat:reset-sidebar-filters', handleResetEvent)
    }, [])
    useEffect(() => {
        if (secretUnlocked && secretChats.length === 0) {
            setSecretUnlocked(false)
        }
    }, [secretUnlocked, secretChats.length])
    const isConversationSaved = (item: ConversationItem) => savedKeys.includes(getConversationPinKey(item.name, item.type))
    const isConversationPinned = (item: ConversationItem) => pinnedKeys.includes(getConversationPinKey(item.name, item.type))
    const isConversationMuted = (item: ConversationItem) => mutedKeys.includes(getConversationPinKey(item.name, item.type))
    const historyClearedAt = useAppSelector((state) => state.ui.historyClearedAt)
    const nonSelfConversations = useMemo(() => {
        return conversations.filter((item) => {
            const key = getConversationPinKey(item.name, item.type)
            if (secretUnlocked) {
                if (!secretChats.includes(key)) return false
            } else if (secretChats.includes(key)) {
                return false
            }
            if (isConversationCleared(historyClearedAt[key], item.lastMessageAt ?? item.actionTime)) return false
            if (!currentUser) return true
            return !(item.type === 0 && item.name.toLowerCase() === currentUser.toLowerCase())
        })
    }, [conversations, currentUser, historyClearedAt, secretChats, secretUnlocked])
    const selfConv = useMemo(() => {
        if (!currentUser) return null
        return conversations.find((item) => item.type === 0 && item.name.toLowerCase() === currentUser.toLowerCase())
    }, [conversations, currentUser])
    const cloudConversation: ConversationItem | null = useMemo(() => {
        if (!currentUser) return null
        return {
            name: currentUser,
            type: 0,
            lastMessage: selfConv?.lastMessage ?? '',
            actionTime: selfConv?.actionTime ?? '',
            lastMessageAt: selfConv?.lastMessageAt,
        }
    }, [currentUser, selfConv])
    const filteredConversations = useMemo(() => {
        const q = searchQuery.toLowerCase().trim()
        const list = nonSelfConversations
        .filter((item) => {
            const shownName = item.type === 0 ? getDisplayName(nicknames, item.name) : item.name
            const matchesSearch = item.name.toLowerCase().includes(q) || shownName.toLowerCase().includes(q)
            if (!matchesSearch) return false
            const key = getConversationPinKey(item.name, item.type)
            if (isSavedView && !savedKeys.includes(key)) return false
            if (activeLabelChecks.length > 0 && !activeLabelChecks.includes(conversationLabels[key])) return false
            if (statusChecks.length > 0 && (item.type === 1 || !statusChecks.includes(userOnlineMap[item.name.trim()] ? 'online' : 'offline'))) return false
            if (currentFilter === 'group') return item.type === 1
            if (currentFilter === 'direct') return item.type === 0
            return true
        })
        .sort((a, b) => Number(isConversationPinned(b)) - Number(isConversationPinned(a)))
        if (!secretUnlocked && cloudConversation && currentFilter !== 'group') {
            const cloudKey = getConversationPinKey(cloudConversation.name, cloudConversation.type)
            const matchesSaved = (!isSavedView || savedKeys.includes(cloudKey)) && statusChecks.length === 0 && (activeLabelChecks.length === 0 || activeLabelChecks.includes(conversationLabels[cloudKey]))
            if (matchesSaved) {
            const trimmedQ = searchQuery.toLowerCase().trim()
            const matchesCloudSearch = !trimmedQ || 'cloud của tôi'.includes(trimmedQ) || 'cloud'.includes(trimmedQ) || trimmedQ.includes('cloud') || currentUser?.toLowerCase().includes(trimmedQ)
            if (matchesCloudSearch) {
                return [cloudConversation, ...list]
            }
            }
        }
        return list
    }, [nonSelfConversations, cloudConversation, currentFilter, searchQuery, isConversationPinned, savedKeys, isSavedView, activeLabelChecks, statusChecks, userOnlineMap, conversationLabels, nicknames, currentUser, secretUnlocked])
    return (
        <aside className="w-80 h-screen max-h-screen overflow-hidden [background-color:var(--background,_var(--palette-ffffff))] [border-right:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none shrink-0 [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Danh sách đoạn chat">
            <div className="shrink-0 [padding:1rem_1rem_0.75rem_1rem] flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2">
                    <div className="text-2xl font-bold [letter-spacing:-0.025em] [line-height:1.25]">
                    <span className="text-slate-900 dark:text-slate-100">Yume</span>
                    <span className="text-blue-600 dark:text-blue-400">Chat</span>
                    </div>
                    <button type="button" onClick={() => {
                            if (secretUnlocked) {
                                setSecretUnlocked(false)
                                return
                            }
                            if (secretChats.length === 0 || !secretPinHash) {
                                toast('Chưa có cuộc trò chuyện nào bị ẩn')
                                return
                            }
                            setShowSecretUnlockModal(true)
                        }}
                        className={`w-8 h-8 rounded-lg border-0 flex items-center justify-center cursor-pointer transition text-sm ${
                            secretUnlocked ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : 'bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                        }`} title={secretUnlocked ? 'Ẩn lại cuộc trò chuyện bí mật' : 'Mở cuộc trò chuyện đã ẩn'} aria-label={secretUnlocked ? 'Ẩn lại cuộc trò chuyện bí mật' : 'Mở cuộc trò chuyện đã ẩn'}>
                        <i className={`fa-solid ${secretUnlocked ? 'fa-lock-open' : 'fa-lock'}`} aria-hidden="true" />
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <div data-tour="search" className={`flex-1 flex items-center bg-slate-100 dark:bg-slate-800 rounded-full [padding:0.45rem_0.875rem] gap-2 transition-all ${isSearching ? 'ring-2 ring-blue-500/20 bg-white dark:bg-slate-900 border border-blue-400' : ''}`}>
                        <i className={`fa-solid fa-magnifying-glass [font-size:0.85rem] ${isSearching ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} aria-hidden="true" />
                        <input
                            type="text"
                            value={searchQuery}
                            onFocus={() => setIsSearching(true)}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm kiếm tin nhắn, bạn bè."
                            className="w-full bg-transparent border-0 outline-none [font-size:0.8125rem] text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 bg-transparent border-0 cursor-pointer p-0.5"
                                title="Xóa tìm kiếm"
                            >
                                <i className="fa-solid fa-circle-xmark text-xs" />
                            </button>
                        )}
                    </div>
                    {isSearching ? (
                        <button
                            type="button"
                            onClick={() => {
                                setIsSearching(false)
                                setSearchQuery('')
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition border-0 bg-transparent cursor-pointer"
                        >
                            Đóng
                        </button>
                    ) : (
                        <>
                            <button type="button" onClick={() => openComingSoon('Thêm bạn bè')} className="w-8 h-8 [border-radius:0.5rem] bg-transparent border-0 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer [transition:color_0.15s,_background-color_0.15s] [font-size:0.95rem] relative hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" title="Thêm bạn bè">
                                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                            </button>
                            <div data-tour="room-actions" className="flex items-center">
                            <button type="button" onClick={() => setIsCreateRoomOpen(true)} className="w-8 h-8 [border-radius:0.5rem] bg-transparent border-0 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer [transition:color_0.15s,_background-color_0.15s] [font-size:0.95rem] relative hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" title="Tạo phòng" aria-label="Tạo phòng">
                                <i className="fa-solid fa-user-group" aria-hidden="true" />
                                <span className="absolute [top:-2px] [right:-2px] [font-size:0.625rem] [font-weight:900]">+</span>
                            </button>
                            <button type="button" onClick={() => setIsJoinRoomOpen(true)} className="w-8 h-8 [border-radius:0.5rem] bg-transparent border-0 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer [transition:color_0.15s,_background-color_0.15s] [font-size:0.95rem] relative hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" title="Tham gia phòng" aria-label="Tham gia phòng">
                                <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
                            </button>
                        </div>
                        </>
                    )}
                </div>
            </div>
            <div data-tour="filters" className="shrink-0 flex items-center gap-1.5 [padding:0_1rem_0.75rem_1rem]">
                <button type="button" onClick={() => setCurrentFilter('all')} className={`[padding:0.35rem_0.7rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'all' ? 'active' : ''}`}>Tất cả</button>
                <button type="button" onClick={() => setCurrentFilter('group')} className={`[padding:0.35rem_0.7rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'group' ? 'active' : ''}`}>Nhóm</button>
                <button type="button" onClick={() => setCurrentFilter('direct')} className={`[padding:0.35rem_0.7rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'direct' ? 'active' : ''}`}>Cá nhân</button>
                {hasActiveFilter && (
                    <button type="button" onClick={resetFilters} title="Xóa bộ lọc" aria-label="Xóa bộ lọc" className="shrink-0 whitespace-nowrap flex items-center gap-1 [padding:0.35rem_0.5rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 [transition:all_0.15s]">
                        <i className="fa-solid fa-xmark text-[11px]" aria-hidden="true" />
                        <span>Xóa</span>
                    </button>
                )}
                <LabelDropdown value={activeLabelChecks} onChange={setLabelChecks} status={statusChecks} onStatusChange={setStatusChecks}/>
            </div>
            {isSearching ? (
                <SearchPanel
                    searchQuery={searchQuery}
                    conversations={conversations}
                    currentFilter={currentFilter}
                    labelChecks={activeLabelChecks}
                    statusChecks={statusChecks}
                    isSavedView={isSavedView}
                    onSelectConversation={(item) => {
                        dispatch(setCurrentChatTarget({ name: item.name, type: item.type }))
                        onSelectConversation?.(item)
                        setIsSearching(false)
                    }}
                    getAvatarPalette={getAvatarPalette}
                    getInitial={getInitial}
                    formatActionTime={formatActionTime}
                />
            ) : (
                <>
                    <div data-tour="chat-list" className="flex-1 min-h-0 overflow-y-auto [padding:0_0.5rem_1rem_0.5rem] flex flex-col gap-1 [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-slate-400">
                        {(status === 'loading' || status === 'idle') && conversations.length === 0 ? (
                            <div className="flex items-center justify-center p-8 text-sm text-slate-400 gap-2">
                                <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                                <span>Đang tải</span>
                            </div>) : status === 'failed' && conversations.length === 0 ? (
                            <div className="text-center p-8 text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2.5">
                                <i className="fa-solid fa-circle-exclamation text-amber-500 text-lg" aria-hidden="true" />
                                <span>Không thể tải danh sách cuộc trò chuyện</span>
                                <button type="button" onClick={() => dispatch(refreshConversationList())} className="text-xs bg-blue-600 text-white px-3.5 py-1.5 rounded-full cursor-pointer border-0 hover:bg-blue-700 transition">Thử lại</button>
                            </div>
                        ) : filteredConversations.length === 0 ? (
                            <div className="text-center p-8 text-sm text-slate-400">
                                {isSavedView && savedKeys.length === 0 ? 'Bạn chưa lưu cuộc trò chuyện nào' : 'Không có cuộc trò chuyện nào'}
                            </div>
                        ) : (
                            filteredConversations.map((item, idx) => {
                                const isCloudItem = Boolean(currentUser && item.type === 0 && item.name.toLowerCase() === currentUser.toLowerCase())
                                const isActive = Boolean(selectedTarget && selectedTarget === item.name)
                                const displayName = isCloudItem ? 'Cloud của tôi' : item.type === 1 ? (item.name?.trim() || '(Phòng chưa đặt tên)') : (getDisplayName(nicknames, item.name) || '(Phòng chưa đặt tên)')
                                const unreadCount = isCloudItem ? 0 : unreadCounts[getConversationKey(item)] ?? 0
                                const palette = getAvatarPalette(item.name)
                                const initial = getInitial(displayName)
                                const isOnline = item.type === 0 && !isCloudItem ? Boolean(userOnlineMap[item.name.trim()]) : false
                                const isGroup = item.type === 1
                                const groupAvatar = isGroup ? groupAvatars[item.name] : undefined
                                const convLabelId = conversationLabels[getConversationPinKey(item.name, item.type)]
                                const convLabel = convLabelId ? labels.find((l) => l.id === convLabelId) : undefined
                                const preview = parseSystemMessage(item.lastMessage).isSystem ? toMineText(formatPreviewMessage(item.lastMessage), item.lastSender, currentUser) : formatPreviewMessage(item.lastMessage)
                                const sender = preview && item.lastSender && !isCloudItem && !parseSystemMessage(item.lastMessage).isSystem ? (item.lastSender.toLowerCase() === currentUser?.toLowerCase() ? 'Bạn' : item.type === 1 ? getDisplayName(nicknames, item.lastSender) : '') : ''
                                return (
                                    <button
                                        key={`${item.type}-${item.name}`}
                                        type="button"
                                        data-tour={idx === 0 ? 'chat-item' : undefined}
                                        onClick={() => {
                                            dispatch(setCurrentChatTarget({ name: item.name, type: item.type }))
                                            onSelectConversation?.(item)
                                        }}
                                        className={`flex items-center gap-3 [padding:0.65rem_0.75rem] [border-radius:1rem] bg-transparent border-0 w-full text-left cursor-pointer [transition:background-color_0.15s] hover:bg-slate-50 dark:hover:bg-slate-950 [&.active]:[background-color:var(--palette-edf3fe)] dark:[&.active]:bg-blue-950/40 ${
                                            isActive ? 'active bg-[#edf3fe] dark:bg-blue-950/40' : ''
                                        }`}
                                    >
                                        <div className="relative shrink-0">
                                            {isCloudItem ? (
                                                <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-base bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shrink-0 shadow-sm">
                                                    <i className="fa-solid fa-cloud text-lg" aria-hidden="true" />
                                                </div>
                                            ) : isGroup && groupAvatar ? (
                                                <img src={groupAvatar} alt={displayName} className="w-11 h-11 rounded-full object-cover shrink-0"/>) : (
                                            <div
                                                className="w-11 h-11 rounded-full flex items-center justify-center font-bold [font-size:0.875rem]"
                                                style={{
                                                    backgroundColor: `var(--palette-${palette.bg})`,
                                                    color: `var(--palette-${palette.color})`,
                                                }}
                                            >
                                                {initial}
                                            </div>
                                            )}
                                            {isCloudItem ? null : item.type === 1 ? (
                                                <span
                                                    className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center [font-size:0.5625rem] [box-shadow:0_0_0_2px_var(--palette-ffffff)] dark:[box-shadow:0_0_0_2px_var(--color-slate-900)]"
                                                    title="Nhóm"
                                                >
                                                    <i className="fa-solid fa-user-group text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                                </span>
                                            ) : (
                                                <span
                                                    className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center [box-shadow:0_0_0_2px_var(--palette-ffffff)] dark:[box-shadow:0_0_0_2px_var(--color-slate-900)]"
                                                    title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                >
                                                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0 flex flex-col [gap:0.15rem]">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    {isCloudItem ? (
                                                        <i className="fa-solid fa-cloud text-blue-500 text-xs shrink-0" title="Cloud của tôi" aria-hidden="true" />
                                                    ) : item.type === 1 ? (
                                                        <i className="fa-solid fa-user-group text-blue-600 dark:text-blue-400 text-xs shrink-0" title="Nhóm" aria-hidden="true" />
                                                    ) : (
                                                        <span
                                                            className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                            title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                        />
                                                    )}
                                                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                                                        {displayName}
                                                    </span>
                                                    {secretUnlocked && secretChats.includes(getConversationPinKey(item.name, item.type)) && (
                                                        <i className="fa-solid fa-lock text-amber-500 text-[10px] shrink-0" title="Trò chuyện đã ẩn" aria-hidden="true" />
                                                    )}
                                                    {unreadCount > 0 && (
                                                        <span className="min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-red-500 text-white [font-size:0.625rem] font-bold leading-none flex items-center justify-center shrink-0" aria-label={`${unreadCount} tin nhắn chưa đọc`}>
                                                            {formatUnreadCount(unreadCount)}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="[font-size:0.6875rem] text-slate-400 whitespace-nowrap shrink-0 flex items-center gap-1.5">
                                                    {isConversationMuted(item) && (
                                                        <i className="fa-solid fa-bell-slash text-slate-400 [font-size:0.625rem]" title="Đã tắt chuông" aria-label="Đã tắt chuông" />
                                                    )}
                                                    {isConversationSaved(item) && (
                                                        <i className={`fa-solid fa-bookmark [font-size:0.625rem] ${convLabel ? '' : 'text-amber-500'}`} style={convLabel ? { color: convLabel.color } : undefined} title={convLabel ? convLabel.name : 'Đã lưu'} aria-label={convLabel ? convLabel.name : 'Đã lưu'}/>
                                                    )}
                                                    {isConversationPinned(item) && (
                                                        <i className="fa-solid fa-thumbtack text-blue-500 [font-size:0.625rem]" title="Đã ghim" aria-label="Đã ghim" />
                                                    )}
                                                    {item.actionTime ? formatActionTime(item.actionTime) : ''}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap overflow-hidden [text-overflow:ellipsis] [line-height:1.25]">
                                                {(sender ? `${sender}: ${preview}` : preview) || (isCloudItem ? 'Lưu trữ đám mây cá nhân' : item.type === 1 ? 'Phòng trò chuyện nhóm' : 'Tin nhắn riêng')}
                                            </span>
                                        </div>
                                    </button>
                                )
                            })
                        )}
                    </div>
                </>
            )}
            {isCreateRoomOpen && (
                <CreateRoomModal isOpen={isCreateRoomOpen} onClose={() => setIsCreateRoomOpen(false)} />
            )}
            {isJoinRoomOpen && (
                <JoinRoomModal isOpen={isJoinRoomOpen} onClose={() => setIsJoinRoomOpen(false)} />
            )}
            <SecretPinModal isOpen={showSecretUnlockModal} mode="verify" conversationKey={secretChats[0] ?? ''} targetName="các cuộc trò chuyện đã ẩn" onVerified={() => {
                    setShowSecretUnlockModal(false)
                    setSecretUnlocked(true)
                }} onClose={() => setShowSecretUnlockModal(false)}/>
        </aside>
    )
}
