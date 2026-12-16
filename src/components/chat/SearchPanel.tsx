import { useState, useEffect, useMemo } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { checkUserExist, checkMultipleUsersOnline } from '@/store/slices/userSlice'
import { getConversationPinKey, getDisplayName, hashSecretPin } from '@/store/slices/uiSlice'
import type { ConversationItem } from '@/types/chat'
import SecretPinModal from './SecretPinModal'

interface SearchPanelProps {
    searchQuery: string
    onSelectConversation: (item: ConversationItem) => void
    conversations: ConversationItem[]
    currentFilter: 'all' | 'group' | 'direct'
    labelChecks: string[]
    statusChecks: string[]
    isSavedView: boolean
    getAvatarPalette: (name: string) => { bg: string; color: string }
    getInitial: (name: string) => string
    formatActionTime: (time?: string) => string
}

export default function SearchPanel({
    searchQuery,
    onSelectConversation,
    conversations,
    currentFilter,
    labelChecks,
    statusChecks,
    isSavedView,
    getAvatarPalette,
    getInitial,
    formatActionTime,
}: SearchPanelProps) {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const conversationLabels = useAppSelector((state) => state.ui.conversationLabels)
    const savedKeys = useAppSelector((state) => state.ui.saved)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const secretPins = useAppSelector((state) => state.ui.secretPins)
    const [hashedPin, setHashedPin] = useState<{ pin: string; hash: string } | null>(null)
    const [pendingSecretItem, setPendingSecretItem] = useState<ConversationItem | null>(null)
    const [isCheckingUser, setIsCheckingUser] = useState(false)
    const [userCheckResult, setUserCheckResult] = useState<{ user: string; exists: boolean } | null>(null)
    const hasFilter = labelChecks.length > 0 || statusChecks.length > 0 || currentFilter !== 'all' || isSavedView

    const trimmedQuery = searchQuery.trim().toLowerCase()
    const unlockedKeys = useMemo(
        () => (hashedPin?.pin === trimmedQuery ? secretChats.filter((key) => secretPins[key] === hashedPin.hash) : []),
        [hashedPin, trimmedQuery, secretChats, secretPins],
    )
    const isPinMatched = unlockedKeys.length > 0

    useEffect(() => {
        if (secretChats.length === 0 || !/^\d{4}$/.test(trimmedQuery)) return
        let isCurrent = true
        hashSecretPin(trimmedQuery)
            .then((hash) => { if (isCurrent) setHashedPin({ pin: trimmedQuery, hash }) })
            .catch(() => { if (isCurrent) setHashedPin(null) })
        return () => { isCurrent = false }
    }, [trimmedQuery, secretChats.length])

    useEffect(() => {
        const query = searchQuery.trim()
        if (!query || isPinMatched || (currentUser && query.toLowerCase() === currentUser.toLowerCase())) {
            const clearTimer = setTimeout(() => {
                setUserCheckResult(null)
                setIsCheckingUser(false)
            }, 0)
            return () => clearTimeout(clearTimer)
        }

        let isCurrent = true

        const timer = setTimeout(async () => {
            if (isCurrent) setIsCheckingUser(true)
            try {
                const exists = await dispatch(checkUserExist(query)).unwrap()
                if (isCurrent) {
                    setUserCheckResult({ user: query, exists })
                }
            } catch {
                if (isCurrent) {
                    setUserCheckResult(null)
                }
            } finally {
                if (isCurrent) {
                    setIsCheckingUser(false)
                }
            }
        }, 350)

        return () => {
            isCurrent = false
            clearTimeout(timer)
        }
    }, [searchQuery, currentUser, dispatch, isPinMatched])
    const handlePickConversation = (item: ConversationItem) => {
        const key = getConversationPinKey(item.name, item.type)
        if (secretChats.includes(key) && !unlockedKeys.includes(key)) {
            setPendingSecretItem(item)
            return
        }
        onSelectConversation(item)
    }
    const cloudKey = currentUser ? getConversationPinKey(currentUser, 0) : ''
    const isCloudMatch = Boolean(currentFilter !== 'group' && currentUser && (!isSavedView || savedKeys.includes(cloudKey)) && statusChecks.length === 0 && (labelChecks.length === 0 || labelChecks.includes(conversationLabels[cloudKey])) && ('cloud của tôi'.includes(trimmedQuery) || 'cloud'.includes(trimmedQuery) || trimmedQuery.includes('cloud') || currentUser.toLowerCase().includes(trimmedQuery)),)
    const allDirect: ConversationItem[] = useMemo(() => {
        if (currentFilter === 'group') return []
        const matchingDirect = conversations.filter((c) => {
            if (c.type !== 0) return false
            if (currentUser && c.name.toLowerCase() === currentUser.toLowerCase()) return false
            const key = getConversationPinKey(c.name, 0)
            const nick = getDisplayName(nicknames, c.name).toLowerCase()
            if (secretChats.includes(key)) {
                if (!unlockedKeys.includes(key) && (!trimmedQuery || (c.name.trim().toLowerCase() !== trimmedQuery && nick !== trimmedQuery))) return false
            } else if (trimmedQuery && !c.name.toLowerCase().includes(trimmedQuery) && !nick.includes(trimmedQuery)) {
                return false
            }
            if (isSavedView && !savedKeys.includes(key)) return false
            if (labelChecks.length > 0 && !labelChecks.includes(conversationLabels[key])) return false
            if (statusChecks.length > 0 && !statusChecks.includes(userOnlineMap[c.name.trim()] ? 'online' : 'offline')) return false
            return true
        })
        const result = [...matchingDirect]
        if (
            !isSavedView &&
            labelChecks.length === 0 &&
            statusChecks.length === 0 &&
            userCheckResult?.exists &&
            (!currentUser || userCheckResult.user.toLowerCase() !== currentUser.toLowerCase()) &&
            !result.some((c) => c.name.toLowerCase() === userCheckResult.user.toLowerCase())
        ) {
            result.push({
                name: userCheckResult.user,
                type: 0,
                actionTime: '',
            })
        }
        if (isCloudMatch && currentUser) {
            const selfConv = conversations.find((c) => c.type === 0 && c.name.toLowerCase() === currentUser.toLowerCase())
            result.unshift({
                name: currentUser,
                type: 0,
                lastMessage: selfConv?.lastMessage ?? '',
                actionTime: selfConv?.actionTime ?? '',
            })
        }
        return result
    }, [conversations, trimmedQuery, userCheckResult, isCloudMatch, currentUser, currentFilter, isSavedView, savedKeys, labelChecks, statusChecks, userOnlineMap, conversationLabels, nicknames, secretChats, unlockedKeys])

    useEffect(() => {
        const directUsers = allDirect.map((c) => c.name.trim()).filter((name) => Boolean(name) && (!currentUser || name.toLowerCase() !== currentUser.toLowerCase()))
        if (directUsers.length > 0) {
            dispatch(checkMultipleUsersOnline(directUsers))
        }
    }, [allDirect, dispatch, currentUser])

    const matchingGroups = currentFilter === 'direct' || statusChecks.length > 0 ? [] : conversations.filter((c) => {
        if (c.type !== 1) return false
        const key = getConversationPinKey(c.name, 1)
        if (secretChats.includes(key)) {
            if (!unlockedKeys.includes(key) && (!trimmedQuery || c.name.trim().toLowerCase() !== trimmedQuery)) return false
        } else if (trimmedQuery && !c.name.toLowerCase().includes(trimmedQuery)) {
            return false
        }
        if (isSavedView && !savedKeys.includes(key)) return false
        if (labelChecks.length > 0 && !labelChecks.includes(conversationLabels[key])) return false
        return true
    })

    const hasAnyResults = allDirect.length > 0 || matchingGroups.length > 0

    return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
            {!trimmedQuery && !hasFilter ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400 mb-4 shadow-sm">
                        <i className="fa-solid fa-magnifying-glass text-3xl" />
                    </div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-[240px] leading-relaxed">
                        Tìm kiếm tin nhắn, bạn bè hoặc nhóm trò chuyện
                    </p>
                </div>
            ) : isCheckingUser && !hasAnyResults ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 text-2xl mb-3">
                        <i className="fa-solid fa-spinner fa-spin" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        Đang tìm kiếm &ldquo;{searchQuery}&rdquo;...
                    </p>
                </div>
            ) : !hasAnyResults ? (
                !trimmedQuery ? (<div className="text-center p-8 text-sm text-slate-400">Không có cuộc trò chuyện nào</div>) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
                    <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400 mb-4 shadow-sm">
                        <i className="fa-solid fa-user-xmark text-3xl text-slate-300 dark:text-slate-600" />
                    </div>
                    <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
                        Không tìm thấy kết quả
                    </p>
                    <p className="text-sm text-slate-400 mt-1 max-w-[240px] leading-relaxed">
                        Không có cuộc trò chuyện hoặc người dùng nào khớp với &ldquo;{searchQuery}&rdquo;
                    </p>
                </div>
                )
            ) : (
                <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full dark:[&::-webkit-scrollbar-thumb]:bg-slate-700">
                    {allDirect.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between mb-1.5 px-1">
                                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    Cá nhân ({allDirect.length})
                                </span>
                            </div>
                            <div className="space-y-1">
                                {allDirect.map((item) => {
                                    const isCloudItem = Boolean(currentUser && item.type === 0 && item.name.toLowerCase() === currentUser.toLowerCase())
                                    const displayName = isCloudItem ? 'Cloud của tôi' : getDisplayName(nicknames, item.name)
                                    const palette = getAvatarPalette(item.name)
                                    const initial = getInitial(displayName)
                                    const isOnline = !isCloudItem && Boolean(userOnlineMap[item.name.trim()])
                                    return (
                                        <button
                                            key={item.name}
                                            type="button"
                                            onClick={() => handlePickConversation(item)}
                                            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left border-0 bg-transparent cursor-pointer transition"
                                        >
                                            <div className="relative shrink-0">
                                                {isCloudItem ? (
                                                    <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shrink-0 shadow-sm">
                                                        <i className="fa-solid fa-cloud text-sm" aria-hidden="true" />
                                                    </div>
                                                ) : (
                                                <div
                                                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                                    style={{
                                                        backgroundColor: `var(--palette-${palette.bg})`,
                                                        color: `var(--palette-${palette.color})`,
                                                    }}
                                                >
                                                    {initial}
                                                </div>
                                                )}
                                                {!isCloudItem && (
                                                <span
                                                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm"
                                                    title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                >
                                                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                                </span>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        {isCloudItem ? (<i className="fa-solid fa-cloud text-blue-500 text-xs shrink-0" title="Cloud của tôi" aria-hidden="true" />) : (
                                                            <span className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                            title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                        />
                                                        )}
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                            {displayName}
                                                        </span>
                                                        {secretChats.includes(getConversationPinKey(item.name, item.type)) && (<i className="fa-solid fa-lock text-amber-500 text-[10px] shrink-0" title="Trò chuyện đã ẩn" aria-hidden="true" />)}
                                                    </div>
                                                    <span className="text-[10px] text-slate-400">
                                                        {item.actionTime ? formatActionTime(item.actionTime) : ''}
                                                    </span>
                                                </div>
                                                <span className="text-xs text-slate-400 truncate block">
                                                    {isCloudItem ? 'Lưu tin nhắn, ảnh và tệp của bạn' : isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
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
                                    const groupAvatar = groupAvatars[item.name]
                                    return (
                                        <button
                                            key={item.name}
                                            type="button"
                                            onClick={() => handlePickConversation(item)}
                                            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-left border-0 bg-transparent cursor-pointer transition"
                                        >
                                            <div className="relative shrink-0">
                                                {groupAvatar ? (<img src={groupAvatar} alt={displayName} className="w-9 h-9 rounded-full object-cover shrink-0"/>) : (
                                                <div
                                                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                                    style={{
                                                        backgroundColor: `var(--palette-${palette.bg})`,
                                                        color: `var(--palette-${palette.color})`,
                                                    }}
                                                >
                                                    {initial}
                                                </div>
                                                )}
                                                <span
                                                    className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm"
                                                    title="Nhóm"
                                                >
                                                    <i className="fa-solid fa-user-group text-[8px] text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                                </span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <i className="fa-solid fa-user-group text-blue-600 dark:text-blue-400 text-xs shrink-0" title="Nhóm" aria-hidden="true" />
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                            {displayName}
                                                        </span>
                                                        {secretChats.includes(getConversationPinKey(item.name, item.type)) && (<i className="fa-solid fa-lock text-amber-500 text-[10px] shrink-0" title="Trò chuyện đã ẩn" aria-hidden="true" />)}
                                                    </div>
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
            <SecretPinModal isOpen={Boolean(pendingSecretItem)} mode="verify" conversationKey={pendingSecretItem ? getConversationPinKey(pendingSecretItem.name, pendingSecretItem.type) : ''} targetName={pendingSecretItem ? (pendingSecretItem.type === 0 ? getDisplayName(nicknames, pendingSecretItem.name) : pendingSecretItem.name) : undefined} onVerified={() => {
                    if (pendingSecretItem) {
                        onSelectConversation(pendingSecretItem)
                    }
                    setPendingSecretItem(null)
                }} onClose={() => setPendingSecretItem(null)}/>
        </div>
    )
}
