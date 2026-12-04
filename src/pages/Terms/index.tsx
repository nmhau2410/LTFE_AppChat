import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

export default function Terms() {useEffect(() => {window.scrollTo(0, 0)}, [])
    return (<div className="flex min-h-screen flex-col bg-white text-slate-800"><HomeNavbar />
            <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-8 sm:py-12">
                <div className="border-b border-slate-200 pb-6">
                    <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-blue-600">
                        <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
                        <span>Quay lại trang chủ</span>
                    </Link>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Điều khoản sử dụng</h1>
                    <p className="mt-2 text-sm text-slate-500">Cập nhật lần cuối: 04/12/2026</p>
                </div>
                <div className="mt-8 space-y-8 text-sm leading-7 text-slate-600">
                    <section><h2 className="text-lg font-semibold text-slate-900">1. Chấp nhận điều khoản</h2>
                        <p className="mt-2">Khi truy cập, đăng ký tài khoản hoặc sử dụng ứng dụng nhắn tin YumeChat, bạn đồng ý tuân thủ các điều khoản được nêu tại trang này. Nếu bạn không đồng ý với bất kỳ nội dung nào, vui lòng ngừng sử dụng dịch vụ.</p>
                    </section>
                    <section><h2 className="text-lg font-semibold text-slate-900">2. Tài khoản người dùng</h2>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5">
                            <li>Tên đăng nhập chỉ gồm chữ cái, số và dấu gạch dưới, không giả mạo người khác.</li>
                            <li>Người dùng tự chịu trách nhiệm bảo mật mật khẩu và thiết bị đăng nhập của mình.</li>
                            <li>Nên đăng xuất sau khi sử dụng YumeChat trên máy tính công cộng hoặc thiết bị dùng chung.</li>
                        </ul>
                    </section>
                    <section>
                        <h2 className="text-lg font-semibold text-slate-900">3. Quy tắc khi trò chuyện</h2>
                        <p className="mt-2">Để giữ môi trường trò chuyện lịch sự trong các cuộc hội thoại cá nhân và phòng nhóm, người dùng không được:</p>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5">
                            <li>Gửi tin nhắn rác (spam), nội dung lừa đảo hoặc liên kết chứa mã độc.</li>
                            <li>Chia sẻ hình ảnh, tệp tin hay nội dung vi phạm pháp luật và bản quyền.</li>
                            <li>Quấy rối, xúc phạm hoặc làm phiền các thành viên khác trong phòng chat.</li>
                        </ul>
                    </section>
                    <section>
                        <h2 className="text-lg font-semibold text-slate-900">4. Nội dung và tệp đính kèm</h2>
                        <p className="mt-2">Bạn giữ quyền sở hữu đối với các tin nhắn, hình ảnh và tệp tin đã gửi trên YumeChat, đồng thời chịu trách nhiệm về tính hợp pháp của những nội dung này. Hình ảnh và tệp đính kèm được lưu trữ qua dịch vụ bên thứ ba để đảm bảo tốc độ hiển thị ổn định.</p>
                    </section>
                    <section>
                        <h2 className="text-lg font-semibold text-slate-900">5. Thay đổi điều khoản</h2>
                        <p className="mt-2">YumeChat có thể cập nhật nội dung điều khoản khi bổ sung hoặc thay đổi tính năng của ứng dụng. Phiên bản mới nhất sẽ luôn được hiển thị tại trang này.</p>
                    </section>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
