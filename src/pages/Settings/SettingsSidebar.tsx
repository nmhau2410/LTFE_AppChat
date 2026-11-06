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
        <aside className="w-60 h-full [border-right:1px_solid_var(--border,_var(--palette-f1f5f9))] [padding:1rem_0.75rem] flex flex-col gap-1.5 shrink-0 select-none [background-color:var(--bg-background,_var(--palette-ffffff))] box-border [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Menu cài đặt">
            {navItems.map((item) => {
                const isActive = activeTab === item.id
                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`settings-sidebar-btn flex items-center gap-3 w-full [padding:0.625rem_0.875rem] [border-radius:0.625rem] border-0 bg-transparent text-sm font-medium text-slate-600 text-left cursor-pointer [transition:all_0.15s_ease-in-out] hover:bg-slate-50 hover:text-slate-900 [&.active]:[background-color:var(--palette-edf2fe)] [&.active]:text-slate-800 [&.active]:font-semibold ${isActive ? 'active' : ''}`}
                    >
                        <i className={`${item.icon} text-base w-5 text-center text-slate-600 [transition:color_0.15s_ease-in-out] [.settings-sidebar-btn:hover_&]:text-slate-900 [.settings-sidebar-btn.active_&]:text-slate-800`} aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                    </button>
                )
            })}
        </aside>
    )
}