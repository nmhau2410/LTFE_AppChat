import { useEffect, useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ChatArea from '@/components/chat/ChatArea'
import ConversationInfo from '@/components/chat/ConversationInfo'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getUserList } from '@/store/slices/chatSlice'
import type { ConversationItem } from '@/types/chat'

export default function Chat() {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const [isInfoOpen, setIsInfoOpen] = useState(true)
    const [selectedConv, setSelectedConv] = useState<ConversationItem | null>(null)
    useEffect(() => {
        dispatch(getUserList())
    }, [dispatch])
    const activeConv = selectedConv ?? conversations[0] ?? null
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar selectedName={activeConv?.name} onSelectConversation={setSelectedConv}/>
            <ChatArea conversationName={activeConv?.name ?? ''} isGroup={activeConv ? activeConv.type === 1 : false} isSidebarOpen={isInfoOpen} onToggleSidebar={() => setIsInfoOpen((prev) => !prev)}/>
            {isInfoOpen && (
                <ConversationInfo name={activeConv?.name ?? ''} isGroup={activeConv ? activeConv.type === 1 : false} onClose={() => setIsInfoOpen(false)}/>
            )}
        </div>
    )
}
