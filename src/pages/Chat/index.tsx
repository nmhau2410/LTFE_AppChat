import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ConversationInfo from '@/components/chat/ConversationInfo'

export default function Chat() {
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar />
            <ConversationInfo />
        </div>
    )
}