import { useRef, useState } from 'react'
import { formatVoiceTime } from '@/utils/messageUtil'

interface Props { url: string; duration?: number; mine?: boolean }
export default function VoicePlayer({ url, duration = 0, mine }: Props) {
    const ref = useRef<HTMLAudioElement>(null)
    const [playing, setPlaying] = useState(false)
    const [time, setTime] = useState(0)
    const toggle = () => {
        const a = ref.current
        if (!a) return
        if (!a.paused) return a.pause()
        document.querySelectorAll('audio').forEach((x) => { if (x !== a) x.pause() })
        a.play().catch(() => setPlaying(false))
    }
    const percent = duration ? Math.min(100, (time / duration) * 100) : 0
    return (
        <div className={`flex items-center gap-2.5 w-56 py-1 ${mine ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>
            <button type="button" onClick={toggle} className={`w-9 h-9 rounded-full border-0 flex items-center justify-center shrink-0 cursor-pointer ${mine ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'}`} title={playing ? 'Tạm dừng' : 'Phát'} aria-label={playing ? 'Tạm dừng' : 'Phát tin nhắn thoại'}>
                <i className={`fa-solid ${playing ? 'fa-pause' : 'fa-play translate-x-px'} text-xs`} aria-hidden="true" />
            </button>
            <div className={`flex-1 h-1 rounded-full overflow-hidden ${mine ? 'bg-white/30' : 'bg-slate-300 dark:bg-slate-700'}`}>
                <div className={`h-full rounded-full ${mine ? 'bg-white' : 'bg-blue-600'}`} style={{ width: `${percent}%` }} />
            </div>
            <span className={`text-xs tabular-nums shrink-0 ${mine ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>{formatVoiceTime(playing || time > 0 ? time : duration)}</span>
            <audio ref={ref} src={url} preload="metadata" className="hidden" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setTime(0) }} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />
        </div>
    )
}
