import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ChatArea from '@/components/chat/ChatArea'
import ConversationInfo from '@/components/chat/ConversationInfo'

export default function Chat() {
    const [isInfoOpen, setIsInfoOpen] = useState(true)
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar />
            <ChatArea isSidebarOpen={isInfoOpen} onToggleSidebar={() => setIsInfoOpen((prev) => !prev)}/>
            {isInfoOpen && <ConversationInfo onClose={() => setIsInfoOpen(false)} />}
        </div>
    )
}
