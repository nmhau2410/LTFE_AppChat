import './SettingsSidebar.css'

export interface SettingsSidebarProps {
    activeTab: string
    setActiveTab: (tab: string) => void
}

export default function SettingsSidebar({ activeTab, setActiveTab }: SettingsSidebarProps) {
    const navItems = [
        { id: 'profile', label: 'Hồ sơ cá nhân', icon: 'fa-regular fa-user' },
        { id: 'appearance', label: 'Giao diện', icon: 'fa-solid fa-palette' },
        { id: 'privacy', label: 'Quyền riêng tư', icon: 'fa-solid fa-lock' },
        { id: 'contact', label: 'Liên hệ & Trợ giúp', icon: 'fa-regular fa-circle-question' },
    ]

    return (
        <aside className="settings-sidebar" aria-label="Menu cài đặt">
            {navItems.map((item) => {
                const isActive = activeTab === item.id
                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`settings-sidebar-btn ${isActive ? 'active' : ''}`}
                    >
                        <i className={`${item.icon} settings-sidebar-icon`} aria-hidden="true" />
                        <span className="settings-sidebar-label">{item.label}</span>
                    </button>
                )
            })}
        </aside>
    )
}