import { Link, useNavigate, useSearchParams } from 'react-router-dom'

export default function ComingSoon() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const feature = searchParams.get('feature')?.trim()

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1)
        } else {
            navigate('/', { replace: true })
        }
    }

    return (
        <main className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-2xl text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <i className="fa-solid fa-person-digging" aria-hidden="true" />
                </div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">Tính năng đang phát triển</h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 break-words">
                    {feature ? (
                        <>Tính năng <span className="font-semibold text-slate-700 dark:text-slate-200">"{feature}"</span> đang được phát triển và sẽ sớm ra mắt.</>
                    ) : (
                        'Tính năng này đang được phát triển và sẽ sớm ra mắt.'
                    )}
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <button type="button" onClick={handleBack} className="flex items-center justify-center gap-2 rounded-xl border-0 bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 cursor-pointer">
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                        Quay lại
                    </button>
                    <Link to="/" className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 no-underline transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                        <i className="fa-solid fa-house" aria-hidden="true" />
                        Về trang chủ
                    </Link>
                </div>
            </div>
        </main>
    )
}
