import RegisterBanner from './RegisterBanner'
export default function Register() {
    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 sm:p-6 lg:p-8 dark:bg-slate-950">
            <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-xl lg:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
                <RegisterBanner className="hidden lg:flex" />


            </div>
        </div>
    )
}
