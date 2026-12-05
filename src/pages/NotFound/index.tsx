import { Link } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { isSessionValid, loadSession } from '@/utils/session'

const hasValidStoredSession = () => {
    const session = loadSession()
    return session !== null && isSessionValid(session)
}

export default function NotFound() {
    const currentUser = useAppSelector((s) => s.user.currentUser)
    const isLoggedIn = Boolean(currentUser) || hasValidStoredSession()

    return (
        <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-slate-100 p-4 dark:bg-slate-950">
            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-200/50 blur-3xl dark:bg-blue-900/30" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-indigo-200/50 blur-3xl dark:bg-indigo-900/30" aria-hidden="true" />

            <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl sm:p-10 dark:border-slate-800 dark:bg-slate-900">
                <Link to="/" className="mb-6 inline-flex items-center gap-2 no-underline">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400">
                        <i className="fa-regular fa-comment text-base" aria-hidden="true" />
                    </span>
                    <span className="text-lg font-bold tracking-tight text-slate-800 dark:text-white">YumeChat</span>
                </Link>

                <div className="relative mx-auto mb-6 flex h-28 w-28 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-blue-50 dark:bg-blue-950/40" />
                    <i className="fa-regular fa-comment-dots relative text-5xl text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span className="absolute -right-1 -top-1 flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg text-amber-500 shadow-md dark:bg-slate-800">
                        <i className="fa-solid fa-question" aria-hidden="true" />
                    </span>
                </div>

                <p className="bg-linear-to-r from-blue-600 to-indigo-500 bg-clip-text text-6xl font-extrabold leading-none tracking-tight text-transparent">404</p>
                <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Không tìm thấy trang</h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Trang bạn đang tìm không tồn tại.
                </p>

                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <Link to="/" className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-blue-700">
                        <i className="fa-solid fa-house" aria-hidden="true" />
                        Về trang chủ
                    </Link>
                    {isLoggedIn && (
                        <Link to="/chat" className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 no-underline transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                            <i className="fa-solid fa-comments" aria-hidden="true" />
                            Về trang chat
                        </Link>
                    )}
                </div>
            </div>
        </main>
    )
}
