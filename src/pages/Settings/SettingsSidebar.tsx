export default function SettingsSidebar({ setActiveTab }: {activeTab: string; setActiveTab: (tab: string) => void }) {
    return (
        <div className="w-48 border-r p-4 flex flex-col space-y-2">
            <button onClick={() => setActiveTab('profile')}>Hồ sơ cá nhân</button>
            <button onClick={() => setActiveTab('appearance')}>Giao diện</button>
            <button onClick={() => setActiveTab('privacy')}>Quyền riêng tư</button>
            <button onClick={() => setActiveTab('contact')}>Liên hệ & trợ giúp</button>
        </div>)}