import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import './AppearanceTab.css'

export default function AppearanceTab() {
    const [isDark, setIsDark] = useState<boolean>(() => {
        if (typeof document !== 'undefined') {
            return document.documentElement.classList.contains('dark')
        }
        return false
    })

    useEffect(() => {
        const checkDark = () => {
            const currentDark = document.documentElement.classList.contains('dark')
            setIsDark(currentDark)
        }

        const observer = new MutationObserver(checkDark)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

        return () => observer.disconnect()
    }, [])

    const handleSelectTheme = (dark: boolean) => {
        if (dark === isDark) return

        if (dark) {
            document.documentElement.classList.add('dark')
            setIsDark(true)
            toast.success('Đã chuyển sang chế độ tối')
        } else {
            document.documentElement.classList.remove('dark')
            setIsDark(false)
            toast.success('Đã chuyển sang chế độ sáng')
        }
    }

    return (
        <div className="appearance-container">
            <div className="appearance-header">
                <h2 className="appearance-title">Giao diện</h2>
                <p className="appearance-subtitle">Chọn chế độ phù hợp với bạn</p>
            </div>

            <div className="appearance-grid">
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectTheme(false)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSelectTheme(false)
                    }}
                    className={`theme-card theme-card-light ${!isDark ? 'active' : ''}`}
                    aria-label="Chọn chế độ sáng"
                >
                    <div className="theme-card-header-light">
                        <div className="theme-card-title-light">
                            <i className="fa-regular fa-sun" aria-hidden="true" />
                            <span>Chế độ sáng</span>
                        </div>
                        {!isDark ? (
                            <div className="theme-badge-check">
                                <i className="fa-solid fa-check" aria-hidden="true" />
                            </div>
                        ) : (
                            <div className="theme-badge-uncheck-light" />
                        )}
                    </div>

                    <div className="theme-mockup-wrapper">
                        <div className="mockup-window mockup-window-light">
                            <div className="mockup-titlebar mockup-titlebar-light">
                                <div className="mockup-dots">
                                    <span className="mockup-dot mockup-dot-red" />
                                    <span className="mockup-dot mockup-dot-yellow" />
                                    <span className="mockup-dot mockup-dot-green" />
                                </div>
                                <div className="mockup-search-pill-light" />
                            </div>

                            <div className="mockup-body">
                                <div className="mockup-sidebar mockup-sidebar-light">
                                    <div className="mockup-sidebar-top">
                                        <div className="mockup-bar-blue-light" />
                                        <div className="mockup-bar-gray-light" />
                                        <div className="mockup-sidebar-card-light" />
                                    </div>
                                    <div className="mockup-bar-green" />
                                </div>

                                <div className="mockup-chat mockup-chat-light">
                                    <div className="mockup-messages">
                                        <div className="mockup-msg-incoming">
                                            <div className="mockup-avatar-light" />
                                            <div className="mockup-bubble-line-light" />
                                        </div>
                                        <div className="mockup-msg-outgoing">
                                            <div className="mockup-bubble-outgoing-light" />
                                        </div>
                                        <div className="mockup-msg-incoming">
                                            <div className="mockup-avatar-light" />
                                            <div className="mockup-bubble-box-light" />
                                        </div>
                                    </div>

                                    <div className="mockup-chat-input-bar">
                                        <div className="mockup-input-line-light" />
                                        <div className="mockup-send-dot" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectTheme(true)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSelectTheme(true)
                    }}
                    className={`theme-card theme-card-dark ${isDark ? 'active' : ''}`}
                    aria-label="Chọn chế độ tối"
                >
                    <div className="theme-card-header-dark">
                        <div className="theme-card-title-dark">
                            <i className="fa-solid fa-moon" aria-hidden="true" />
                            <span>Chế độ tối</span>
                        </div>
                        {isDark ? (
                            <div className="theme-badge-check">
                                <i className="fa-solid fa-check" aria-hidden="true" />
                            </div>
                        ) : (
                            <div className="theme-badge-uncheck-dark" />
                        )}
                    </div>

                    <div className="theme-mockup-wrapper">
                        <div className="mockup-window mockup-window-dark">
                            <div className="mockup-titlebar mockup-titlebar-dark">
                                <div className="mockup-dots">
                                    <span className="mockup-dot mockup-dot-red" />
                                    <span className="mockup-dot mockup-dot-yellow" />
                                    <span className="mockup-dot mockup-dot-green" />
                                </div>
                                <div className="mockup-search-pill-dark" />
                            </div>

                            <div className="mockup-body">
                                <div className="mockup-sidebar mockup-sidebar-dark">
                                    <div className="mockup-sidebar-top">
                                        <div className="mockup-bar-blue-dark" />
                                        <div className="mockup-bar-gray-dark" />
                                        <div className="mockup-sidebar-card-dark" />
                                    </div>
                                    <div className="mockup-bar-green" />
                                </div>

                                <div className="mockup-chat mockup-chat-dark">
                                    <div className="mockup-messages">
                                        <div className="mockup-msg-incoming">
                                            <div className="mockup-avatar-dark" />
                                            <div className="mockup-bubble-line-dark" />
                                        </div>
                                        <div className="mockup-msg-outgoing">
                                            <div className="mockup-bubble-outgoing-dark" />
                                        </div>
                                        <div className="mockup-msg-incoming">
                                            <div className="mockup-avatar-dark" />
                                            <div className="mockup-bubble-box-dark" />
                                        </div>
                                    </div>

                                    <div className="mockup-chat-input-bar">
                                        <div className="mockup-input-line-dark" />
                                        <div className="mockup-send-dot" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}