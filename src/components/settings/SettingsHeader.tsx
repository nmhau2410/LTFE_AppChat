import React, { useState } from 'react'
import useTheme from '@/hooks/useTheme'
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
    const { isDark, setTheme } = useTheme()

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value
        setLocalSearch(val)
        onSearchChange?.(val)
    }

    const handleThemeToggle = () => {
        if (onThemeToggle) {
            onThemeToggle()
        } else {
            setTheme(isDark ? 'light' : 'dark')
        }
    }

    return (
        <header className={`h-16 w-full [border-bottom:1px_solid_var(--palette-e2e8f0)] dark:[border-bottom-color:var(--color-slate-800)] bg-white dark:bg-slate-900 [padding:0_1.5rem] flex items-center justify-between select-none [transition:background-color_0.2s,_border-color_0.2s] ${className}`}>
            <nav aria-label="Breadcrumb" className="flex items-center text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                <span className="[margin:0_0.625rem] text-slate-400 font-normal">/</span>
                <span className="text-slate-500 dark:text-slate-400 font-normal">{breadcrumb}</span>
            </nav>

            <div className="flex items-center gap-3">
                <div className="relative flex items-center">
                    <i className="fa-solid fa-magnifying-glass absolute left-3 text-slate-400 text-sm [pointer-events:none]" aria-hidden="true" />
                    <input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={searchValue !== undefined ? searchValue : localSearch}
                        onChange={handleSearchChange}
                        className="h-9 w-60 [border-radius:0.5rem] [background-color:rgba(241,_245,_249,_0.8)] dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 [border:1px_solid_transparent] outline-none [transition:all_0.2s_ease] placeholder:text-slate-400 focus:border-slate-300 dark:focus:border-slate-700 focus:bg-white dark:focus:bg-slate-900"
                    />
                </div>

                <button
                    type="button"
                    onClick={onNotificationClick}
                    className="flex h-9 w-9 items-center justify-center [border-radius:0.5rem] text-slate-600 dark:text-slate-300 bg-transparent border-0 cursor-pointer [transition:background-color_0.2s,_color_0.2s] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                    aria-label="Thông báo"
                    title="Thông báo"
                >
                    <i className="fa-regular fa-bell text-base" aria-hidden="true"/>
                </button>

                <button
                    type="button"
                    onClick={handleThemeToggle}
                    className="flex h-9 w-9 items-center justify-center [border-radius:0.5rem] text-slate-600 dark:text-slate-300 bg-transparent border-0 cursor-pointer [transition:background-color_0.2s,_color_0.2s] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                    aria-label="Chuyển đổi giao diện"
                    title="Chuyển đổi giao diện"
                >
                    <i className={`${isDark ? 'fa-moon' : 'fa-sun'} fa-regular text-base`} aria-hidden="true"/>
                </button>
            </div>
        </header>
    )
}