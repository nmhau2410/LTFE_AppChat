import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import './ChatArea.css'

interface Message {
    id: string
    sender: 'user' | 'partner'
    senderName?: string
    avatar?: string
    text: string
    time: string
}
interface ChatAreaProps {
    isSidebarOpen?: boolean
    onToggleSidebar?: () => void
    conversationName?: string
    isGroup?: boolean
}
const groupInitialMessages: Message[] = [
    {
        id: '1',
        sender: 'partner',
        senderName: 'Trần Mai Anh',
        avatar: '',
        text: 'Chào mọi người trong nhóm! Chúng ta bắt đầu rà soát sản phẩm nhé. Các tính năng chính theo đặc tả đề bài đã chuẩn bị đủ chưa nhỉ?',
        time: '17:29',
    },
    {
        id: '2',
        sender: 'partner',
        senderName: 'Nguyễn Văn Nam',
        avatar: '',
        text: 'Phần tài liệu hướng dẫn và báo cáo mình đã hoàn thiện xong rồi. Mọi người xem qua file Word đính kèm bên dưới và góp ý thêm nha.',
        time: '18:59',
    },]
const directInitialMessages: Message[] = [
    {
        id: '1',
        sender: 'partner',
        senderName: 'Nguyễn Minh',
        text: 'Hôm nay bạn có đi học không?',
        time: '10:42',
    },
    {
        id: '2',
        sender: 'user',
        text: 'Có nhé, mình đang tới cổng trường rồi!',
        time: '10:43',
    },]
