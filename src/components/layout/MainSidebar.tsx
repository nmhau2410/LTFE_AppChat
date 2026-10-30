import {NavLink, useLocation} from 'react-router-dom'
import './MainSidebar.css'

export default function MainSidebar() {
    const location = useLocation()
    const isChatActive = location.pathname === '/' || location.pathname.startsWith('/chat')

    return (
        <aside className="main-sidebar" aria-label="Sidebar">
            <div className="sidebar-section-top">
                <div className="sidebar-avatar-wrapper">
                    <div className="sidebar-avatar">TN</div>
                </div>
                <div className="sidebar-nav-group">
                    <NavLink
                        to="/"
                        className={`sidebar-btn ${isChatActive ? 'active' : ''}`}
                        title="Đoạn chat"
                        aria-label="Đoạn chat"
                    >
                        <i className="fa-regular fa-message text-xl"/>
                    </NavLink>
                    <NavLink
                        to="/contacts"
                        className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}
                        title="Danh bạ"
                        aria-label="Danh bạ"
                    >
                        <i className="fa-solid fa-user-group text-lg"/>
                    </NavLink>
                    <button type="button" className="sidebar-btn" title="Đánh dấu" aria-label="Đánh dấu">
                        <i className="fa-regular fa-bookmark text-lg"/>
                    </button>
                </div>
            </div>
            <div className="sidebar-section-bottom">
                <NavLink
                    to="/settings"
                    className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}
                    title="Cài đặt"
                    aria-label="Cài đặt"
                >
                    <i className="fa-solid fa-user-gear text-lg"/>
                </NavLink>
                <button type="button" className="sidebar-btn" title="Đăng xuất" aria-label="Đăng xuất">
                    <i className="fa-solid fa-arrow-right-from-bracket text-lg"/>
                </button>
            </div>
        </aside>
    )
}
