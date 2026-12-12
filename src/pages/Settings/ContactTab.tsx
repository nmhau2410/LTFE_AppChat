const CONTACT_EMAIL = 'support@yumechat.app'
const FAQS = [
    { q: 'Làm sao để nhắn với người chưa có trong danh sách?', a: 'Gõ đúng tên tài khoản của người đó vào ô tìm kiếm ở danh sách chat. Đoạn chat chỉ hiện trong danh sách sau khi gửi tin nhắn đầu tiên.' },
    { q: 'Làm sao để tạo hoặc vào nhóm?', a: 'Bấm nút Tạo phòng hoặc Tham gia phòng ở đầu danh sách chat, rồi nhập tên phòng. Bạn cũng có thể vào nhóm qua link mời hoặc mã QR.' },
    { q: 'Gửi ảnh, tệp, tin nhắn thoại thế nào?', a: 'Dùng các nút cạnh ô nhập tin. Chụp ảnh, danh thiếp, vị trí và bình chọn nằm trong nút "…" trên thanh công cụ.' },
    { q: 'Vì sao tôi bị đăng xuất?', a: 'Phiên đăng nhập hết hạn sau 2 tiếng không có kết nối, hoặc bạn đã mở YumeChat ở tab hay thiết bị khác. Hãy đăng nhập lại.' },
    { q: 'Tin nhắn có bị mất khi tải lại trang không?', a: 'Không. Tin nhắn được lưu trên máy chủ và tải lại khi bạn mở đoạn chat.' },
    { q: 'Làm sao xem lại hướng dẫn sử dụng?', a: 'Bấm "Xem lại hướng dẫn" ở cuối menu Cài đặt.' },
]
export default function ContactTab() {
    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Liên hệ & Trợ giúp</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Câu hỏi thường gặp và cách liên hệ với nhóm phát triển YumeChat.</p>
            </div>
            <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0_0_0.75rem]">Câu hỏi thường gặp</h3>
            <div className="flex flex-col gap-2 pb-6 border-b border-slate-200 dark:border-slate-800">
                {FAQS.map((item) => (
                    <details key={item.q} className="group rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
                        <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-medium text-slate-800 dark:text-slate-100">
                            {item.q}
                            <i className="fa-solid fa-chevron-right text-slate-400 text-xs transition-transform group-open:rotate-90" aria-hidden="true" />
                        </summary>
                        <p className="mt-2 mb-0 text-[0.8125rem] leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
                    </details>
                ))}
            </div>
            <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:1.5rem_0_0.75rem]">Liên hệ</h3>
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0"><i className="fa-regular fa-envelope" aria-hidden="true" /></span>
                <div className="flex-1 min-w-0">
                    <p className="m-0 text-sm font-medium text-slate-800 dark:text-slate-100">Email hỗ trợ</p>
                    <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Góp ý, báo lỗi hoặc cần giúp đỡ. Thường phản hồi trong 1–2 ngày.</p>
                </div>
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-sm font-medium text-blue-600 dark:text-blue-400 no-underline hover:underline">{CONTACT_EMAIL}</a>
            </div>
            <p className="mt-6 mb-0 text-center text-xs text-slate-400">YumeChat · Phiên bản 1.0</p>
        </div>
    )
}
