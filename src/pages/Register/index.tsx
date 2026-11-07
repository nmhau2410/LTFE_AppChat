import RegisterBanner from './RegisterBanner'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { register } from '@/store/slices/userSlice'
import { isValidUsername } from '@/utils/validators'

export default function Register() {
    const navigate = useNavigate()
    const dispatch = useAppDispatch()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [error, setError] = useState('')
    const isLoading = useAppSelector((s) => s.user.status === 'loading')
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isLoading) return
        const user = username.trim()
        if (!user || !password || !confirmPassword) {
            setError('Vui lòng nhập đầy đủ thông tin')
            return
        }
        if (!isValidUsername(user)) {
            setError('Tên đăng nhập chỉ gồm chữ cái, số và dấu gạch dưới')
            return
        }
        if (password !== confirmPassword) {
            setError('Mật khẩu xác nhận không khớp.')
            return
        }

        setError('')
        try {
            await dispatch(register({ user, pass: password })).unwrap()
            toast.success('Đăng ký tài khoản thành công!')
            navigate('/login')
        } catch (err) {
            const msg = typeof err === 'string' ? err : (err instanceof Error ? err.message : '')
            if (msg === 'User already exists!' || msg.toLowerCase().includes('already exists')) {
                setError('Tên đăng nhập đã tồn tại')
            } else {
                setError(msg || 'Đăng ký thất bại')
            }
        }
    }

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
            <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-xl lg:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
                <RegisterBanner className="hidden lg:flex" />
                <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
                    <div className="mx-auto w-full max-w-sm">
                        <div className="mb-3">
                            <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold tracking-wider text-blue-600 uppercase dark:bg-blue-950/40 dark:text-blue-400">Đăng ký</span>
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">Tạo tài khoản mới</h1>
                        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Tham gia YumeChat để kết nối với mọi người.</p>

                        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                            <div>
                                <label htmlFor="username" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Tên đăng nhập</label>
                                <input id="username" type="text" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Chọn tên đăng nhập" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"/>
                            </div>
                            <div>
                                <label htmlFor="password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu</label>
                                <div className="relative mt-1.5">
                                    <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Nhập mật khẩu của bạn" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"/>
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200" tabIndex={-1} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Xác nhận mật khẩu</label>
                                <div className="relative mt-1.5">
                                    <input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Nhập lại mật khẩu" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"/>
                                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200" tabIndex={-1} aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                            {error && (<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-400">{error}</p>)}
                            <button type="submit" disabled={isLoading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold tracking-wide text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-70">
                                <UserPlus className="h-4 w-4" />
                                <span>{isLoading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</span>
                            </button>
                        </form>

                        <div className="relative my-6 text-center">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                            </div>
                            <span className="relative bg-white px-3 text-xs text-slate-400 uppercase dark:bg-slate-900">hoặc</span>
                        </div>
                        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                            Đã có tài khoản?{' '}
                            <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400">Đăng nhập</Link>
                        </div>
                    </div>
                </div>


            </div>
        </div>
    )
}
