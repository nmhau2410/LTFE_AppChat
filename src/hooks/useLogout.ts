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

        try {
            await dispatch(logoutUser()).unwrap()
        } catch {
        }

        toast.success('Đăng xuất thành công!')
        navigate('/login', { replace: true })
    }, [authStatus, dispatch, navigate])

    return { logout, isLoggingOut }
}
