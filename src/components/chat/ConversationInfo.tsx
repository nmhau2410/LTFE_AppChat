import './ConversationInfo.css'
import GroupInfo from './GroupInfo'
export { default as GroupInfo } from './GroupInfo'

const mediaThumbnails = ['', '', '', '', '',]
export interface ConversationInfoProps {
    onClose?: () => void
    isGroup?: boolean
    name?: string
}
export default function ConversationInfo({
    onClose,
    isGroup = true,
    name = 'Project Team',
}: ConversationInfoProps) {
    if (isGroup) {
        return (
            <GroupInfo onClose={onClose} groupName={name}/>
        )
    }
    return (
        <aside className="conversation-info-sidebar" aria-label="Thông tin hội thoại">
            <div className="conversation-info-header">
                <div className="conversation-info-title-box">
                    <i className="fa-solid fa-circle-info conversation-info-title-icon" aria-hidden="true" />
                    <span>Thông tin hội thoại</span>
                </div>
                <button type="button" onClick={onClose} className="conversation-info-close-btn" title="Đóng" aria-label="Đóng thông tin hội thoại">                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div className="conversation-profile-section">
                <div className="conversation-profile-avatar-box">
                    <div className="conversation-profile-avatar">NM</div>
                    <span className="conversation-profile-status-dot" />
                </div>
                <div className="conversation-profile-name-row">
                    <span className="conversation-profile-name">Nguyễn Minh</span>
                    <button type="button" className="conversation-profile-edit-btn">
                        <i className="fa-solid fa-pen" aria-hidden="true" />
                    </button>
                </div>
                <div className="conversation-actions-row">
                    <button type="button" className="conversation-action-item">
                        <div className="conversation-action-icon-circle">
                            <i className="fa-regular fa-bell" aria-hidden="true" />
                        </div>
                        <span className="conversation-action-label">Bật chuông</span>
                    </button>
                    <button type="button" className="conversation-action-item">
                        <div className="conversation-action-icon-circle">
                            <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                        </div>
                        <span className="conversation-action-label">Ghim hội thoại</span>
                    </button>
                    <button type="button" className="conversation-action-item">
                        <div className="conversation-action-icon-circle">
                            <i className="fa-solid fa-user-plus" aria-hidden="true" />
                        </div>
                        <span className="conversation-action-label">Tạo nhóm</span>
                    </button>
                </div>
            </div>
            <div className="conversation-common-groups">
                <i className="fa-solid fa-user-group common-groups-icon" aria-hidden="true" />
                <span>2 nhóm chung: <span className="common-groups-bold">Project Team, CLB</span></span>
            </div>
            <div className="conversation-media-section">
                <div className="conversation-section-header">
                    <div className="conversation-section-header-left">
                        <i className="fa-regular fa-images section-header-icon" aria-hidden="true" />
                        <span>Ảnh &amp; Video (6)</span>
                    </div>
                    <i className="fa-solid fa-chevron-right section-header-arrow" aria-hidden="true" />
                </div>
                <div className="media-gallery-grid">
                    {mediaThumbnails.map((src, index) => (
                        <img key={index} src={src} alt="" className="media-gallery-thumbnail"/>
                    ))}
                    <div className="media-gallery-more-box">
                        <span>+12 ảnh</span>
                    </div>
                </div>
                <button type="button" className="view-all-link">
                    Xem tất cả &gt;
                </button>
            </div>
            <div className="conversation-docs-section">
                <div className="conversation-section-header">
                    <div className="conversation-section-header-left">
                        <i className="fa-regular fa-folder section-header-icon" aria-hidden="true" />
                        <span>Tài liệu đã chia sẻ (2)</span>
                    </div>
                    <i className="fa-solid fa-chevron-right section-header-arrow" aria-hidden="true" />
                </div>
            </div>
            <div className="conversation-settings-section">
                <div className="conversation-settings-title">Cài đặt cuộc trò chuyện</div>
                <button type="button" className="conversation-setting-btn">
                    <span className="setting-btn-icon">
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                    </span>
                    <span>Xóa lịch sử trò chuyện</span>
                </button>
                <button type="button" className="conversation-setting-btn danger">
                    <span className="setting-btn-icon">
                        <i className="fa-solid fa-ban" aria-hidden="true" />
                    </span>
                    <span>Chặn Nguyễn Minh</span>
                </button>
            </div>
        </aside>
    )
}
