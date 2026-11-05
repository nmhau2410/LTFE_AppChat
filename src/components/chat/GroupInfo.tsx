import { useState } from 'react'
import './GroupInfo.css'

interface Member {
    id: string
    name: string
    role: 'Trưởng nhóm' | 'Phó nhóm' | 'Thành viên'
    avatar: string
    isYou?: boolean
}
interface GroupInfoProps {
    onClose?: () => void
    groupName?: string
    memberCount?: number
    inviteLink?: string
}
const mockMembers: Member[] = [
    {
        id: '1',
        name: 'Nguyễn Văn Nam',
        role: 'Trưởng nhóm',
        avatar: '',
    },
    {
        id: '2',
        name: 'Trần Mai Anh',
        role: 'Thành viên',
        avatar: '',
    },
    {
        id: '3',
        name: 'Lê Hoàng Phúc',
        role: 'Thành viên',
        avatar: '',
    },
    {
        id: '4',
        name: 'Thúy Kiều đẹp gái',
        role: 'Thành viên',
        avatar: '',
        isYou: true,
    },]
const mediaThumbnails = ['', '', '', '', '',]
export default function GroupInfo({
    onClose,
    groupName = 'Project Team',
    memberCount = 4,
    inviteLink = 'longchat.io/join/nlu-web-group',
}: GroupInfoProps) {
    const [isMembersOpen, setIsMembersOpen] = useState(true)
    const [isMuted, setIsMuted] = useState(false)
    const [isPinned, setIsPinned] = useState(false)
    const [copied, setCopied] = useState(false)
    const [activeMenuMemberId, setActiveMenuMemberId] = useState<string | null>(null)
    const handleCopyLink = () => {
        navigator.clipboard.writeText(`https://${inviteLink}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }
    const toggleMemberMenu = (id: string) => {
        setActiveMenuMemberId((prev) => (prev === id ? null : id))
    }
    return (
        <aside className="group-info-sidebar" aria-label="Thông tin nhóm hội thoại">
            <div className="group-info-header">
                <div className="group-info-title-box">
                    <i className="fa-solid fa-circle-info group-info-title-icon" aria-hidden="true" />
                    <span>Thông tin hội thoại</span>
                </div>
                <button type="button" onClick={onClose} className="group-info-close-btn" title="Đóng" aria-label="Đóng thông tin hội thoại">
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div className="group-info-scroll-body">
                <div className="group-profile-section">
                    <div className="group-profile-avatar-box">
                        <div className="group-profile-avatar">
                            <span>P</span>
                        </div>
                        <button type="button" className="group-profile-camera-btn" title="Thay đổi ảnh nhóm" aria-label="Thay đổi ảnh nhóm">
                            <i className="fa-solid fa-camera" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="group-profile-name-row">
                        <span className="group-profile-name">{groupName}</span>
                        <button type="button" className="group-profile-edit-btn" title="Đổi tên nhóm" aria-label="Đổi tên nhóm">
                            <i className="fa-solid fa-pen" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="group-actions-row">
                        <button type="button" onClick={() => setIsMuted(!isMuted)} className="group-action-item">
                            <div className={`group-action-icon-circle ${isMuted ? 'active' : ''}`}>
                                <i className={`fa-${isMuted ? 'solid fa-bell-slash' : 'regular fa-bell'}`} aria-hidden="true" />
                            </div>
                            <span className="group-action-label">
                                {isMuted ? 'Tắt chuông' : 'Bật chuông'}
                            </span>
                        </button>
                        <button type="button" onClick={() => setIsPinned(!isPinned)} className="group-action-item">
                            <div className={`group-action-icon-circle ${isPinned ? 'active' : ''}`}>
                                <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                            </div>
                            <span className="group-action-label">
                                {isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}
                            </span>
                        </button>
                        <button type="button" className="group-action-item">
                            <div className="group-action-icon-circle">
                                <i className="fa-solid fa-user-plus" aria-hidden="true" />
                            </div>
                            <span className="group-action-label">Mời thêm</span>
                        </button>
                    </div>
                </div>
                <div className="group-members-section">
                    <button type="button" className="group-section-header group-members-toggle-btn" onClick={() => setIsMembersOpen(!isMembersOpen)}>
                        <div className="group-section-header-left">
                            <i className="fa-solid fa-user-group section-header-icon" aria-hidden="true" />
                            <span>Thành viên nhóm ({memberCount})</span>
                        </div>
                        <i className={`fa-solid fa-chevron-up section-header-arrow ${isMembersOpen ? '' : 'collapsed'}`} aria-hidden="true"/>
                    </button>
                    {isMembersOpen && (
                        <div className="group-members-list">
                            {mockMembers.map((member) => (
                                <div key={member.id} className="group-member-item">
                                    <div className="group-member-avatar-box">
                                        <img src={member.avatar} alt={member.name} className="group-member-avatar" onError={(e) => {
                                                e.currentTarget.style.display = 'none'
                                                if (e.currentTarget.parentElement) {
                                                    e.currentTarget.parentElement.innerHTML = `<div class="group-member-avatar-fallback">${member.name.charAt(0)}</div>`
                                                }
                                            }}
                                        />
                                    </div>
                                    <div className="group-member-info">
                                        <span className="group-member-name">{member.name}</span>
                                        <span className={`group-member-role ${
                                                member.role === 'Trưởng nhóm' ? 'admin' : ''
                                            }`}>
                                            {member.role}
                                        </span>
                                    </div>
                                    <div className="group-member-right">
                                        {member.isYou && (
                                            <span className="group-member-you-badge">Bạn</span>
                                        )}
                                        <div className="group-member-menu-container">
                                            <button type="button" onClick={() => toggleMemberMenu(member.id)} className="group-member-more-btn" title="Tùy chọn" aria-label={`Tùy chọn cho ${member.name}`}>
                                                <i className="fa-solid fa-ellipsis" aria-hidden="true" />
                                            </button>
                                            {activeMenuMemberId === member.id && (
                                                <div className="group-member-dropdown">
                                                    <button type="button" className="dropdown-item">
                                                        <i className="fa-regular fa-message" /> Nhắn tin riêng
                                                    </button>
                                                    <button type="button" className="dropdown-item">
                                                        <i className="fa-regular fa-user" /> Xem trang cá nhân
                                                    </button>
                                                    {member.role !== 'Trưởng nhóm' && (
                                                        <button type="button" className="dropdown-item danger">
                                                            <i className="fa-solid fa-user-xmark" /> Xóa khỏi nhóm
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <div className="group-media-section">
                    <button type="button" className="group-section-header">
                        <div className="group-section-header-left">
                            <i className="fa-regular fa-images section-header-icon" aria-hidden="true" />
                            <span>Ảnh &amp; Video (6)</span>
                        </div>
                        <i className="fa-solid fa-chevron-right section-header-arrow" aria-hidden="true" />
                    </button>
                    <div className="media-gallery-grid">
                        {mediaThumbnails.map((src, index) => (
                            <img key={index} src={src} alt={`Ảnh ${index + 1}`} className="media-gallery-thumbnail"/>
                        ))}
                        <div className="media-gallery-more-box">
                            <span>+12 ảnh</span>
                        </div>
                    </div>
                    <button type="button" className="view-all-link">
                        Xem tất cả &gt;
                    </button>
                </div>
                <div className="group-docs-section">
                    <button type="button" className="group-section-header">
                        <div className="group-section-header-left">
                            <i className="fa-regular fa-folder section-header-icon" aria-hidden="true" />
                            <span>Tài liệu đã chia sẻ (2)</span>
                        </div>
                        <i className="fa-solid fa-chevron-right section-header-arrow" aria-hidden="true" />
                    </button>
                </div>
                <div className="group-invite-link-section">
                    <label className="invite-link-label">Link tham gia nhóm</label>
                    <div className="invite-link-box">
                        <i className="fa-solid fa-link invite-link-icon" aria-hidden="true" />
                        <span className="invite-link-text">{inviteLink}</span>
                        <div className="invite-link-actions">
                            <button type="button" onClick={handleCopyLink} className="invite-link-btn" title={copied ? 'Đã sao chép' : 'Sao chép liên kết'} aria-label="Sao chép liên kết">
                                <i className={copied ? 'fa-solid fa-check text-green-500' : 'fa-regular fa-copy'} aria-hidden="true" />
                            </button>
                            <button type="button" className="invite-link-btn" title="Chia sẻ liên kết" aria-label="Chia sẻ liên kết">
                                <i className="fa-solid fa-share-nodes" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>
                <div className="group-settings-section">
                    <div className="group-settings-title">Cài đặt cuộc trò chuyện</div>
                    <button type="button" className="group-setting-btn">
                        <span className="setting-btn-icon">
                            <i className="fa-regular fa-trash-can" aria-hidden="true" />
                        </span>
                        <span>Xóa lịch sử trò chuyện</span>
                    </button>
                    <button type="button" className="group-setting-btn danger">
                        <span className="setting-btn-icon">
                            <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                        </span>
                        <span>Rời nhóm</span>
                    </button>
                </div>
            </div>
        </aside>
    )
}
