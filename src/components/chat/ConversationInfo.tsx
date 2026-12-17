import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { cleanNickname, clearConversationHistory, getConversationPinKey, getDisplayName, getHistoryClearMark, isClearedFromHistory, isHiddenMessage, NICK_MAX, normalizeBlockedName, setNickname, toggleBlock, toggleMute, togglePin, unhideSecretChat } from '@/store/slices/uiSlice'
import { conversationPreviewReplaced, setCurrentChatTarget } from '@/store/slices/chatSlice'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import { getMediaFromMessages, getFilesFromMessages, formatFileSize, getFileIconInfo, downloadFile } from '@/utils/messageUtil'
import ImageModal from '@/components/common/ImageModal'
import GroupInfo from './GroupInfo'
import SharedLinks from './SharedLinks'
import CommonGroups from './CommonGroups'
import CommonGroupsView from './CommonGroupsView'
import StorageView, { type StorageTab } from './StorageView'
import DeleteConversationModal from './DeleteConversationModal'
import InviteMemberModal from './InviteMemberModal'
import BackgroundPickerModal from './BackgroundPickerModal'
import SecretPinModal from './SecretPinModal'
export { default as GroupInfo } from './GroupInfo'
const AVATAR_PALETTES = [
    { bg: 'dbe4ff', color: '1d4ed8' },
    { bg: 'dbeafe', color: '2563eb' },
    { bg: 'd1fae5', color: '059669' },
    { bg: 'e0e7ff', color: '3730a3' },
    { bg: 'fef3c7', color: 'b45309' },
    { bg: 'fce7f3', color: 'be185d' },
]
function getAvatarPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}
export interface ConversationInfoProps {
    onClose?: () => void
    isGroup?: boolean
    name?: string
    storageTab: StorageTab | null
    onStorageTabChange: (tab: StorageTab | null) => void
    showMembers: boolean
    onShowMembersChange: (show: boolean) => void
    isStatsOpen: boolean
    onStatsOpenChange: (open: boolean) => void
    onLoadAllHistory: () => void
    isHistoryComplete: boolean
}
export default function ConversationInfo({
    onClose,
    isGroup = true,
    name = 'Project Team',
    storageTab,
    onStorageTabChange,
    showMembers,
    onShowMembersChange,
    isStatsOpen,
    onStatsOpenChange,
    onLoadAllHistory,
    isHistoryComplete,
}: ConversationInfoProps) {
    const dispatch = useAppDispatch()
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const allMessages = useAppSelector((state) => state.chat.messages)
    const hiddenMessages = useAppSelector((state) => state.ui.hidden)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const activeName = currentChatTarget?.name ?? name
    const displayName = getDisplayName(nicknames, activeName)
    const hasNickname = Boolean(displayName && displayName !== activeName.trim())
    const [editingNickTarget, setEditingNickTarget] = useState<string | null>(null)
    const [nickInput, setNickInput] = useState('')
    const isEditingNick = editingNickTarget === activeName
    const startEditingNick = () => {
        setNickInput(nicknames?.[activeName.trim().toLowerCase()] ?? '')
        setEditingNickTarget(activeName)
    }
    const handleSaveNickname = (e: React.FormEvent) => {
        e.preventDefault()
        const trimmed = cleanNickname(nickInput)
        dispatch(setNickname({ name: activeName, nickname: trimmed }))
        setEditingNickTarget(null)
        toast.success(trimmed ? 'Đã đặt biệt danh' : 'Đã xóa biệt danh')
    }
    const isGroupChat = currentChatTarget ? currentChatTarget.type === 1 : isGroup
    const isSelf = !isGroupChat && Boolean(currentUser && activeName.toLowerCase() === currentUser.toLowerCase())
    const isBlocked = !isGroupChat && !isSelf && Boolean(activeName && blockedUsers.includes(normalizeBlockedName(activeName)))
    const pinKey = getConversationPinKey(activeName, isGroupChat ? 1 : 0)
    const historyClearedAt = useAppSelector((state) => state.ui.historyClearedAt[pinKey])
    const messages = allMessages.filter((m) => !isHiddenMessage(hiddenMessages, m) && !blockedUsers.includes(normalizeBlockedName(m.name)) && !isClearedFromHistory(historyClearedAt, m.createAt))
    const [showDeleteConversation, setShowDeleteConversation] = useState(false)
    const [showCommonGroups, setShowCommonGroups] = useState(false)
    const [showCreateGroup, setShowCreateGroup] = useState(false)
    const [showBackgroundPicker, setShowBackgroundPicker] = useState(false)
    const [showSecretPinModal, setShowSecretPinModal] = useState<'setup' | 'verify' | null>(null)
    const currentBackground = useAppSelector((state) => state.ui.backgrounds[pinKey])
    const isSecret = useAppSelector((state) => state.ui.secretChats.includes(pinKey))
    const handleToggleSecret = () => {
        setShowSecretPinModal(isSecret ? 'verify' : 'setup')
    }
    const handleDeleteConversation = () => {
        dispatch(clearConversationHistory({ conversationKey: pinKey, clearedAt: getHistoryClearMark(allMessages) }))
        dispatch(conversationPreviewReplaced({ conversation: { name: activeName, type: isGroupChat ? 1 : 0 } }))
        setShowDeleteConversation(false)
        dispatch(setCurrentChatTarget(null))
        toast.success('Đã xóa cuộc trò chuyện trên thiết bị này')
    }
    const isMuted = useAppSelector((state) => state.ui.muted.includes(pinKey))
    const isPinned = useAppSelector((state) => state.ui.pinned.includes(pinKey))
    const [isMediaOpen, setIsMediaOpen] = useState(true)
    const openStorage = (tab: StorageTab) => {
        onStorageTabChange(tab)
        onLoadAllHistory()
    }
    const [isFilesOpen, setIsFilesOpen] = useState(false)
    const [lightboxOpen, setLightboxOpen] = useState(false)
    const [lightboxIndex, setLightboxIndex] = useState(0)
    const mediaList = getMediaFromMessages(messages)
    const fileList = getFilesFromMessages(messages)
    const handleOpenLightbox = (index: number) => {
        setLightboxIndex(index)
        setLightboxOpen(true)
    }
    useOnlineStatusPolling(isGroupChat || isSelf ? [] : [activeName])

    if (isGroupChat) {
        return (
            <GroupInfo onClose={onClose} groupName={activeName} showMembers={showMembers} onShowMembersChange={onShowMembersChange} storageTab={storageTab} onStorageTabChange={onStorageTabChange} isStatsOpen={isStatsOpen} onStatsOpenChange={onStatsOpenChange} onLoadAllHistory={onLoadAllHistory} isHistoryComplete={isHistoryComplete}/>
        )
    }

    const isOnline = Boolean(userOnlineMap[activeName.trim()])
    const palette = getAvatarPalette(activeName)
    const initial = (displayName || activeName).trim().charAt(0).toUpperCase() || 'U'
    if (showBackgroundPicker) return <BackgroundPickerModal isOpen conversationKey={pinKey} currentBackground={currentBackground} onClose={() => setShowBackgroundPicker(false)} />
    if (showCommonGroups) return <CommonGroupsView partner={activeName} onBack={() => setShowCommonGroups(false)} />
    if (storageTab) return <StorageView messages={messages} tab={storageTab} isHistoryComplete={isHistoryComplete} onTabChange={onStorageTabChange} onBack={() => onStorageTabChange(null)} />
    return (
        <aside className="w-80 h-screen max-h-screen overflow-hidden [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none shrink-0 [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Thông tin hội thoại">
            <div className="flex items-center justify-between [padding:1rem_1rem_0.875rem_1rem] [border-bottom:1px_solid_var(--border,_var(--palette-f1f5f9))] shrink-0">
                <div className="flex items-center gap-2 [font-size:0.9375rem] font-bold text-slate-900 dark:text-slate-100">
                    <i className="fa-solid fa-circle-info text-blue-600 dark:text-blue-400 text-base" aria-hidden="true" />
                    <span>Thông tin hội thoại</span>
                </div>
                <button type="button" onClick={onClose} className="bg-transparent border-0 text-slate-400 cursor-pointer text-base p-1 [border-radius:0.375rem] flex items-center justify-center [transition:color_0.15s] hover:text-slate-900 dark:hover:text-slate-100" title="Đóng" aria-label="Đóng thông tin hội thoại">                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-slate-400">
                <div className="flex flex-col items-center [padding:1.25rem_1rem_1rem_1rem]">
                    <div className="relative mb-3">
                        {isSelf ? (
                            <div className="[width:4.75rem] [height:4.75rem] rounded-full font-bold text-2xl flex items-center justify-center shadow-sm bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
                                <i className="fa-solid fa-cloud text-3xl" aria-hidden="true" />
                            </div>
                        ) : (
                            <>
                        <div
                            className="[width:4.75rem] [height:4.75rem] rounded-full font-bold text-2xl flex items-center justify-center shadow-sm"
                            style={{
                                backgroundColor: `var(--palette-${palette.bg})`,
                                color: `var(--palette-${palette.color})`,
                            }}
                        >
                            {initial}
                        </div>
                        <span
                            className={`absolute [bottom:2px] [right:2px] w-3.5 h-3.5 rounded-full ${
                                isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                            } [box-shadow:0_0_0_2px_var(--palette-ffffff)] dark:[box-shadow:0_0_0_2px_var(--color-slate-900)]`}
                            title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                        />
                            </>
                        )}
                    </div>
                    <div className="flex flex-col items-center gap-1 mb-5 w-full">
                        {!isSelf && isEditingNick ? (
                            <form onSubmit={handleSaveNickname} className="w-full flex flex-col gap-2 px-2">
                                <input type="text" autoFocus maxLength={NICK_MAX} value={nickInput} onChange={(e) => setNickInput(e.target.value)} onKeyDown={(e) => {
                                        if (e.key === 'Escape') setEditingNickTarget(null)
                                    }} placeholder={`Biệt danh cho ${activeName}...`} className="w-full h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"/>
                                <span className="-mt-1 text-right text-[11px] text-slate-400">{nickInput.length}/{NICK_MAX}</span>
                                <div className="flex items-center justify-center gap-2">
                                    <button type="button" onClick={() => setEditingNickTarget(null)} className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium border-0 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">Hủy</button>
                                    {hasNickname && (
                                        <button type="button" onClick={() => {
                                                dispatch(setNickname({ name: activeName, nickname: '' }))
                                                setEditingNickTarget(null)
                                                toast.success('Đã xóa biệt danh')
                                            }} className="px-3 py-1 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-medium border-0 cursor-pointer hover:bg-red-100 dark:hover:bg-red-950/60">Xóa</button>
                                    )}
                                    <button type="submit" className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer">Lưu</button>
                                </div>
                            </form>
                        ) : (
                                <div className="flex items-center gap-1.5 max-w-full">
                                    <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {isSelf ? 'Cloud của tôi' : displayName}
                                    </span>
                                    {!isSelf && hasNickname && <span className="min-w-0 truncate text-sm text-slate-400">@{activeName}</span>}
                                    {!isSelf && (
                                        <button type="button" onClick={startEditingNick} className="w-6 h-6 rounded-full bg-transparent border-0 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer transition shrink-0" title="Đặt biệt danh" aria-label="Đặt biệt danh">
                                            <i className="fa-solid fa-pen text-[11px]" aria-hidden="true" />
                                        </button>
                                    )}
                                </div>)}
                        {isSelf ? (
                            <span className="text-xs text-slate-500 dark:text-slate-400 text-center">
                                Lưu tin nhắn, ảnh và tệp của bạn
                            </span>
                        ) : (
                        <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            <span className={`text-xs ${isOnline ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-400'}`}>
                                {isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                            </span>
                        </div>
                        )}
                    </div>
                    {!isSelf && (
                    <div className="flex items-center justify-around w-full mb-3">
                        <button type="button" onClick={() => dispatch(toggleMute(pinKey))} className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                            <div className={`w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-sm [transition:all_0.15s] [.conversation-action-item:hover_&]:bg-slate-200 dark:[.conversation-action-item:hover_&]:bg-slate-700 [.conversation-action-item:hover_&]:text-slate-900 dark:[.conversation-action-item:hover_&]:text-slate-100 ${isMuted ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40' : ''}`}>
                                <i className={`fa-${isMuted ? 'solid fa-bell-slash' : 'regular fa-bell'}`} aria-hidden="true" />
                            </div>
                            <span className="[font-size:0.6875rem] text-slate-500 dark:text-slate-400">{isMuted ? 'Bật chuông' : 'Tắt chuông'}</span>
                        </button>
                        <button type="button" onClick={() => dispatch(togglePin(pinKey))} className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm [transition:all_0.15s] ${isPinned ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 [.conversation-action-item:hover_&]:bg-blue-100 dark:[.conversation-action-item:hover_&]:bg-blue-900/40' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [.conversation-action-item:hover_&]:bg-slate-200 dark:[.conversation-action-item:hover_&]:bg-slate-700 [.conversation-action-item:hover_&]:text-slate-900 dark:[.conversation-action-item:hover_&]:text-slate-100'}`}>
                                <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                            </div>
                            <span className="[font-size:0.6875rem] text-slate-500 dark:text-slate-400">{isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}</span>
                        </button>
                        <button type="button" onClick={() => setShowCreateGroup(true)} className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-sm [transition:all_0.15s] [.conversation-action-item:hover_&]:bg-slate-200 dark:[.conversation-action-item:hover_&]:bg-slate-700 [.conversation-action-item:hover_&]:text-slate-900 dark:[.conversation-action-item:hover_&]:text-slate-100">
                                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                            </div>
                            <span className="[font-size:0.6875rem] text-slate-500 dark:text-slate-400">Tạo nhóm</span>
                        </button>
                    </div>
                    )}
                </div>
                {!isSelf && <CommonGroups partner={activeName} onOpen={() => setShowCommonGroups(true)} />}
                <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-3">
                    <button type="button" onClick={() => setIsMediaOpen(!isMediaOpen)} className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left">
                        <div className="flex items-center gap-2 [font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100">
                            <i className="fa-regular fa-images text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                            <span>Ảnh &amp; Video</span>
                    </div>
                        <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isMediaOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                    </button>
                    {isMediaOpen && (
                        mediaList.length === 0 ? (isHistoryComplete && (
                    <div className="text-center py-3 text-xs text-slate-400">
                        Chưa có ảnh hoặc video nào
                    </div>)) : (
                                <div className="grid [grid-template-columns:repeat(3,_1fr)] gap-1.5">
                                    {mediaList.slice(0, mediaList.length > 6 ? 5 : 6).map((item, index) => (
                                        <div key={index} onClick={() => handleOpenLightbox(index)} className="relative w-full [aspect-ratio:1_/_1] [border-radius:0.5rem] overflow-hidden bg-slate-900 cursor-pointer group" title={item.type === 'video' ? 'Bấm để xem video' : 'Bấm để xem ảnh phóng to'}>
                                            {item.type === 'video' ? (
                                                <>
                                                    <video src={item.url} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition" preload="metadata" />
                                                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center transition group-hover:bg-black/40">
                                                        <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 flex items-center justify-center text-[10px] shadow-sm pl-0.5">
                                                            <i className="fa-solid fa-play" aria-hidden="true" />
                                                        </div>
                                                    </div>
                                                </>) : (<img src={item.url} alt={`Ảnh ${index + 1}`} className="w-full h-full object-cover [transition:transform_0.15s] group-hover:scale-105" loading="lazy"/>)}
                                        </div>
                                    ))}
                                    {mediaList.length > 6 && (
                                        <div onClick={() => openStorage('media')} className="w-full [aspect-ratio:1_/_1] [border-radius:0.5rem] bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-semibold flex items-center justify-center cursor-pointer [transition:background-color_0.15s] hover:bg-blue-100 dark:hover:bg-blue-900/40 font-bold select-none" title="Xem thêm">
                                            <span>+{mediaList.length - 5}</span>
                                        </div>)}
                                </div>
                        )
                    )}
                    <button type="button" onClick={() => openStorage('media')} className="w-full text-center text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer bg-transparent border-0 mt-1 hover:text-blue-700 dark:hover:text-blue-300">
                        {'Xem tất cả >'}
                    </button>
                </div>
                <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2.5">
                    <button type="button" onClick={() => setIsFilesOpen(!isFilesOpen)} className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left">
                        <div className="flex items-center gap-2 [font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100">
                            <i className="fa-regular fa-folder text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                            <span>Tài liệu đã chia sẻ</span>
                        </div>
                        <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isFilesOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                    </button>
                    {isFilesOpen && (
                        fileList.length === 0 ? (isHistoryComplete && (
                            <div className="text-center py-3 text-xs text-slate-400">
                                Chưa có tài liệu nào được chia sẻ
                            </div>
                        )) : (
                            <div className="flex flex-col gap-1.5">
                                {fileList.slice(0, 3).map((file, index) => {
                                    const iconInfo = getFileIconInfo(file.name)
                                    const fileName = file.name || file.url.split('/').pop()?.split('?')[0] || 'Tệp đính kèm'
                                    return (
                                        <div key={index} onClick={() => void downloadFile(file.url, fileName)} className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition cursor-pointer group" title="Bấm để tải về">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 ${iconInfo.bg} ${iconInfo.color}`}>
                                                <i className={iconInfo.icon} aria-hidden="true" />
                                            </div>
                                            <div className="flex-1 min-w-0 pr-1">
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate m-0" title={fileName}>
                                                    {fileName}
                                                </p>
                                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                                    {formatFileSize(file.size) || 'Tệp tin'}
                                                </span>
                                            </div>
                                            <button type="button" onClick={(e) => {
                                                    e.stopPropagation()
                                                    void downloadFile(file.url, fileName)
                                                }} className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition text-xs cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-xs" title={`Tải xuống ${fileName}`} aria-label={`Tải xuống ${fileName}`}>
                                                <i className="fa-solid fa-download" aria-hidden="true" />
                                            </button>
                                        </div>
                                    )
                                })}
                    </div>
                        )
                    )}
                    <button type="button" onClick={() => openStorage('files')} className="w-full text-center text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer bg-transparent border-0 mt-1 hover:text-blue-700 dark:hover:text-blue-300">
                        {'Xem tất cả >'}
                    </button>
                </div>
                <SharedLinks messages={messages} isHistoryComplete={isHistoryComplete} onShowAll={() => openStorage('links')} />
                <div className="p-4 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2.5 pb-8">
                    <div className="[font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100 mb-1">Cài đặt cuộc trò chuyện</div>
                    {!isSelf && (
                        <button type="button" onClick={startEditingNick} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                            <span className="text-sm w-5 flex justify-center">
                                <i className="fa-solid fa-pen" aria-hidden="true" />
                            </span>
                            <span>Đặt biệt danh</span>
                        </button>
                    )}
                    <button type="button" onClick={() => setShowBackgroundPicker(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                        <span className="text-sm w-5 flex justify-center">
                            <i className="fa-regular fa-image" aria-hidden="true" />
                        </span>
                        <span>Đổi hình nền</span>
                    </button>
                    {!isSelf && (
                        <button type="button" onClick={handleToggleSecret} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                            <span className="text-sm w-5 flex justify-center">
                                <i className={`fa-regular ${isSecret ? 'fa-eye' : 'fa-eye-slash'}`} aria-hidden="true" />
                            </span>
                            <span>{isSecret ? 'Bỏ ẩn trò chuyện' : 'Ẩn trò chuyện'}</span>
                        </button>
                    )}
                    <button type="button" onClick={() => setShowDeleteConversation(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100 [&.danger]:text-red-600 dark:[&.danger]:text-red-400 [&.danger]:hover:text-red-700 dark:[&.danger]:hover:text-red-400">
                        <span className="text-sm w-5 flex justify-center">
                            <i className="fa-regular fa-trash-can" aria-hidden="true" />
                        </span>
                        <span>Xóa trò chuyện</span>
                    </button>
                    {!isSelf && (
                    <button type="button" onClick={() => {
                            dispatch(toggleBlock(activeName))
                            toast.success(isBlocked ? `Đã bỏ chặn ${activeName}` : `Đã chặn ${activeName}`)
                        }}
                        className={`flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left ${isBlocked ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium' : 'text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 [&.danger]:text-red-600 dark:[&.danger]:text-red-400 [&.danger]:hover:text-red-700 dark:[&.danger]:hover:text-red-400 danger'
                        }`}>
                        <span className="text-sm w-5 flex justify-center">
                            <i className={`fa-solid ${isBlocked ? 'fa-unlock' : 'fa-ban'}`} aria-hidden="true" />
                        </span>
                        <span>{isBlocked ? `Bỏ chặn ${activeName}` : `Chặn ${activeName}`}</span>
                    </button>
                    )}
                </div>
            </div>
            <InviteMemberModal isOpen={showCreateGroup} partner={isBlocked ? undefined : activeName} onClose={() => setShowCreateGroup(false)} />
            <DeleteConversationModal isOpen={showDeleteConversation} onClose={() => setShowDeleteConversation(false)} onConfirm={handleDeleteConversation} />
            <SecretPinModal isOpen={Boolean(showSecretPinModal)} mode={showSecretPinModal ?? 'setup'} conversationKey={pinKey} targetName={displayName} onVerified={() => {
                    const mode = showSecretPinModal
                    setShowSecretPinModal(null)
                    if (mode === 'verify') {
                        dispatch(unhideSecretChat(pinKey))
                        toast.success('Đã bỏ ẩn cuộc trò chuyện')
                        return
                    }
                    dispatch(setCurrentChatTarget(null))
                    toast.success('Đã ẩn cuộc trò chuyện')
                }} onClose={() => setShowSecretPinModal(null)}/>
            <ImageModal
                isOpen={lightboxOpen}
                images={mediaList}
                initialIndex={lightboxIndex}
                onClose={() => setLightboxOpen(false)}
            />
        </aside>
    )
}
