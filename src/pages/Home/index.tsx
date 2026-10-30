import MainSidebar from '@/components/layout/MainSidebar'

export default function Home() {
    return (
        <div className="flex h-screen bg-background text-foreground">
            <MainSidebar />
            <div className="flex-1 p-6">
                <h1 className="text-xl font-medium text-slate-700">Trang chủ YumeChat</h1>
            </div>
        </div>
    )
}