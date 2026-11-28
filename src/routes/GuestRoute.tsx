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

    if (authStatus === 'checking' || authStatus === 'restoring' || authStatus === 'loggingOut') return <Loading />
    return currentUser ? <Navigate to={from} replace /> : <Outlet />
}
