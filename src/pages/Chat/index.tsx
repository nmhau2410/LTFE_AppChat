import { useCallback, useEffect, useRef, useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ChatArea, { type HistoryLoader } from '@/components/chat/ChatArea'
import type { StorageTab } from '@/components/chat/StorageView'
import ConversationInfo from '@/components/chat/ConversationInfo'
import Tour from '@/components/chat/Tour'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { refreshConversationList } from '@/store/slices/chatSlice'
import { getConversationPinKey, isClearedFromHistory } from '@/store/slices/uiSlice'

export default function Chat() {
    const dispatch = useAppDispatch()
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const messages = useAppSelector((state) => state.chat.messages)
    const messagesStatus = useAppSelector((state) => state.chat.messagesStatus)
    const hasMoreMessages = useAppSelector((state) => state.chat.hasMoreMessages)
    const conversationKey = currentChatTarget ? getConversationPinKey(currentChatTarget.name, currentChatTarget.type) : ''
    const historyClearedAt = useAppSelector((state) => state.ui.historyClearedAt[conversationKey])
    const [isInfoOpen, setIsInfoOpen] = useState(true)
    const [storage, setStorage] = useState<{ conversationKey: string; tab: StorageTab } | null>(null)
    const storageTab = storage?.conversationKey === conversationKey && isInfoOpen ? storage.tab : null
    const [membersKey, setMembersKey] = useState('')
    const showMembers = membersKey === conversationKey && isInfoOpen
    const [statsKey, setStatsKey] = useState('')
    const isStatsOpen = statsKey === conversationKey && isInfoOpen
    const isHistoryComplete = messagesStatus === 'succeeded' && (!hasMoreMessages || messages.some((m) => isClearedFromHistory(historyClearedAt, m.createAt)))
    const historyLoaderRef = useRef<HistoryLoader | null>(null)
    const registerHistoryLoader = useCallback((loader: HistoryLoader | null) => {
        historyLoaderRef.current = loader
        if (loader) return
        setStorage(null)
        setMembersKey('')
        setStatsKey('')
    }, [])
    const loadAllHistory = useCallback(() => { void historyLoaderRef.current?.({ background: true }) }, [])
    const changeStorageTab = (tab: StorageTab | null) => setStorage(tab ? { conversationKey, tab } : null)
    const toggleInfo = () => {
        setIsInfoOpen((prev) => !prev)
        setStorage(null)
        setMembersKey('')
        setStatsKey('')
    }
    const openMembers = () => {
        setIsInfoOpen(true)
        setStorage(null)
        setMembersKey(conversationKey)
    }
    useEffect(() => {
        dispatch(refreshConversationList())
    }, [dispatch])
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar />
            {currentChatTarget ? (<>
            <ChatArea conversationName={currentChatTarget.name} isGroup={currentChatTarget.type === 1} isSidebarOpen={isInfoOpen} onToggleSidebar={toggleInfo} onOpenMembers={openMembers} keepHistoryLoading={storageTab !== null || isStatsOpen} onHistoryLoaderReady={registerHistoryLoader}/>
            {isInfoOpen && (
                <ConversationInfo key={conversationKey} name={currentChatTarget.name} isGroup={currentChatTarget.type === 1} storageTab={storageTab} onStorageTabChange={changeStorageTab} showMembers={showMembers} onShowMembersChange={(show) => setMembersKey(show ? conversationKey : '')} isStatsOpen={isStatsOpen} onStatsOpenChange={(open) => setStatsKey(open ? conversationKey : '')} onLoadAllHistory={loadAllHistory} isHistoryComplete={isHistoryComplete} onClose={toggleInfo}/>)}
                </>) : (
                <main className="flex-1 flex flex-col items-center justify-center bg-slate-50 p-6 text-center select-none dark:bg-slate-950">
                    <div className="w-20 h-20 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-3xl mb-5 shadow-xs border border-blue-100 dark:bg-blue-950/40 dark:border-blue-900/50 dark:text-blue-400">
                        <i className="fa-regular fa-comments" aria-hidden="true" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 m-0 dark:text-white">
                        Chào mừng đến với <span className="text-blue-600 dark:text-blue-400">YumeChat</span>
                    </h2>
                    <p className="text-sm text-slate-500 mt-2 max-w-sm leading-relaxed dark:text-slate-400">
                        Chọn một cuộc trò chuyện ở danh sách bên trái để bắt đầu nhắn tin và chia sẻ tệp.
                    </p>
                </main>
            )}
            <Tour />
        </div>
    )
}
