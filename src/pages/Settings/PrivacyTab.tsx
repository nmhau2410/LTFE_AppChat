import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import SecretPinModal from '@/components/chat/SecretPinModal'
export default function PrivacyTab() {
    const navigate = useNavigate()
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const [showChangePinModal, setShowChangePinModal] = useState(false)
    const openComingSoon = (feature: string) => navigate(`/coming-soon?feature=${encodeURIComponent(feature)}`)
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

        openComingSoon('Đổi mật khẩu')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
    }

    const handleDeactivateAccount = () => {
        const confirmed = window.confirm(
            'Bạn có chắc chắn muốn tạm ngưng tài khoản YumeChat không? Dữ liệu của bạn sẽ được bảo lưu.'
        )
        if (confirmed) openComingSoon('Vô hiệu hóa tài khoản')
    }

    return (
        <div className="w-full [max-width:64rem] [background-color:var(--card,_var(--palette-ffffff))] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [border-radius:1rem] [padding:2rem_2.25rem] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] box-border [transition:background-color_0.2s,_border-color_0.2s]">
            <div className="mb-8">
                <h2 className="text-xl font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Quyền riêng tư</h2>
                <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1 [margin-bottom:0]">Chế độ riêng tư của bạn</p>
            </div>

            <div>
                <div className="flex items-start justify-between gap-6 mb-6">
                    <div className="flex-1">
                        <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Đổi mật khẩu</h3>
                        <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1.5 [margin-bottom:0] [line-height:1.4]">
                            Cập nhật định kỳ để bảo vệ tài khoản trò chuyện và thông tin cá nhân
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsOpenPassword(!isOpenPassword)}
                        className={`inline-flex items-center gap-2 [padding:0.375rem_1.125rem] rounded-full [border:1px_solid_var(--palette-3b82f6)] bg-transparent text-blue-600 dark:text-blue-400 [font-size:0.8125rem] font-medium cursor-pointer whitespace-nowrap [transition:all_0.15s_ease-in-out] hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-600 [&_i]:[font-size:0.6875rem] [&_i]:[transition:transform_0.2s_ease-in-out] [&.collapsed]:[&_i]:[transform:rotate(-90deg)] ${!isOpenPassword ? 'collapsed' : ''}`}
                        aria-expanded={isOpenPassword}
                    >
                        <span>Đổi mật khẩu</span>
                        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                    </button>
                </div>

                {isOpenPassword && (
                    <form onSubmit={handleChangePassword}>
                        <div className="mb-5">
                            <label htmlFor="currentPassword" className="block [font-size:0.8125rem] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                                Mật khẩu hiện tại
                            </label>
                            <div className="relative w-full">
                                <input
                                    id="currentPassword"
                                    type={showCurrent ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Mật khẩu hiện tại"
                                    className="w-full h-11 [border-radius:0.625rem] bg-white dark:bg-slate-900 [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [padding:0_2.5rem_0_1rem] text-sm text-slate-900 dark:text-slate-100 box-border [transition:all_0.15s_ease-in-out] placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:[box-shadow:0_0_0_2px_rgba(59,_130,_246,_0.15)]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrent(!showCurrent)}
                                    className="absolute right-3 [top:50%] [transform:translateY(-50%)] bg-transparent border-0 text-slate-400 cursor-pointer p-1 [font-size:0.9375rem] flex items-center justify-center [transition:color_0.15s_ease-in-out] hover:text-slate-600 dark:hover:text-slate-300"
                                    aria-label={showCurrent ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showCurrent ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="mb-5">
                            <label htmlFor="newPassword" className="block [font-size:0.8125rem] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                                Mật khẩu mới
                            </label>
                            <div className="relative w-full">
                                <input
                                    id="newPassword"
                                    type={showNew ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Mật khẩu mới"
                                    className="w-full h-11 [border-radius:0.625rem] bg-white dark:bg-slate-900 [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [padding:0_2.5rem_0_1rem] text-sm text-slate-900 dark:text-slate-100 box-border [transition:all_0.15s_ease-in-out] placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:[box-shadow:0_0_0_2px_rgba(59,_130,_246,_0.15)]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNew(!showNew)}
                                    className="absolute right-3 [top:50%] [transform:translateY(-50%)] bg-transparent border-0 text-slate-400 cursor-pointer p-1 [font-size:0.9375rem] flex items-center justify-center [transition:color_0.15s_ease-in-out] hover:text-slate-600 dark:hover:text-slate-300"
                                    aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showNew ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="mb-5">
                            <label htmlFor="confirmPassword" className="block [font-size:0.8125rem] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                                Nhập lại mật khẩu mới
                            </label>
                            <div className="relative w-full">
                                <input
                                    id="confirmPassword"
                                    type={showConfirm ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Nhập lại mật khẩu mới"
                                    className="w-full h-11 [border-radius:0.625rem] bg-white dark:bg-slate-900 [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [padding:0_2.5rem_0_1rem] text-sm text-slate-900 dark:text-slate-100 box-border [transition:all_0.15s_ease-in-out] placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:[box-shadow:0_0_0_2px_rgba(59,_130,_246,_0.15)]"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="absolute right-3 [top:50%] [transform:translateY(-50%)] bg-transparent border-0 text-slate-400 cursor-pointer p-1 [font-size:0.9375rem] flex items-center justify-center [transition:color_0.15s_ease-in-out] hover:text-slate-600 dark:hover:text-slate-300"
                                    aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                >
                                    <i
                                        className={showConfirm ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}
                                        aria-hidden="true"
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="flex justify-end mt-6 mb-8">
                            <button type="submit" className="[background-color:var(--palette-047857)] text-white border-0 [border-radius:0.5rem] [padding:0.625rem_1.5rem] text-sm font-semibold cursor-pointer [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:background-color_0.15s_ease-in-out] hover:[background-color:var(--palette-065f46)]">
                                Lưu mật khẩu
                            </button>
                        </div>
                    </form>
                )}
            </div>
            <hr className="border-0 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] [margin:2rem_0]" />
            <div className="flex items-start justify-between gap-6">
                <div className="flex-1">
                    <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Mã PIN trò chuyện ẩn</h3>
                    <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1.5 [margin-bottom:0] [line-height:1.4]">
                        {secretPinHash ? 'Đổi mã PIN 4 số dùng để ẩn và mở các cuộc trò chuyện bí mật.' : 'Bạn chưa thiết lập mã PIN (hãy ẩn một cuộc trò chuyện để tạo mã PIN).'}
                    </p>
                </div>
                <button type="button" disabled={!secretPinHash} onClick={() => setShowChangePinModal(true)} className="inline-flex items-center gap-2 [padding:0.375rem_1.125rem] rounded-full [border:1px_solid_var(--palette-3b82f6)] bg-transparent text-blue-600 dark:text-blue-400 [font-size:0.8125rem] font-medium cursor-pointer whitespace-nowrap [transition:all_0.15s_ease-in-out] hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-600 disabled:opacity-45 disabled:cursor-not-allowed">
                    Đổi mã PIN
                </button>
            </div>
            <hr className="border-0 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] [margin:2rem_0]" />

            <div className="flex items-start justify-between gap-6">
                <div className="flex-1">
                    <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0]">Vô hiệu hóa tài khoản</h3>
                    <p className="[font-size:0.8125rem] [color:var(--muted-foreground,_var(--palette-64748b))] mt-1.5 [margin-bottom:0] [line-height:1.4]">
                        Tạm ngưng sử dụng tài khoản YumeChat mà không mất dữ liệu tin nhắn hay danh bạ.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleDeactivateAccount}
                    className="inline-flex items-center gap-2 [padding:0.375rem_1.125rem] rounded-full [border:1px_solid_var(--palette-3b82f6)] bg-transparent text-blue-600 dark:text-blue-400 [font-size:0.8125rem] font-medium cursor-pointer whitespace-nowrap [transition:all_0.15s_ease-in-out] hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-600 [&_i]:[font-size:0.6875rem] [&_i]:[transition:transform_0.2s_ease-in-out] [&.collapsed]:[&_i]:[transform:rotate(-90deg)]"
                >
                    Vô hiệu hóa
                </button>
            </div>
            <SecretPinModal isOpen={showChangePinModal} mode="change" onVerified={() => {
                    setShowChangePinModal(false)
                    toast.success('Đã đổi mã PIN thành công')
                }} onClose={() => setShowChangePinModal(false)}/>
        </div>
    )
}
