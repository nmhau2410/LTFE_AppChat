import { type CSSProperties, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch } from '@/store/hooks'
import { setConversationBackground } from '@/store/slices/uiSlice'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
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
    onClose: () => void
}
const MAX_BG_FILE_SIZE = 10 * 1024 * 1024
export default function BackgroundPickerModal({
    isOpen,
    conversationKey,
    currentBackground,
    onClose,
}: BackgroundPickerModalProps) {
    const dispatch = useAppDispatch()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isUploading, setIsUploading] = useState(false)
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 select-none" role="dialog" aria-modal="true" aria-labelledby="bg-picker-title" onClick={onClose}>
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <h3 id="bg-picker-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">
                        Đổi hình nền cuộc trò chuyện
                    </h3>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="p-4 flex flex-col gap-4">
                    <div>
                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                            Màu &amp; Gradient có sẵn
                        </div>
                        <div className="grid grid-cols-4 gap-2.5">
                            {CHAT_BACKGROUNDS.map((preset) => {
                                const isSelected = currentBackground === preset.value
                                return (
                                    <button key={preset.id} type="button" onClick={() => handleSelectPreset(preset.value)} title={preset.label} aria-label={preset.label} aria-pressed={isSelected} style={{ background: preset.value }} className={`h-14 rounded-xl border-2 cursor-pointer flex items-center justify-center transition hover:scale-105 ${
                                            isSelected ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200 dark:border-slate-700'
                                        }`}>
                                        {isSelected && (
                                            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center shadow-sm">
                                                <i className="fa-solid fa-check" aria-hidden="true" />
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden"/>
                        <button type="button" disabled={isUploading} onClick={() => fileInputRef.current?.click()} className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60 disabled:cursor-wait">
                            <i className={`fa-solid ${isUploading ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'} text-blue-600 dark:text-blue-400`} aria-hidden="true"/>
                            <span>{isUploading ? 'Đang tải ảnh lên' : 'Tải ảnh từ thiết bị lên'}</span>
                        </button>
                        {hasCustomImage && (
                            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                                <img src={currentBackground} alt="Hình nền hiện tại" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"/>
                                <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 truncate">
                                    Đang dùng ảnh nền tùy chỉnh
                                </span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <button type="button" disabled={!currentBackground || isUploading} onClick={handleResetDefault} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition">Về mặc định</button>
                    <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition">Xong</button>
                </div>
            </div>
        </div>
    )
}
