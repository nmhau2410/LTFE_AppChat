import { useEffect, useRef, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import toast from 'react-hot-toast'
interface ImageEditorModalProps {
    isOpen: boolean
    imageUrl: string | null
    fileName: string
    mimeType?: string
    onSave: (file: File) => void
    onClose: () => void
}
type EditorMode = 'view' | 'crop' | 'draw'
const BRUSH_COLORS = [
    { label: 'Đỏ', value: '#ef4444' },
    { label: 'Vàng', value: '#facc15' },
    { label: 'Xanh lá', value: '#22c55e' },
    { label: 'Xanh dương', value: '#3b82f6' },
    { label: 'Trắng', value: '#ffffff' },
    { label: 'Đen', value: '#0f172a' },
]
const BRUSH_SIZES = [
    { label: 'Nhỏ', value: 4 },
    { label: 'Vừa', value: 8 },
    { label: 'Lớn', value: 14 },
]
const ASPECT_OPTIONS: Array<{ label: string; value: number }> = [
    { label: '1:1', value: 1 },
    { label: '4:3', value: 4 / 3 },
    { label: '3:4', value: 3 / 4 },
    { label: '16:9', value: 16 / 9 },
]
const loadHtmlImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Không thể tải ảnh để chỉnh sửa'))
        img.src = src
    })
