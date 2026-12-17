import { useEffect, useRef } from 'react'
import { RouterProvider } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import { router } from './routes'
import ws from '@/services/websocket/WebSocketInstance'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { connectionLost, reconnectSocket, retryReconnectNow, startConnectionWatchdog } from '@/store/slices/socketSlice'
import { getConversationPinKey, isQuietTime, normalizeBlockedName, setPendingSecretTarget } from '@/store/slices/uiSlice'
import { sessionExpired } from '@/store/slices/userSlice'
import { IN_OTHER_TAB_MESSAGE, SESSION_KEY, TAKEOVER_KEY, isOtherTabSession, loadSession } from '@/utils/session'
import { playNotificationSound } from '@/utils/notificationSound'
import { createRoomId, startCall } from '@/store/slices/callSlice'
import { createCallPayload } from '@/utils/messageUtil'
import {
    getIncomingMessageNotice,
    getRoomChatMes,
    initChatWebSocketListener,
    joinRoom,
    releasePendingMessageFiles,
    restorePendingMessages,
    selectTotalUnread,
    sendChat,
    setCurrentChatTarget,
    startOutboxSync,
    type IncomingMessageNotice,
} from '@/store/slices/chatSlice'
import ReconnectBanner from '@/components/common/ReconnectBanner'
import CallModal from '@/components/chat/CallModal'
import SecretPinModal from '@/components/chat/SecretPinModal'
import ShortcutHelpModal from '@/components/common/ShortcutHelpModal'

const APP_TITLE = 'YumeChat'
const INCOMING_MESSAGE_TOAST_ID = 'incoming-message-toast'

const showIncomingMessageToast = (notice: IncomingMessageNotice, onOpenConversation: () => void) => {
    toast.custom((t) => (
        <div
            onClick={() => {
                toast.dismiss(t.id)
                onOpenConversation()
            }}
            className={`pointer-events-auto flex w-[380px] max-w-[calc(100vw-2rem)] cursor-pointer items-start gap-3.5 rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-4 text-slate-900 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.18),0_4px_12px_-2px_rgba(37,99,235,0.14)] transition-all duration-200 hover:bg-slate-50 dark:border-slate-700 dark:border-l-blue-500 dark:bg-[#1e1e22] dark:text-slate-100 dark:hover:bg-[#27272c] ${t.visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-95 opacity-0'
                }`}
            role="status"
            aria-live="polite"
        >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                    {notice.isMention ? 'Nhắc đến bạn' : notice.isReaction ? 'Cảm xúc mới' : 'Tin nhắn mới'}
                </span>
                <span className="truncate text-base font-bold text-slate-900 dark:text-white">
                    {notice.title}
                </span>
                <span className="line-clamp-2 break-words text-sm leading-snug text-slate-600 dark:text-slate-300">
                    {notice.preview}
                </span>
            </div>
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation()
                    toast.dismiss(t.id)
                }}
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                title="Đóng thông báo"
                aria-label="Đóng thông báo"
            >
                <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
            </button>
        </div>
    ), {
        id: INCOMING_MESSAGE_TOAST_ID,
        position: 'bottom-right',
        duration: 5000,
    })
}

