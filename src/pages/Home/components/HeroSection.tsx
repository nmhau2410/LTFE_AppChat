import { Link } from 'react-router-dom'
import heroBanner from '@/assets/home/hero-banner.png'

export default function HeroSection() {
    return (
        <section className="py-8 sm:py-12 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-6 lg:pr-4">
                    <h1 className="text-3xl font-black tracking-tight text-[#0a388a] dark:text-blue-300 sm:text-4xl lg:text-5xl lg:leading-[1.15]">
                        KHÔNG GIAN TRÒ CHUYỆN<br />ẤM ÁP DÀNH CHO BẠN
                    </h1>
                    <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                        Một góc nhỏ bình yên giúp bạn dễ dàng trò chuyện, sẻ chia tâm tư cùng người ấy hay nhóm bạn thân. Bất kể khoảng cách địa lý, YumeChat mang mọi người đến gần nhau hơn qua những cuộc hẹn ngọt ngào mỗi ngày.</p>
                    <div className="mt-8">
                        <Link to="/login"
                            className="inline-flex items-center justify-center rounded-lg bg-[#0f4bd8] px-8 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                            Đăng nhập </Link>
                    </div>
                </div>
                <div className="lg:col-span-6">
                    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#eff4fe] dark:bg-slate-900 p-6 sm:p-10">
                        <img src={heroBanner} alt="YumeChat Không gian trò chuyện"
                            className="relative z-10 w-full max-w-lg object-contain drop-shadow-sm"/>
                        <div className="pointer-events-none absolute -bottom-6 flex items-center justify-center gap-3">
                            <span className="h-14 w-14 rounded-full bg-[#1e824c]"></span>
                            <span className="h-20 w-20 rounded-full bg-[#1e824c]"></span>
                            <span className="h-16 w-16 rounded-full bg-[#1e824c]"></span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

