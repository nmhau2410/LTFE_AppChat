import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { backupRestored } from '@/store/slices/userSlice'
import { applyStoredTheme } from '@/hooks/useTheme'
import { applyStoredFontSize } from '@/hooks/useFontSize'
import { applyBackup, exportBackup, parseBackupText, type Backup } from '@/utils/backup'

const muted = '[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]'
const btn = 'w-full flex items-center gap-3 px-4 py-3 border-0 border-b last:border-b-0 border-solid border-slate-200 dark:border-slate-800 bg-transparent text-left cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/60'
const ITEMS = ['Ghim, đã lưu, tắt thông báo, chặn', 'Tin đã ẩn, lịch sử đã xóa', 'Thẻ phân loại, biệt danh, hình nền', 'Trò chuyện ẩn và mã PIN', 'Câu trả lời nhanh, nhãn dán của tôi', 'Âm báo, hiệu ứng, không làm phiền', 'Hồ sơ, lịch sử cuộc gọi, thống kê', 'Giao diện sáng/tối, cỡ chữ']
export default function BackupTab() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser) ?? ''
    const fileRef = useRef<HTMLInputElement>(null)
    const [pending, setPending] = useState<Backup | null>(null)
    const isOther = Boolean(pending && pending.owner.toLowerCase() !== currentUser.toLowerCase())
    const handleDownload = () => {
        const date = new Date().toISOString().slice(0, 10)
        const url = URL.createObjectURL(new Blob([JSON.stringify(exportBackup(currentUser), null, 2)], { type: 'application/json' }))
        const a = document.createElement('a')
        a.href = url
        a.download = `yumechat-backup-${currentUser}-${date}.json`
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Đã tải file sao lưu')
    }
    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const backup = parseBackupText(await file.text().catch(() => ''))
        if (!backup) return toast.error('File không hợp lệ')
        setPending(backup)
    }
    const handleConfirm = () => {
        if (!pending || !currentUser) return
        try {
            applyBackup(pending, currentUser)
            dispatch(backupRestored({ user: currentUser }))
            applyStoredTheme()
            applyStoredFontSize()
            toast.success('Đã khôi phục cài đặt')
        } catch {
            toast.error('Không thể khôi phục, bộ nhớ trình duyệt có thể đã đầy')
        }
        setPending(null)
    }
    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Sao lưu & khôi phục</h2>
                <p className={muted}>Tải file sao lưu để cất giữ hoặc mang sang máy khác. Khi khôi phục, cài đặt hiện tại sẽ được thay bằng nội dung file.</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button type="button" onClick={handleDownload} className={btn}>
                    <i className="fa-solid fa-download w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span className="flex-1"><span className="block text-sm font-medium text-slate-800 dark:text-slate-100">Tải file sao lưu</span><span className="block text-xs text-slate-500 dark:text-slate-400">Lưu file .json về máy</span></span>
                    <i className="fa-solid fa-chevron-right text-xs text-slate-400" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => fileRef.current?.click()} className={btn}>
                    <i className="fa-solid fa-upload w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span className="flex-1"><span className="block text-sm font-medium text-slate-800 dark:text-slate-100">Khôi phục từ file</span><span className="block text-xs text-slate-500 dark:text-slate-400">Chọn file sao lưu đã tải</span></span>
                    <i className="fa-solid fa-chevron-right text-xs text-slate-400" aria-hidden="true" />
                </button>
            </div>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={(e) => void handleFile(e)} className="hidden" />
            <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:1.75rem_0_0.75rem]">Dữ liệu được sao lưu</h3>
            <ul className="m-0 p-0 list-none grid gap-x-6 gap-y-2 min-[640px]:grid-cols-2">
                {ITEMS.map((item) => <li key={item} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><i className="fa-solid fa-check text-xs text-slate-400" aria-hidden="true" />{item}</li>)}
            </ul>
            {pending && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPending(null)}>
                    <div role="dialog" aria-modal="true" aria-labelledby="backup-confirm-title" className="w-full max-w-sm flex flex-col gap-3 bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-5" onClick={(e) => e.stopPropagation()}>
                        <h3 id="backup-confirm-title" className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">{isOther ? 'Dữ liệu của tài khoản khác' : 'Khôi phục cài đặt'}</h3>
                        <p className="m-0 text-sm text-slate-600 dark:text-slate-300">{isOther ? <>Dữ liệu này của tài khoản <b>{pending.owner}</b>, vẫn nạp vào tài khoản <b>{currentUser}</b>?</> : 'Thay toàn bộ cài đặt hiện tại?'}</p>
                        <p className="m-0 text-xs text-slate-400">Sao lưu lúc {new Date(pending.time).toLocaleString('vi-VN')}</p>
                        <div className="flex justify-end gap-2 pt-1">
                            <button type="button" onClick={() => setPending(null)} className="px-4 py-2 rounded-lg border-0 bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">Hủy</button>
                            <button type="button" onClick={handleConfirm} className="px-4 py-2 rounded-lg border-0 text-sm font-semibold text-white cursor-pointer bg-blue-600 hover:bg-blue-700">{isOther ? 'Vẫn nạp' : 'Đồng ý'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