export default function App() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((s) => s.user.currentUser)
    const pendingSecretOpen = useAppSelector((s) => s.ui.pendingSecretOpen)
    const totalUnread = useAppSelector(selectTotalUnread)
    const blockedUsers = useAppSelector((s) => s.ui.blocked)
    const blockedUsersRef = useRef(blockedUsers)
    useEffect(() => {
        blockedUsersRef.current = blockedUsers
    }, [blockedUsers])
    const secretChats = useAppSelector((s) => s.ui.secretChats)
    const secretChatsRef = useRef(secretChats)
    useEffect(() => {
        secretChatsRef.current = secretChats
    }, [secretChats])
    const soundOn = useAppSelector((s) => s.ui.soundOn)
    const notificationSound = useAppSelector((s) => s.ui.sound)
    const soundSettingsRef = useRef({ soundOn, notificationSound })
    useEffect(() => {
        soundSettingsRef.current = { soundOn, notificationSound }
    }, [soundOn, notificationSound])
    const dnd = useAppSelector((s) => s.ui.dnd)
    const dndRef = useRef(dnd)
    useEffect(() => {
        dndRef.current = dnd
    }, [dnd])

    useEffect(() => {
        document.title = totalUnread > 0 ? `(${totalUnread}) ${APP_TITLE}` : APP_TITLE
    }, [totalUnread])

    useEffect(() => {
        const handleOffline = () => {
            dispatch(connectionLost())
            ws.dropConnection()
        }
        const handleOnline = () => {
            ws.abortConnecting()
            retryReconnectNow()
            void dispatch(reconnectSocket())
        }
        ws.onClose = () => {
            void dispatch(reconnectSocket())
        }
        window.addEventListener('offline', handleOffline)
        window.addEventListener('online', handleOnline)
        return () => {
            ws.onClose = null
            window.removeEventListener('offline', handleOffline)
            window.removeEventListener('online', handleOnline)
        }
    }, [dispatch])

    useEffect(() => {
        const handleStorage = (e: StorageEvent) => {
            if (e.key === TAKEOVER_KEY) {
                if (!currentUser) return
                ws.disconnect()
                dispatch(sessionExpired(IN_OTHER_TAB_MESSAGE))
                toast.error(IN_OTHER_TAB_MESSAGE, { id: 'session-changed' })
                return
            }
            if (e.key !== SESSION_KEY && e.key !== null) return
            let user = ''
            try { user = e.newValue ? String(JSON.parse(e.newValue).user ?? '') : '' } catch {}
            if (!currentUser) return
            const isSameUser = user.toLowerCase() === currentUser.toLowerCase()
            if (isSameUser && !isOtherTabSession(loadSession())) return
            ws.disconnect()
            const message = !user ? 'Bạn đã đăng xuất ở tab khác' : isSameUser ? IN_OTHER_TAB_MESSAGE : 'Tài khoản khác đã đăng nhập trên trình duyệt này, vui lòng đăng nhập lại'
            dispatch(sessionExpired(message))
            toast.error(message, { id: 'session-changed' })
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [currentUser, dispatch])

    useEffect(() => {
        if (!currentUser) {
            releasePendingMessageFiles()
            return
        }
        const stopChatListener = initChatWebSocketListener(dispatch, (message) => {
            if (blockedUsersRef.current.includes(normalizeBlockedName(message.name))) {
                return
            }
            const notice = dispatch(getIncomingMessageNotice(message))
            if (notice) {
                const targetKey = getConversationPinKey(notice.target.name, notice.target.type)
                if (secretChatsRef.current.includes(targetKey) || isQuietTime(dndRef.current)) {
                    return
                }
                if (soundSettingsRef.current.soundOn) {
                    playNotificationSound(soundSettingsRef.current.notificationSound).catch(() => {})
                }
                showIncomingMessageToast(notice, () => {
                    dispatch(setCurrentChatTarget(notice.target))
                    void router.navigate('/chat')
                })
            }
        }, currentUser)
        void dispatch(restorePendingMessages())
        const stopOutboxSync = dispatch(startOutboxSync())
        const stopConnectionWatchdog = dispatch(startConnectionWatchdog())
        return () => {
            stopChatListener()
            stopOutboxSync()
            stopConnectionWatchdog()
        }
    }, [currentUser, dispatch])
    const handleSecretPinClose = () => {
        dispatch(setPendingSecretTarget(null))
        if (window.location.pathname.startsWith('/join/')) {
            void router.navigate('/chat', { replace: true })
        }
    }
    const handleSecretPinVerified = async () => {
        const pending = pendingSecretOpen
        dispatch(setPendingSecretTarget(null))
        if (!pending) return
        if (pending.action === 'callAudio' || pending.action === 'callVideo') {
            if (!currentUser) return
            const isVideo = pending.action === 'callVideo'
            const roomId = createRoomId()
            const target = { name: pending.name, type: pending.type }
            dispatch(setCurrentChatTarget(target))
            dispatch(sendChat({ text: createCallPayload(currentUser, roomId, isVideo), target })).unwrap().catch(() => toast.error('Không thể bắt đầu cuộc gọi'))
            dispatch(startCall({ roomId, isGroup: pending.type === 1, name: pending.name, isCaller: true, caller: currentUser, isVideo }))
            void router.navigate('/chat')
            return
        }
        if (pending.action === 'joinRoom') {
            try {
                const result = await dispatch(joinRoom(pending.name)).unwrap()
                dispatch(setCurrentChatTarget({ name: result.name || pending.name, type: 1 }))
                void router.navigate('/chat', { replace: true })
            } catch (joinError) {
                try {
                    const room = await dispatch(getRoomChatMes({ name: pending.name, page: 1 })).unwrap()
                    dispatch(setCurrentChatTarget({ name: room.name || pending.name, type: 1 }))
                    void router.navigate('/chat', { replace: true })
                } catch {
                    const message = typeof joinError === 'string' ? joinError : ''
                    toast.error(message.toLowerCase().includes('not found') ? `Nhóm "${pending.name}" không tồn tại` : message || 'Không thể tham gia nhóm')
                }
            }
            return
        }
        dispatch(setCurrentChatTarget({ name: pending.name, type: pending.type }))
        if (pending.navigateToChat !== false) {
            void router.navigate('/chat')
        }
    }

    return (<> <RouterProvider router={router} />
        <ReconnectBanner />
        <CallModal />
        <SecretPinModal isOpen={Boolean(pendingSecretOpen)} mode="verify" conversationKey={pendingSecretOpen ? getConversationPinKey(pendingSecretOpen.name, pendingSecretOpen.type) : ''} targetName={pendingSecretOpen?.displayName ?? pendingSecretOpen?.name} onVerified={() => { void handleSecretPinVerified() }} onClose={handleSecretPinClose}/>
        {currentUser && <ShortcutHelpModal />}
        <Toaster position="top-right" reverseOrder={false} /></>)
}
