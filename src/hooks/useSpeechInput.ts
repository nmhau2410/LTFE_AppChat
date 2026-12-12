import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'

type SpeechResults = ArrayLike<ArrayLike<{ transcript: string }>>
interface Recognition { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((e: { results: SpeechResults }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const win = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
const SpeechApi = win.webkitSpeechRecognition ?? win.SpeechRecognition
export const canSpeech = Boolean(SpeechApi)
export default function useSpeechInput(onText: (text: string) => boolean | void) {
    const [listening, setListening] = useState(false)
    const recRef = useRef<Recognition | null>(null)
    const cbRef = useRef(onText)
    useEffect(() => { cbRef.current = onText })
    useEffect(() => () => recRef.current?.abort(), [])
    const stop = () => recRef.current?.stop()
    const start = () => {
        if (!SpeechApi || recRef.current) return
        const rec = new SpeechApi()
        rec.lang = 'vi-VN'
        rec.interimResults = true
        rec.continuous = true
        rec.onresult = (e) => { if (cbRef.current(Array.from(e.results).map((r) => r[0].transcript).join('')) === false) rec.stop() }
        rec.onerror = (e) => {
            if (e.error === 'no-speech' || e.error === 'aborted') return
            toast.error(e.error === 'not-allowed' ? 'Không thể truy cập micro. Hãy cho phép quyền micro trong trình duyệt.' : 'Không nhận được giọng nói, thử lại sau')
        }
        rec.onend = () => { recRef.current = null; setListening(false) }
        recRef.current = rec
        rec.start()
        setListening(true)
    }
    return { listening, start, stop }
}
