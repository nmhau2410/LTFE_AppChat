import { useEffect, useRef, useState } from 'react'
import ImageEditorModal from './ImageEditorModal'
import useShortcuts from '@/hooks/useShortcuts'

interface CameraModalProps {
    isOpen: boolean
    onClose: () => void
    onSend: (file: File) => void
}

export default function CameraModal({ isOpen, ...props }: CameraModalProps) {
    if (!isOpen) return null
    return <CameraDialog {...props} />
}

function CameraDialog({ onClose, onSend }: Omit<CameraModalProps, 'isOpen'>) {
    useShortcuts({ onEscape: onClose })
    const videoRef = useRef<HTMLVideoElement>(null)
    const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
    const [error, setError] = useState('')
    const [isReady, setIsReady] = useState(false)
    const [editing, setEditing] = useState(false)

    useEffect(() => {
        let stream: MediaStream | null = null
        let stopped = false
        const start = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true })
                if (stopped) {
                    stream.getTracks().forEach((t) => t.stop())
                    return
                }
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                    await videoRef.current.play().catch(() => {})
                    setIsReady(true)
                }
            } catch {
                setError('Không mở được camera. Hãy kiểm tra quyền truy cập camera của trình duyệt.')
            }
        }
        void start()
        return () => {
            stopped = true
            stream?.getTracks().forEach((t) => t.stop())
        }
    }, [])

    useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

    const handleCapture = () => {
        const video = videoRef.current
        if (!video || !video.videoWidth) return
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => {
            if (!blob) return
            const file = new File([blob], `anh-chup-${Date.now()}.jpg`, { type: 'image/jpeg' })
            setPhoto({ file, url: URL.createObjectURL(blob) })
        }, 'image/jpeg', 0.9)
    }

    return (<><div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-labelledby="camera-modal-title" className="w-full max-w-lg flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-5" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                    <h3 id="camera-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">{photo ? 'Xem lại ảnh' : 'Chụp ảnh'}</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-900">
                    <video ref={videoRef} muted playsInline className={`w-full h-full object-cover -scale-x-100 ${photo ? 'hidden' : ''}`} />
                    {photo && <img src={photo.url} alt="Ảnh vừa chụp" className="w-full h-full object-cover" />}
                    {error && <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white bg-slate-900/90">{error}</div>}
                </div>
                <div className="mt-4 flex gap-2">
                    {photo ? (<>
                        <button type="button" onClick={() => setPhoto(null)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">
                            <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                            Chụp lại
                        </button>
                        <button type="button" onClick={() => setEditing(true)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                            Chỉnh sửa
                        </button>
                        <button type="button" onClick={() => { onSend(photo.file); onClose() }} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">
                            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
                            Gửi
                        </button>
                    </>) : (
                        <button type="button" onClick={handleCapture} disabled={!isReady || Boolean(error)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">
                            <i className="fa-solid fa-camera" aria-hidden="true" />
                            Chụp
                        </button>
                    )}
                </div>
            </div>
        </div>
        <ImageEditorModal isOpen={editing && Boolean(photo)} imageUrl={photo?.url ?? null} fileName={photo?.file.name ?? 'anh-chup.jpg'} mimeType="image/jpeg" onSave={(file) => { setPhoto({ file, url: URL.createObjectURL(file) }); setEditing(false) }} onClose={() => setEditing(false)} />
        </>)
}
