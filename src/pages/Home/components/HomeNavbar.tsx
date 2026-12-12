import { Link } from 'react-router-dom'

export default function HomeNavbar() {
    return (
        <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200/80 shadow-2xs dark:bg-slate-900 dark:border-slate-800/80">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-8">
                <Link to="/" className="flex items-center gap-2.5">
                    <img src="/logo.svg" alt="" className="h-8 w-8" />
                    <span className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">YumeChat</span>
                </Link>
                <div className="flex items-center gap-3">
                <Link to="/register" className="rounded-lg border border-[#0f4bd8] px-5 py-2 text-sm font-semibold text-[#0f4bd8] transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800">Đăng ký</Link>
                <Link to="/login"
                    className="rounded-lg bg-[#0f4bd8] px-6 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                    Đăng nhập
                </Link>
                </div>
            </div>
        </header>
    )
}

