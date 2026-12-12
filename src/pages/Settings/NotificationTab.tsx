import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { isValidTime, setDnd, type DndMode, setNotificationSound, setSoundOn } from '@/store/slices/uiSlice'
import { NOTIFICATION_SOUNDS, playNotificationSound, type NotificationSoundId } from '@/utils/notificationSound'

export default function NotificationTab() {
    const dispatch = useAppDispatch()
    const soundOn = useAppSelector((state) => state.ui.soundOn)
    const selectedSound = useAppSelector((state) => state.ui.sound)
    const dnd = useAppSelector((state) => state.ui.dnd)

    const dndModes: { id: DndMode; label: string; description: string }[] = [
        { id: 'always', label: 'Luôn bật', description: 'Tắt thông báo và âm báo mọi lúc' },
        { id: 'schedule', label: 'Tùy chỉnh', description: 'Chỉ tắt trong khung giờ bạn chọn' },
    ]
    const isScheduleEditable = dnd.on && dnd.mode === 'schedule'

    const handleDndTimeChange = (field: 'from' | 'to', value: string) => {
        if (!isValidTime(value)) {
            toast.error('Giờ không hợp lệ. Vui lòng chọn theo định dạng HH:mm.', { id: 'dnd-time-invalid' })
            return
        }
        dispatch(setDnd({ [field]: value }))
    }

    const previewSound = (soundId: NotificationSoundId) => {
        playNotificationSound(soundId).catch((error) => {
            console.error('Không thể phát âm thanh:', error)
            toast.error('Không phát được âm thanh. Hãy kiểm tra loa hoặc quyền phát âm thanh của trình duyệt.')
        })
    }

    const handleSelectSound = (soundId: NotificationSoundId) => {
        dispatch(setNotificationSound(soundId))
        previewSound(soundId)
    }

    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border [transition:background-color_0.2s,_border-color_0.2s]">
            <div className="mb-6">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Thông báo</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Âm báo khi có tin nhắn mới. Không phát với tin của bạn và cuộc trò chuyện đang tắt thông báo.</p>
            </div>

            <div className="flex items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                    <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Âm báo tin nhắn mới</h3>
                    <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">{soundOn ? 'Đang bật' : 'Đang tắt'}</p>
                </div>
                <button type="button" role="switch" aria-checked={soundOn} aria-label="Bật âm báo tin nhắn mới" onClick={() => dispatch(setSoundOn(!soundOn))}
                    className={`inline-flex items-center w-11 h-6 p-0.5 box-border shrink-0 rounded-full border-0 cursor-pointer transition-colors ${soundOn ? 'justify-end bg-blue-600' : 'justify-start bg-slate-300 dark:bg-slate-700'}`}>
                    <span className="block w-5 h-5 shrink-0 rounded-full bg-white shadow" aria-hidden="true" />
                </button>
            </div>

            <div className={`pt-6 ${soundOn ? '' : 'opacity-50'}`}>
                <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0_0_0.75rem]">Chọn âm báo</h3>
                <ul role="radiogroup" aria-label="Chọn âm báo" className="grid gap-2 min-[640px]:grid-cols-2">
                    {NOTIFICATION_SOUNDS.map((sound) => {
                        const isSelected = sound.id === selectedSound
                        return (
                            <li key={sound.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition ${isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-slate-200 dark:border-slate-800'}`}>
                                <button type="button" role="radio" aria-checked={isSelected} disabled={!soundOn} onClick={() => handleSelectSound(sound.id)} className="flex-1 flex items-center gap-3 border-0 bg-transparent p-0 text-left cursor-pointer disabled:cursor-not-allowed">
                                    <i className={`${isSelected ? 'fa-solid fa-circle-dot text-blue-600 dark:text-blue-400' : 'fa-regular fa-circle text-slate-400'}`} aria-hidden="true" />
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{sound.label}</span>
                                </button>
                                <button type="button" onClick={() => previewSound(sound.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-0 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700" aria-label={`Nghe thử âm ${sound.label}`}>
                                    <i className="fa-solid fa-play text-[10px]" aria-hidden="true" />
                                    Nghe thử
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-6">
                    <div>
                        <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">
                            <i className="fa-solid fa-moon mr-2 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                            Không làm phiền
                        </h3>
                        <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Khi đang hiệu lực sẽ không hiện thông báo và không phát âm báo, chỉ tăng số tin chưa đọc.</p>
                    </div>
                    <button type="button" role="switch" aria-checked={dnd.on} aria-label="Bật Không làm phiền" onClick={() => dispatch(setDnd({ on: !dnd.on }))}
                        className={`inline-flex items-center w-11 h-6 p-0.5 box-border shrink-0 rounded-full border-0 cursor-pointer transition-colors ${dnd.on ? 'justify-end bg-blue-600' : 'justify-start bg-slate-300 dark:bg-slate-700'}`}>
                        <span className="block w-5 h-5 shrink-0 rounded-full bg-white shadow" aria-hidden="true" />
                    </button>
                </div>
                <ul role="radiogroup" aria-label="Chế độ Không làm phiền" className={`mt-4 grid gap-2 min-[640px]:grid-cols-2 ${dnd.on ? '' : 'opacity-50'}`}>
                    {dndModes.map((mode) => {
                        const isSelected = dnd.mode === mode.id
                        return (
                            <li key={mode.id}>
                                <button type="button" role="radio" aria-checked={isSelected} disabled={!dnd.on} onClick={() => dispatch(setDnd({ mode: mode.id }))}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left cursor-pointer transition disabled:cursor-not-allowed ${isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-slate-200 dark:border-slate-800 bg-transparent'}`}>
                                    <i className={`${isSelected ? 'fa-solid fa-circle-dot text-blue-600 dark:text-blue-400' : 'fa-regular fa-circle text-slate-400'}`} aria-hidden="true" />
                                    <span className="flex flex-col">
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{mode.label}</span>
                                        <span className="text-xs text-slate-500 dark:text-slate-400">{mode.description}</span>
                                    </span>
                                </button>
                            </li>
                        )
                    })}
                </ul>
                <div className={`mt-4 flex flex-wrap items-center gap-4 ${isScheduleEditable ? '' : 'opacity-50'}`}>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                        Từ
                        <input type="time" required value={dnd.from} disabled={!isScheduleEditable} onChange={(e) => handleDndTimeChange('from', e.target.value)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm text-slate-800 dark:text-slate-100 disabled:cursor-not-allowed" />
                    </label>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                        Đến
                        <input type="time" required value={dnd.to} disabled={!isScheduleEditable} onChange={(e) => handleDndTimeChange('to', e.target.value)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm text-slate-800 dark:text-slate-100 disabled:cursor-not-allowed" />
                    </label>
                    {dnd.mode === 'schedule' && dnd.from === dnd.to && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">Giờ bắt đầu trùng giờ kết thúc: Không làm phiền cả ngày.</span>
                    )}
                </div>
            </div>
        </div>
    )
}
