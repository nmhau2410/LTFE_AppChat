import { Check, MessageSquare } from 'lucide-react'

interface RegisterBannerProps {
    className?: string
}

export default function RegisterBanner({ className = '' }: RegisterBannerProps) {
    const highlights = [
        'Tìm và kết nối với bạn bè dễ dàng',
        'Chia sẻ hình ảnh, tệp tin tức thì',
        'Trò chuyện an toàn trên mọi thiết bị',
    ]

    return (
        <div className={`relative flex flex-col justify-between overflow-hidden rounded-3xl bg-slate-900 p-8 text-white sm:p-10 ${className}`}>
            <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-blue-600/15 blur-2xl" />
            <div className="relative z-10">
                <div className="inline-flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
                        <MessageSquare className="h-5 w-5" />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-white">YumeChat</span>
                </div>
                <h2 className="mt-8 text-2xl font-bold tracking-tight text-white sm:text-3xl">Bắt đầu kết nối cùng YumeChat</h2>
                <p className="mt-2.5 text-sm text-slate-400">Tạo tài khoản để trò chuyện, chia sẻ khoảnh khắc và luôn gần bên những người bạn yêu quý.</p>
                <ul className="mt-8 space-y-3.5">
                    {highlights.map((item) => (
                        <li key={item} className="flex items-center gap-3 text-sm text-slate-300">
                            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-400">
                                <Check className="h-3 w-3 stroke-[3]" />
                            </div>
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="relative z-10 mt-10 text-xs text-slate-500">2026 YumeChat. Cùng nhau tạo nên những cuộc trò chuyện đáng nhớ.</div>
        </div>
    )
}
