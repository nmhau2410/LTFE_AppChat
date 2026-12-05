import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeNavbar from '@/pages/Home/components/HomeNavbar'
import HomeFooter from '@/pages/Home/components/HomeFooter'

const sections = [
    { id: 'account', title: '1. Đăng ký và đăng nhập' },
    { id: 'direct-message', title: '2. Nhắn tin cá nhân' },
    { id: 'groups', title: '3. Tạo nhóm, vào nhóm, rời nhóm' },
    { id: 'attachments', title: '4. Gửi ảnh, video, tệp, sticker, emoji' },
    { id: 'formatting', title: '5. Định dạng chữ' },
    { id: 'shortcuts', title: '6. Phím tắt' },
]

const attachmentItems = [
    { icon: 'fa-regular fa-image', name: 'Ảnh và video', description: 'Nhấn biểu tượng hình ảnh trong khung soạn tin, chọn một hoặc nhiều ảnh/video từ máy. Bạn có thể xem trước, bỏ bớt tệp và thêm chú thích trước khi gửi.' },
    { icon: 'fa-solid fa-paperclip', name: 'Tệp tin', description: 'Nhấn biểu tượng kẹp giấy để đính kèm tài liệu. Người nhận có thể bấm vào tệp trong đoạn chat để tải xuống.' },
    { icon: 'fa-regular fa-note-sticky', name: 'Nhãn dán (sticker)', description: 'Nhấn biểu tượng nhãn dán, chọn một sticker và tin nhắn sẽ được gửi ngay.' },
    { icon: 'fa-regular fa-face-smile', name: 'Biểu cảm (emoji)', description: 'Nhấn biểu tượng mặt cười để chèn emoji vào nội dung đang soạn. Khi khung soạn tin trống, nút gửi sẽ gửi nhanh biểu tượng thích.' },
]

const formattingItems = [
    { label: 'B', className: 'font-black', name: 'In đậm', hint: 'Ctrl + B' },
    { label: 'I', className: 'italic font-serif font-semibold', name: 'In nghiêng', hint: 'Ctrl + I' },
    { label: 'U', className: 'underline underline-offset-2 font-bold', name: 'Gạch chân', hint: 'Ctrl + U' },
    { label: 'S', className: 'line-through font-bold', name: 'Gạch ngang', hint: 'Thanh công cụ' },
    { label: 'H', className: 'font-extrabold', name: 'Tiêu đề', hint: 'Thanh công cụ' },
    { label: '“', className: 'font-bold', name: 'Trích dẫn', hint: 'Thanh công cụ' },
    { label: '</>', className: 'font-mono text-xs font-bold', name: 'Chèn mã', hint: 'Thanh công cụ' },
    { label: '•', className: 'font-bold', name: 'Danh sách', hint: 'Dấu đầu dòng hoặc đánh số' },
]

const shortcuts = [
    { keys: ['Enter'], action: 'Gửi tin nhắn' },
    { keys: ['Shift', 'Enter'], action: 'Xuống dòng trong tin nhắn' },
    { keys: ['Ctrl', 'B'], action: 'Bật/tắt in đậm' },
    { keys: ['Ctrl', 'I'], action: 'Bật/tắt in nghiêng' },
    { keys: ['Ctrl', 'U'], action: 'Bật/tắt gạch chân' },
]

