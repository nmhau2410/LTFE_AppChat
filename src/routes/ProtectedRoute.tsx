import { Navigate, Outlet } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'

export default function ProtectedRoute() {
    const currentUser = useAppSelector((s) => s.user.currentUser)
    return currentUser ? <Outlet /> : <Navigate to="/login" replace />}

