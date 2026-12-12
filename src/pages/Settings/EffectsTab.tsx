import { useState } from 'react'
import toast from 'react-hot-toast'
import { Emoji, EmojiStyle } from 'emoji-picker-react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addEffect, removeEffect, resetEffects, setEffectOn, updateEffect } from '@/store/slices/uiSlice'
import { EFFECT_STYLES, playMessageEffect, toMessageEffect, type EffectStyle } from '@/utils/chatEffect'

const BUILTIN_NAMES: Record<string, string> = { fireworks: 'Pháo hoa', birthday: 'Sinh nhật', confetti: 'Chúc mừng', love: 'Tình yêu', snow: 'Tuyết rơi' }
const ICONS = ['🎓', '🎉', '🥳', '🎊', '🎂', '🎁', '🏆', '🥇', '💯', '🔥', '⭐', '🌟', '✨', '💫', '🌈', '☀️', '🌙', '⚡', '❄️', '☃️', '🎄', '🎃', '🧧', '🎆', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💕', '💖', '💘', '😍', '🥰', '😘', '😂', '🤣', '😎', '🤩', '😭', '😡', '🥺', '👏', '🙌', '💪', '👍', '🙏', '🤝', '🌸', '🌹', '🌻', '🍀', '🍁', '🍕', '🍔', '🍰', '🍻', '☕', '⚽', '🏀', '🎮', '🎵', '📚', '✈️', '🚀', '💸', '💰', '🐱', '🐶', '🦄']
const title = 'text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]'
const muted = '[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]'
const iconBtn = 'w-8 h-8 rounded-full border-0 bg-transparent text-slate-400 cursor-pointer hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
const toUnified = (icon: string) => Array.from(icon).map((c) => c.codePointAt(0)!.toString(16)).join('-')
const Icon = ({ icon, size }: { icon: string; size: number }) => <Emoji unified={toUnified(icon)} emojiStyle={EmojiStyle.APPLE} size={size} />
interface Form { id?: string; builtin?: boolean; icon: string; style: EffectStyle; text: string }
const Switch = ({ on, label, onToggle, small }: { on: boolean; label: string; onToggle: () => void; small?: boolean }) => (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} className={`inline-flex items-center ${small ? 'w-9 h-5' : 'w-11 h-6'} p-0.5 box-border shrink-0 rounded-full border-0 cursor-pointer transition-colors ${on ? 'justify-end bg-blue-600' : 'justify-start bg-slate-300 dark:bg-slate-700'}`}>
        <span className={`block ${small ? 'w-4 h-4' : 'w-5 h-5'} shrink-0 rounded-full bg-white shadow`} aria-hidden="true" />
    </button>
)
export default function EffectsTab() {
    const dispatch = useAppDispatch()
    const effectOn = useAppSelector((state) => state.ui.effectOn)
    const effects = useAppSelector((state) => state.ui.effects)
    const [form, setForm] = useState<Form | null>(null)
    const handleSave = () => {
        if (!form) return
        const keywords = [...new Set(form.text.split(',').map((k) => k.trim()).filter(Boolean))]
        if (keywords.length === 0) return toast.error('Nhập ít nhất một từ khóa')
        if (!form.icon.trim()) return toast.error('Chọn một icon')
        if (form.id) dispatch(updateEffect({ id: form.id, changes: { keywords, icon: form.icon.trim(), style: form.style } }))
        else dispatch(addEffect({ keywords, icon: form.icon.trim(), style: form.style, on: true }))
        setForm(null)
    }
    const preview = () => {
        if (!form) return
        const item = form.builtin ? effects.find((e) => e.id === form.id) : null
        playMessageEffect(item ? toMessageEffect(item) : { icon: form.icon.trim(), style: form.style })
    }
    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Hiệu ứng tin nhắn</h2>
                <p className={muted}>Tin nhắn có từ khóa sẽ phát hiệu ứng trên màn hình.</p>
            </div>
            <div className="flex items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                    <h3 className={title}>Phát hiệu ứng</h3>
                    <p className={muted}>{effectOn ? 'Đang bật' : 'Đang tắt'}</p>
                </div>
                <Switch on={effectOn} label="Bật hiệu ứng tin nhắn" onToggle={() => dispatch(setEffectOn(!effectOn))} />
            </div>
            <div className={`pt-6 ${effectOn ? '' : 'opacity-50 pointer-events-none'}`}>
                <div className="flex items-center justify-between mb-2">
                    <h3 className={title}>Danh sách hiệu ứng</h3>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => dispatch(resetEffects())} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-0 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"><i className="fa-solid fa-rotate-left" aria-hidden="true" />Khôi phục mặc định</button>
                        <button type="button" onClick={() => setForm({ icon: '🎓', style: 'burst', text: '' })} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-0 bg-blue-50 dark:bg-blue-950/40 text-xs font-semibold text-blue-600 dark:text-blue-400 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/40"><i className="fa-solid fa-plus" aria-hidden="true" />Thêm</button>
                    </div>
                </div>
                <ul className="m-0 p-0 list-none divide-y divide-slate-100 dark:divide-slate-800">
                    {effects.map((e) => (
                        <li key={e.id} className="flex items-center gap-3 py-3">
                            <span className={`w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 ${e.on ? '' : 'grayscale opacity-50'}`}><Icon icon={e.icon} size={20} /></span>
                            <div className="flex-1 min-w-0">
                                <p className="m-0 text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{e.builtin ? BUILTIN_NAMES[e.id] : 'Hiệu ứng của bạn'}</p>
                                <p className="m-0 text-xs text-slate-400 truncate" title={e.keywords.join(', ')}>{e.keywords.join(', ')}</p>
                            </div>
                            <button type="button" onClick={() => playMessageEffect(toMessageEffect(e))} className={iconBtn} title="Xem thử" aria-label="Xem thử"><i className="fa-solid fa-play text-xs" aria-hidden="true" /></button>
                            <button type="button" onClick={() => setForm({ id: e.id, builtin: e.builtin, icon: e.icon, style: e.style, text: e.keywords.join(', ') })} className={iconBtn} title="Sửa" aria-label="Sửa"><i className="fa-solid fa-pen text-xs" aria-hidden="true" /></button>
                            {!e.builtin && <button type="button" onClick={() => dispatch(removeEffect(e.id))} className={`${iconBtn} hover:!text-red-500`} title="Xóa" aria-label="Xóa"><i className="fa-regular fa-trash-can text-xs" aria-hidden="true" /></button>}
                            <Switch small on={e.on} label={`Bật hiệu ứng ${e.builtin ? BUILTIN_NAMES[e.id] : e.keywords[0]}`} onToggle={() => dispatch(updateEffect({ id: e.id, changes: { on: !e.on } }))} />
                        </li>
                    ))}
                </ul>
            </div>
            {form && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setForm(null)}>
                    <div role="dialog" aria-modal="true" aria-labelledby="effect-form-title" className="w-full max-w-lg flex flex-col gap-4 bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-3">
                            <span className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">{form.icon ? <Icon icon={form.icon} size={28} /> : '?'}</span>
                            <h3 id="effect-form-title" className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">{form.builtin ? BUILTIN_NAMES[form.id ?? ''] : form.id ? 'Sửa hiệu ứng' : 'Thêm hiệu ứng'}</h3>
                        </div>
                        <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Từ khóa
                            <input value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} autoFocus className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-normal text-slate-800 dark:text-slate-100 outline-none focus:border-blue-500" />
                            <span className="text-xs font-normal text-slate-400">Cách nhau bằng dấu phẩy, không phân biệt dấu</span>
                        </label>
                        {!form.builtin && <>
                            <div className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Icon
                                <div className="grid grid-rows-2 grid-flow-col auto-cols-[2.5rem] gap-1 overflow-x-auto pb-2 [scrollbar-width:thin]">
                                    {ICONS.map((icon) => <button key={icon} type="button" onClick={() => setForm({ ...form, icon })} className={`w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer border-0 ${form.icon === icon ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800'}`}><Icon icon={icon} size={22} /></button>)}
                                </div>
                            </div>
                            <div className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Kiểu chuyển động
                                <div className="flex flex-wrap gap-2">
                                    {EFFECT_STYLES.map((s) => <button key={s.id} type="button" onClick={() => setForm({ ...form, style: s.id })} className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer border ${form.style === s.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 dark:border-slate-700 bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{s.label}</button>)}
                                </div>
                            </div>
                        </>}
                        <div className="flex items-center gap-2 pt-1">
                            <button type="button" onClick={preview} className="mr-auto flex items-center gap-1.5 p-0 border-0 bg-transparent text-sm font-medium text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"><i className="fa-solid fa-play text-[10px]" aria-hidden="true" />Xem thử</button>
                            <button type="button" onClick={() => setForm(null)} className="px-4 py-2 rounded-lg border-0 bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">Hủy</button>
                            <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg border-0 bg-blue-600 text-sm font-semibold text-white cursor-pointer hover:bg-blue-700">Lưu</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
