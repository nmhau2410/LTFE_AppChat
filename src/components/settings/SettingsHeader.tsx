import React, {useState} from 'react'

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

export default function HeaderSetting({ title = 'Cài đặt hệ thống', breadcrumb = 'Giao diện', searchPlaceholder = 'Tìm kiếm cài đặt...', searchValue,
                                          onSearchChange, onNotificationClick, onThemeToggle, className = '', }: HeaderSettingProps) {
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
        <header
            className={`h-16 w-full border-b border-border bg-background px-6 flex items-center justify-between select-none ${className}`}
        >
            <nav aria-label="Breadcrumb" className="flex items-center text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {title}
                </span>
                <span className="mx-2.5 text-slate-400 dark:text-slate-500 font-normal">/</span>
                <span className="text-slate-500 dark:text-slate-400 font-normal">
                    {breadcrumb}
                </span>
            </nav>

            <div className="flex items-center gap-3">
                <div className="relative flex items-center">
                    <i
                        className="fa-solid fa-magnifying-glass absolute left-3 text-slate-400 dark:text-slate-500 text-sm pointer-events-none"
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={searchValue !== undefined ? searchValue : localSearch}
                        onChange={handleSearchChange}
                        className="h-9 w-60 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-transparent focus:border-slate-300 dark:focus:border-slate-700 focus:bg-background focus:outline-none transition-all"
                    />
                </div>

                <button
                    type="button"
                    onClick={onNotificationClick}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                    aria-label="Thông báo"
                    title="Thông báo"
                >
                    <i className="fa-regular fa-bell text-base" aria-hidden="true"/>
                </button>

                <button
                    type="button"
                    onClick={handleThemeToggle}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                    aria-label="Chuyển đổi giao diện"
                    title="Chuyển đổi giao diện"
                >
                    <i className={isDark ? 'fa-regular fa-moon text-base' : 'fa-regular fa-sun text-base'}
                       aria-hidden="true"/>
                </button>
            </div>
        </header>
    )
}
