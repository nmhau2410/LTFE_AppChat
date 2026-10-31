import { useState } from 'react'
import './ChatSidebar.css'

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
        avatarBg: '#dbe4ff',
        avatarColor: '#1d4ed8',
        status: 'online',
        lastMessage: 'Hôm nay bạn có đi học không bạn...',
        time: '10:42',
        isGroup: false,
    },
    {
        id: '2',
        name: 'Lan Anh',
        initial: 'LA',
        avatarBg: '#dbeafe',
        avatarColor: '#2563eb',
        status: 'offline',
        lastMessage: 'Ok lát gặp nhé',
        time: '09:15',
        isGroup: false,
    },
    {
        id: '3',
        name: 'Project Team',
        initial: 'PT',
        avatarBg: '#dbeafe',
        avatarColor: '#2563eb',
        status: 'online',
        lastMessage: 'Nguyễn Minh: Tài liệu thiết kế dự án ...',
        time: 'Hôm qua',
        isGroup: true,
    },
    {
        id: '4',
        name: 'Hoàng Long',
        initial: 'HL',
        avatarBg: '#d1fae5',
        avatarColor: '#059669',
        status: 'online',
        lastMessage: '“Chiều nay họp bàn về tiến độ dự án ...',
        time: 'Th 4',
        isGroup: false,
    },
    {
        id: '5',
        name: 'CLB Lập Trình NLU',
        initial: 'CLB',
        avatarBg: '#e0e7ff',
        avatarColor: '#3730a3',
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
    const [currentFilter, setCurrentFilter] = useState<'all' | 'unread' | 'groups'>('all')
    const filteredConversations = mockConversations.filter((item) => {
        if (currentFilter === 'groups') return item.isGroup
        if (currentFilter === 'unread') return item.id === '1' || item.id === '3'
        return true
    })
    return (
        <aside className="chat-sidebar" aria-label="Danh sách đoạn chat">
            <div className="chat-sidebar-header">
                <div className="chat-sidebar-logo">
                    <span className="logo-yume">Yume</span>
                    <span className="logo-chat">Chat</span>
                </div>
                <div className="chat-search-row">
                    <div className="chat-search-input-box">
                        <i className="fa-solid fa-magnifying-glass chat-search-icon" aria-hidden="true" />
                        <input type="text" placeholder="Tìm kiếm tin nhắn, bạn bè..." className="chat-search-input"/>
                    </div>
                    <button type="button" className="chat-header-action-btn">
                        <i className="fa-solid fa-user-plus" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-header-action-btn">
                        <i className="fa-solid fa-user-group" aria-hidden="true" />
                        <span className="group-plus-badge">+</span>
                    </button>
                </div>
            </div>
            <div className="chat-filters-row">
                <button type="button" onClick={() => setCurrentFilter('all')} className={`chat-filter-pill ${currentFilter === 'all' ? 'active' : ''}`}>Tất cả</button>
                <button type="button" onClick={() => setCurrentFilter('unread')} className={`chat-filter-pill ${currentFilter === 'unread' ? 'active' : ''}`}>Chưa đọc</button>
                <button type="button" onClick={() => setCurrentFilter('groups')} className={`chat-filter-pill ${currentFilter === 'groups' ? 'active' : ''}`}>Nhóm</button>
            </div>
            <div className="chat-conversation-list">
                {filteredConversations.map((item) => {
                    const isActive = selectedId === item.id
                    return (
                        <button key={item.id} type="button" onClick={() => {
                                setInternalSelectedId(item.id)
                                onSelectConversation?.(item)
                            }} className={`conversation-item ${isActive ? 'active' : ''}`}>
                            <div className="conversation-avatar-container">
                                <div className="conversation-avatar" style={{ backgroundColor: item.avatarBg, color: item.avatarColor }}>
                                    {item.initial}
                                </div>
                                {item.status && (
                                    <span
                                        className={`avatar-status-dot ${
                                            item.status === 'online' ? 'status-online' : 'status-offline'
                                        }`}
                                    />
                                )}
                            </div>
                            <div className="conversation-info">
                                <div className="conversation-header">
                                    <span className="conversation-name">{item.name}</span>
                                    <span className="conversation-time">{item.time}</span>
                                </div>
                                <span className="conversation-snippet">{item.lastMessage}</span>
                            </div>
                        </button>
                    )
                })}
            </div>
        </aside>
    )
}