export default function ImageEditorModal({
    isOpen,
    imageUrl,
    fileName,
    mimeType,
    onSave,
    onClose,
}: ImageEditorModalProps) {
    const [workingSrc, setWorkingSrc] = useState<string>('')
    const [undoStack, setUndoStack] = useState<string[]>([])
    const [mode, setMode] = useState<EditorMode>('view')
    const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
    const [isSaving, setIsSaving] = useState(false)
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [aspect, setAspect] = useState<number>(4 / 3)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
    const [brushColor, setBrushColor] = useState<string>('#ef4444')
    const [brushSize, setBrushSize] = useState<number>(8)
    const drawCanvasRef = useRef<HTMLCanvasElement>(null)
    const isDrawingRef = useRef(false)
    const lastPointRef = useRef<{ x: number; y: number } | null>(null)
    useEffect(() => {
        if (!isOpen || !imageUrl) return
        setWorkingSrc(imageUrl)
        setUndoStack([])
        setMode('view')
        setCrop({ x: 0, y: 0 })
        setZoom(1)
        setCroppedAreaPixels(null)
        setIsSaving(false)
    }, [isOpen, imageUrl])
    useEffect(() => {
        if (!workingSrc) return
        let active = true
        loadHtmlImage(workingSrc).then((img) => {
                if (!active) return
                setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
            }).catch(() => {})
        return () => {
            active = false
        }
    }, [workingSrc])
    useEffect(() => {
        if (!isOpen) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, onClose])
    if (!isOpen || !imageUrl) return null
    const commitSnapshot = (nextSrc: string) => {
        setUndoStack((prev) => [...prev, workingSrc])
        setWorkingSrc(nextSrc)
    }
    const handleRotate = async (deg: number) => {
        if (!workingSrc) return
        try {
            const img = await loadHtmlImage(workingSrc)
            const rad = (deg * Math.PI) / 180
            const swap = Math.abs(deg) % 180 === 90
            const canvas = document.createElement('canvas')
            canvas.width = swap ? img.naturalHeight : img.naturalWidth
            canvas.height = swap ? img.naturalWidth : img.naturalHeight
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.translate(canvas.width / 2, canvas.height / 2)
            ctx.rotate(rad)
            ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
            commitSnapshot(canvas.toDataURL('image/png'))
            setMode('view')
        } catch {
            toast.error('Không thể xoay ảnh')
        }
    }
    const handleFlip = async (axis: 'horizontal' | 'vertical') => {
        if (!workingSrc) return
        try {
            const img = await loadHtmlImage(workingSrc)
            const canvas = document.createElement('canvas')
            canvas.width = img.naturalWidth
            canvas.height = img.naturalHeight
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.translate(axis === 'horizontal' ? canvas.width : 0, axis === 'vertical' ? canvas.height : 0)
            ctx.scale(axis === 'horizontal' ? -1 : 1, axis === 'vertical' ? -1 : 1)
            ctx.drawImage(img, 0, 0)
            commitSnapshot(canvas.toDataURL('image/png'))
            setMode('view')
        } catch {
            toast.error('Không thể lật ảnh')
        }
    }
    const handleApplyCrop = async () => {
        if (!workingSrc || !croppedAreaPixels) {
            setMode('view')
            return
        }
        try {
            const img = await loadHtmlImage(workingSrc)
            const canvas = document.createElement('canvas')
            canvas.width = Math.max(1, Math.round(croppedAreaPixels.width))
            canvas.height = Math.max(1, Math.round(croppedAreaPixels.height))
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.drawImage(img, croppedAreaPixels.x, croppedAreaPixels.y, croppedAreaPixels.width, croppedAreaPixels.height, 0, 0, canvas.width, canvas.height)
            commitSnapshot(canvas.toDataURL('image/png'))
            setCrop({ x: 0, y: 0 })
            setZoom(1)
            setMode('view')
        } catch {
            toast.error('Không thể cắt ảnh')
        }
    }
    const handleUndo = () => {
        if (undoStack.length === 0) return
        const prev = undoStack[undoStack.length - 1]
        setUndoStack((stack) => stack.slice(0, -1))
        setWorkingSrc(prev)
        setMode('view')
    }
    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = drawCanvasRef.current
        if (!canvas) return { x: 0, y: 0 }
        const rect = canvas.getBoundingClientRect()
        return {
            x: (e.clientX - rect.left) * (canvas.width / rect.width),
            y: (e.clientY - rect.top) * (canvas.height / rect.height),
        }
    }
    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (mode !== 'draw') return
        const canvas = drawCanvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        canvas.setPointerCapture(e.pointerId)
        isDrawingRef.current = true
        const pt = getCanvasPoint(e)
        lastPointRef.current = pt
        const scaleFactor = Math.max(1, canvas.width / 600)
        ctx.strokeStyle = brushColor
        ctx.fillStyle = brushColor
        ctx.lineWidth = brushSize * scaleFactor
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, (brushSize * scaleFactor) / 2, 0, Math.PI * 2)
        ctx.fill()
    }
    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (mode !== 'draw' || !isDrawingRef.current) return
        const canvas = drawCanvasRef.current
        if (!canvas || !lastPointRef.current) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const pt = getCanvasPoint(e)
        const scaleFactor = Math.max(1, canvas.width / 600)
        ctx.strokeStyle = brushColor
        ctx.lineWidth = brushSize * scaleFactor
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y)
        ctx.lineTo(pt.x, pt.y)
        ctx.stroke()
        lastPointRef.current = pt
    }
    const finishDrawStroke = async (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingRef.current) return
        isDrawingRef.current = false
        lastPointRef.current = null
        const drawCanvas = drawCanvasRef.current
        if (!drawCanvas || !workingSrc) return
        if (drawCanvas.hasPointerCapture(e.pointerId)) {
            drawCanvas.releasePointerCapture(e.pointerId)
        }
        try {
            const img = await loadHtmlImage(workingSrc)
            const merged = document.createElement('canvas')
            merged.width = img.naturalWidth
            merged.height = img.naturalHeight
            const ctx = merged.getContext('2d')
            if (!ctx) return
            ctx.drawImage(img, 0, 0)
            ctx.drawImage(drawCanvas, 0, 0, merged.width, merged.height)
            const drawCtx = drawCanvas.getContext('2d')
            drawCtx?.clearRect(0, 0, drawCanvas.width, drawCanvas.height)
            commitSnapshot(merged.toDataURL('image/png'))
        } catch {
            toast.error('Không thể lưu nét vẽ')
        }
    }
    const handleSave = async () => {
        if (!workingSrc || isSaving) return
        setIsSaving(true)
        try {
            const img = await loadHtmlImage(workingSrc)
            const canvas = document.createElement('canvas')
            canvas.width = img.naturalWidth
            canvas.height = img.naturalHeight
            const ctx = canvas.getContext('2d')
            if (!ctx) throw new Error('Không thể khởi tạo')
            ctx.drawImage(img, 0, 0)
            const outputType = mimeType === 'image/jpeg' || mimeType === 'image/webp' ? mimeType : 'image/png'
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, 0.92))
            if (!blob) throw new Error('Không thể xuất ảnh đã chỉnh sửa')
            const editedFile = new File([blob], fileName, {
                type: outputType,
                lastModified: Date.now(),
            })
            onSave(editedFile)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Lưu ảnh thất bại')
        } finally {
            setIsSaving(false)
        }
    }
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6 select-none" role="dialog" aria-modal="true" aria-labelledby="image-editor-title" onClick={onClose}>
            <div className="w-full max-w-3xl h-[88vh] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
                    <h3 id="image-editor-title" className="m-0 text-sm font-bold text-slate-100 truncate">Chỉnh sửa ảnh</h3>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-0 text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition" aria-label="Đóng">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 shrink-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={() => void handleRotate(-90)} disabled={mode === 'crop'} className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition" title="Xoay trái 90°">
                            <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                            <span>Xoay trái</span>
                        </button>
                        <button type="button" onClick={() => void handleRotate(90)} disabled={mode === 'crop'} className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition" title="Xoay phải 90°">
                            <i className="fa-solid fa-rotate-right" aria-hidden="true" />
                            <span>Xoay phải</span>
                        </button>
                        <button type="button" onClick={() => void handleFlip('horizontal')} disabled={mode === 'crop'} className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition" title="Lật ngang">
                            <i className="fa-solid fa-left-right" aria-hidden="true" />
                            <span>Lật ngang</span>
                        </button>
                        <button type="button" onClick={() => void handleFlip('vertical')} disabled={mode === 'crop'} className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition" title="Lật dọc">
                            <i className="fa-solid fa-up-down" aria-hidden="true" />
                            <span>Lật dọc</span>
                        </button>
                        <button type="button" onClick={() => setMode(mode === 'crop' ? 'view' : 'crop')} className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                                mode === 'crop' ? 'border-blue-500 bg-blue-600 text-white' : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                            }`} title="Cắt ảnh">
                            <i className="fa-solid fa-crop-simple" aria-hidden="true" />
                            <span>Cắt</span>
                        </button>
                        <button type="button" onClick={() => setMode(mode === 'draw' ? 'view' : 'draw')} className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                                mode === 'draw' ? 'border-blue-500 bg-blue-600 text-white' : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                            }`} title="Vẽ bút màu">
                            <i className="fa-solid fa-paintbrush" aria-hidden="true" />
                            <span>Vẽ</span>
                        </button>
                    </div>
                    <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition" title="Hoàn tác">
                        <i className="fa-solid fa-arrow-rotate-left" aria-hidden="true" />
                        <span>Hoàn tác</span>
                    </button>
                </div>
                {mode === 'draw' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-900 border-b border-slate-800 shrink-0">
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">Màu bút:</span>
                            {BRUSH_COLORS.map((c) => (
                                <button key={c.value} type="button" onClick={() => setBrushColor(c.value)} title={c.label} aria-label={`Chọn màu ${c.label}`} style={{ backgroundColor: c.value }} className={`w-6 h-6 rounded-full cursor-pointer transition border-2 ${
                                        brushColor === c.value ? 'border-blue-500 scale-110 ring-2 ring-blue-500/40' : 'border-slate-600'
                                    }`}/>))}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-400 mr-1">Cỡ nét:</span>
                            {BRUSH_SIZES.map((s) => (
                                <button key={s.value} type="button" onClick={() => setBrushSize(s.value)} className={`px-2 py-1 rounded text-xs cursor-pointer border transition ${
                                        brushSize === s.value ? 'border-blue-500 bg-blue-600 text-white font-semibold' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    }`}>
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {mode === 'crop' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-900 border-b border-slate-800 shrink-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-400 mr-1">Tỉ lệ:</span>
                            {ASPECT_OPTIONS.map((opt) => (
                                <button key={opt.label} type="button" onClick={() => setAspect(opt.value)} className={`px-2 py-1 rounded text-xs cursor-pointer border transition ${
                                        Math.abs(aspect - opt.value) < 0.01 ? 'border-blue-500 bg-blue-600 text-white font-semibold' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    }`}>
                                    {opt.label}
                                </button>))}
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">Thu phóng:</span>
                            <input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24 accent-blue-500 cursor-pointer"/>
                            <button type="button" onClick={() => void handleApplyCrop()} className="px-3 py-1 rounded-lg border-0 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition">
                                Áp dụng cắt
                            </button>
                            <button type="button" onClick={() => setMode('view')} className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 text-xs cursor-pointer hover:bg-slate-700 transition">
                                Hủy cắt
                            </button>
                        </div>
                    </div>
                )}
                <div className="relative flex-1 min-h-0 bg-slate-950 flex items-center justify-center p-4 overflow-hidden">
                    {mode === 'crop' ? (
                        <div className="relative w-full h-full">
                            <Cropper image={workingSrc} crop={crop} zoom={zoom} aspect={aspect} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}/>
                        </div>) : (
                        <div className="relative flex items-center justify-center max-w-full max-h-full">
                            <img src={workingSrc} alt="Xem trước ảnh chỉnh sửa" className="max-w-full max-h-[60vh] object-contain rounded-lg select-none pointer-events-none"/>
                            {mode === 'draw' && imgSize.w > 0 && imgSize.h > 0 && (
                                <canvas ref={drawCanvasRef} width={imgSize.w} height={imgSize.h} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={finishDrawStroke} onPointerCancel={finishDrawStroke} className="absolute inset-0 w-full h-full touch-none cursor-crosshair rounded-lg"/>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-800 bg-slate-900 shrink-0">
                    <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-700 transition">
                        Hủy
                    </button>
                    <button type="button" disabled={isSaving || mode === 'crop'} onClick={() => void handleSave()} className="px-4 py-1.5 rounded-lg border-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed">
                        {isSaving ? 'Đang lưu' : 'Lưu'}
                    </button>
                </div>
            </div>
        </div>
    )
}