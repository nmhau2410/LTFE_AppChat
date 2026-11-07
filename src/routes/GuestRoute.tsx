import { Navigate, Outlet } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'

export default function GuestRoute() {
    const currentUser = useAppSelector((s) => s.user.currentUser)
    return currentUser ? <Navigate to="/chat" replace /> : <Outlet />}

