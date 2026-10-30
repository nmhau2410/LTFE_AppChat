import './MainSidebar.css'

export default function MainSidebar() {
    return (
        <aside className="main-sidebar" aria-label="Sidebar">
            <div className="sidebar-section-top">
                <div className="sidebar-avatar-wrapper">
                    <div className="sidebar-avatar">TN</div>
                </div>
                <div className="sidebar-nav-group">
                    <button type="button" className="sidebar-btn active">
                        <i className="fa-regular fa-message text-xl" />
                    </button>
                    <button type="button" className="sidebar-btn">
                        <i className="fa-solid fa-user-group text-lg" />
                    </button>
                    <button type="button" className="sidebar-btn">
                        <i className="fa-regular fa-bookmark text-lg" />
                    </button>
                </div>
            </div>
            <div className="sidebar-section-bottom">
                <button type="button" className="sidebar-btn">
                    <i className="fa-solid fa-user-gear text-lg" />
                </button>
                <button type="button" className="sidebar-btn">
                    <i className="fa-solid fa-arrow-right-from-bracket text-lg" />
                </button>
            </div>
        </aside>
    )
}