export default function ChatArea({
    isSidebarOpen = true,
    onToggleSidebar,
    conversationName = 'Project Team',
    isGroup = true,
}: ChatAreaProps) {
    const [messages, setMessages] = useState<Message[]>(isGroup ? groupInitialMessages : directInitialMessages)
    useEffect(() => {
        setMessages(isGroup ? groupInitialMessages : directInitialMessages)
    }, [isGroup, conversationName])
    const [inputValue, setInputValue] = useState('')
    const [activeFormats, setActiveFormats] = useState<{ [key: string]: boolean }>({})
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
    useEffect(() => {
        scrollToBottom()
    }, [messages])
    const handleSendMessage = () => {
        const trimmed = inputValue.trim()
        if (!trimmed) return
        const now = new Date()
        const hours = String(now.getHours()).padStart(2, '0')
        const minutes = String(now.getMinutes()).padStart(2, '0')
        const newMessage: Message = {
            id: Date.now().toString(),
            sender: 'user',
            text: trimmed,
            time: `${hours}:${minutes}`,
        }
        setMessages((prev) => [...prev, newMessage])
        setInputValue('')
    }
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendMessage()
        }
    }
    const toggleFormat = (key: string) => {
        setActiveFormats((prev) => ({ ...prev, [key]: !prev[key] }))
    }
    return (
        <section className="chat-area-container" aria-label="Khu vực trò chuyện">
            <header className="chat-area-header">
                <div className="chat-header-user">
                    <span className="chat-header-name">{conversationName}</span>
                </div>
                <div className="chat-header-actions">
                    <button type="button" className="chat-header-btn" title="Gọi thoại" aria-label="Gọi thoại">
                        <i className="fa-solid fa-phone" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-header-btn" title="Gọi video" aria-label="Gọi video">
                        <i className="fa-solid fa-video" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-header-btn" title="Tìm kiếm" aria-label="Tìm kiếm">
                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-header-btn" title="Thông tin" aria-label="Thông tin">
                        <i className="fa-solid fa-circle-info" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={onToggleSidebar} className={`chat-header-btn toggle-sidebar-btn ${isSidebarOpen ? '' : 'inactive'}`} title={isSidebarOpen ? 'Đóng thông tin hội thoại' : 'Mở thông tin hội thoại'} aria-label="Thu gọn/mở rộng thanh thông tin">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect width="18" height="18" x="3" y="3" rx="2" />
                            <path d="M15 3v18" />
                        </svg>
                    </button>
                </div>
            </header>
            {isGroup && (
                <div className="chat-pinned-banner">
                    <div className="chat-pinned-left">
                        <span className="chat-pinned-icon">
                            <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                        </span>
                        <span className="chat-pinned-text">
                            <strong>Tin ghim:</strong> Hạn chót demo đồ án giữa kỳ: Thứ 6 (20:00). Nhớ...
                        </span>
                    </div>
                    <button type="button" className="chat-pinned-action">Mở danh sách (3)</button>
                </div>
            )}
            <div className="chat-messages-area">
                {!isGroup && (
                    <div className="chat-date-badge-wrapper">
                        <div className="chat-date-badge">Hôm nay, 10:40</div>
                    </div>
                )}
                {messages.map((msg) => (
                    <div key={msg.id} className={`chat-message-row ${msg.sender === 'user' ? 'sent' : 'received'}`}>
                        {msg.sender !== 'user' && msg.avatar && (
                            <img src={msg.avatar} alt={msg.senderName} className="chat-message-avatar"/>)}
                        <div className="chat-message-content-col">
                            {msg.sender !== 'user' && msg.senderName && (
                                <div className="chat-message-sender-row">
                                    <span className="chat-message-sender-name">{msg.senderName}</span>
                                    <span className="chat-message-sender-time">{msg.time}</span>
                                </div>
                            )}
                            <div className="message-bubble">{msg.text}</div>
                            {msg.sender === 'user' && (<span className="message-time">{msg.time}</span>)}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <footer className="chat-bottom-container">
                <div className="chat-formatting-toolbar" role="toolbar" aria-label="Công cụ soạn thảo">
                    <button type="button" onClick={() => toggleFormat('h')} className={`toolbar-btn toolbar-btn-h ${activeFormats['h'] ? 'active' : ''}`} title="Tiêu đề (Heading)">H</button>
                    <button type="button" onClick={() => toggleFormat('b')} className={`toolbar-btn toolbar-btn-b ${activeFormats['b'] ? 'active' : ''}`} title="In đậm (Bold)">B</button>
                    <button type="button" onClick={() => toggleFormat('i')} className={`toolbar-btn toolbar-btn-i ${activeFormats['i'] ? 'active' : ''}`} title="In nghiêng (Italic)">I</button>
                    <button type="button" onClick={() => toggleFormat('u')} className={`toolbar-btn toolbar-btn-u ${activeFormats['u'] ? 'active' : ''}`} title="Gạch chân (Underline)">U</button>
                    <button type="button" onClick={() => toggleFormat('align')} className={`toolbar-btn ${activeFormats['align'] ? 'active' : ''}`} title="Căn lề">
                        <i className="fa-solid fa-align-left" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => toggleFormat('link')} className={`toolbar-btn ${activeFormats['link'] ? 'active' : ''}`} title="Chèn liên kết">
                        <i className="fa-solid fa-link" aria-hidden="true" />
                    </button>
                    <div className="toolbar-divider" />
                    <button type="button" onClick={() => toggleFormat('ul')} className={`toolbar-btn ${activeFormats['ul'] ? 'active' : ''}`} title="Danh sách dấu đầu dòng">
                        <i className="fa-solid fa-list-ul" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => toggleFormat('ol')} className={`toolbar-btn ${activeFormats['ol'] ? 'active' : ''}`} title="Danh sách số">
                        <i className="fa-solid fa-list-ol" aria-hidden="true" />
                    </button>
                </div>
                <div className="chat-input-bar">
                    <div className="chat-input-field-wrapper">
                        <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleKeyDown} placeholder="Nhập tin nhắn..." className="chat-input-field" aria-label="Nội dung tin nhắn"/>
                    </div>
                    <button type="button" className="chat-input-action-btn" title="Gửi hình ảnh" aria-label="Gửi hình ảnh">
                        <i className="fa-regular fa-image" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-input-action-btn" title="Nhãn dán" aria-label="Nhãn dán">
                        <i className="fa-regular fa-note-sticky" aria-hidden="true" />
                    </button>
                    <button type="button" className="chat-input-action-btn" title="Biểu cảm" aria-label="Biểu cảm">
                        <i className="fa-regular fa-face-smile" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={handleSendMessage} className="chat-send-btn" title="Gửi tin nhắn" aria-label="Gửi tin nhắn">
                        <i className="fa-solid fa-paper-plane" aria-hidden="true" />
                    </button>
                </div>
            </footer>
        </section>
    )
}