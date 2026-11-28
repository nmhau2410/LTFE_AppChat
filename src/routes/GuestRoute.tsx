import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Loading from '@/components/common/Loading'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { restoreSession } from '@/store/slices/userSlice'

export default function GuestRoute() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((s) => s.user.currentUser)
    const authStatus = useAppSelector((s) => s.user.authStatus)
    const location = useLocation()
    const from = (location.state as { from?: string } | null)?.from ?? '/chat'

    useEffect(() => {
        if (authStatus === 'checking') void dispatch(restoreSession())
    }, [authStatus, dispatch])

    if (authStatus === 'loggingOut') return <Loading text="Đang đăng xuất…" />
    if (authStatus === 'checking' || authStatus === 'restoring') return <Loading text="Đang khôi phục phiên đăng nhập…" />
    return currentUser ? <Navigate to="/chat" replace /> : <Outlet />
}