export default function QuickGuide() {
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
                            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Hướng dẫn nhanh</h1>
                            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">Các thao tác cơ bản để bắt đầu trò chuyện, quản lý nhóm và soạn tin nhắn trên YumeChat.</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">Cập nhật: 04/12/2026</span>
                    </div>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <aside className="lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/70 p-5">
                            <h2 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Mục lục</h2>
                            <ul className="mt-3 space-y-1.5 text-sm">
                                {sections.map((section) => (
                                    <li key={section.id}><a href={`#${section.id}`} className="block rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 transition hover:bg-white dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400">{section.title}</a></li>
                                ))}
                            </ul>
                        </div>
                    </aside>
                    <div className="space-y-6 lg:col-span-8">
                        <section id="account" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">1. Đăng ký và đăng nhập</h2>
                            <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">Đăng ký tài khoản</h3>
                            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Mở trang <Link to="/register" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Đăng ký</Link>.</li>
                                <li>Nhập tên đăng nhập, chỉ gồm chữ cái, số và dấu gạch dưới (<code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs">_</code>).</li>
                                <li>Nhập mật khẩu và nhập lại mật khẩu ở ô xác nhận cho trùng khớp.</li>
                                <li>Nhấn nút đăng ký. Khi tạo thành công, bạn sẽ được chuyển sang trang đăng nhập.</li>
                            </ol>
                            <h3 className="mt-5 text-sm font-semibold text-slate-800 dark:text-slate-100">Đăng nhập</h3>
                            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Mở trang <Link to="/login" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Đăng nhập</Link>.</li>
                                <li>Nhập tên đăng nhập và mật khẩu đã đăng ký, sau đó nhấn nút đăng nhập.</li>
                                <li>Bạn sẽ được đưa vào trang chat. Phiên đăng nhập được tự động khôi phục khi tải lại trang.</li>
                            </ol>
                        </section>
                        <section id="direct-message" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2. Nhắn tin cá nhân</h2>
                            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Vào mục <strong>Danh bạ</strong> ở thanh điều hướng bên trái.</li>
                                <li>Nhập chính xác tên đăng nhập của người muốn trò chuyện vào ô <strong>Nhập tên đăng nhập...</strong> rồi xác nhận.</li>
                                <li>Nếu tài khoản tồn tại, đoạn chat với người đó sẽ được mở. Những người đã từng nhắn tin có sẵn nút <strong>Nhắn tin</strong> trong danh bạ.</li>
                                <li>Soạn nội dung ở khung phía dưới và nhấn <strong>Enter</strong> hoặc nút gửi.</li>
                            </ol>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Mục <strong>Cloud của tôi</strong> trong danh sách hội thoại là nơi bạn tự gửi tin nhắn, ảnh hoặc tệp để lưu lại cho riêng mình.</p>
                        </section>
                        <section id="groups" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">3. Tạo nhóm, vào nhóm, rời nhóm</h2>
                            <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">Tạo nhóm</h3>
                            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Trong trang chat, nhấn nút <strong>Tạo phòng</strong> ở đầu danh sách hội thoại.</li>
                                <li>Nhập tên nhóm, có thể chọn thêm ảnh đại diện cho nhóm.</li>
                                <li>Nhấn <strong>Tạo nhóm</strong>. Bạn trở thành chủ phòng và nhóm xuất hiện trong danh sách hội thoại.</li>
                            </ol>
                            <h3 className="mt-5 text-sm font-semibold text-slate-800 dark:text-slate-100">Vào nhóm</h3>
                            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Nhấn nút <strong>Tham gia phòng</strong> ở đầu danh sách hội thoại.</li>
                                <li>Nhập tên phòng hoặc dán liên kết mời, sau đó nhấn <strong>Tham gia</strong>.</li>
                                <li>Bạn cũng có thể mở trực tiếp liên kết mời do thành viên trong nhóm chia sẻ. Liên kết này được sao chép tại thanh thông tin nhóm.</li>
                            </ol>
                            <h3 className="mt-5 text-sm font-semibold text-slate-800 dark:text-slate-100">Rời nhóm</h3>
                            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
                                <li>Mở nhóm cần rời và mở thanh thông tin hội thoại ở bên phải.</li>
                                <li>Nhấn <strong>Rời nhóm</strong> và xác nhận.</li>
                            </ol>
                            <p className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm leading-6 text-amber-800 dark:text-amber-200">
                                <i className="fa-solid fa-circle-exclamation mr-2" aria-hidden="true" />
                                Chủ phòng không thể rời nhóm do mình tạo.
                            </p>
                        </section>
                        <section id="attachments" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">4. Gửi ảnh, video, tệp, sticker, emoji</h2>
                            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {attachmentItems.map((item) => (
                                    <li key={item.name} className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/70 p-4">
                                        <div className="flex items-center gap-2.5">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                                                <i className={item.icon} aria-hidden="true" />
                                            </span>
                                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.name}</span>
                                        </div>
                                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.description}</p>
                                    </li>
                                ))}
                            </ul>
                        </section>
                        <section id="formatting" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">5. Định dạng chữ</h2>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Bôi đen đoạn chữ cần định dạng rồi chọn nút tương ứng trên thanh công cụ phía trên khung soạn tin, hoặc bật định dạng trước khi gõ. Nhấn lại nút đó để tắt định dạng.</p>
                            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {formattingItems.map((item) => (
                                    <li key={item.name} className="flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 px-3.5 py-2.5">
                                        <span className={`flex h-8 min-w-8 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 text-sm text-slate-700 dark:text-slate-200 ${item.className}`}>{item.label}</span>
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.name}</span>
                                        <span className="ml-auto text-xs text-slate-400">{item.hint}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Thanh công cụ còn có nút căn lề và chèn liên kết.</p>
                        </section>
                        <section id="shortcuts" className="scroll-mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">6. Phím tắt</h2>
                            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Các phím tắt hoạt động khi con trỏ đang ở khung soạn tin. Trên macOS, dùng phím <strong>Cmd</strong> thay cho <strong>Ctrl</strong>.</p>
                            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                                        <tr>
                                            <th scope="col" className="px-4 py-2.5">Phím</th>
                                            <th scope="col" className="px-4 py-2.5">Chức năng</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {shortcuts.map((shortcut) => (
                                            <tr key={shortcut.action}>
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        {shortcut.keys.map((key, index) => (
                                                            <span key={key} className="inline-flex items-center gap-1.5">
                                                                {index > 0 && <span className="text-xs text-slate-400">+</span>}
                                                                <kbd className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-[0_1px_0_var(--color-slate-300)]">{key}</kbd>
                                                            </span>
                                                        ))}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{shortcut.action}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">Cần thêm trợ giúp? Xem <Link to="/support" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">Trung tâm hỗ trợ</Link>.</p>
                        </section>
                    </div>
                </div>
            </main>
            <HomeFooter />
        </div>
    )
}
