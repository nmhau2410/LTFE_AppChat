import React, { useState, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import ProfilePreviewCard from './ProfilePreviewCard'
import { uploadImageToCloudinary } from '@/services/upload/uploadService'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {updateProfile, DEFAULT_AVATAR, DEFAULT_COVER,getDefaultProfile,} from '@/store/slices/userSlice'

export default function ProfileTab() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const reduxProfile = useAppSelector((state) => state.user.profile)
    const initialProfile = reduxProfile ?? getDefaultProfile(currentUser)
    const [formData, setFormData] = useState({
        displayName: initialProfile.displayName,
        bio: initialProfile.bio,
        gender: initialProfile.gender,
    })
    const [avatarUrl, setAvatarUrl] = useState<string>(initialProfile.avatarUrl)
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
    const [coverUrl, setCoverUrl] = useState<string>(initialProfile.coverUrl)
    const [isUploadingCover, setIsUploadingCover] = useState(false)
    useEffect(() => {
        const current = reduxProfile ?? getDefaultProfile(currentUser)
            setFormData({
                displayName: current.displayName,
                bio: current.bio,
                gender: current.gender,
            })
            setAvatarUrl(current.avatarUrl)
            setCoverUrl(current.coverUrl)
        }, [reduxProfile, currentUser])

    const avatarInputRef = useRef<HTMLInputElement>(null)
    const coverInputRef = useRef<HTMLInputElement>(null)

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn file hình ảnh')
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            toast.error('Kích thước ảnh tối đa là 10MB')
            return
        }
        setIsUploadingAvatar(true)
        const toastId = toast.loading('Đang tải ảnh đại diện lên')
        try {
            const url = await uploadImageToCloudinary(file, { maxWidth: 800, maxHeight: 800, quality: 0.85 })
            setAvatarUrl(url)
            toast.success('Đã tải ảnh đại diện mới lên!', { id: toastId })
        } catch (error) {
            console.error('Lỗi tải ảnh avatar:', error)
            toast.error(error instanceof Error ? error.message : 'Tải ảnh đại diện thất bại', { id: toastId })
        } finally {
            setIsUploadingAvatar(false)
            if (e.target) {
                e.target.value = ''
            }
        }
    }

    const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Vui lòng chọn file hình ảnh')
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            toast.error('Kích thước ảnh tối đa là 10MB')
            return
        }
        setIsUploadingCover(true)
        const toastId = toast.loading('Đang tải ảnh bìa lên')
        try {
            const url = await uploadImageToCloudinary(file, { maxWidth: 1920, maxHeight: 1080, quality: 0.85 })
            setCoverUrl(url)
            toast.success('Đã tải ảnh bìa mới lên!', { id: toastId })
        } catch (error) {
            console.error('Lỗi tải ảnh bìa:', error)
            toast.error(error instanceof Error ? error.message : 'Tải ảnh bìa thất bại', { id: toastId })
        } finally {
            setIsUploadingCover(false)
            if (e.target) {
                e.target.value = ''
            }
        }
    }

    const handleRemoveAvatar = () => {
        setAvatarUrl(DEFAULT_AVATAR)
        toast('Đã đặt lại ảnh đại diện mặc định')
    }

    const handleReset = () => {
            const restored = reduxProfile ?? getDefaultProfile(currentUser)
            setFormData({
                displayName: restored.displayName,
                bio: restored.bio,
                gender: restored.gender,
            })
            setAvatarUrl(restored.avatarUrl)
            setCoverUrl(restored.coverUrl)
        toast('Đã hủy các thay đổi')
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (isUploadingAvatar || isUploadingCover) {
            toast.error('Vui lòng đợi ảnh tải lên hoàn tất trước khi lưu')
            return
        }
        dispatch(updateProfile({
                displayName: formData.displayName.trim() || currentUser || 'Người dùng',
                bio: formData.bio.trim(),
                gender: formData.gender,
                avatarUrl,
                coverUrl,
            }))
        toast.success('Cập nhật hồ sơ thành công!')
    }

    const isUploading = isUploadingAvatar || isUploadingCover

    return (
        <div className="flex flex-col gap-8 items-start w-full [max-width:80rem] min-[1024px]:flex-row">
            <form onSubmit={handleSubmit} className="flex-1 w-full [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:1.75rem_2rem] [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:background-color_0.2s,_border-color_0.2s] dark:bg-slate-900 dark:border-slate-800">
                <div className="mb-6">
                    <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0] dark:text-slate-50">
                        Hồ sơ cá nhân
                    </h2>
                    <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0] dark:text-slate-400">
                        Thông tin tài khoản hiển thị trên hệ thống YumeChat
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300">
                        <i className="fa-solid fa-circle-info shrink-0" aria-hidden="true" />
                        <span>Hồ sơ chỉ hiển thị trên thiết bị này</span>
                    </div>
                </div>

                <div className="flex items-center gap-5 mb-6">
                    <div className="relative shrink-0">
                        <img src={avatarUrl} alt={formData.displayName} className={`[width:4.25rem] [height:4.25rem] rounded-full [object-fit:cover] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] bg-slate-100 dark:bg-slate-800 ${isUploadingAvatar ? 'opacity-50' : ''}`}/>
                        {isUploadingAvatar ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full">
                                <i className="fa-solid fa-spinner fa-spin text-white text-lg" aria-hidden="true" />
                            </div>
                        ) : (
                        <span className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-emerald-500 [border:2px_solid_var(--card,_var(--palette-ffffff))] dark:border-slate-900" aria-label="Trực tuyến" />
                        )}
                    </div>
                    <div className="flex flex-col">
                        <span className="[font-size:0.9375rem] font-bold [color:var(--foreground,_var(--palette-0f172a))] mb-1.5 dark:text-slate-50">
                            {formData.displayName || currentUser || 'Người dùng'}
                        </span>
                        <div className="flex items-center gap-2.5">
                            <input type="file" ref={avatarInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
                            <button type="button" disabled={isUploadingAvatar} onClick={() => avatarInputRef.current?.click()} className="[padding:0.375rem_0.875rem] text-xs font-semibold [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:0.5rem] text-slate-700 bg-white cursor-pointer [transition:all_0.15s_ease-in-out] hover:bg-slate-50 hover:border-slate-300 dark:hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700">
                                {isUploadingAvatar ? (
                                    <span className="flex items-center gap-1.5">
                                        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                                        Đang tải
                                    </span>
                                ) : ('Đổi ảnh')}
                            </button>
                            <button type="button" disabled={isUploadingAvatar} onClick={handleRemoveAvatar} className="bg-transparent border-0 [padding:0.375rem_0.5rem] text-xs font-semibold text-red-500 cursor-pointer [transition:color_0.15s_ease-in-out] hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed">
                                Xóa ảnh
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mb-6">
                    <label className="block [font-size:0.8125rem] font-semibold text-slate-700 mb-1.5 dark:text-slate-300">
                        Ảnh bìa
                    </label>
                    <div className="[height:8.5rem] w-full [border-radius:0.75rem] overflow-hidden relative bg-slate-100 dark:bg-slate-800 [border:1px_solid_var(--border,_var(--palette-e2e8f0))]">
                        <img src={coverUrl} alt="Ảnh bìa" className={`w-full h-full [object-fit:cover] ${isUploadingCover ? 'opacity-50' : ''}`} />
                        {isUploadingCover && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                <i className="fa-solid fa-spinner fa-spin text-white text-xl" aria-hidden="true" />
                            </div>
                        )}
                        <input type="file" ref={coverInputRef} onChange={handleCoverChange} accept="image/*" className="hidden" />
                        <button type="button" disabled={isUploadingCover} onClick={() => coverInputRef.current?.click()} className="absolute bottom-3 right-3 [background-color:rgba(255,_255,_255,_0.9)] [backdrop-filter:blur(4px)] [border:1px_solid_rgba(226,_232,_240,_0.9)] text-slate-800 [padding:0.4rem_0.75rem] [border-radius:0.5rem] text-xs font-semibold [box-shadow:0_1px_2px_rgba(0,_0,_0,_0.05)] flex items-center gap-1.5 cursor-pointer [transition:all_0.15s_ease-in-out] hover:bg-white dark:hover:bg-slate-900 hover:[box-shadow:0_2px_4px_rgba(0,_0,_0,_0.08)] disabled:opacity-50 disabled:cursor-not-allowed dark:[background-color:rgba(15,_23,_42,_0.9)] dark:border-slate-700 dark:text-slate-200">
                            {isUploadingCover ? (
                                <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />Đang tải</>) : (
                                    <><i className="fa-solid fa-pen" aria-hidden="true" />Đổi ảnh</>)
                            }
                        </button>
                    </div>
                </div>

                <div className="mb-5">
                    <label htmlFor="displayName" className="block [font-size:0.8125rem] font-semibold text-slate-700 mb-1.5 dark:text-slate-300">
                        Tên hiển thị
                    </label>
                    <input
                        id="displayName"
                        type="text"
                        value={formData.displayName}
                        onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                        className="w-full [height:2.625rem] [border-radius:0.75rem] [background-color:rgba(241,_245,_249,_0.8)] [border:1px_solid_transparent] [padding:0_0.875rem] text-sm text-slate-900 [transition:all_0.15s_ease-in-out] box-border focus:outline-none focus:bg-white focus:border-slate-300 focus:[box-shadow:0_0_0_2px_rgba(37,_99,_235,_0.08)] dark:[background-color:rgba(30,_41,_59,_0.7)] dark:text-slate-50 dark:focus:bg-slate-900 dark:focus:border-slate-700"
                        placeholder="Nhập tên hiển thị..."
                    />
                </div>

                <div className="mb-5">
                    <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="bio" className="block [font-size:0.8125rem] font-semibold text-slate-700 mb-1.5 dark:text-slate-300" style={{ marginBottom: 0 }}>
                            Giới thiệu
                        </label>
                        <span className="text-xs text-slate-400 [font-family:monospace] dark:text-slate-400">
                            {formData.bio.length}/200
                        </span>
                    </div>
                    <textarea
                        id="bio"
                        rows={3}
                        maxLength={200}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        className="w-full [border-radius:0.75rem] [background-color:rgba(241,_245,_249,_0.8)] [border:1px_solid_transparent] [padding:0.75rem_0.875rem] text-sm text-slate-900 [resize:none] [height:5.5rem] [font-family:inherit] [transition:all_0.15s_ease-in-out] box-border focus:outline-none focus:bg-white focus:border-slate-300 focus:[box-shadow:0_0_0_2px_rgba(37,_99,_235,_0.08)] dark:[background-color:rgba(30,_41,_59,_0.7)] dark:text-slate-50 dark:focus:bg-slate-900 dark:focus:border-slate-700"
                        placeholder="Giới thiệu đôi nét về bản thân..."
                    />
                </div>

                    <div className="mb-5">
                        <label htmlFor="gender" className="block [font-size:0.8125rem] font-semibold text-slate-700 mb-1.5 dark:text-slate-300">
                            Giới tính
                        </label>
                        <div className="relative w-full">
                            <select
                                id="gender"
                                value={formData.gender}
                                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                className="w-full [height:2.625rem] [border-radius:0.75rem] [background-color:rgba(241,_245,_249,_0.8)] [border:1px_solid_transparent] [padding:0_2rem_0_0.875rem] text-sm text-slate-900 [appearance:none] cursor-pointer [transition:all_0.15s_ease-in-out] box-border focus:outline-none focus:bg-white focus:border-slate-300 focus:[box-shadow:0_0_0_2px_rgba(37,_99,_235,_0.08)] dark:[background-color:rgba(30,_41,_59,_0.7)] dark:text-slate-50 dark:focus:bg-slate-900 dark:focus:border-slate-700"
                            >
                                <option value="Khác">Khác</option>
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                            </select>
                            <i className="fa-solid fa-chevron-down absolute right-3.5 [top:50%] [transform:translateY(-50%)] text-slate-400 [pointer-events:none] text-sm" aria-hidden="true" />
                        </div>
                </div>

                <div className="[border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] pt-5 mt-6 flex items-center justify-end gap-3">
                    <button type="button" onClick={handleReset} className="[padding:0.5rem_1rem] text-sm font-medium text-slate-500 dark:text-slate-400 bg-transparent border-0 [border-radius:0.5rem] cursor-pointer [transition:color_0.15s] hover:text-slate-900 dark:hover:text-slate-100" >
                        Hủy
                    </button>
                    <button type="submit" disabled={isUploading} className="[padding:0.5rem_1.25rem] text-sm font-semibold text-white bg-blue-600 border-0 [border-radius:0.5rem] cursor-pointer [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:background-color_0.15s] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
                        {isUploading ? (<span className="flex items-center gap-1.5"><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />Đang tải ảnh</span>) : ('Lưu thay đổi')}
                    </button>
                </div>
            </form>

            <ProfilePreviewCard
                avatarUrl={avatarUrl}
                coverUrl={coverUrl}
                displayName={formData.displayName}
                bio={formData.bio}
                gender={formData.gender}
            />
        </div>
    )
}
