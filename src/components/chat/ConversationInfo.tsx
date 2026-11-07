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
        <aside className="w-80 h-screen [background-color:var(--background,_var(--palette-ffffff))] [border-left:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none shrink-0 overflow-y-auto [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Thông tin hội thoại">
            <div className="flex items-center justify-between [padding:1rem_1rem_0.875rem_1rem] [border-bottom:1px_solid_var(--border,_var(--palette-f1f5f9))]">
                <div className="flex items-center gap-2 [font-size:0.9375rem] font-bold text-slate-900">
                    <i className="fa-solid fa-circle-info text-blue-600 text-base" aria-hidden="true" />
                    <span>Thông tin hội thoại</span>
                </div>
                <button type="button" onClick={onClose} className="bg-transparent border-0 text-slate-400 cursor-pointer text-base p-1 [border-radius:0.375rem] flex items-center justify-center [transition:color_0.15s] hover:text-slate-900" title="Đóng" aria-label="Đóng thông tin hội thoại">                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div className="flex flex-col items-center [padding:1.25rem_1rem_1rem_1rem]">
                <div className="relative mb-3">
                    <div className="[width:4.75rem] [height:4.75rem] rounded-full [background-color:var(--palette-dbe4ff)] text-blue-700 font-bold text-xl flex items-center justify-center">NM</div>
                    <span className="absolute [bottom:2px] [right:2px] w-3.5 h-3.5 rounded-full bg-green-600 [box-shadow:0_0_0_2px_var(--palette-ffffff)]" />
                </div>
                <div className="flex items-center gap-1.5 mb-5">
                    <span className="text-base font-bold text-slate-900">Nguyễn Minh</span>
                    <button type="button" className="bg-slate-300 text-white border-0 w-5 h-5 rounded-full flex items-center justify-center [font-size:0.625rem] cursor-pointer [transition:background-color_0.15s] hover:bg-slate-400">
                        <i className="fa-solid fa-pen" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex items-center justify-around w-full mb-3">
                    <button type="button" className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-sm [transition:all_0.15s] [.conversation-action-item:hover_&]:bg-slate-200 [.conversation-action-item:hover_&]:text-slate-900">
                            <i className="fa-regular fa-bell" aria-hidden="true" />
                        </div>
                        <span className="[font-size:0.6875rem] text-slate-500">Bật chuông</span>
                    </button>
                    <button type="button" className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-sm [transition:all_0.15s] [.conversation-action-item:hover_&]:bg-slate-200 [.conversation-action-item:hover_&]:text-slate-900">
                            <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                        </div>
                        <span className="[font-size:0.6875rem] text-slate-500">Ghim hội thoại</span>
                    </button>
                    <button type="button" className="conversation-action-item flex flex-col items-center gap-1.5 bg-transparent border-0 cursor-pointer">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-sm [transition:all_0.15s] [.conversation-action-item:hover_&]:bg-slate-200 [.conversation-action-item:hover_&]:text-slate-900">
                            <i className="fa-solid fa-user-plus" aria-hidden="true" />
                        </div>
                        <span className="[font-size:0.6875rem] text-slate-500">Tạo nhóm</span>
                    </button>
                </div>
            </div>
            <div className="flex items-center gap-2 [padding:0.75rem_1rem] text-xs text-slate-500 [border-top:1px_solid_var(--border,_var(--palette-f8fafc))]">
                <i className="fa-solid fa-user-group text-slate-500 [font-size:0.8125rem]" aria-hidden="true" />
                <span>2 nhóm chung: <span className="font-semibold text-slate-800">Project Team, CLB</span></span>
            </div>
            <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-3">
                <div className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-2 [font-size:0.8125rem] font-semibold text-slate-900">
                        <i className="fa-regular fa-images text-slate-500 text-sm" aria-hidden="true" />
                        <span>Ảnh &amp; Video (6)</span>
                    </div>
                    <i className="fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] [&.collapsed]:[transform:rotate(180deg)]" aria-hidden="true" />
                </div>
                <div className="grid [grid-template-columns:repeat(3,_1fr)] gap-1.5">
                    {mediaThumbnails.map((src, index) => (
                        <img key={index} src={src} alt="" className="w-full [aspect-ratio:1_/_1] [border-radius:0.5rem] [object-fit:cover] bg-slate-100 [border-radius:0.4rem]"/>
                    ))}
                    <div className="w-full [aspect-ratio:1_/_1] [border-radius:0.5rem] bg-blue-50 text-blue-600 text-xs font-semibold flex items-center justify-center cursor-pointer [transition:background-color_0.15s] hover:bg-blue-100 [border-radius:0.4rem] font-bold">
                        <span>+12 ảnh</span>
                    </div>
                </div>
                <button type="button" className="text-center text-xs text-blue-600 font-medium cursor-pointer bg-transparent border-0 mt-1 [transition:color_0.15s] hover:[text-decoration:underline] font-semibold mt-0.5">
                    Xem tất cả &gt;
                </button>
            </div>
            <div className="[padding:0.875rem_1rem] [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))]">
                <div className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-2 [font-size:0.8125rem] font-semibold text-slate-900">
                        <i className="fa-regular fa-folder text-slate-500 text-sm" aria-hidden="true" />
                        <span>Tài liệu đã chia sẻ (2)</span>
                    </div>
                    <i className="fa-solid fa-chevron-right text-slate-400 text-xs [transition:transform_0.2s_ease] [&.collapsed]:[transform:rotate(180deg)]" aria-hidden="true" />
                </div>
            </div>
            <div className="p-4 [border-top:1px_solid_var(--border,_var(--palette-f1f5f9))] flex flex-col gap-2.5">
                <div className="[font-size:0.8125rem] font-semibold text-slate-900 mb-1">Cài đặt cuộc trò chuyện</div>
                <button type="button" className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 [&.danger]:text-red-600 [&.danger]:hover:text-red-700">
                    <span className="text-sm w-5 flex justify-center">
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                    </span>
                    <span>Xóa lịch sử trò chuyện</span>
                </button>
                <button type="button" className="flex items-center gap-2.5 bg-transparent border-0 [font-size:0.8125rem] text-slate-700 [padding:0.375rem_0] cursor-pointer [transition:color_0.15s] text-left hover:text-slate-900 [&.danger]:text-red-600 [&.danger]:hover:text-red-700 danger">
                    <span className="text-sm w-5 flex justify-center">
                        <i className="fa-solid fa-ban" aria-hidden="true" />
                    </span>
                    <span>Chặn Nguyễn Minh</span>
                </button>
            </div>
        </aside>
    )
}
