import React, { useState } from 'react'
import './SettingsHeader.css'

export interface HeaderSettingProps {
    title?: string
    breadcrumb?: string
    searchPlaceholder?: string
    searchValue?: string
    onSearchChange?: (value: string) => void
    onNotificationClick?: () => void
    onThemeToggle?: () => void
    className?: string
}

export default function HeaderSetting({ 
    title = 'Cài đặt hệ thống', 
    breadcrumb = 'Giao diện', 
    searchPlaceholder = 'Tìm kiếm cài đặt...', 
    searchValue,
    onSearchChange, 
    onNotificationClick, 
    onThemeToggle, 
    className = '', 
}: HeaderSettingProps) {
    const [localSearch, setLocalSearch] = useState('')
    const [isDark, setIsDark] = useState(() => {
        if (typeof document !== 'undefined') {
            return document.documentElement.classList.contains('dark')
        }
        return false
    })

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value
        setLocalSearch(val)
        onSearchChange?.(val)
    }

    const handleThemeToggle = () => {
        if (onThemeToggle) {
            onThemeToggle()
        } else if (typeof document !== 'undefined') {
            const nextDark = !document.documentElement.classList.contains('dark')
            document.documentElement.classList.toggle('dark', nextDark)
            setIsDark(nextDark)
        }
    }

    return (
        <header className={`settings-header ${className}`}>
            <nav aria-label="Breadcrumb" className="breadcrumb-nav">
                <span className="breadcrumb-title">{title}</span>
                <span className="breadcrumb-separator">/</span>
                <span className="breadcrumb-text">{breadcrumb}</span>
            </nav>

            <div className="actions-container">
                <div className="search-wrapper">
                    <i className="fa-solid fa-magnifying-glass search-icon" aria-hidden="true" />
                    <input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={searchValue !== undefined ? searchValue : localSearch}
                        onChange={handleSearchChange}
                        className="search-input"
                    />
                </div>

                <button
                    type="button"
                    onClick={onNotificationClick}
                    className="action-btn"
                    aria-label="Thông báo"
                    title="Thông báo"
                >
                    <i className="fa-regular fa-bell action-icon" aria-hidden="true"/>
                </button>

                <button
                    type="button"
                    onClick={handleThemeToggle}
                    className="action-btn"
                    aria-label="Chuyển đổi giao diện"
                    title="Chuyển đổi giao diện"
                >
                    <i className={`${isDark ? 'fa-moon' : 'fa-sun'} fa-regular action-icon`} aria-hidden="true"/>
                </button>
            </div>
        </header>
    )
}