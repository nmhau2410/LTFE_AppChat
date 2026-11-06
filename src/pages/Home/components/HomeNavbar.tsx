import { Link } from 'react-router-dom'

export default function HomeNavbar() {
    return (
        <header className="w-full bg-white">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-8">
                <Link to="/" className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-blue-600 text-blue-600">
                        <i className="fa-regular fa-comment text-base"></i>
                    </div>
                    <span className="text-xl font-bold tracking-tight text-slate-800">YumeChat</span>
                </Link>
                <Link to="/login"
                    className="rounded-lg bg-[#0f4bd8] px-6 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                    Đăng nhập
                </Link>
            </div>
        </header>
    )
}

