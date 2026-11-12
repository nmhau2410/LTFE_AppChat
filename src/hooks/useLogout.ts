import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { logoutUser } from '@/store/slices/userSlice'

export default function useLogout() {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const authStatus = useAppSelector((state) => state.user.authStatus)
    const isLoggingOut = authStatus === 'loggingOut'

    const logout = useCallback(async () => {
        if (authStatus !== 'authenticated') return

        let serverNotified = false
        try {
            serverNotified = await dispatch(logoutUser()).unwrap()
        } catch {
        }

        if (!serverNotified) {
            toast.error('Bạn đã đăng xuất trên thiết bị, nhưng máy chủ chưa xác nhận được.')
        }
        else {
        toast.success('You are Logout!')}
        navigate('/login', { replace: true })
    }, [authStatus, dispatch, navigate])

    return { logout, isLoggingOut }
}
