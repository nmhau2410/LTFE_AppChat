import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import useLogout from '@/hooks/useLogout'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectTotalUnread, setCurrentChatTarget } from '@/store/slices/chatSlice'
import { selectMissedCount } from '@/store/slices/callSlice'
import { DEFAULT_AVATAR } from '@/store/slices/userSlice'
import { isQuietTime } from '@/store/slices/uiSlice'
import { formatUnreadCount } from '@/utils/messageUtil'
const CLOCK_INTERVAL = 10_000
export default function MainSidebar() {
    const { logout, isLoggingOut } = useLogout()
    const totalUnread = useAppSelector(selectTotalUnread)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const profile = useAppSelector((state) => state.user.profile)
    const displayName = profile?.displayName?.trim() || currentUser?.trim() || ''
    const initial = currentUser?.trim().charAt(0).toUpperCase() || displayName.charAt(0).toUpperCase() || 'U'
    const customAvatarUrl = profile?.avatarUrl && profile.avatarUrl !== DEFAULT_AVATAR ? profile.avatarUrl : ''
    const { pathname } = useLocation()
    const [searchParams] = useSearchParams()
    const isSavedView = pathname === '/chat' && searchParams.get('saved') === '1'
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const chatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const isCloudView = pathname === '/chat' && !isSavedView && Boolean(currentUser && chatTarget?.type === 0 && chatTarget.name.toLowerCase() === currentUser.toLowerCase())
    const dnd = useAppSelector((state) => state.ui.dnd)
    const [now, setNow] = useState(() => new Date())
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), CLOCK_INTERVAL)
        return () => window.clearInterval(timer)
    }, [])
    const missedCount = useAppSelector((state) => selectMissedCount(state, now.getTime()))
    const isQuiet = isQuietTime(dnd, now)
    const resetSidebarFilters = () => window.dispatchEvent(new Event('yumechat:reset-sidebar-filters'))
    const openCloud = () => {
        resetSidebarFilters()
        if (!currentUser) return
        const isAlreadyCloudTarget = chatTarget?.type === 0 && chatTarget.name.trim().toLowerCase() === currentUser.trim().toLowerCase()
        if (!isAlreadyCloudTarget) {
        dispatch(setCurrentChatTarget({ name: currentUser, type: 0 }))
        }
        if (pathname !== '/chat' || isSavedView) {
        navigate('/chat')
        }
    }
    return (
        <aside className="w-16 h-screen [background-color:var(--background,_var(--palette-ffffff))] [border-right:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col items-center [padding:1rem_0] select-none shrink-0 justify-between [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Sidebar">
            <div className="flex flex-col items-center gap-4 w-full">
                <div className="relative [padding:0.25rem_0]">
                    <NavLink to="/settings" title={displayName ? `Hồ sơ cá nhân (${displayName})` : 'Cài đặt hồ sơ'} aria-label="Đi tới cài đặt hồ sơ" className="block w-10 h-10 rounded-full overflow-hidden [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:opacity_0.15s] hover:[opacity:0.9] no-underline">
                        {customAvatarUrl ? (<img src={customAvatarUrl} alt={displayName || 'Avatar'} className="w-full h-full object-cover"/>) : (
                            <div className="w-full h-full bg-blue-600 text-white text-sm font-bold [letter-spacing:0.025em] flex items-center justify-center">
                                {initial}
                            </div>
                        )}
                    </NavLink>
                    {isQuiet && (
                        <span className="absolute -bottom-0.5 -right-1 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-900" title={dnd.mode === 'always' ? 'Không làm phiền (luôn bật)' : `Không làm phiền (${dnd.from}–${dnd.to})`} aria-label="Đang bật Không làm phiền">
                            <i className="fa-solid fa-moon text-[10px]" aria-hidden="true"/>
                        </span>
                    )}
                </div>
                <div className="flex flex-col items-center gap-3 w-full [padding:0_0.5rem]">
                    <NavLink
                        to="/chat"
                        onClick={resetSidebarFilters}
                        className={({isActive}) => `relative w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 ${isActive && !isSavedView && !isCloudView ? 'active' : ''}`}
                        title="Đoạn chat"
                        aria-label={totalUnread > 0 ? `Đoạn chat, ${totalUnread} tin nhắn chưa đọc` : 'Đoạn chat'}
                    >
                        <i className="fa-regular fa-message text-xl"/>
                        {totalUnread > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-red-500 text-white [font-size:0.625rem] font-bold leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-900" aria-hidden="true">
                                {formatUnreadCount(totalUnread)}
                            </span>
                        )}
                    </NavLink>
                    <div data-tour="contacts-calls" className="flex flex-col items-center gap-3 w-full">
                    <NavLink
                        to="/contacts"
                        className={({isActive}) => `w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 ${isActive ? 'active' : ''}`}
                        title="Danh bạ"
                        aria-label="Danh bạ"
                    >
                        <i className="fa-solid fa-user-group text-lg"/>
                    </NavLink>
                    <NavLink to="/calls" className={({isActive}) => `relative w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 ${isActive ? 'active' : ''}`} title="Cuộc gọi" aria-label={missedCount > 0 ? `Cuộc gọi, ${missedCount} cuộc gọi nhỡ` : 'Cuộc gọi'}>
                        <i className="fa-solid fa-phone text-lg"/>
                        {missedCount > 0 && <span className="absolute -top-1 -right-1 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-red-500 text-white [font-size:0.625rem] font-bold leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-900" aria-hidden="true">{formatUnreadCount(missedCount)}</span>}
                    </NavLink>
                    </div>
                    <Link to="/chat?saved=1" onClick={resetSidebarFilters} className={`w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 ${isSavedView ? 'active' : ''}`} title="Cuộc trò chuyện đã lưu" aria-label="Cuộc trò chuyện đã lưu" aria-current={isSavedView ? 'page' : undefined}>
                        <i className={`${isSavedView ? 'fa-solid' : 'fa-regular'} fa-bookmark text-lg`}/>
                    </Link>
                </div>
            </div>
            <div className="flex flex-col items-center gap-3.5 w-full [padding:0_0.5rem_0.5rem_0.5rem]">
                <button type="button" data-tour="cloud" onClick={openCloud} className={`w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 ${isCloudView ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`} title="Cloud của tôi" aria-label="Cloud của tôi">
                    <i className="fa-solid fa-cloud text-lg"/>
                </button>
                <NavLink
                    to="/settings"
                    data-tour="settings"
                    className={({isActive}) => `w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 ${isActive ? 'active' : ''}`}
                    title="Cài đặt"
                    aria-label="Cài đặt"
                >
                    <i className="fa-solid fa-user-gear text-lg"/>
                </NavLink>
                <button type="button" onClick={() => void logout()} disabled={isLoggingOut} className="w-11 h-11 flex items-center justify-center [border-radius:1rem] text-slate-500 dark:text-slate-400 bg-transparent border-0 cursor-pointer [transition:all_0.15s_ease-in-out] hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [&.active]:hover:bg-blue-100 dark:[&.active]:hover:bg-blue-900/40 [&.active]:hover:text-blue-700 dark:[&.active]:hover:text-blue-300 disabled:opacity-50" title="Đăng xuất" aria-label="Đăng xuất">
                    <i className="fa-solid fa-arrow-right-from-bracket text-lg"/>
                </button>
            </div>
        </aside>
    )
}
