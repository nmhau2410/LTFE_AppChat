import useLogout from '@/hooks/useLogout'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { clearTourDone } from '@/components/chat/Tour'

export interface SettingsSidebarProps {
    activeTab: string
    setActiveTab: (tab: string) => void
}

export default function SettingsSidebar({ activeTab, setActiveTab }: SettingsSidebarProps) {
    const { logout, isLoggingOut } = useLogout()
    const navigate = useNavigate()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const navItems = [
        { id: 'profile', label: 'Hồ sơ cá nhân', icon: 'fa-regular fa-user' },
        { id: 'appearance', label: 'Giao diện', icon: 'fa-solid fa-palette' },
        { id: 'privacy', label: 'Quyền riêng tư', icon: 'fa-solid fa-lock' },
        { id: 'quickReplies', label: 'Câu trả lời nhanh', icon: 'fa-solid fa-bolt' },
        { id: 'notifications', label: 'Thông báo', icon: 'fa-regular fa-bell' },
        { id: 'effects', label: 'Hiệu ứng tin nhắn', icon: 'fa-solid fa-wand-magic-sparkles' },
        { id: 'stats', label: 'Thống kê của tôi', icon: 'fa-solid fa-chart-simple' },
        { id: 'backup', label: 'Sao lưu & khôi phục', icon: 'fa-solid fa-cloud-arrow-up' },
        { id: 'contact', label: 'Liên hệ & Trợ giúp', icon: 'fa-regular fa-circle-question' },
    ]

    return (
        <aside className="w-60 h-full [border-right:1px_solid_var(--border,_var(--palette-f1f5f9))] [padding:1rem_0.75rem] flex flex-col gap-1.5 shrink-0 select-none [background-color:var(--bg-background,_var(--palette-ffffff))] dark:bg-slate-900 box-border [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Menu cài đặt">
            {navItems.map((item) => {
                const isActive = activeTab === item.id
                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`settings-sidebar-btn flex items-center gap-3 w-full [padding:0.625rem_0.875rem] [border-radius:0.625rem] border-0 bg-transparent text-sm font-medium text-slate-600 dark:text-slate-300 text-left cursor-pointer [transition:all_0.15s_ease-in-out] hover:bg-slate-50 dark:hover:bg-slate-950 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:[background-color:var(--palette-edf2fe)] dark:[&.active]:bg-blue-950/40 [&.active]:text-slate-800 dark:[&.active]:text-slate-100 [&.active]:font-semibold ${isActive ? 'active' : ''}`}
                    >
                        <i className={`${item.icon} text-base w-5 text-center text-slate-600 dark:text-slate-300 [transition:color_0.15s_ease-in-out] [.settings-sidebar-btn:hover_&]:text-slate-900 dark:[.settings-sidebar-btn:hover_&]:text-slate-100 [.settings-sidebar-btn.active_&]:text-slate-800 dark:[.settings-sidebar-btn.active_&]:text-slate-100`} aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                    </button>
                )
            })}
            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800 flex flex-col gap-1">
                <button type="button" onClick={() => {
                        clearTourDone(currentUser)
                        navigate('/chat')
                    }} className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30 border-0 bg-transparent cursor-pointer">
                    <i className="fa-regular fa-compass w-5 text-center" aria-hidden="true" />
                    <span>Xem lại hướng dẫn</span>
                </button>
                <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                    <i className="fa-solid fa-arrow-right-from-bracket w-5 text-center" aria-hidden="true" />
                    <span>Đăng xuất</span>
                </button>
            </div>
        </aside>
    )
}
