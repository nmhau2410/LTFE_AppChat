import { Link } from 'react-router-dom'

export default function HomeFooter() {
    const productLinks = [
        { label: 'Chat trực tiếp', path: '#' },
        { label: 'Gọi nhóm', path: '#' },
        { label: 'Chia sẻ tệp', path: '#' },
        { label: 'Tiện ích bot', path: '#' },]
    const resourceLinks = [
        { label: 'Hướng dẫn nhanh', path: '/guide' },
        { label: 'Nhật ký cập nhật', path: '#' },
        { label: 'Trạng thái hệ thống', path: '#' },
        { label: 'Hỗ trợ', path: '/support' },]
    const policyLinks = [
        { label: 'Điều khoản sử dụng', path: '/terms' },
        { label: 'Quyền riêng tư', path: '/privacy' },
        { label: 'Bảo mật dữ liệu', path: '/security' },]
    return (
        <footer className="w-full border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300">
            <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8">
                <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
                    <div className="lg:col-span-2">
                        <Link to="/" className="inline-flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-blue-600 text-blue-600 dark:text-blue-400">
                                <i className="fa-regular fa-comment text-base"></i>
                            </div>
                            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">YumeChat</span>
                        </Link>
                        <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                            Kết nối bạn bè và xây dựng cộng đồng trong không gian tinh giản. Nền tảng hội thoại thuần khiết, mượt mà và an toàn.</p>
                        <div className="mt-6 flex items-center gap-3">
                            <a href="https://github.com" target="_blank" rel="noreferrer"
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                                aria-label="Github">
                                <i className="fa-brands fa-github text-sm"></i></a>
                            <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                                aria-label="Cộng đồng">
                                <i className="fa-solid fa-comments text-sm"></i>
                            </a>
                            <a href="#"
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100" aria-label="Chia sẻ">
                                <i className="fa-solid fa-share-nodes text-sm"></i>
                            </a>
                            <a href="https://youtube.com"
                                target="_blank" rel="noreferrer"
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                                aria-label="Youtube">
                                <i className="fa-brands fa-youtube text-sm"></i>
                            </a>
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Sản phẩm
                        </h4>
                        <ul className="mt-4 space-y-2.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                            {productLinks.map((item) => (
                                <li key={item.label}>
                                    <a href={item.path} className="transition hover:text-blue-600 dark:hover:text-blue-400">{item.label}</a>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Tài nguyên</h4>
                        <ul className="mt-4 space-y-2.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                            {resourceLinks.map((item) => (
                                <li key={item.label}>
                                    {item.path.startsWith('/') ? (<Link to={item.path} className="transition hover:text-blue-600 dark:hover:text-blue-400">{item.label}</Link>) : (
                                        <a href={item.path} className="transition hover:text-blue-600 dark:hover:text-blue-400">{item.label}</a>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-xs font-bold tracking-wider text-slate-900 dark:text-slate-100 uppercase">Chính sách
                        </h4>
                        <ul className="mt-4 space-y-2.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                            {policyLinks.map((item) => (
                                <li key={item.label}>
                                    {item.path.startsWith('/') ? (<Link to={item.path} className="transition hover:text-blue-600 dark:hover:text-blue-400">{item.label}</Link>) : (
                                    <a href={item.path} className="transition hover:text-blue-600 dark:hover:text-blue-400">{item.label}</a>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-8 sm:flex-row">
                    <p className="text-xs text-slate-500 dark:text-slate-400">© 2025 Yume Chat. Đồng hành và kết nối.</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <Link to="/terms" className="transition hover:text-slate-800 dark:hover:text-slate-100">Điều khoản</Link>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <Link to="/privacy" className="transition hover:text-slate-800 dark:hover:text-slate-100">Riêng tư</Link>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <Link to="/support" className="transition hover:text-slate-800 dark:hover:text-slate-100">Trợ giúp</Link>
                    </div>
                </div>
            </div>
        </footer>
    )
}

