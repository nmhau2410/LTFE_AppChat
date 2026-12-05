import { Link } from 'react-router-dom'

export default function CtaSection() {
    return (
        <section className="pb-16 pt-6 sm:pb-20">
            <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[#eff5ff] dark:bg-slate-900 p-6 sm:p-8 md:flex-row lg:px-10 lg:py-8">
                <div className="text-left">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">Sẵn sàng để bắt đầu hành trình trò chuyện?</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                        Không cần cài đặt phức tạp. Mở trình duyệt và tham gia phòng chat cùng bạn bè trong chưa đầy 30 giây.</p>
                </div>

                <Link
                    to="/login"
                    className="inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-[#0f4bd8] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                    <i className="fa-solid fa-right-to-bracket text-sm"></i>
                    <span>Tham gia ngay</span>
                </Link>
            </div>
        </section>
    )
}

