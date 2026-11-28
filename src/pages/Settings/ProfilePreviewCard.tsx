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
        <aside className="w-full shrink-0 min-[1024px]:w-80" aria-label="Xem trước hồ sơ">
            <span className="block text-xs font-bold [letter-spacing:0.05em] text-slate-400 uppercase mb-3">
                Xem trước hồ sơ
            </span>
            <div className="[border-radius:1rem] [border:1px_solid_var(--border,_var(--palette-e2e8f0))] [background-color:var(--card,_var(--palette-ffffff))] [box-shadow:0_1px_3px_0_rgba(0,_0,_0,_0.05)] overflow-hidden flex flex-col [transition:background-color_0.2s,_border-color_0.2s] dark:bg-slate-900 dark:border-slate-800">
                <div className="h-28 w-full bg-slate-100 overflow-hidden relative">
                    <img src={coverUrl} alt="Ảnh bìa hồ sơ" className="w-full h-full [object-fit:cover]" />
                </div>

                <div className="-mt-9 ml-5 relative inline-block [align-self:flex-start] [z-index:10]">
                    <img src={avatarUrl} alt={displayName} className="[width:4.25rem] [height:4.25rem] rounded-full [border:4px_solid_var(--card,_var(--palette-ffffff))] [box-shadow:0_2px_4px_0_rgba(0,_0,_0,_0.08)] [object-fit:cover] bg-slate-200 dark:border-slate-900" />
                    <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 [border:2px_solid_var(--card,_var(--palette-ffffff))] dark:border-slate-900" aria-label="Trực tuyến" />
                </div>

                <div className="[padding:0.75rem_1.25rem_1.25rem_1.25rem] flex flex-col">
                    <h3 className="text-base font-bold [color:var(--foreground,_var(--palette-0f172a))] [margin:0_0_0.75rem_0] dark:text-slate-50">
                        {displayName || 'Chưa đặt tên'}
                    </h3>

                    <div className="bg-slate-50 [border:1px_solid_var(--palette-f1f5f9)] [border-radius:0.625rem] [padding:0.5rem_0.75rem] flex items-center justify-between text-xs text-slate-600 font-medium mb-3.5 dark:[background-color:rgba(30,_41,_59,_0.6)] dark:border-slate-800 dark:text-slate-300">
                        <span>{gender || 'Chưa rõ'}</span>
                        <span>{birthday || '23/08/2005'}</span>
                        <span>{phone || 'Chưa có SĐT'}</span>
                    </div>

                    <p className="text-xs text-slate-600 [line-height:1.5] [margin:0_0_1.25rem_0] [white-space:pre-wrap] [word-break:break-word] min-h-12 dark:text-slate-300">
                        {bio || 'Chưa có thông tin giới thiệu.'}
                    </p>

                    <button type="button" className="w-full bg-blue-600 text-white font-semibold text-sm p-2.5 [border-radius:0.625rem] border-0 cursor-pointer [box-shadow:0_1px_2px_0_rgba(0,_0,_0,_0.05)] [transition:background-color_0.15s] hover:bg-blue-700" >
                        Nhắn tin
                    </button>
                </div>
            </div>
        </aside>
    )
}
