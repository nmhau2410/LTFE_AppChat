import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import AuthBanner from './AuthBanner'

export default function Login() {
    const navigate = useNavigate()
    const [identifier, setIdentifier] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const handleSubmit = (e: FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setTimeout(() => {
            setIsLoading(false)
            navigate('/')
        }, 600)
    }
    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
            <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-xl lg:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
                <AuthBanner className="hidden lg:flex" />
                <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
                    <div className="mx-auto w-full max-w-sm">
                        <div className="mb-3">
                            <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold tracking-wider text-blue-600 uppercase dark:bg-blue-950/40 dark:text-blue-400">Đăng nhập</span>
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                            Chào mừng bạn trở lại
                        </h1>
                        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Đăng nhập để tiếp tục trò chuyện và kết nối cùng bạn bè.</p>
                        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                            <div>
                                <label htmlFor="identifier" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Email hoặc Tên đăng nhập</label>
                                <input id="identifier" type="text" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="name@email.com" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"/>
                            </div>
                            <div>
                                <label htmlFor="password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">Mật khẩu</label>
                                <div className="relative mt-1.5">
                                    <input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nhập mật khẩu của bạn" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"/>
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200" tabIndex={-1} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                                        {showPassword ? (<EyeOff className="h-4 w-4" />) : (<Eye className="h-4 w-4" />)}
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-0.5">
                                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-400">
                                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 accent-blue-600 focus:ring-blue-500"/>
                                    <span>Ghi nhớ đăng nhập</span>
                                </label>
                                <a href="#" onClick={(e) => e.preventDefault()} className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400">Quên mật khẩu?</a>
                            </div>
                            <button type="submit" disabled={isLoading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold tracking-wide text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-70">
                                <LogIn className="h-4 w-4" />
                                <span>{isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                            </button>
                        </form>
                        <div className="relative my-6 text-center">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                            </div>
                            <span className="relative bg-white px-3 text-xs text-slate-400 uppercase dark:bg-slate-900">hoặc</span>
                        </div>
                        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                            Bạn chưa có tài khoản?{' '}
                            <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400">
                                Đăng ký ngay
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}