import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'
import ConversationInfo from '@/components/chat/ConversationInfo'

export default function Chat() {
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <ChatSidebar />
            <div className="flex-1 flex items-center justify-center">
                <p className="text-sm">Khu vực đoạn chat</p>
            </div>
            <ConversationInfo />
        </div>
    )
}