import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

export default function Privacy() {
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
                            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Quyền riêng tư</h1>
                            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">Cách YumeChat thu thập, lưu trữ và bảo vệ thông tin tài khoản cũng như dữ liệu trò chuyện của bạn trong quá trình sử dụng ứng dụng.</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">Cập nhật: 04/12/2026</span>
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/70 p-5">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">
                                <li><a href="#collected-info" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">1. Thông tin được thu thập</a></li>
                                <li><a href="#usage" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">2. Mục đích sử dụng dữ liệu</a></li>
                                <li><a href="#local-storage" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">3. Lưu trữ trên trình duyệt</a></li>
                                <li><a href="#third-party" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">4. Chia sẻ với bên thứ ba</a></li>
                                <li><a href="#user-rights" className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">5. Quyền kiểm soát của bạn</a></li>
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">
                        <section id="collected-info" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">1. Thông tin được thu thập</h2>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">YumeChat chỉ sử dụng các thông tin tối thiểu cần thiết để cung cấp dịch vụ nhắn tin:</p>
                            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li><strong>Thông tin tài khoản:</strong> Tên đăng nhập và mã xác thực phiên làm việc.</li>
                                <li><strong>Dữ liệu hội thoại:</strong> Tin nhắn văn bản, danh sách phòng nhóm và các tệp hoặc hình ảnh bạn gửi.</li>
                                <li><strong>Trạng thái kết nối:</strong> Trạng thái trực tuyến (Online/Offline) để hiển thị cho bạn bè trong danh bạ và khung chat.</li>
                            </ul>
                        </section>
                        <section id="usage" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2. Mục đích sử dụng dữ liệu</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Duy trì kết nối thời gian thực để gửi và nhận tin nhắn tức thì.</li>
                                <li>Đồng bộ lịch sử hội thoại cá nhân, phòng chat nhóm và kho tệp phương tiện.</li>
                                <li>Tự động khôi phục phiên đăng nhập khi bạn tải lại trang hoặc khi mạng tạm gián đoạn.</li>
                            </ul>
                        </section>
                        <section id="local-storage" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">3. Lưu trữ trên trình duyệt</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>Một số dữ liệu như mã phiên đăng nhập, tùy chọn giao diện và danh sách hội thoại gần đây được lưu tạm trên trình duyệt nhằm tăng tốc độ tải trang.</p>
                                <p>Khi bạn nhấn <strong>Đăng xuất</strong>, thông tin phiên đăng nhập trên thiết bị hiện tại sẽ được xóa bỏ.</p>
                            </div>
                        </section>
                        <section id="third-party" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">4. Chia sẻ với bên thứ ba</h2>
                            <div className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <p>YumeChat không bán, trao đổi hoặc chia sẻ thông tin cá nhân của người dùng cho mục đích quảng cáo.</p>
                                <p>Hình ảnh và tệp đính kèm do bạn chủ động gửi đi được tải lên dịch vụ lưu trữ bên thứ ba để tạo đường dẫn hiển thị ổn định trong cuộc trò chuyện.</p>
                            </div>
                        </section>
                        <section id="user-rights" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">5. Quyền kiểm soát của bạn</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Bạn có thể tùy chỉnh thông tin hiển thị và giao diện ứng dụng trong mục Cài đặt.</li>
                                <li>Bạn có toàn quyền chọn tham gia hoặc rời khỏi các phòng trò chuyện nhóm.</li>
                                <li>Bạn có thể đăng xuất bất kỳ lúc nào để kết thúc phiên làm việc trên thiết bị đang dùng.</li>
                            </ul>
                        </section>
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
