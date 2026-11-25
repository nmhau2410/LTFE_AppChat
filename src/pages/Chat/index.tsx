import { useEffect, useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ChatArea from '@/components/chat/ChatArea'
import ConversationInfo from '@/components/chat/ConversationInfo'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { refreshConversationList } from '@/store/slices/chatSlice'

export default function Chat() {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const [isInfoOpen, setIsInfoOpen] = useState(true)
    useEffect(() => {
        dispatch(refreshConversationList())
    }, [dispatch])
    const activeConv = currentChatTarget ?? conversations[0] ?? null
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar />
            <ChatArea conversationName={activeConv?.name ?? ''} isGroup={activeConv ? activeConv.type === 1 : false} isSidebarOpen={isInfoOpen} onToggleSidebar={() => setIsInfoOpen((prev) => !prev)}/>
            {isInfoOpen && (
                <ConversationInfo name={activeConv?.name ?? ''} isGroup={activeConv ? activeConv.type === 1 : false} onClose={() => setIsInfoOpen(false)}/>
            )}
        </div>
    )
}
