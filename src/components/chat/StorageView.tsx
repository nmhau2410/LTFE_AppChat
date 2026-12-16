import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAppSelector } from '@/store/hooks'
import { getDisplayName } from '@/store/slices/uiSlice'
import { parseDateSafe } from '@/store/slices/chatSlice'
import { downloadFile, extractMessageContent, formatFileSize, getFileIconInfo, getLinksFromMessages, parseSystemMessage, type MediaItem } from '@/utils/messageUtil'
import ImageModal from '@/components/common/ImageModal'

export type StorageTab = 'media' | 'files' | 'links'
type StorageMessage = { mes: string; name: string; createAt: string; sendFailed?: boolean }
interface StorageViewProps { messages: StorageMessage[]; tab: StorageTab; wide?: boolean; isHistoryComplete: boolean; onTabChange: (tab: StorageTab) => void; onBack: () => void }
const TABS: { key: StorageTab; label: string }[] = [{ key: 'media', label: 'Ảnh/Video' }, { key: 'files', label: 'Files' }, { key: 'links', label: 'Links' }]
const getDayLabel = (time: number) => {
    const d = new Date(time)
    return `Ngày ${d.getDate()} Tháng ${d.getMonth() + 1}${d.getFullYear() !== new Date().getFullYear() ? `, ${d.getFullYear()}` : ''}`
}
const selectClass = (active: boolean) => `flex-1 min-w-0 h-8 px-3 rounded-full border text-xs outline-none cursor-pointer ${active ? 'border-slate-300 bg-white text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`
export default function StorageView({ messages, tab, wide, isHistoryComplete, onTabChange, onBack }: StorageViewProps) {
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const [sender, setSender] = useState('')
    const [range, setRange] = useState<'all' | 'today' | '7' | '30' | 'custom'>('all')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [now] = useState(() => Date.now())
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
    const valid = messages.filter((m) => !m.sendFailed && !parseSystemMessage(m.mes).isSystem)
    const attachments = valid.flatMap((m) => extractMessageContent(m.mes).attachments.map((a) => ({ ...a, sender: m.name, time: parseDateSafe(m.createAt) })))
    const items = tab === 'links'
        ? getLinksFromMessages(valid).map((l) => ({ ...l, time: parseDateSafe(l.createAt) }))
        : attachments.filter((a) => (tab === 'media' ? a.type === 'image' || a.type === 'video' : a.type === 'file') && a.url).reverse()
    const senders = [...new Set(items.map((i) => i.sender))]
    const todayStart = new Date(now).setHours(0, 0, 0, 0)
    const rangeStart = range === 'today' ? todayStart : range === '7' ? todayStart - 6 * 86400000 : range === '30' ? todayStart - 29 * 86400000 : range === 'custom' && from ? new Date(`${from}T00:00`).getTime() : 0
    const rangeEnd = range === 'custom' && to ? new Date(`${to}T23:59:59.999`).getTime() : Infinity
    const todayValue = new Date(now - new Date(now).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    const shown = items.filter((i) => (!sender || i.sender === sender) && i.time >= rangeStart && i.time <= rangeEnd)
    const groups = shown.reduce<{ label: string; list: typeof shown }[]>((all, item) => {
        const label = getDayLabel(item.time)
        const last = all[all.length - 1]
        if (last?.label === label) last.list.push(item)
        else all.push({ label, list: [item] })
        return all
    }, [])
    const mediaList: MediaItem[] = tab === 'media' ? shown.map((i) => ({ type: (i as { type: string }).type === 'video' ? 'video' : 'image', url: i.url, name: (i as { name?: string }).name })) : []
    const changeTab = (next: StorageTab) => {setSender(''); onTabChange(next)}
    const copyLink = async (url: string) => {try {await navigator.clipboard.writeText(url); toast.success('Đã sao chép link')} catch {toast.error('Không thể sao chép link')}}
    let mediaIndex = -1
    return (
        <aside className={`${wide ? '[width:21.5rem]' : 'w-80'} h-screen max-h-screen overflow-hidden [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none`}>
            <div className="flex items-center gap-2 px-3 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800">
                <button type="button" onClick={onBack} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Quay lại"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
                <h3 className="flex-1 m-0 text-center text-base font-bold text-slate-900 dark:text-slate-100 pr-8">Kho lưu trữ</h3>
            </div>
            <div className="flex shrink-0 border-b border-slate-100 dark:border-slate-800" role="tablist">
                {TABS.map((t) => <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => changeTab(t.key)} className={`flex-1 py-2.5 border-0 border-b-2 bg-transparent text-sm font-semibold cursor-pointer ${tab === t.key ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100'}`}>{t.label}</button>)}
            </div>
            <div className="flex gap-2 px-3 py-2.5 shrink-0">
                <select value={sender} onChange={(e) => setSender(e.target.value)} aria-label="Lọc theo người gửi" className={selectClass(sender !== '')}>
                    <option value="" className="font-normal">Người gửi</option>
                    {senders.map((name) => <option key={name} value={name} className="font-normal">{name === currentUser ? 'Bạn' : getDisplayName(nicknames, name)}</option>)}
                </select>
                <select value={range} onChange={(e) => setRange(e.target.value as typeof range)} aria-label="Lọc theo ngày gửi" className={selectClass(range !== 'all')}>
                    <option value="all" className="font-normal">Ngày gửi</option>
                    <option value="today" className="font-normal">Hôm nay</option>
                    <option value="7" className="font-normal">7 ngày qua</option>
                    <option value="30" className="font-normal">30 ngày qua</option>
                    <option value="custom" className="font-normal">Tự chọn…</option>
                </select>
            </div>
            {range === 'custom' && <div className="flex items-center gap-1.5 px-3 pb-2.5 shrink-0 text-xs text-slate-500 dark:text-slate-400">Từ<input type="date" value={from} max={to || todayValue} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" className="flex-1 min-w-0 h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none" />đến<input type="date" value={to} min={from} max={todayValue} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" className="flex-1 min-w-0 h-8 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 outline-none" /></div>}
            <div className="flex-1 min-h-0 overflow-y-auto">
                {groups.length === 0 ? (isHistoryComplete && <div className="py-16 text-center text-xs text-slate-400">{tab === 'media' ? 'Chưa có ảnh hoặc video nào' : tab === 'files' ? 'Chưa có tài liệu nào' : 'Chưa có link nào'}</div>) : groups.map((group) => (
                    <section key={group.label} className="px-3 pt-3 pb-4 border-b-8 border-slate-100 dark:border-slate-800/60 last:border-b-0">
                        <h4 className="m-0 mb-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{group.label}</h4>
                        {tab === 'media' ? <div className="grid grid-cols-3 gap-1.5">{group.list.map((item, i) => {
                            mediaIndex += 1
                            const index = mediaIndex
                            const isVideo = (item as { type: string }).type === 'video'
                            return <button key={`${item.url}-${i}`} type="button" onClick={() => setLightboxIndex(index)} className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-900 border-0 p-0 cursor-pointer group" title={isVideo ? 'Xem video' : 'Xem ảnh'}>{isVideo ? <><video src={item.url} className="w-full h-full object-cover" preload="metadata" /><span className="absolute inset-0 flex items-center justify-center bg-black/30"><i className="fa-solid fa-play text-white text-xs" aria-hidden="true" /></span></> : <img src={item.url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition" loading="lazy" />}</button>
                        })}</div> : <div className="flex flex-col gap-1.5">{group.list.map((item, i) => {
                            if (tab === 'files') {
                                const file = item as { url: string; name?: string; size?: number }
                                const name = file.name || file.url.split('/').pop()?.split('?')[0] || 'Tệp đính kèm'
                                const icon = getFileIconInfo(name)
                                return <button key={`${file.url}-${i}`} type="button" onClick={() => void downloadFile(file.url, name)} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-left" title="Bấm để tải về"><span className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center ${icon.bg} ${icon.color}`}><i className={icon.icon} aria-hidden="true" /></span><span className="flex-1 min-w-0"><span className="block text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{name}</span><span className="block text-[10px] text-slate-400 mt-0.5">{formatFileSize(file.size) || 'Tệp tin'}</span></span><i className="fa-solid fa-download text-slate-400 text-xs" aria-hidden="true" /></button>
                            }
                            const link = item as { url: string; label: string; domain: string; short: string }
                            return <div key={`${link.url}-${i}`} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800"><a href={link.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 flex items-center gap-2.5 no-underline" title={link.url}><span className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"><i className="fa-solid fa-globe" aria-hidden="true" /></span><span className="flex-1 min-w-0"><span className="block text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{link.label || link.domain}</span><span className="block text-[10px] text-blue-600 dark:text-blue-400 truncate mt-0.5">{link.short}</span></span></a><button type="button" onClick={() => void copyLink(link.url)} className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700" title="Sao chép link" aria-label="Sao chép link"><i className="fa-regular fa-copy" aria-hidden="true" /></button></div>
                        })}</div>}
                    </section>
                ))}
            </div>
            <ImageModal isOpen={lightboxIndex !== null} images={mediaList} initialIndex={lightboxIndex ?? 0} onClose={() => setLightboxIndex(null)} />
        </aside>
    )
}
