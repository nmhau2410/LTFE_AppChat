import { useState, type FormEvent } from 'react'
import useShortcuts from '@/hooks/useShortcuts'

const MIN_POLL_OPTIONS = 2
const MAX_POLL_OPTIONS = 10
const MAX_QUESTION_LENGTH = 200
const MAX_OPTION_LENGTH = 100

export interface NewPoll {
    question: string
    options: string[]
    multi: boolean
    anonymous: boolean
}

interface CreatePollModalProps {
    isOpen: boolean
    onClose: () => void
    onCreate: (poll: NewPoll) => void
}

export default function CreatePollModal({ isOpen, onClose, onCreate }: CreatePollModalProps) {
    if (!isOpen) return null
    return <CreatePollDialog onClose={onClose} onCreate={onCreate} />
}

function validatePoll(question: string, options: string[]): string | null {
    if (!question) return 'Vui lòng nhập câu hỏi'
    if (options.length < MIN_POLL_OPTIONS) return `Cần ít nhất ${MIN_POLL_OPTIONS} lựa chọn`
    const uniqueOptions = new Set(options.map((option) => option.toLowerCase()))
    if (uniqueOptions.size !== options.length) return 'Các lựa chọn không được trùng nhau'
    return null
}

function CreatePollDialog({ onClose, onCreate }: Omit<CreatePollModalProps, 'isOpen'>) {
    useShortcuts({ onEscape: onClose })
    const [question, setQuestion] = useState('')
    const [options, setOptions] = useState<string[]>(['', ''])
    const [multi, setMulti] = useState(false)
    const [anonymous, setAnonymous] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const updateOption = (index: number, value: string) => {
        setOptions((current) => current.map((option, i) => (i === index ? value : option)))
        setError(null)
    }
    const removeOption = (index: number) => {
        setOptions((current) => current.filter((_, i) => i !== index))
        setError(null)
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const trimmedQuestion = question.trim()
        const filledOptions = options.map((option) => option.trim()).filter(Boolean)
        const validationError = validatePoll(trimmedQuestion, filledOptions)
        if (validationError) {
            setError(validationError)
            return
        }
        onCreate({ question: trimmedQuestion, options: filledOptions, multi, anonymous })
    }

    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <form onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="create-poll-title" className="w-full max-w-md max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h3 id="create-poll-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">Tạo bình chọn</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 pb-2 flex flex-col gap-4">
                    <label className="flex flex-col gap-1.5">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Câu hỏi</span>
                        <input type="text" value={question} onChange={(e) => { setQuestion(e.target.value); setError(null) }} maxLength={MAX_QUESTION_LENGTH} placeholder="Đặt câu hỏi bình chọn" autoFocus className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-300" />
                    </label>
                    <div className="flex flex-col gap-2">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Các lựa chọn</span>
                        {options.map((option, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <input type="text" value={option} onChange={(e) => updateOption(index, e.target.value)} maxLength={MAX_OPTION_LENGTH} placeholder={`Lựa chọn ${index + 1}`} className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-300" />
                                {options.length > MIN_POLL_OPTIONS && (
                                    <button type="button" onClick={() => removeOption(index)} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-400 cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600" aria-label={`Xóa lựa chọn ${index + 1}`}>
                                        <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        ))}
                        {options.length < MAX_POLL_OPTIONS && (
                            <button type="button" onClick={() => setOptions((current) => [...current, ''])} className="self-start flex items-center gap-2 px-3 py-1.5 rounded-xl border-0 bg-transparent text-sm font-medium text-blue-600 dark:text-blue-400 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/40">
                                <i className="fa-solid fa-plus" aria-hidden="true" />
                                Thêm lựa chọn
                            </button>
                        )}
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                        <span className="text-sm text-slate-700 dark:text-slate-200">Cho chọn nhiều</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer select-none">
                        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="mt-0.5 w-4 h-4 accent-blue-600 cursor-pointer" />
                        <span className="flex flex-col">
                            <span className="text-sm text-slate-700 dark:text-slate-200">Bình chọn ẩn danh</span>
                            <span className="text-xs text-slate-400">Chỉ hiện số phiếu, không hiện ai đã chọn phương án nào</span>
                        </span>
                    </label>
                    {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
                </div>
                <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Hủy bỏ</button>
                    <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">Tạo bình chọn</button>
                </div>
            </form>
        </div>)
}
