import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

const TERMS_SECTIONS = [
    {id: 'acceptance', title: 'Chấp nhận điều khoản', icon: 'fa-check-double',
        paragraphs: ['Khi truy cập, đăng ký tài khoản hoặc sử dụng ứng dụng nhắn tin trực tuyến YumeChat, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ các Điều khoản sử dụng này.', 'Nếu bạn không đồng ý với bất kỳ nội dung nào trong điều khoản, vui lòng ngừng sử dụng dịch vụ.',],},
    {id: 'account', title: 'Tài khoản người dùng', icon: 'fa-user-check', bullets: ['Tên đăng nhập chỉ sử dụng các ký tự hợp lệ (chữ cái, chữ số, dấu gạch dưới) và không giả mạo cá nhân hoặc tổ chức khác.', 'Bạn chịu trách nhiệm bảo mật mật khẩu và phiên đăng nhập trên thiết bị của mình.', 'Vui lòng đăng xuất sau khi sử dụng YumeChat trên máy tính công cộng hoặc thiết bị dùng chung.',],},
    {id: 'conduct', title: 'Quy tắc ứng xử khi trò chuyện', icon: 'fa-comments',
        paragraphs: ['Nhằm xây dựng môi trường trò chuyện văn minh trong hội thoại cá nhân và phòng nhóm, người dùng cam kết không:',],
        bullets: ['Gửi tin nhắn rác (spam), nội dung lừa đảo, mã độc hoặc liên kết gây hại cho người khác.', 'Chia sẻ hình ảnh, tệp tin hoặc nội dung vi phạm pháp luật, bản quyền hay thuần phong mỹ tục.', 'Quấy rối, xúc phạm hoặc xâm phạm quyền riêng tư của thành viên khác.',],},
    {id: 'content', title: 'Nội dung và tệp đính kèm', icon: 'fa-paperclip', paragraphs: ['Bạn giữ quyền sở hữu đối với tin nhắn, hình ảnh và tệp tin mà bạn gửi qua YumeChat, đồng thời chịu trách nhiệm về tính hợp pháp của các nội dung đó.', 'Ứng dụng sử dụng dịch vụ lưu trữ bên thứ ba để tải và hiển thị hình ảnh, tệp đính kèm trong khung trò chuyện nhằm đảm bảo tốc độ ổn định.',],},
    {id: 'availability', title: 'Cập nhật và thay đổi điều khoản', icon: 'fa-rotate',
        paragraphs: ['YumeChat có thể nâng cấp tính năng, điều chỉnh giao diện hoặc cập nhật Điều khoản sử dụng theo từng giai đoạn phát triển.', 'Các thay đổi mới nhất sẽ luôn được công bố công khai tại trang này.',],},]

export default function Terms() {
    useEffect(() => {window.scrollTo({ top: 0, behavior: 'auto' })}, [])
    return (<div className="flex min-h-screen flex-col bg-slate-50 text-slate-900"><HomeNavbar />
            <section className="border-y border-slate-200/80 bg-gradient-to-b from-[#eff5ff] to-white">
                <div className="mx-auto max-w-5xl px-6 py-10 sm:px-8 sm:py-14">
                    <Link to="/" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-blue-600 transition hover:text-blue-700">
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />Quay lại trang chủ
                    </Link>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700 uppercase">Chính sách</span>
                        <span className="text-xs text-slate-500">Cập nhật lần cuối: 04/12/2026</span>
                    </div>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0a388a] sm:text-4xl">Điều khoản sử dụng</h1>
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">Các quy định cơ bản khi sử dụng nền tảng nhắn tin YumeChat nhằm đảm bảo trải nghiệm an toàn, minh bạch và tôn trọng lẫn nhau.</p>
                </div>
            </section>
            <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:px-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">{TERMS_SECTIONS.map((section, index) => (
                                    <li key={section.id}><a href={`#${section.id}`} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700">
                                        <span className="font-semibold text-blue-600">{index + 1}.</span><span>{section.title}</span></a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">{TERMS_SECTIONS.map((section, index) => (
                            <article key={section.id} id={section.id} className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm text-blue-600">
                                        <i className={`fa-solid ${section.icon}`} aria-hidden="true" />
                                    </div>
                                    <h2 className="text-lg font-bold text-slate-900">{index + 1}. {section.title}</h2>
                                </div>
                                <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">{section.paragraphs?.map((paragraph, pIdx) => (<p key={pIdx}>{paragraph}</p>))}{section.bullets && (
                                        <ul className="list-disc space-y-2 pl-5">{section.bullets.map((bullet, bIdx) => (<li key={bIdx}>{bullet}</li>))}</ul>)}
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}

