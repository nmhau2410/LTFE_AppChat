import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { formatVoiceTime } from '@/utils/messageUtil'

const MAX_SEC = 120
interface Props { onClose: () => void; onSend: (file: File, duration: number) => void }
export default function VoiceRecorder({ onClose, onSend }: Props) {
    const [sec, setSec] = useState(0)
    const [ready, setReady] = useState(false)
    const recRef = useRef<MediaRecorder | null>(null)
    const sendRef = useRef(false)
    const cbRef = useRef({ onClose, onSend })
    useEffect(() => { cbRef.current = { onClose, onSend } })
    useEffect(() => {
        let stream: MediaStream | null = null
        let timer = 0
        let dead = false
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            toast.error('Trình duyệt không hỗ trợ ghi âm')
            cbRef.current.onClose()
            return
        }
        navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => {
            stream = s
            if (dead) return s.getTracks().forEach((t) => t.stop())
            const type = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
            const rec = new MediaRecorder(s, type ? { mimeType: type } : undefined)
            const chunks: Blob[] = []
            const start = Date.now()
            rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data) }
            rec.onstop = () => {
                s.getTracks().forEach((t) => t.stop())
                clearInterval(timer)
                if (!sendRef.current) return
                const mime = rec.mimeType || 'audio/webm'
                const file = new File(chunks, `voice_${Date.now()}.${mime.includes('mp4') ? 'm4a' : 'webm'}`, { type: mime })
                cbRef.current.onSend(file, Math.min(MAX_SEC, Math.max(1, Math.round((Date.now() - start) / 1000))))
            }
            rec.start()
            recRef.current = rec
            setReady(true)
            timer = window.setInterval(() => {
                const now = Math.floor((Date.now() - start) / 1000)
                setSec(now)
                if (now < MAX_SEC || rec.state !== 'recording') return
                sendRef.current = true
                rec.stop()
            }, 250)
        }).catch(() => {
            if (dead) return
            toast.error('Không thể truy cập micro. Hãy cho phép quyền micro trong trình duyệt.')
            cbRef.current.onClose()
        })
        return () => {
            dead = true
            clearInterval(timer)
            sendRef.current = false
            if (recRef.current?.state === 'recording') recRef.current.stop()
            stream?.getTracks().forEach((t) => t.stop())
        }
    }, [])
    const finish = (send: boolean) => {
        sendRef.current = send
        if (recRef.current?.state === 'recording') recRef.current.stop()
        if (!send) cbRef.current.onClose()
    }
    return (
        <div className="absolute inset-0 z-10 flex items-center gap-3 px-4 bg-white dark:bg-slate-900">
            <div className="flex-1 flex items-center gap-2.5 h-10 px-4 rounded-2xl bg-red-50 dark:bg-red-950/30 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="text-sm font-semibold text-red-600 dark:text-red-400 tabular-nums">{formatVoiceTime(sec)}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{ready ? `Đang ghi âm · tối đa ${formatVoiceTime(MAX_SEC)}` : 'Đang mở micro…'}</span>
            </div>
            <button type="button" onClick={() => finish(false)} className="h-9 px-4 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">Hủy</button>
            <button type="button" onClick={() => finish(true)} disabled={sec < 1} className="h-9 px-4 rounded-full border-0 bg-red-500 text-white text-sm font-medium cursor-pointer hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"><i className="fa-solid fa-paper-plane text-xs" aria-hidden="true" />Gửi</button>
        </div>
    )
}
