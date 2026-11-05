import MainSidebar from '@/components/layout/MainSidebar'
import ChatSidebar from '@/components/chat/ChatSidebar'

export default function Home() {
    return (
        <div className="flex h-screen bg-background text-foreground">
            <MainSidebar />
            <ChatSidebar />
        </div>
    )
}