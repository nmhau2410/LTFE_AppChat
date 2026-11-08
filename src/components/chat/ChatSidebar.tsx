import { useState } from 'react'
import CreateRoomModal from './CreateRoomModal'
export interface Conversation {
    id: string
    name: string
    initial: string
    avatarBg: string
    avatarColor: string
    status?: 'online' | 'offline'
    lastMessage: string
    time: string
    isGroup?: boolean
}
export const mockConversations: Conversation[] = [
    {
        id: '1',
        name: 'Nguyễn Minh',
        initial: 'NM',
        avatarBg: 'dbe4ff',
        avatarColor: '1d4ed8',
        status: 'online',
        lastMessage: 'Hôm nay bạn có đi học không bạn...',
        time: '10:42',
        isGroup: false,
    },
    {
        id: '2',
        name: 'Lan Anh',
        initial: 'LA',
        avatarBg: 'dbeafe',
        avatarColor: '2563eb',
        status: 'offline',
        lastMessage: 'Ok lát gặp nhé',
        time: '09:15',
        isGroup: false,
    },
    {
        id: '3',
        name: 'Project Team',
        initial: 'PT',
        avatarBg: 'dbeafe',
        avatarColor: '2563eb',
        status: 'online',
        lastMessage: 'Nguyễn Minh: Tài liệu thiết kế dự án ...',
        time: 'Hôm qua',
        isGroup: true,
    },
    {
        id: '4',
        name: 'Hoàng Long',
        initial: 'HL',
        avatarBg: 'd1fae5',
        avatarColor: '059669',
        status: 'online',
        lastMessage: '“Chiều nay họp bàn về tiến độ dự án ...',
        time: 'Th 4',
        isGroup: false,
    },
    {
        id: '5',
        name: 'CLB Lập Trình NLU',
        initial: 'CLB',
        avatarBg: 'e0e7ff',
        avatarColor: '3730a3',
        lastMessage: 'Thông báo lịch workshop thứ 7 tuần n...',
        time: 'Th 2',
        isGroup: true,
    },]
interface ChatSidebarProps {
    selectedId?: string
    onSelectConversation?: (conv: Conversation) => void
}
export default function ChatSidebar({
    selectedId: controlledSelectedId,
    onSelectConversation,
}: ChatSidebarProps) {
    const [internalSelectedId, setInternalSelectedId] = useState<string>('3')
    const selectedId = controlledSelectedId ?? internalSelectedId
    const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
    const [currentFilter, setCurrentFilter] = useState<'all' | 'unread' | 'groups'>('all')
    const filteredConversations = mockConversations.filter((item) => {
        if (currentFilter === 'groups') return item.isGroup
        if (currentFilter === 'unread') return item.id === '1' || item.id === '3'
        return true
    })
    return (
        <aside className="w-80 h-screen [background-color:var(--background,_var(--palette-ffffff))] [border-right:1px_solid_var(--border,_var(--palette-e2e8f0))] flex flex-col select-none shrink-0 [transition:background-color_0.2s,_border-color_0.2s]" aria-label="Danh sách đoạn chat">
            <div className="[padding:1rem_1rem_0.75rem_1rem] flex flex-col gap-3.5">
                <div className="text-2xl font-bold [letter-spacing:-0.025em] [line-height:1.25]">
                    <span className="text-slate-900">Yume</span>
                    <span className="text-blue-600">Chat</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center bg-slate-100 rounded-full [padding:0.45rem_0.875rem] gap-2">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 [font-size:0.85rem]" aria-hidden="true" />
                        <input type="text" placeholder="Tìm kiếm tin nhắn, bạn bè..." className="w-full bg-transparent border-0 outline-none [font-size:0.8125rem] text-slate-800 placeholder:text-slate-400"/>
                    </div>
                    <button type="button" className="w-8 h-8 [border-radius:0.5rem] bg-transparent border-0 text-slate-500 flex items-center justify-center cursor-pointer [transition:color_0.15s,_background-color_0.15s] [font-size:0.95rem] relative hover:text-slate-900 hover:bg-slate-100">
                        <i className="fa-solid fa-user-plus" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => setIsCreateRoomOpen(true)}
                            className="w-8 h-8 [border-radius:0.5rem] bg-transparent border-0 text-slate-500 flex items-center justify-center cursor-pointer [transition:color_0.15s,_background-color_0.15s] [font-size:0.95rem] relative hover:text-slate-900 hover:bg-slate-100"
                            title="Tạo phòng chat mới" aria-label="Tạo phòng chat mới">
                        <i className="fa-solid fa-user-group" aria-hidden="true" />
                        <span className="absolute [top:-2px] [right:-2px] [font-size:0.625rem] [font-weight:900]">+</span>
                    </button>
                </div>
            </div>
            <div className="flex items-center gap-2 [padding:0_1rem_0.75rem_1rem]">
                <button type="button" onClick={() => setCurrentFilter('all')} className={`[padding:0.35rem_0.875rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 text-slate-600 [transition:all_0.15s] hover:bg-slate-200 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'all' ? 'active' : ''}`}>Tất cả</button>
                <button type="button" onClick={() => setCurrentFilter('unread')} className={`[padding:0.35rem_0.875rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 text-slate-600 [transition:all_0.15s] hover:bg-slate-200 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'unread' ? 'active' : ''}`}>Chưa đọc</button>
                <button type="button" onClick={() => setCurrentFilter('groups')} className={`[padding:0.35rem_0.875rem] rounded-full text-xs font-medium border-0 cursor-pointer bg-slate-100 text-slate-600 [transition:all_0.15s] hover:bg-slate-200 [&.active]:[background-color:var(--palette-0d47a1)] [&.active]:text-white ${currentFilter === 'groups' ? 'active' : ''}`}>Nhóm</button>
            </div>
            <div className="flex-1 overflow-y-auto [padding:0_0.5rem_1rem_0.5rem] flex flex-col gap-1">
                {filteredConversations.map((item) => {
                    const isActive = selectedId === item.id
                    return (
                        <button key={item.id} type="button" onClick={() => {
                                setInternalSelectedId(item.id)
                                onSelectConversation?.(item)
                            }} className={`flex items-center gap-3 [padding:0.65rem_0.75rem] [border-radius:1rem] bg-transparent border-0 w-full text-left cursor-pointer [transition:background-color_0.15s] hover:bg-slate-50 [&.active]:[background-color:var(--palette-edf3fe)] ${isActive ? 'active' : ''}`}>
                            <div className="relative shrink-0">
                                <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold [font-size:0.8125rem]" style={{ backgroundColor: `var(--palette-${item.avatarBg})`, color: `var(--palette-${item.avatarColor})` }}>
                                    {item.initial}
                                </div>
                                {item.status && (
                                    <span
                                        className={`absolute [bottom:0] [right:0] w-3 h-3 rounded-full [box-shadow:0_0_0_2px_var(--palette-ffffff)] ${
                                            item.status === 'online' ? 'bg-green-600' : 'bg-slate-300'
                                        }`}
                                    />
                                )}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col [gap:0.15rem]">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold text-slate-900 whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">{item.name}</span>
                                    <span className="[font-size:0.6875rem] text-slate-400 whitespace-nowrap shrink-0">{item.time}</span>
                                </div>
                                <span className="text-xs text-slate-500 whitespace-nowrap overflow-hidden [text-overflow:ellipsis] [line-height:1.25]">{item.lastMessage}</span>
                            </div>
                        </button>
                    )
                })}
            </div>
            <CreateRoomModal isOpen={isCreateRoomOpen} onClose={() => setIsCreateRoomOpen(false)} />
        </aside>
    )
}
