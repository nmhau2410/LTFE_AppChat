import { useState, useRef, useMemo } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import { getMediaFromMessages, getFilesFromMessages, formatFileSize, getFileIconInfo, downloadFile } from '@/utils/messageUtil'
import ImageModal from '@/components/common/ImageModal'
import LeaveRoomModal from './LeaveRoomModal'
import OwnerCannotLeaveModal from './OwnerCannotLeaveModal'
import MemberProfileModal from './MemberProfileModal'
import DeleteConversationModal from './DeleteConversationModal'
import InviteMemberModal from './InviteMemberModal'
import GroupQrModal from './GroupQrModal'
import SharedLinks from './SharedLinks'
import StorageView, { type StorageTab } from './StorageView'
import BackgroundPickerModal from './BackgroundPickerModal'
import SecretPinModal from './SecretPinModal'
import GroupStatsModal from './GroupStatsModal'
import { checkUserOnline } from '@/store/slices/userSlice'
import toast from 'react-hot-toast'
import { useHref, useNavigate } from 'react-router-dom'
import { setGroupAvatar, removeGroupAvatar, sendChat, leaveRoom, setCurrentChatTarget, conversationPreviewReplaced } from '@/store/slices/chatSlice'
import { clearConversationHistory, getConversationPinKey, getHistoryClearMark, hideSecretChat, isClearedFromHistory, isHiddenMessage, toggleMute, togglePin, unhideSecretChat } from '@/store/slices/uiSlice'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
interface Member {
    id: string
    name: string
    role: 'Trưởng nhóm' | 'Phó nhóm' | 'Thành viên'
    avatar: string
    isYou?: boolean
}
interface GroupInfoProps {
    onClose?: () => void
    groupName?: string
    memberCount?: number
}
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
function getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?'
}
export default function GroupInfo({
    onClose,
    groupName = 'Project Team',
}: GroupInfoProps) {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const openComingSoon = (feature: string) => navigate(`/coming-soon?feature=${encodeURIComponent(feature)}`)
    const inviteLink = window.location.origin + useHref(`/join/${encodeURIComponent(groupName)}`)
    const roomUsers = useAppSelector((state) => state.chat.roomUsers)
    const allMessages = useAppSelector((state) => state.chat.messages)
    const hiddenMessages = useAppSelector((state) => state.ui.hidden)
    const historyKey = getConversationPinKey(groupName, 1)
    const historyClearedAt = useAppSelector((state) => state.ui.historyClearedAt[historyKey])
    const currentBackground = useAppSelector((state) => state.ui.backgrounds[historyKey])
    const [showBackgroundPicker, setShowBackgroundPicker] = useState(false)
    const [showStatsModal, setShowStatsModal] = useState(false)
    const [showSecretPinModal, setShowSecretPinModal] = useState<'setup' | 'verify' | null>(null)
    const isSecret = useAppSelector((state) => state.ui.secretChats.includes(historyKey))
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const handleToggleSecret = () => {
        if (isSecret) {
            if (secretPinHash) {
                setShowSecretPinModal('verify')
                return
            }
            dispatch(unhideSecretChat(historyKey))
            toast.success('Đã bỏ ẩn cuộc trò chuyện')
            return
        }
        if (!secretPinHash) {
            setShowSecretPinModal('setup')
            return
        }
        dispatch(hideSecretChat(historyKey))
        dispatch(setCurrentChatTarget(null))
        toast.success('Đã ẩn cuộc trò chuyện')
    }
    const messages = allMessages.filter((m) => !isHiddenMessage(hiddenMessages, m) && !isClearedFromHistory(historyClearedAt, m.createAt))
    const [showDeleteConversation, setShowDeleteConversation] = useState(false)
    const handleDeleteConversation = () => {
        dispatch(clearConversationHistory({ conversationKey: historyKey, clearedAt: getHistoryClearMark(allMessages) }))
        dispatch(conversationPreviewReplaced({ conversation: { name: groupName, type: 1 } }))
        setShowDeleteConversation(false)
        dispatch(setCurrentChatTarget(null))
        toast.success('Đã xóa cuộc trò chuyện trên thiết bị này')
    }
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const messagesError = useAppSelector((state) => state.chat.messagesError)
    const isNotInRoom = messagesError === 'Room not found or You not in room'
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const currentAvatar = groupAvatars[groupName]
    const [isUploading, setIsUploading] = useState(false)
    const [avatarMenu, setAvatarMenu] = useState(false)
    const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isMembersOpen, setIsMembersOpen] = useState(true)
    const [isMediaOpen, setIsMediaOpen] = useState(true)
    const [storageTab, setStorageTab] = useState<StorageTab | null>(null)
    const [isFilesOpen, setIsFilesOpen] = useState(false)
    const [lightboxOpen, setLightboxOpen] = useState(false)
    const [lightboxIndex, setLightboxIndex] = useState(0)
    const mediaList = getMediaFromMessages(messages)
    const fileList = getFilesFromMessages(messages)
    const handleOpenLightbox = (index: number) => {
        setLightboxIndex(index)
        setLightboxOpen(true)
    }
    const pinKey = getConversationPinKey(groupName, 1)
    const isMuted = useAppSelector((state) => state.ui.muted.includes(pinKey))
    const isPinned = useAppSelector((state) => state.ui.pinned.includes(pinKey))
    const [copied, setCopied] = useState(false)
    const [showLeave, setShowLeave] = useState(false)
    const [showInvite, setShowInvite] = useState(false)
    const [showQr, setShowQr] = useState(false)
    const [showOwner, setShowOwner] = useState(false)
    const [loading, setLoading] = useState(false)
    const [activeMenuMemberId, setActiveMenuMemberId] = useState<string | null>(null)

    const memberNames = useMemo(
        () => (isNotInRoom ? [] : roomUsers.map((u) => u.name)),
        [isNotInRoom, roomUsers],
    )
    useOnlineStatusPolling(memberNames)

    const displayMembers: Member[] = !isNotInRoom && roomUsers.length > 0
        ? roomUsers.map((u, index) => ({
            id: String(u.id),
            name: u.name,
            role: (index === 0 ? 'Trưởng nhóm' : 'Thành viên') as 'Trưởng nhóm' | 'Thành viên',
            avatar: '',
            isYou: currentUser ? u.name === currentUser : false,
        }))
        : []
    const displayMemberCount = !isNotInRoom && roomUsers.length > 0 ? roomUsers.length : 0
    const handleLeaveRoom = async () => {
        setLoading(true)
        try {
            await dispatch(leaveRoom(groupName)).unwrap()
            dispatch(unhideSecretChat(historyKey))
            toast.success('Bạn đã rời nhóm')
        } catch (err) {
            const msg = String(err)
            if (msg.includes('room owner')) {
                setShowOwner(true)
            } else {
                toast.error(msg)
            }
        }
        setLoading(false)
        setShowLeave(false)
    }
    const handleCopyLink = () => {
        navigator.clipboard.writeText(inviteLink)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }
    const handleMessagePrivately = (name: string) => {
        setActiveMenuMemberId(null)
        dispatch(setCurrentChatTarget({ name, type: 0 }))
    }
    const [profileMember, setProfileMember] = useState<Member | null>(null)
    const handleViewProfile = (member: Member) => {
        setActiveMenuMemberId(null)
        setProfileMember(member)
        if (!member.isYou) dispatch(checkUserOnline(member.name.trim()))
    }
    const toggleMemberMenu = (id: string) => {
        setActiveMenuMemberId((prev) => (prev === id ? null : id))
    }
    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn file hình ảnh')
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            toast.error('Kích thước ảnh tối đa là 10MB')
            return
        }
        setIsUploading(true)
        const toastId = toast.loading('Đang tải ảnh đại diện nhóm')
        try {
            const url = await uploadImageToCloudinary(file, { maxWidth: 800, maxHeight: 800, quality: 0.85 })
            dispatch(setGroupAvatar({ groupName, avatarUrl: url }))
            toast.success('Đã cập nhật ảnh đại diện nhóm!', { id: toastId })
            try {
                const senderName = currentUser?.trim() || 'Người dùng'
                const payload = JSON.stringify({
                    text: `${senderName} đã cập nhật ảnh nhóm`,
                    avatarUrl: url,
                    systemAction: 'update_group_avatar',
                })
                dispatch(sendChat(payload))
            } catch {}
        } catch (err) {
            toast.error('Không thể cập nhật ảnh nhóm: ' + (err instanceof Error ? err.message : 'Có lỗi xảy ra'), { id: toastId })
        } finally {
            setIsUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }
    const handleRemoveAvatar = () => {
        dispatch(removeGroupAvatar(groupName))
        toast.success('Đã xóa ảnh đại diện nhóm')
        try {
            const senderName = currentUser?.trim() || 'Người dùng'
            const payload = JSON.stringify({
                text: `${senderName} đã xóa ảnh nhóm`,
                avatarUrl: '',
                systemAction: 'update_group_avatar',
            })
            dispatch(sendChat(payload))
        } catch {}
    }
    const groupInitial = groupName.trim().charAt(0).toUpperCase() || 'P'
    if (showBackgroundPicker) return <BackgroundPickerModal isOpen wide conversationKey={historyKey} currentBackground={currentBackground} onClose={() => setShowBackgroundPicker(false)} />
    if (storageTab) return <StorageView messages={messages} tab={storageTab} wide onTabChange={setStorageTab} onBack={() => setStorageTab(null)} />
    return (
        <aside className="[width:21.5rem] h-screen max-h-screen overflow-hidden [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none shrink-0 [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Thông tin nhóm hội thoại">            <div className="flex items-center justify-between [padding:1rem_1.125rem_0.875rem_1.125rem] [border-bottom:1px_solid_var(--border,_var(--palette-f1f5f9))] shrink-0">
                <div className="flex items-center gap-2 [font-size:0.9375rem] font-bold text-slate-900 dark:text-slate-100">
                    <i className="fa-solid fa-circle-info text-blue-600 dark:text-blue-400 text-base" aria-hidden="true" />
                    <span>Thông tin hội thoại</span>
                </div>
                <button type="button" onClick={onClose} className="bg-transparent border-0 text-slate-400 cursor-pointer text-base p-1 [border-radius:0.375rem] flex items-center justify-center [transition:color_0.15s,_background-color_0.15s] hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" title="Đóng" aria-label="Đóng thông tin hội thoại">
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-slate-400">
                {isNotInRoom ? (
                        <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 gap-3">
                            <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center text-xl mb-1">
                                <i className="fa-solid fa-lock" aria-hidden="true" />
                        </div>
                            <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">Chưa tham gia nhóm</span>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[14rem]">
                                Bạn cần tham gia nhóm để xem danh sách thành viên và tệp phương tiện.
                            </p>
                    </div> ) : (
                    <>
                    <div className="flex flex-col items-center [padding:1.25rem_1rem_1rem_1rem]">
                        <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden"/>
                        <div className="relative mb-3 group/avatar">
                            <div className="[width:4.75rem] [height:4.75rem] rounded-full overflow-hidden flex items-center justify-center [box-shadow:0_1px_3px_rgba(0,_0,_0,_0.05)] relative cursor-pointer" onClick={() => {
                                    if (currentAvatar) {
                                        setAvatarLightboxOpen(true)
                                    } else {
                                        fileInputRef.current?.click()
                                    }
                                }} title={currentAvatar ? 'Xem ảnh đại diện nhóm' : 'Thay đổi ảnh nhóm'}>
                                {currentAvatar ? (
                                    <img src={currentAvatar} alt={groupName} className="w-full h-full object-cover [transition:transform_0.2s] group-hover/avatar:scale-105"/>) : (
                                    <div className="w-full h-full bg-blue-100 dark:bg-blue-900/40 [color:var(--palette-1e40af)] font-bold text-2xl flex items-center justify-center">
                                <span>{groupInitial}</span>
                            </div>
                                )}
                                {isUploading && (<div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white rounded-full"><i className="fa-solid fa-spinner fa-spin text-xl" /></div>)}
                            </div>
                            <button type="button" onClick={(e) => {
                                    e.stopPropagation()
                                    if (currentAvatar) setAvatarMenu((v) => !v)
                                    else fileInputRef.current?.click()
                                }} disabled={isUploading} className="absolute [bottom:0] [right:0] [width:1.625rem] [height:1.625rem] rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 [border:2px_solid_var(--palette-ffffff)] dark:[border-color:var(--color-slate-900)] flex items-center justify-center [font-size:0.6875rem] cursor-pointer [box-shadow:0_1px_2px_rgba(0,_0,_0,_0.1)] [transition:all_0.15s] hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50" title="Thay đổi ảnh nhóm" aria-label="Thay đổi ảnh nhóm">
                                {isUploading ? (<i className="fa-solid fa-spinner fa-spin text-[10px]" aria-hidden="true" />) : (
                                <i className="fa-solid fa-camera" aria-hidden="true" />
                                )}
                            </button>
                            {avatarMenu && <>
                                <div className="fixed inset-0 z-30" onClick={() => setAvatarMenu(false)} />
                                <div className="absolute left-1/2 top-full mt-2 -translate-x-1/2 z-40 w-36 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg" role="menu" onClick={() => setAvatarMenu(false)}>
                                    <button type="button" role="menuitem" onClick={() => fileInputRef.current?.click()} className="w-full flex items-center gap-2.5 px-3 py-2 border-0 bg-transparent text-sm text-slate-700 dark:text-slate-200 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"><i className="fa-solid fa-camera w-4 text-center text-slate-500" aria-hidden="true" />Đổi ảnh</button>
                                    <button type="button" role="menuitem" onClick={handleRemoveAvatar} className="w-full flex items-center gap-2.5 px-3 py-2 border-0 bg-transparent text-sm text-red-600 dark:text-red-400 text-left cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30"><i className="fa-regular fa-trash-can w-4 text-center" aria-hidden="true" />Gỡ ảnh</button>
                                </div>
                            </>}
                            </div>
                        <div className="flex items-center [gap:0.45rem] mb-5">
                            <span className="[font-size:1.05rem] font-bold text-slate-900 dark:text-slate-100">{groupName}</span>
                            <button type="button" onClick={() => openComingSoon('Đổi tên nhóm')} className="bg-transparent text-slate-500 dark:text-slate-400 border-0 w-6 h-6 rounded-full flex items-center justify-center [font-size:0.8125rem] cursor-pointer [transition:all_0.15s] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100" title="Đổi tên nhóm" aria-label="Đổi tên nhóm">
                                <i className="fa-solid fa-pen" aria-hidden="true" />
                            </button>
                            </div>
                        <div className="flex items-center justify-around w-full [max-width:20rem] mb-2">
                            <button type="button" onClick={() => dispatch(toggleMute(pinKey))} className="group-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                                <div className={`[width:2.375rem] [height:2.375rem] rounded-full bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 [border:1px_solid_var(--palette-f1f5f9)] dark:[border-color:var(--color-slate-800)] flex items-center justify-center text-sm [transition:all_0.15s] [.group-action-item:hover_&]:bg-slate-100 dark:[.group-action-item:hover_&]:bg-slate-800 [.group-action-item:hover_&]:text-slate-900 dark:[.group-action-item:hover_&]:text-slate-100 [.group-action-item:hover_&]:border-slate-200 dark:[.group-action-item:hover_&]:border-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:border-blue-200 dark:[&.active]:border-blue-900/50 ${isMuted ? 'active' : ''}`}>
                                    <i className={`fa-${isMuted ? 'solid fa-bell-slash' : 'regular fa-bell'}`} aria-hidden="true" />
                                    </div>
                                <span className="[font-size:0.6875rem] text-slate-600 dark:text-slate-300 font-medium">
                                        {isMuted ? 'Bật chuông' : 'Tắt chuông'}
                                   </span>
                            </button>
                            <button type="button" onClick={() => dispatch(togglePin(pinKey))} className="group-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                                <div className={`[width:2.375rem] [height:2.375rem] rounded-full bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 [border:1px_solid_var(--palette-f1f5f9)] dark:[border-color:var(--color-slate-800)] flex items-center justify-center text-sm [transition:all_0.15s] [.group-action-item:hover_&]:bg-slate-100 dark:[.group-action-item:hover_&]:bg-slate-800 [.group-action-item:hover_&]:text-slate-900 dark:[.group-action-item:hover_&]:text-slate-100 [.group-action-item:hover_&]:border-slate-200 dark:[.group-action-item:hover_&]:border-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:border-blue-200 dark:[&.active]:border-blue-900/50 ${isPinned ? 'active' : ''}`}>
                                    <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                                </div>
                                <span className="[font-size:0.6875rem] text-slate-600 dark:text-slate-300 font-medium">
                                        {isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}
                                    </span>
                            </button>
                            <button type="button" onClick={() => setShowInvite(true)} className="group-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                                <div className="[width:2.375rem] [height:2.375rem] rounded-full bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 [border:1px_solid_var(--palette-f1f5f9)] dark:[border-color:var(--color-slate-800)] flex items-center justify-center text-sm [transition:all_0.15s] [.group-action-item:hover_&]:bg-slate-100 dark:[.group-action-item:hover_&]:bg-slate-800 [.group-action-item:hover_&]:text-slate-900 dark:[.group-action-item:hover_&]:text-slate-100 [.group-action-item:hover_&]:border-slate-200 dark:[.group-action-item:hover_&]:border-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:border-blue-200 dark:[&.active]:border-blue-900/50">
                                    <i className="fa-solid fa-user-plus" aria-hidden="true" />
                                </div>
                                <span className="[font-size:0.6875rem] text-slate-600 dark:text-slate-300 font-medium">Mời thêm</span>
                            </button>
                        </div>
                    </div>
                        <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2">
                            <button type="button" className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left [padding:0.125rem_0]" onClick={() => setIsMembersOpen(!isMembersOpen)}>
                                <div className="flex items-center gap-2 [font-size:0.8125rem] font-bold text-slate-900 dark:text-slate-100">
                                    <i className="fa-solid fa-user-group text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                                    <span>Thành viên nhóm ({displayMemberCount})</span>
                                </div>
                                <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isMembersOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                            </button>
                            {isMembersOpen && (
                                <div className="flex flex-col gap-1 mt-1">
                                    {displayMembers.length === 0 ? (
                                        <div className="text-center py-4 px-3 text-xs text-slate-400 flex flex-col items-center gap-1.5">
                                            <i className="fa-solid fa-user-lock text-slate-300 dark:text-slate-600 text-base" />
                                            <span>Bạn chưa tham gia nhóm này</span>
                                        </div>
                                    ) : (
                                        displayMembers.map((member) => {
                                            const palette = getAvatarPalette(member.name)
                                            const initial = getInitial(member.name)
                                            const isOnline = member.isYou ? true : Boolean(userOnlineMap[member.name.trim()])
                                            return (
                                                <div key={member.id} className="flex items-center gap-2.5 [padding:0.375rem_0.375rem] [border-radius:0.5rem] [transition:background-color_0.15s] hover:bg-slate-50 dark:hover:bg-slate-950">
                                                    <div className="relative shrink-0">
                                                        <div
                                                            className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center font-bold text-xs"
                                                            style={{
                                                                backgroundColor: `var(--palette-${palette.bg})`,
                                                                color: `var(--palette-${palette.color})`,
                                                            }}
                                                        >
                                                            {initial}
                                                        </div>
                                                        <span
                                                            className="absolute [bottom:0] [right:0] w-3 h-3 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm"
                                                            title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                        >
                                                            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col flex-1 min-w-0">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <span className="[font-size:0.8125rem] font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">{member.name}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 [font-size:0.6875rem]">
                                                            <span className={`text-slate-500 dark:text-slate-400 [&.admin]:text-blue-600 dark:[&.admin]:text-blue-400 [&.admin]:font-semibold ${member.role === 'Trưởng nhóm' ? 'admin' : ''
                                                            }`}>
                                                                {member.role}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        {member.isYou && (
                                                            <span className="[font-size:0.625rem] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 [padding:0.125rem_0.45rem] [border-radius:0.25rem]">Bạn</span>
                                                        )}
                                                        <div className="relative">
                                                            <button type="button" onClick={() => toggleMemberMenu(member.id)} className="bg-transparent border-0 text-slate-400 cursor-pointer [padding:0.25rem_0.375rem] [border-radius:0.25rem] flex items-center justify-center [transition:color_0.15s,_background-color_0.15s] hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700" title="Tùy chọn" aria-label={`Tùy chọn cho ${member.name}`}>
                                                                <i className="fa-solid fa-ellipsis" aria-hidden="true" />
                                                            </button>
                                                            {activeMenuMemberId === member.id && (
                                                                <div className="group-member-dropdown absolute [right:0] [top:100%] bg-white dark:bg-slate-900 [border:1px_solid_var(--palette-e2e8f0)] dark:[border-color:var(--color-slate-800)] [box-shadow:0_4px_12px_rgba(0,_0,_0,_0.08)] [border-radius:0.5rem] p-1 [z-index:50] w-40 flex flex-col">
                                                                    {!member.isYou && (
                                                                    <button type="button" onClick={() => handleMessagePrivately(member.name)} className="[.group-member-dropdown_&]:flex [.group-member-dropdown_&]:items-center [.group-member-dropdown_&]:gap-2 [.group-member-dropdown_&]:[padding:0.45rem_0.625rem] [.group-member-dropdown_&]:text-xs [.group-member-dropdown_&]:text-slate-700 dark:[.group-member-dropdown_&]:text-slate-200 [.group-member-dropdown_&]:bg-transparent [.group-member-dropdown_&]:border-0 [.group-member-dropdown_&]:[border-radius:0.375rem] [.group-member-dropdown_&]:cursor-pointer [.group-member-dropdown_&]:text-left [.group-member-dropdown_&]:[transition:background-color_0.15s] [.group-member-dropdown_&]:hover:bg-slate-100 dark:[.group-member-dropdown_&]:hover:bg-slate-800 [.group-member-dropdown_&]:hover:text-slate-900 dark:[.group-member-dropdown_&]:hover:text-slate-100 [.group-member-dropdown_&.danger]:text-red-600 dark:[.group-member-dropdown_&.danger]:text-red-400 [.group-member-dropdown_&.danger]:hover:bg-red-50 dark:[.group-member-dropdown_&.danger]:hover:bg-red-950/30">
                                                                        <i className="fa-regular fa-message" /> Nhắn tin riêng
                                                                    </button>
                                                                    )}
                                                                    <button type="button" onClick={() => handleViewProfile(member)} className="[.group-member-dropdown_&]:flex [.group-member-dropdown_&]:items-center [.group-member-dropdown_&]:gap-2 [.group-member-dropdown_&]:[padding:0.45rem_0.625rem] [.group-member-dropdown_&]:text-xs [.group-member-dropdown_&]:text-slate-700 dark:[.group-member-dropdown_&]:text-slate-200 [.group-member-dropdown_&]:bg-transparent [.group-member-dropdown_&]:border-0 [.group-member-dropdown_&]:[border-radius:0.375rem] [.group-member-dropdown_&]:cursor-pointer [.group-member-dropdown_&]:text-left [.group-member-dropdown_&]:[transition:background-color_0.15s] [.group-member-dropdown_&]:hover:bg-slate-100 dark:[.group-member-dropdown_&]:hover:bg-slate-800 [.group-member-dropdown_&]:hover:text-slate-900 dark:[.group-member-dropdown_&]:hover:text-slate-100 [.group-member-dropdown_&.danger]:text-red-600 dark:[.group-member-dropdown_&.danger]:text-red-400 [.group-member-dropdown_&.danger]:hover:bg-red-50 dark:[.group-member-dropdown_&.danger]:hover:bg-red-950/30">
                                                                        <i className="fa-regular fa-user" /> Xem trang cá nhân
                                                                    </button>
                                                                    {member.role !== 'Trưởng nhóm' && (
                                                                        <button type="button" onClick={() => { setActiveMenuMemberId(null); openComingSoon('Xóa khỏi nhóm') }} className="[.group-member-dropdown_&]:flex [.group-member-dropdown_&]:items-center [.group-member-dropdown_&]:gap-2 [.group-member-dropdown_&]:[padding:0.45rem_0.625rem] [.group-member-dropdown_&]:text-xs [.group-member-dropdown_&]:text-slate-700 dark:[.group-member-dropdown_&]:text-slate-200 [.group-member-dropdown_&]:bg-transparent [.group-member-dropdown_&]:border-0 [.group-member-dropdown_&]:[border-radius:0.375rem] [.group-member-dropdown_&]:cursor-pointer [.group-member-dropdown_&]:text-left [.group-member-dropdown_&]:[transition:background-color_0.15s] [.group-member-dropdown_&]:hover:bg-slate-100 dark:[.group-member-dropdown_&]:hover:bg-slate-800 [.group-member-dropdown_&]:hover:text-slate-900 dark:[.group-member-dropdown_&]:hover:text-slate-100 [.group-member-dropdown_&.danger]:text-red-600 dark:[.group-member-dropdown_&.danger]:text-red-400 [.group-member-dropdown_&.danger]:hover:bg-red-50 dark:[.group-member-dropdown_&.danger]:hover:bg-red-950/30 danger">
                                                                            <i className="fa-solid fa-user-xmark" /> Xóa khỏi nhóm
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        }))}
                                </div>
                            )}
                        </div>
                        <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-3">
                            <button type="button" onClick={() => setIsMediaOpen(!isMediaOpen)} className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left">
                                <div className="flex items-center gap-2 [font-size:0.8125rem] font-bold text-slate-900 dark:text-slate-100">
                                    <i className="fa-regular fa-images text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                                    <span>Ảnh &amp; Video ({mediaList.length})</span>
                                </div>
                                <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isMediaOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                            </button>
                            {isMediaOpen && (
                                mediaList.length === 0 ? (
                                    <div className="text-center py-3 text-xs text-slate-400">
                                        Chưa có ảnh hoặc video nào
                                    </div>) : (
                                    <>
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
                                                <div onClick={() => setStorageTab('media')} className="w-full [aspect-ratio:1_/_1] [border-radius:0.5rem] bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-semibold flex items-center justify-center cursor-pointer [transition:background-color_0.15s] hover:bg-blue-100 dark:hover:bg-blue-900/40 font-bold select-none" title="Xem thêm">
                                                    <span>+{mediaList.length - 5}</span>
                                                </div>
                                            )}
                                            </div>
                                        {mediaList.length > 6 && (
                                            <button type="button" onClick={() => setStorageTab('media')} className="w-full text-center text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer bg-transparent border-0 mt-1 hover:text-blue-700 dark:hover:text-blue-300">
                                                {'Xem tất cả >'}
                                            </button>
                                        )}
                                    </>))}
                        </div>
                        <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2.5">
                            <button type="button" onClick={() => setIsFilesOpen(!isFilesOpen)} className="flex items-center justify-between w-full bg-transparent border-0 [padding:0] cursor-pointer text-left">
                                <div className="flex items-center gap-2 [font-size:0.8125rem] font-bold text-slate-900 dark:text-slate-100">
                                    <i className="fa-regular fa-folder text-slate-500 dark:text-slate-400 text-sm" aria-hidden="true" />
                                    <span>Tài liệu đã chia sẻ ({fileList.length})</span>
                                </div>
                                <i className={`fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] ${isFilesOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                            </button>
                            {isFilesOpen && (
                                fileList.length === 0 ? (
                                    <div className="text-center py-3 text-xs text-slate-400">
                                        Chưa có tài liệu nào được chia sẻ
                                    </div>
                                ) : (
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
                                        {fileList.length > 3 && (
                                            <button type="button" onClick={() => setStorageTab('files')} className="w-full text-center text-xs text-blue-600 dark:text-blue-400 font-medium cursor-pointer bg-transparent border-0 mt-1 hover:text-blue-700 dark:hover:text-blue-300">
                                                {'Xem tất cả >'}
                                            </button>
                                        )}
                                    </div>
                                )
                            )}
                        </div>
                        <SharedLinks messages={messages} onShowAll={() => setStorageTab('links')} />
                        <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col [gap:0.45rem]">
                            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Link tham gia nhóm</label>
                            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 [border:1px_solid_var(--palette-e2e8f0)] dark:[border-color:var(--color-slate-800)] [border-radius:0.5rem] [padding:0.4rem_0.625rem]">
                                <i className="fa-solid fa-link text-slate-500 dark:text-slate-400 [font-size:0.8125rem] shrink-0" aria-hidden="true" />
                                <span className="flex-1 text-xs text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">{inviteLink}</span>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button type="button" onClick={handleCopyLink} className="bg-transparent border-0 text-slate-500 dark:text-slate-400 cursor-pointer p-1 [border-radius:0.25rem] [font-size:0.8125rem] flex items-center justify-center [transition:color_0.15s,_background-color_0.15s] hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700" title={copied ? 'Đã sao chép' : 'Sao chép liên kết'} aria-label="Sao chép liên kết">
                                        <i className={copied ? 'fa-solid fa-check text-green-500' : 'fa-regular fa-copy'} aria-hidden="true" />
                                    </button>
                                    <button type="button" onClick={() => setShowQr(true)} className="bg-transparent border-0 text-slate-500 dark:text-slate-400 cursor-pointer p-1 [border-radius:0.25rem] [font-size:0.8125rem] flex items-center justify-center [transition:color_0.15s,_background-color_0.15s] hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700" title="Mã QR" aria-label="Mã QR">
                                        <i className="fa-solid fa-qrcode" aria-hidden="true" />
                                    </button>
                                    <button type="button" onClick={() => setShowInvite(true)} className="bg-transparent border-0 text-slate-500 dark:text-slate-400 cursor-pointer p-1 [border-radius:0.25rem] [font-size:0.8125rem] flex items-center justify-center [transition:color_0.15s,_background-color_0.15s] hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700" title="Mời bạn bè vào nhóm" aria-label="Mời bạn bè vào nhóm">
                                        <i className="fa-solid fa-share-nodes" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="p-4 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2">
                            <div className="[font-size:0.8125rem] font-bold text-slate-900 dark:text-slate-100 [margin-bottom:0.15rem]">Cài đặt cuộc trò chuyện</div>
                            <button type="button" onClick={() => setShowStatsModal(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.35rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                                <span className="text-sm w-5 flex justify-center">
                                    <i className="fa-solid fa-chart-simple" aria-hidden="true" />
                                </span>
                                <span>Thống kê</span>
                            </button>
                            <button type="button" onClick={() => setShowBackgroundPicker(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.35rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                                <span className="text-sm w-5 flex justify-center">
                                    <i className="fa-regular fa-image" aria-hidden="true" />
                                </span>
                                <span>Đổi hình nền</span>
                            </button>
                            <button type="button" onClick={handleToggleSecret} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.35rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100">
                                <span className="text-sm w-5 flex justify-center">
                                    <i className={`fa-regular ${isSecret ? 'fa-eye' : 'fa-eye-slash'}`} aria-hidden="true" />
                                </span>
                                <span>{isSecret ? 'Bỏ ẩn trò chuyện' : 'Ẩn trò chuyện'}</span>
                            </button>
                            <button type="button" onClick={() => setShowDeleteConversation(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.35rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100 [&.danger]:text-red-600 dark:[&.danger]:text-red-400 [&.danger]:font-medium [&.danger]:hover:text-red-700 dark:[&.danger]:hover:text-red-400">
                                <span className="text-sm w-5 flex justify-center">
                                    <i className="fa-regular fa-trash-can" aria-hidden="true" />
                                </span>
                                <span>Xóa trò chuyện</span>
                            </button>
                            <button type="button" onClick={() => setShowLeave(true)} className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 dark:text-slate-200 [padding:0.35rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 dark:hover:text-slate-100 [&.danger]:text-red-600 dark:[&.danger]:text-red-400 [&.danger]:font-medium [&.danger]:hover:text-red-700 dark:[&.danger]:hover:text-red-400 danger">
                                <span className="text-sm w-5 flex justify-center">
                                    <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                                </span>
                                <span>Rời nhóm</span>
                            </button>
                        </div>
                    </>
                )}
            </div>
            <ImageModal
                isOpen={lightboxOpen}
                images={mediaList}
                initialIndex={lightboxIndex}
                onClose={() => setLightboxOpen(false)}
            />
            <GroupStatsModal isOpen={showStatsModal} groupName={groupName} messages={messages} onClose={() => setShowStatsModal(false)} />
            <SecretPinModal isOpen={Boolean(showSecretPinModal)} mode={showSecretPinModal ?? 'setup'} targetName={groupName} onVerified={() => {
                    const mode = showSecretPinModal
                    setShowSecretPinModal(null)
                    if (mode === 'verify') {
                        dispatch(unhideSecretChat(historyKey))
                        toast.success('Đã bỏ ẩn cuộc trò chuyện')
                        return
                    }
                    dispatch(hideSecretChat(historyKey))
                    dispatch(setCurrentChatTarget(null))
                    toast.success('Đã ẩn cuộc trò chuyện')
                }} onClose={() => setShowSecretPinModal(null)}/>
            {currentAvatar && (
                <ImageModal
                    isOpen={avatarLightboxOpen}
                    images={[currentAvatar]}
                    initialIndex={0}
                    onClose={() => setAvatarLightboxOpen(false)}
                />
            )}
            <DeleteConversationModal isOpen={showDeleteConversation} onClose={() => setShowDeleteConversation(false)} onConfirm={handleDeleteConversation} />
            <GroupQrModal isOpen={showQr} groupName={groupName} link={inviteLink} onClose={() => setShowQr(false)} />
            <InviteMemberModal isOpen={showInvite} groupName={groupName} memberNames={memberNames} onClose={() => setShowInvite(false)} />
            <LeaveRoomModal isOpen={showLeave} roomName={groupName} loading={loading} onClose={() => setShowLeave(false)} onConfirm={handleLeaveRoom} />
            <MemberProfileModal member={profileMember} isOnline={profileMember ? profileMember.isYou || Boolean(userOnlineMap[profileMember.name.trim()]) : false} palette={getAvatarPalette(profileMember?.name ?? '')} onClose={() => setProfileMember(null)} onMessage={(name) => { setProfileMember(null); handleMessagePrivately(name) }} />
            <OwnerCannotLeaveModal isOpen={showOwner} roomName={groupName} onClose={() => setShowOwner(false)} />
        </aside>
    )
}