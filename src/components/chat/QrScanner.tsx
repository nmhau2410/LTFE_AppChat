import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

interface QrScannerProps {
    onResult: (text: string) => void
    onCancel: () => void
}

const readQr = (source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement) => {
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx || !width || !height) return ''
    ctx.drawImage(source, 0, 0, width, height)
    return jsQR(ctx.getImageData(0, 0, width, height).data, width, height)?.data ?? ''
}

export default function QrScanner({ onResult, onCancel }: QrScannerProps) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const resultRef = useRef(onResult)
    const [error, setError] = useState('')

    useEffect(() => {
        resultRef.current = onResult
    }, [onResult])

    useEffect(() => {
        let stream: MediaStream | null = null
        let frame = 0
        let stopped = false
        const scan = () => {
            if (stopped) return
            const video = videoRef.current
            const canvas = canvasRef.current
            if (video && canvas && video.readyState >= 2) {
                const text = readQr(video, video.videoWidth, video.videoHeight, canvas)
                if (text) {
                    stopped = true
                    resultRef.current(text)
                    return
                }
            }
            frame = requestAnimationFrame(scan)
        }
        const start = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
                if (stopped) {
                    stream.getTracks().forEach((t) => t.stop())
                    return
                }
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                    await videoRef.current.play().catch(() => {})
                }
                frame = requestAnimationFrame(scan)
            } catch {
                setError('Không mở được camera. Bạn có thể chọn ảnh mã QR bên dưới.')
            }
        }
        void start()
        return () => {
            stopped = true
            cancelAnimationFrame(frame)
            stream?.getTracks().forEach((t) => t.stop())
        }
    }, [])

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file || !canvasRef.current) return
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => {
            const text = readQr(img, img.naturalWidth, img.naturalHeight, canvasRef.current!)
            URL.revokeObjectURL(url)
            if (text) onResult(text)
            else setError('Không tìm thấy mã QR trong ảnh này')
        }
        img.onerror = () => {
            URL.revokeObjectURL(url)
            setError('Không đọc được ảnh này')
        }
        img.src = url
    }

    return (<div className="flex flex-col items-center">
            <div className="relative w-full aspect-square max-w-72 rounded-xl overflow-hidden bg-slate-900">
                <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
                <div className="absolute inset-8 border-2 border-white/80 rounded-xl pointer-events-none" />
                {error && <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-white bg-slate-900/90">{error}</div>}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 text-center">Đưa mã QR mời nhóm vào giữa khung</p>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            <div className="mt-4 w-full flex gap-2">
                <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Quay lại</button>
                <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">
                    <i className="fa-regular fa-image" aria-hidden="true" />
                    Chọn ảnh QR
                </button>
            </div>
        </div>)
}
