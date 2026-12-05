import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

export default function Terms() {
    useEffect(() => {window.scrollTo(0, 0)}, [])
    return (<div className="flex min-h-screen flex-col bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100">
            <div className="border-b border-slate-200/80 dark:border-slate-800/80 shadow-2xs"><HomeNavbar /></div>
            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 sm:px-8 sm:py-12">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-8"><Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 transition hover:text-blue-700 dark:hover:text-blue-300">
                    <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                    <span>Quay lại trang chủ</span>
                    </Link>
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div><h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Điều khoản sử dụng</h1>
                            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">Các quy định cơ bản khi sử dụng ứng dụng nhắn tin YumeChat nhằm đảm bảo trải nghiệm an toàn, văn minh và tôn trọng lẫn nhau.</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">Cập nhật: 04/12/2026</span>
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/70 p-5">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">
                                <li><a href="#acceptance" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">1. Chấp nhận điều khoản</a></li>
                                <li><a href="#account" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">2. Tài khoản người dùng</a></li>
                                <li><a href="#conduct" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">3. Quy tắc khi trò chuyện</a></li>
                                <li><a href="#content" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">4. Nội dung và tệp đính kèm</a></li>
                                <li><a href="#changes" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">5. Thay đổi điều khoản</a></li>
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">
                        <section id="acceptance" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">1. Chấp nhận điều khoản</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>Khi truy cập, đăng ký tài khoản hoặc sử dụng ứng dụng nhắn tin trực tuyến YumeChat, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ các Điều khoản sử dụng này.</p>
                                <p>Nếu bạn không đồng ý với bất kỳ nội dung nào trong điều khoản, vui lòng ngừng sử dụng dịch vụ.</p>
                            </div>
                        </section>
                        <section id="account" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2. Tài khoản người dùng</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Tên đăng nhập chỉ sử dụng các ký tự hợp lệ (chữ cái, chữ số, dấu gạch dưới) và không giả mạo cá nhân hoặc tổ chức khác.</li>
                                <li>Bạn chịu trách nhiệm bảo mật mật khẩu và phiên đăng nhập trên thiết bị của mình.</li>
                                <li>Vui lòng đăng xuất sau khi sử dụng YumeChat trên máy tính công cộng hoặc thiết bị dùng chung.</li>
                            </ul>
                        </section>
                        <section id="conduct" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">3. Quy tắc khi trò chuyện</h2>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Nhằm xây dựng môi trường trò chuyện văn minh trong hội thoại cá nhân và phòng nhóm, người dùng cam kết không:</p>
                            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Gửi tin nhắn rác (spam), nội dung lừa đảo, mã độc hoặc liên kết gây hại cho người khác.</li>
                                <li>Chia sẻ hình ảnh, tệp tin hoặc nội dung vi phạm pháp luật, bản quyền hay thuần phong mỹ tục.</li>
                                <li>Quấy rối, xúc phạm hoặc xâm phạm quyền riêng tư của thành viên khác.</li>
                            </ul>
                        </section>
                        <section id="content" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">4. Nội dung và tệp đính kèm</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>Bạn giữ quyền sở hữu đối với tin nhắn, hình ảnh và tệp tin mà bạn gửi qua YumeChat, đồng thời chịu trách nhiệm về tính hợp pháp của các nội dung đó.</p>
                                <p>Ứng dụng sử dụng dịch vụ lưu trữ bên thứ ba để tải và hiển thị hình ảnh, tệp đính kèm trong khung trò chuyện nhằm đảm bảo tốc độ ổn định.</p>
                            </div>
                        </section>
                        <section id="changes" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">5. Thay đổi điều khoản</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>YumeChat có thể nâng cấp tính năng, điều chỉnh giao diện hoặc cập nhật Điều khoản sử dụng theo từng giai đoạn phát triển.</p>
                                <p>Các thay đổi mới nhất sẽ luôn được công bố công khai tại trang này.</p>
                            </div>
                        </section>
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
