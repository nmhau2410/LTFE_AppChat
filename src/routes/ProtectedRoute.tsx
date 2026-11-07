import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import Loading from '@/components/common/Loading'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { restoreSession } from '@/store/slices/userSlice'

export default function ProtectedRoute() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((s) => s.user.currentUser)
    const authStatus = useAppSelector((s) => s.user.authStatus)

    useEffect(() => {
        if (authStatus === 'checking') void dispatch(restoreSession())
    }, [authStatus, dispatch])

    if (authStatus === 'checking' || authStatus === 'restoring' || authStatus === 'loggingOut') return <Loading />
    return currentUser ? <Outlet /> : <Navigate to="/login" replace />
}
