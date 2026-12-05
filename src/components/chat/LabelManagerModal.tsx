import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addLabel, moveLabel, removeLabel, updateLabel } from '@/store/slices/uiSlice'
import { LABEL_COLORS, LABEL_NAME_MAX, type ChatLabel } from '@/constants/labelConstants'
interface LabelManagerModalProps {
    isOpen: boolean
    onClose: () => void
}
export default function LabelManagerModal({ isOpen, onClose }: LabelManagerModalProps) {
    const dispatch = useAppDispatch()
    const labels = useAppSelector((state) => state.ui.labels)
    const [view, setView] = useState<'list' | 'add' | 'edit'>('list')
    const [editId, setEditId] = useState('')
    const [name, setName] = useState('')
    const [color, setColor] = useState(LABEL_COLORS[0])
    const [showColors, setShowColors] = useState(false)
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [dragIndex, setDragIndex] = useState<number | null>(null)
    if (!isOpen) return null
    const backToList = () => {setView('list'); setShowColors(false); setConfirmDelete(false)}
    const handleClose = () => {backToList(); onClose()}
    const openAdd = () => {setName(''); setColor(LABEL_COLORS[0]); setView('add')}
    const openEdit = (label: ChatLabel) => {setEditId(label.id); setName(label.name); setColor(label.color); setView('edit')}
    const handleSave = () => {
        const newName = name.trim()
        if (!newName) {toast.error('Vui lòng nhập tên thẻ phân loại'); return}
        const selfId = view === 'edit' ? editId : ''
        if (labels.some((l) => l.id !== selfId && l.name.toLowerCase() === newName.toLowerCase())) {toast.error('Tên thẻ phân loại đã tồn tại'); return}
        if (view === 'add') dispatch(addLabel({ name: newName, color }))
        else dispatch(updateLabel({ id: editId, name: newName, color }))
        backToList()
    }
    const handleDelete = () => {dispatch(removeLabel(editId)); toast.success('Đã xóa thẻ phân loại'); backToList()}
    const handleDrop = (index: number) => {
        if (dragIndex !== null) dispatch(moveLabel({ from: dragIndex, to: index }))
        setDragIndex(null)
    }
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={handleClose}>
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                    {view !== 'list' && <button type="button" onClick={backToList} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" aria-label="Quay lại"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>}
                    <h3 className="flex-1 text-base font-bold text-slate-900 dark:text-slate-100">{view === 'list' ? 'Quản lý thẻ phân loại' : view === 'add' ? 'Thêm mới thẻ phân loại' : 'Chỉnh sửa thẻ phân loại'}</h3>
                    <button type="button" onClick={handleClose} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" aria-label="Đóng"><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
                </div>
                {view === 'list' ? (<div className="px-5 py-4 max-h-[60vh] overflow-y-auto">
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">Danh sách thẻ phân loại</p>
                        {labels.length === 0 && <p className="text-sm text-slate-400 text-center py-4">Chưa có thẻ phân loại nào</p>}
                        <div className="flex flex-col gap-2">
                            {labels.map((label, index) => (<div key={label.id} draggable onDragStart={() => setDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleDrop(index)} onDragEnd={() => setDragIndex(null)} className={`flex items-center gap-3 ${dragIndex === index ? 'opacity-50' : ''}`}>
                                    <i className="fa-solid fa-grip-lines text-slate-400 cursor-grab" aria-hidden="true" />
                                    <button type="button" onClick={() => openEdit(label)} className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-0 text-left text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
                                        <i className="fa-solid fa-tag" style={{ color: label.color }} aria-hidden="true" />
                                        <span className="truncate">{label.name}</span>
                                    </button>
                                </div>))}
                        </div>
                        <button type="button" onClick={openAdd} className="mt-3 ml-7 px-2 py-2 bg-transparent border-0 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"><i className="fa-solid fa-plus mr-1.5" aria-hidden="true" />Thêm phân loại</button>
                    </div>) : (<div className="px-5 py-4">
                        <label htmlFor="labelName" className="block text-sm text-slate-600 dark:text-slate-300 mb-2">Tên thẻ phân loại</label>
                        <div className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 focus-within:border-blue-500">
                            <input id="labelName" autoFocus value={name} maxLength={LABEL_NAME_MAX} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => {if (e.key === 'Enter') handleSave()}} placeholder="Nhập tên thẻ phân loại" className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400" />
                            <button type="button" onClick={() => setShowColors(!showColors)} className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border-0 cursor-pointer" aria-label="Chọn màu"><i className="fa-solid fa-tag" style={{ color }} aria-hidden="true" /></button>
                            {showColors && <div className="absolute right-0 top-full mt-2 z-10 grid grid-cols-5 gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
                                    {LABEL_COLORS.map((c) => <button key={c} type="button" onClick={() => {setColor(c); setShowColors(false)}} className={`w-7 h-7 rounded-full border-2 cursor-pointer ${c === color ? 'border-slate-900 dark:border-white' : 'border-transparent'}`} style={{ backgroundColor: c }} aria-label={`Màu ${c}`} />)}
                                </div>}
                        </div>
                        <p className="mt-1 text-right text-xs text-slate-400">{name.length}/{LABEL_NAME_MAX}</p>
                        {confirmDelete ? (<div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
                                <p>Xóa thẻ này? Các cuộc trò chuyện đang gắn thẻ sẽ bị bỏ thẻ.</p>
                                <div className="flex justify-end gap-2 mt-3">
                                    <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-lg border-0 cursor-pointer">Hủy bỏ</button>
                                    <button type="button" onClick={handleDelete} className="px-3 py-1.5 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg border-0 cursor-pointer">Xóa</button>
                                </div>
                            </div>) : (<div className="flex items-center gap-2 mt-4">
                                {view === 'edit' && <button type="button" onClick={() => setConfirmDelete(true)} className="mr-auto px-4 py-2 text-sm text-red-600 dark:text-red-400 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl border-0 cursor-pointer">Xóa thẻ</button>}
                                <button type="button" onClick={backToList} className="ml-auto px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border-0 cursor-pointer">Hủy bỏ</button>
                                <button type="button" onClick={handleSave} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-xl border-0 cursor-pointer">{view === 'add' ? 'Thêm' : 'Lưu'}</button>
                            </div>)}
                    </div>)}
            </div>
        </div>)
}
