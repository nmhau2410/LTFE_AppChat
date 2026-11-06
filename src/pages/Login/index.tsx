import AuthBanner from './AuthBanner'

export default function Login() {
    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
            <div className="w-full max-w-md shadow-lg rounded-3xl overflow-hidden">
                <AuthBanner />
            </div>
        </div>
    )
}