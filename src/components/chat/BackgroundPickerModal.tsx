import { type CSSProperties, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch } from '@/store/hooks'
import { setConversationBackground } from '@/store/slices/uiSlice'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
import useShortcuts from '@/hooks/useShortcuts'
export interface ChatBackgroundPreset {
    id: string
    label: string
    value: string
}
export const CHAT_BACKGROUNDS: ChatBackgroundPreset[] = [
    { id: 'sky', label: 'Xanh dương dịu', value: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)' },
    { id: 'lavender', label: 'Tím oải hương', value: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)' },
    { id: 'blossom', label: 'Hồng phấn', value: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)' },
    { id: 'mint', label: 'Xanh bạc hà', value: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)' },
    { id: 'sunset', label: 'Hoàng hôn ấm', value: 'linear-gradient(135deg, #ffedd5 0%, #fecdd3 100%)' },
    { id: 'ocean', label: 'Xanh đại dương', value: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' },
    { id: 'aurora', label: 'Đêm cực quang', value: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #0f172a 100%)' },
    { id: 'slate', label: 'Xám tối giản', value: '#e2e8f0' },
]
export const isImageBackground = (value?: string): boolean =>
    Boolean(value && (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')))
export const getChatBackgroundStyle = (value?: string): CSSProperties | undefined => {
    const trimmed = value?.trim()
    if (!trimmed) return undefined
    if (isImageBackground(trimmed)) {
        return { background: `url("${trimmed}") center / cover no-repeat` }
    }
    return { background: trimmed }
}
interface BackgroundPickerModalProps {
    isOpen: boolean
    conversationKey: string
    currentBackground?: string
    wide?: boolean
    onClose: () => void
}
const MAX_BG_FILE_SIZE = 10 * 1024 * 1024
export default function BackgroundPickerModal({
    isOpen,
    conversationKey,
    currentBackground,
    wide,
    onClose,
}: BackgroundPickerModalProps) {
    const dispatch = useAppDispatch()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isUploading, setIsUploading] = useState(false)
    useShortcuts({ onEscape: isOpen && !isUploading ? onClose : undefined })
    if (!isOpen) return null
    const handleSelectPreset = (value: string) => {
        dispatch(setConversationBackground({ conversationKey, background: value }))
    }
    const handleResetDefault = () => {
        dispatch(setConversationBackground({ conversationKey, background: null }))
        toast.success('Đã khôi phục hình nền mặc định')
    }
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn tệp hình ảnh hợp lệ')
            return
        }
        if (file.size > MAX_BG_FILE_SIZE) {
            toast.error('Ảnh quá lớn, vui lòng chọn ảnh dưới 10MB')
            return
        }
        setIsUploading(true)
        try {
            const url = await uploadImageToCloudinary(file)
            dispatch(setConversationBackground({ conversationKey, background: url }))
            toast.success('Đã cập nhật hình nền')
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Tải ảnh lên thất bại'
            toast.error(message)
        } finally {
            setIsUploading(false)
        }
    }
    const hasCustomImage = isImageBackground(currentBackground)
    return (
        <aside className={`${wide ? '[width:21.5rem]' : 'w-80'} h-screen max-h-screen overflow-hidden [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none`} aria-labelledby="bg-picker-title">
            <div className="flex items-center gap-2 px-3 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800">
                <button type="button" onClick={onClose} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Quay lại"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
                <h3 id="bg-picker-title" className="flex-1 m-0 text-center text-base font-bold text-slate-900 dark:text-slate-100 pr-8">Hình nền</h3>
            </div>
            <div className="flex-1 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button type="button" onClick={handleResetDefault} disabled={isUploading} aria-pressed={!currentBackground} className="w-full flex items-center gap-3 px-4 py-1.5 border-0 bg-transparent text-left cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <span className="w-9 h-9 rounded-lg shrink-0 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">Mặc định</span>
                    {!currentBackground && <i className="fa-solid fa-circle-check text-blue-600 dark:text-blue-400" aria-hidden="true" />}
                </button>
                {CHAT_BACKGROUNDS.map((preset) => (
                    <button key={preset.id} type="button" onClick={() => handleSelectPreset(preset.value)} aria-pressed={currentBackground === preset.value} className="w-full flex items-center gap-3 px-4 py-1.5 border-0 bg-transparent text-left cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                        <span className="w-9 h-9 rounded-lg shrink-0 border border-slate-200 dark:border-slate-700" style={{ background: preset.value }} />
                        <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">{preset.label}</span>
                        {currentBackground === preset.value && <i className="fa-solid fa-circle-check text-blue-600 dark:text-blue-400" aria-hidden="true" />}
                    </button>
                ))}
                {hasCustomImage && (
                    <div className="flex items-center gap-3 px-4 py-1.5">
                        <img src={currentBackground} alt="Hình nền hiện tại" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                        <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">Ảnh của bạn</span>
                        <i className="fa-solid fa-circle-check text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                <button type="button" disabled={isUploading} onClick={() => fileInputRef.current?.click()} className="w-full flex items-center gap-3 px-4 py-1.5 border-0 bg-transparent text-left cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-60 disabled:cursor-wait">
                    <span className="w-9 h-9 rounded-lg shrink-0 border border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-blue-600 dark:text-blue-400"><i className={`fa-solid ${isUploading ? 'fa-spinner fa-spin' : 'fa-image'}`} aria-hidden="true" /></span>
                    <span className="flex-1 text-sm font-medium text-blue-600 dark:text-blue-400">{isUploading ? 'Đang tải ảnh lên…' : 'Chọn ảnh từ máy'}</span>
                </button>
            </div>
        </aside>
    )
}
