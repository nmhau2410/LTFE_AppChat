interface LoadingProps {
    text?: string
}

export default function Loading({ text = 'Đang tải…' }: LoadingProps) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-600 dark:bg-slate-950 dark:text-slate-300" role="status" aria-live="polite" aria-busy="true">
            <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-4 shadow-sm dark:bg-slate-900">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" aria-hidden="true" />
                <span>{text}</span>
            </div>
        </main>
    )
}
