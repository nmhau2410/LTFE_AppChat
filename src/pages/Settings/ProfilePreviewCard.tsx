export interface ProfilePreviewProps {
    avatarUrl: string
    coverUrl: string
    displayName: string
    bio: string
    gender: string
    birthday: string
    phone: string
}

export default function ProfilePreviewCard({ avatarUrl, coverUrl, displayName, bio, gender, birthday, phone,}: ProfilePreviewProps) {
    return (
        <aside className="profile-preview-aside" aria-label="Xem trước hồ sơ">
            <span className="profile-preview-heading">
                Xem trước hồ sơ
            </span>
            <div className="profile-preview-card">
                <div className="profile-preview-cover-box">
                    <img src={coverUrl} alt="Ảnh bìa hồ sơ" className="profile-preview-cover-img" />
                </div>

                <div className="profile-preview-avatar-box">
                    <img src={avatarUrl} alt={displayName} className="profile-preview-avatar-img" />
                    <span className="profile-preview-avatar-status" aria-label="Trực tuyến" />
                </div>

                <div className="profile-preview-body">
                    <h3 className="profile-preview-name">
                        {displayName || 'Chưa đặt tên'}
                    </h3>

                    <div className="profile-preview-meta-bar">
                        <span>{gender || 'Chưa rõ'}</span>
                        <span>{birthday || '23/08/2005'}</span>
                        <span>{phone || 'Chưa có SĐT'}</span>
                    </div>

                    <p className="profile-preview-bio">
                        {bio || 'Chưa có thông tin giới thiệu.'}
                    </p>

                    <button type="button" className="profile-preview-btn-msg" >
                        Nhắn tin
                    </button>
                </div>
            </div>
        </aside>
    )
}
