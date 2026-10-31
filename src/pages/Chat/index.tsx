import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar, { mockConversations, type Conversation } from '@/components/chat/ChatSidebar'
import ChatArea from '@/components/chat/ChatArea'
import ConversationInfo from '@/components/chat/ConversationInfo'

export default function Chat() {
    const [isInfoOpen, setIsInfoOpen] = useState(true)
    const [currentConv, setCurrentConv] = useState<Conversation>(() => mockConversations.find((c) => c.id === '3') || mockConversations[0])
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar selectedId={currentConv.id} onSelectConversation={setCurrentConv}/>
            <ChatArea conversationName={currentConv.name} isGroup={currentConv.isGroup} isSidebarOpen={isInfoOpen} onToggleSidebar={() => setIsInfoOpen((prev) => !prev)}/>
            {isInfoOpen && (
                <ConversationInfo name={currentConv.name} isGroup={currentConv.isGroup} onClose={() => setIsInfoOpen(false)}/>
            )}
        </div>
    )
}
