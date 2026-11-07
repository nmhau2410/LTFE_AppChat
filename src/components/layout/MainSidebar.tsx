import {NavLink, useLocation} from 'react-router-dom'
import useLogout from '@/hooks/useLogout'
export default function MainSidebar() {
    const location = useLocation()
    const isChatActive = location.pathname === '/' || location.pathname.startsWith('/chat')
    const { logout, isLoggingOut } = useLogout()

    return (
        <aside className="w-16 h-screen [background-color:var(--background,_var(--palette-ffffff))] [border-right:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col items-center [padding:1rem_0] select-none shrink-0 justify-between [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Sidebar">
            <div className="flex flex-col items-center gap-4 w-full">
                <div className="[padding:0.25rem_0]">
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white text-xs font-bold [letter-spacing:0.025em] flex items-center justify-center cursor-pointer [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:opacity_0.15s] hover:[opacity:0.9]">TN</div>
                </div>
                <div className="flex flex-col items-center gap-3 w-full [padding:0_0.5rem]">
                    <NavLink
                        to="/"
                        className={`w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 hover:bg-slate-100 [&.active]:bg-blue-50 [&.active]:text-blue-600 [&.active]:hover:bg-blue-100 [&.active]:hover:text-blue-700 ${isChatActive ? 'active' : ''}`}
                        title="Đoạn chat"
                        aria-label="Đoạn chat"
                    >
                        <i className="fa-regular fa-message text-xl"/>
                    </NavLink>
                    <NavLink
                        to="/contacts"
                        className={({isActive}) => `w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 hover:bg-slate-100 [&.active]:bg-blue-50 [&.active]:text-blue-600 [&.active]:hover:bg-blue-100 [&.active]:hover:text-blue-700 ${isActive ? 'active' : ''}`}
                        title="Danh bạ"
                        aria-label="Danh bạ"
                    >
                        <i className="fa-solid fa-user-group text-lg"/>
                    </NavLink>
                    <button type="button" className="w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 hover:bg-slate-100 [&.active]:bg-blue-50 [&.active]:text-blue-600 [&.active]:hover:bg-blue-100 [&.active]:hover:text-blue-700" title="Đánh dấu" aria-label="Đánh dấu">
                        <i className="fa-regular fa-bookmark text-lg"/>
                    </button>
                </div>
            </div>
            <div className="flex flex-col items-center gap-3.5 w-full [padding:0_0.5rem_0.5rem_0.5rem]">
                <NavLink
                    to="/settings"
                    className={({isActive}) => `w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 hover:bg-slate-100 [&.active]:bg-blue-50 [&.active]:text-blue-600 [&.active]:hover:bg-blue-100 [&.active]:hover:text-blue-700 ${isActive ? 'active' : ''}`}
                    title="Cài đặt"
                    aria-label="Cài đặt"
                >
                    <i className="fa-solid fa-user-gear text-lg"/>
                </NavLink>
                <button type="button" onClick={() => void logout()} disabled={isLoggingOut} className="w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 hover:bg-slate-100 [&.active]:bg-blue-50 [&.active]:text-blue-600 [&.active]:hover:bg-blue-100 [&.active]:hover:text-blue-700 disabled:opacity-50" title="Đăng xuất" aria-label="Đăng xuất">
                    <i className="fa-solid fa-arrow-right-from-bracket text-lg"/>
                </button>
            </div>
        </aside>
    )
}
