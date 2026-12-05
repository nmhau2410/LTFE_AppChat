import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

export default function Support() {
    useEffect(() => {window.scrollTo(0, 0)}, [])
    return (<div className="flex min-h-screen flex-col bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100">
            <div className="border-b border-slate-200/80 dark:border-slate-800/80 shadow-2xs"><HomeNavbar /></div>
            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8 sm:px-8 sm:py-12">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-8">
                    <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 transition hover:text-blue-700 dark:hover:text-blue-300">
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                        <span>Quay lại trang chủ</span>
                    </Link>
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Trung tâm hỗ trợ</h1>
                            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">Hướng dẫn sử dụng nhanh và giải đáp các câu hỏi thường gặp khi trò chuyện trên YumeChat.</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">Cập nhật: 04/12/2026</span>
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/70 p-5">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">
                                <li><a href="#getting-started" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">1. Đăng ký và đăng nhập</a></li>
                                <li><a href="#chat-rooms" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">2. Nhắn tin và phòng nhóm</a></li>
                                <li><a href="#media-format" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">3. Định dạng và tệp đính kèm</a></li>
                                <li><a href="#connection" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">4. Xử lý sự cố kết nối</a></li>
                                <li><a href="#contact" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">5. Thông tin liên hệ</a></li>
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">
                        <section id="getting-started" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">1. Đăng ký và đăng nhập</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Vào trang <Link to="/register" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Đăng ký</Link> để tạo tài khoản mới bằng tên đăng nhập (chữ cái, số, dấu gạch dưới) và mật khẩu.</li>
                                <li>Sau khi tạo tài khoản, truy cập <Link to="/login" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Đăng nhập</Link> để vào không gian trò chuyện. Phiên đăng nhập sẽ tự động khôi phục khi bạn tải lại trang.</li>
                            </ul>
                        </section>
                        <section id="chat-rooms" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2. Nhắn tin và phòng nhóm</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li><strong>Trò chuyện 1-1:</strong> Dùng thanh tìm kiếm ở cột trái hoặc mục Danh bạ để tìm tên tài khoản bạn bè và bắt đầu nhắn tin.</li>
                                <li><strong>Tạo và tham gia phòng:</strong> Nhấn biểu tượng tạo phòng hoặc tham gia phòng ở đầu danh sách hội thoại, hoặc mở trực tiếp đường dẫn lời mời nhóm.</li>
                                <li><strong>Xem thông tin hội thoại:</strong> Nhấn nút mở thanh thông tin bên phải khung chat để xem danh sách thành viên và kho ảnh/tệp đã gửi.</li>
                            </ul>
                        </section>
                        <section id="media-format" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">3. Định dạng và tệp đính kèm</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Hỗ trợ định dạng văn bản ngay trên thanh công cụ: Tiêu đề, in đậm (Ctrl+B), in nghiêng (Ctrl+I), gạch chân (Ctrl+U), gạch ngang, trích dẫn, chèn mã và danh sách.</li>
                                <li>Hỗ trợ gửi hình ảnh, tệp tin, biểu cảm Emoji và nhãn dán động trong cả hội thoại cá nhân lẫn nhóm.</li>
                                <li>Nhấn <strong>Enter</strong> để gửi tin nhắn nhanh, hoặc <strong>Shift + Enter</strong> để xuống dòng.</li>
                            </ul>
                        </section>
                        <section id="connection" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">4. Xử lý sự cố kết nối</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>Khi mạng bị gián đoạn, YumeChat sẽ hiển thị thanh thông báo kết nối lại và giữ lại các tin nhắn đang chờ để tự động gửi khi có mạng trở lại.</p>
                                <p>Nếu không thể tải lịch sử tin nhắn trong phòng nhóm, hãy kiểm tra xem bạn đã nhấn <strong>Tham gia phòng ngay</strong> hay chưa, hoặc thử tải lại trang (F5).</p>
                            </div>
                        </section>
                        <section id="contact" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">5. Thông tin liên hệ</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>Bạn có thể xem thêm quy định sử dụng tại <Link to="/terms" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Điều khoản sử dụng</Link> và <Link to="/privacy" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Quyền riêng tư</Link>.</p>
                                <p>Nếu phát hiện lỗi hiển thị hoặc cần hỗ trợ kỹ thuật, vui lòng liên hệ nhóm phát triển YumeChat.</p>
                            </div>
                        </section>
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
