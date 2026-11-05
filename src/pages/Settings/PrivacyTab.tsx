import React, { useState } from 'react'
import toast from 'react-hot-toast'
import './PrivacyTab.css'

export default function PrivacyTab() {
    const [isOpenPassword, setIsOpenPassword] = useState(true)
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showCurrent, setShowCurrent] = useState(false)
    const [showNew, setShowNew] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)

    const handleChangePassword = (e: React.FormEvent) => {
        e.preventDefault()

        if (!currentPassword) {
            toast.error('Vui lòng nhập mật khẩu hiện tại!')
            return
        }
        if (!newPassword) {
            toast.error('Vui lòng nhập mật khẩu mới!')
            return
        }
        if (newPassword.length < 6) {
            toast.error('Mật khẩu mới phải có ít nhất 6 ký tự!')
            return
        }
        if (newPassword !== confirmPassword) {
            toast.error('Nhập lại mật khẩu mới không khớp!')
            return
        }

        // Simulating password change success
        toast.success('Đổi mật khẩu thành công!')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
    }

    const handleDeactivateAccount = () => {
        const confirmed = window.confirm(
            'Bạn có chắc chắn muốn tạm ngưng tài khoản YumeChat không? Dữ liệu của bạn sẽ được bảo lưu.'
        )
        if (confirmed) {
            toast.success('Đã gửi yêu cầu vô hiệu hóa tài khoản!')
        }
    }

    return (
        <div className="privacy-card">
            <div className="privacy-header">
                <h2 className="privacy-title">Quyền riêng tư</h2>
                <p className="privacy-subtitle">Chế độ riêng tư của bạn</p>
            </div>

            <div className="privacy-section">
                <div className="privacy-section-header">
                    <div className="privacy-section-info">
                        <h3 className="privacy-section-title">Đổi mật khẩu</h3>
                        <p className="privacy-section-desc">
                            Cập nhật định kỳ để bảo vệ tài khoản trò chuyện và thông tin cá nhân
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsOpenPassword(!isOpenPassword)}
                        className={`privacy-pill-btn ${!isOpenPassword ? 'collapsed' : ''}`}
                        aria-expanded={isOpenPassword}
                    >
                        <span>Đổi mật khẩu</span>
                        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                    </button>
                </div>

                {isOpenPassword && (
                    <form onSubmit={handleChangePassword}>
                        <div className="privacy-form-group">
                            <label htmlFor="currentPassword" className="privacy-label">
                                Mật khẩu hiện tại
                            </label>
                            <div className="privacy-input-wrapper">
                                <input
                                    id="currentPassword"
                                    type={showCurrent ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Mật khẩu hiện tại"
                                    className="privacy-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrent(!showCurrent)}
                                    className="privacy-eye-btn"
                                    aria-label={showCurrent ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showCurrent ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="privacy-form-group">
                            <label htmlFor="newPassword" className="privacy-label">
                                Mật khẩu mới
                            </label>
                            <div className="privacy-input-wrapper">
                                <input
                                    id="newPassword"
                                    type={showNew ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Mật khẩu mới"
                                    className="privacy-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNew(!showNew)}
                                    className="privacy-eye-btn"
                                    aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showNew ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="privacy-form-group">
                            <label htmlFor="confirmPassword" className="privacy-label">
                                Nhập lại mật khẩu mới
                            </label>
                            <div className="privacy-input-wrapper">
                                <input
                                    id="confirmPassword"
                                    type={showConfirm ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Nhập lại mật khẩu mới"
                                    className="privacy-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="privacy-eye-btn"
                                    aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showConfirm ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="privacy-form-actions">
                            <button type="submit" className="privacy-btn-save">
                                Lưu mật khẩu
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <hr className="privacy-divider" />

            <div className="privacy-deactivate-section">
                <div className="privacy-section-info">
                    <h3 className="privacy-section-title">Vô hiệu hóa tài khoản</h3>
                    <p className="privacy-section-desc">
                        Tạm ngưng sử dụng tài khoản YumeChat mà không mất dữ liệu tin nhắn hay danh bạ.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleDeactivateAccount}
                    className="privacy-pill-btn"
                >
                    Vô hiệu hóa
                </button>
            </div>
        </div>
    )
}