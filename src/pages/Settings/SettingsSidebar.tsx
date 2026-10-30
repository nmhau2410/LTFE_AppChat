export default function SettingsSidebar({ setActiveTab }: { setActiveTab: (tab: string) => void }) {
    return (
        <div className="w-48 border-r p-4 flex flex-col space-y-2">
            <button onClick={() => setActiveTab('profile')}>Profile</button>
            <button onClick={() => setActiveTab('appearance')}>Appearance</button>
            <button onClick={() => setActiveTab('privacy')}>Privacy</button>
        </div>)}