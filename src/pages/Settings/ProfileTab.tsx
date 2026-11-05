import React, { useState, useRef } from 'react'
import toast from 'react-hot-toast'
import ProfilePreviewCard from './ProfilePreviewCard'
import './ProfileTab.css'

const DEFAULT_AVATAR = 'https://i.pinimg.com/736x/20/ef/6b/20ef6b554ea249790281e6677abc4160.jpg'
const DEFAULT_COVER = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'

const INITIAL_PROFILE = {
    displayName: 'Nguyễn Minh Hậu',
    bio: 'Sinh viên Khoa Công nghệ Thông tin.',
    gender: 'Nam',
    birthday: '24 tháng 10, 2005',
    phone: '+84 962 967 942',
}

export default function ProfileTab() {
    const [formData, setFormData] = useState(INITIAL_PROFILE)
    const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR)
    const [coverUrl, setCoverUrl] = useState<string>(DEFAULT_COVER)

    const avatarInputRef = useRef<HTMLInputElement>(null)
    const coverInputRef = useRef<HTMLInputElement>(null)

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const url = URL.createObjectURL(file)
            setAvatarUrl(url)
            toast.success('Đã tải ảnh đại diện mới!')
        }
    }

    const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const url = URL.createObjectURL(file)
            setCoverUrl(url)
            toast.success('Đã tải ảnh bìa mới!')
        }
    }

    const handleRemoveAvatar = () => {
        setAvatarUrl(DEFAULT_AVATAR)
        toast('Đã đặt lại ảnh đại diện mặc định')
    }

    const handleReset = () => {
        setFormData(INITIAL_PROFILE)
        setAvatarUrl(DEFAULT_AVATAR)
        setCoverUrl(DEFAULT_COVER)
        toast('Đã hủy các thay đổi')
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        toast.success('Cập nhật hồ sơ thành công!')
    }

    const formatPreviewBirthday = (str: string) => {
        const parts = str.match(/\d+/g)
        if (parts && parts.length >= 3) {
            const day = parts[0].padStart(2, '0')
            const month = parts[1].padStart(2, '0')
            const year = parts[2]
            return `${day}/${month}/${year}`
        }
        return str
    }

    return (
        <div className="profile-container">
            <form onSubmit={handleSubmit} className="profile-form-card">
                <div className="profile-header">
                    <h2 className="profile-title">
                        Hồ sơ cá nhân
                    </h2>
                    <p className="profile-subtitle">
                        Thông tin tài khoản hiển thị trên hệ thống YumeChat
                    </p>
                </div>

                <div className="profile-avatar-row">
                    <div className="profile-avatar-wrapper">
                        <img src={avatarUrl} alt={formData.displayName} className="profile-avatar-img" />
                        <span className="profile-avatar-status" aria-label="Trực tuyến" />
                    </div>
                    <div className="profile-avatar-info">
                        <span className="profile-avatar-name">
                            {formData.displayName}
                        </span>
                        <div className="profile-avatar-actions">
                            <input type="file" ref={avatarInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
                            <button type="button" onClick={() => avatarInputRef.current?.click()} className="profile-btn-change-avatar" >
                                Đổi ảnh
                            </button>
                            <button type="button" onClick={handleRemoveAvatar} className="profile-btn-remove-avatar" >
                                Xóa ảnh
                            </button>
                        </div>
                    </div>
                </div>

                <div className="profile-cover-section">
                    <label className="profile-label">
                        Ảnh bìa
                    </label>
                    <div className="profile-cover-wrapper">
                        <img src={coverUrl} alt="Ảnh bìa" className="profile-cover-img" />
                        <input type="file" ref={coverInputRef} onChange={handleCoverChange} accept="image/*" className="hidden" />
                        <button type="button" onClick={() => coverInputRef.current?.click()} className="profile-btn-change-cover" >
                            <i className="fa-solid fa-pen" aria-hidden="true" />
                            Đổi ảnh
                        </button>
                    </div>
                </div>

                <div className="profile-form-group">
                    <label htmlFor="displayName" className="profile-label">
                        Tên hiển thị
                    </label>
                    <input
                        id="displayName"
                        type="text"
                        value={formData.displayName}
                        onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                        className="profile-input"
                        placeholder="Nhập tên hiển thị..."
                    />
                </div>

                <div className="profile-form-group">
                    <div className="profile-label-row">
                        <label htmlFor="bio" className="profile-label" style={{ marginBottom: 0 }}>
                            Giới thiệu
                        </label>
                        <span className="profile-char-count">
                            {formData.bio.length}/200
                        </span>
                    </div>
                    <textarea
                        id="bio"
                        rows={3}
                        maxLength={200}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        className="profile-textarea"
                        placeholder="Giới thiệu đôi nét về bản thân..."
                    />
                </div>

                <div className="profile-form-grid-2">
                    <div>
                        <label htmlFor="gender" className="profile-label">
                            Giới tính
                        </label>
                        <div className="profile-input-wrapper">
                            <select
                                id="gender"
                                value={formData.gender}
                                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                className="profile-select"
                            >
                                <option value="Nữ">Nữ</option>
                                <option value="Nam">Nam</option>
                                <option value="Khác">Khác</option>
                            </select>
                            <i className="fa-solid fa-chevron-down profile-input-icon" aria-hidden="true" />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="birthday" className="profile-label">
                            Ngày sinh
                        </label>
                        <div className="profile-input-wrapper">
                            <input
                                id="birthday"
                                type="text"
                                value={formData.birthday}
                                onChange={(e) => setFormData({ ...formData, birthday: e.target.value })}
                                className="profile-input profile-input-with-icon"
                                placeholder="dd/mm/yyyy"
                            />
                            <i className="fa-regular fa-calendar profile-input-icon" aria-hidden="true" />
                        </div>
                    </div>
                </div>

                <div className="profile-form-group">
                    <label htmlFor="phone" className="profile-label">
                        Điện thoại
                    </label>
                    <div className="profile-input-wrapper">
                        <input
                            id="phone"
                            type="text"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="profile-input profile-input-with-icon"
                            placeholder="+84 ..."
                        />
                        <i className="fa-solid fa-lock profile-input-icon" aria-hidden="true" />
                    </div>
                    <p className="profile-hint">
                        <i className="fa-solid fa-circle-info" aria-hidden="true" />
                        Chỉ bạn bè có lưu số của bạn trong danh bạ máy xem được số này
                    </p>
                </div>

                <div className="profile-footer-actions">
                    <button type="button" onClick={handleReset} className="profile-btn-cancel" >
                        Hủy
                    </button>
                    <button type="submit" className="profile-btn-submit" >
                        Lưu thay đổi
                    </button>
                </div>
            </form>

            <ProfilePreviewCard
                avatarUrl={avatarUrl}
                coverUrl={coverUrl}
                displayName={formData.displayName}
                bio={formData.bio}
                gender={formData.gender}
                birthday={formatPreviewBirthday(formData.birthday)}
                phone={formData.phone}
            />
        </div>
    )
}