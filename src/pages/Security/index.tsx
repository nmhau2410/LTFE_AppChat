import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

export default function Security() {
    useEffect(() => {window.scrollTo(0, 0)}, [])
    return (<div className="flex min-h-screen flex-col bg-white text-slate-800">
            <div className="border-b border-slate-200/80 shadow-2xs"><HomeNavbar /></div>
            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 sm:px-8 sm:py-12">
                <div className="border-b border-slate-200 pb-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 transition hover:text-blue-700">
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                        <span>Quay lại trang chủ</span>
                    </Link>
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Bảo mật dữ liệu</h1>
                            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">Các biện pháp kỹ thuật và nguyên tắc bảo vệ phiên đăng nhập, đường truyền và dữ liệu trò chuyện trên YumeChat.</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">Cập nhật: 05/12/2026</span>
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">
                                <li><a href="#transport" className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-blue-600">1. Bảo mật đường truyền</a></li>
                                <li><a href="#session" className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-blue-600">2. Quản lý phiên đăng nhập</a></li>
                                <li><a href="#access-control" className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-blue-600">3. Kiểm soát truy cập</a></li>
                                <li><a href="#links-files" className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-blue-600">4. An toàn liên kết và tệp tin</a></li>
                                <li><a href="#tips" className="block rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-blue-600">5. Khuyến nghị bảo mật</a></li>
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">
                        <section id="transport" className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">1. Bảo mật đường truyền</h2>
                            <p className="mt-3 text-sm leading-7 text-slate-600">Toàn bộ dữ liệu trao đổi giữa ứng dụng YumeChat và máy chủ được truyền qua giao thức bảo mật <strong>HTTPS</strong> và <strong>WSS (WebSocket Secure)</strong> nhằm hạn chế nguy cơ nghe lén hoặc chỉnh sửa dữ liệu trên đường truyền.</p>
                        </section>
                        <section id="session" className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">2. Quản lý phiên đăng nhập</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600">
                                <li>YumeChat sử dụng mã phiên làm việc để tự động khôi phục kết nối mà không lưu mật khẩu dạng văn bản thuần trên trình duyệt.</li>
                                <li>Khi phiên hết hạn hoặc không hợp lệ, hệ thống tự động ngắt trạng thái đăng nhập và yêu cầu xác thực lại.</li>
                                <li>Khi bạn chọn <strong>Đăng xuất</strong>, dữ liệu phiên làm việc trên thiết bị hiện tại sẽ được dọn sạch.</li>
                            </ul>
                        </section>
                        <section id="access-control" className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">3. Kiểm soát truy cập</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600">
                                <li>Các trang nội bộ như Khung chat, Danh bạ và Cài đặt chỉ cho phép truy cập sau khi đã xác thực tài khoản.</li>
                                <li>Trong phòng chat nhóm, người dùng chỉ xem được lịch sử tin nhắn và danh sách thành viên sau khi tham gia phòng.</li>
                            </ul>
                        </section>
                        <section id="links-files" className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">4. An toàn liên kết và tệp tin</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600">
                                <p>Các liên kết bên ngoài trong tin nhắn được mở ở tab mới với thuộc tính bảo vệ an toàn để tránh rò rỉ thông tin trang gốc.</p>
                                <p>Người dùng nên kiểm tra kỹ nguồn gửi trước khi tải xuống tệp đính kèm hoặc nhấn vào đường dẫn lạ.</p>
                            </div>
                        </section>
                        <section id="tips" className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">5. Khuyến nghị bảo mật</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600">
                                <li>Đặt mật khẩu đủ mạnh và không dùng chung với các tài khoản quan trọng khác.</li>
                                <li>Không chia sẻ mật khẩu cho bất kỳ ai qua tin nhắn trò chuyện.</li>
                                <li>Luôn đăng xuất sau khi sử dụng ứng dụng trên máy tính công cộng hoặc thiết bị mượn.</li>
                            </ul>
                        </section>
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
