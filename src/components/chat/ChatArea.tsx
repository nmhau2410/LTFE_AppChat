import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { useAppSelector } from '@/store/hooks'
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
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const activeName = currentChatTarget?.name ?? conversationName
    const isGroupChat = currentChatTarget ? currentChatTarget.type === 1 : isGroup
    const [messages, setMessages] = useState<Message[]>(isGroupChat ? groupInitialMessages : directInitialMessages)
    useEffect(() => {
        setMessages(isGroupChat ? groupInitialMessages : directInitialMessages)
    }, [isGroupChat, activeName])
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
        <section className="flex-1 flex flex-col h-screen bg-white min-w-0 relative select-none" aria-label="Khu vực trò chuyện">
            <header className="[height:4.25rem] [padding:0_1.25rem] flex items-center justify-between [border-bottom:1px_solid_var(--palette-e2e8f0)] bg-white shrink-0 [z-index:10]">
                <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                    <span className="[font-size:1.0625rem] font-bold text-slate-900 [letter-spacing:-0.015em] whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">{activeName}</span>
                </div>
                <div className="flex items-center [gap:0.2rem] shrink-0">
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.toggle-sidebar-btn]:text-blue-600 [&.toggle-sidebar-btn]:bg-blue-100 [&.toggle-sidebar-btn]:[width:2.125rem] [&.toggle-sidebar-btn]:[height:2.125rem] [&.toggle-sidebar-btn]:[margin-left:0.15rem] [&.toggle-sidebar-btn]:hover:bg-blue-200 [&.toggle-sidebar-btn.inactive]:bg-transparent [&.toggle-sidebar-btn.inactive]:text-slate-500 [&.toggle-sidebar-btn.inactive]:hover:bg-slate-100 [&.toggle-sidebar-btn.inactive]:hover:text-slate-900" title="Gọi thoại" aria-label="Gọi thoại">
                        <i className="fa-solid fa-phone" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.toggle-sidebar-btn]:text-blue-600 [&.toggle-sidebar-btn]:bg-blue-100 [&.toggle-sidebar-btn]:[width:2.125rem] [&.toggle-sidebar-btn]:[height:2.125rem] [&.toggle-sidebar-btn]:[margin-left:0.15rem] [&.toggle-sidebar-btn]:hover:bg-blue-200 [&.toggle-sidebar-btn.inactive]:bg-transparent [&.toggle-sidebar-btn.inactive]:text-slate-500 [&.toggle-sidebar-btn.inactive]:hover:bg-slate-100 [&.toggle-sidebar-btn.inactive]:hover:text-slate-900" title="Gọi video" aria-label="Gọi video">
                        <i className="fa-solid fa-video" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.toggle-sidebar-btn]:text-blue-600 [&.toggle-sidebar-btn]:bg-blue-100 [&.toggle-sidebar-btn]:[width:2.125rem] [&.toggle-sidebar-btn]:[height:2.125rem] [&.toggle-sidebar-btn]:[margin-left:0.15rem] [&.toggle-sidebar-btn]:hover:bg-blue-200 [&.toggle-sidebar-btn.inactive]:bg-transparent [&.toggle-sidebar-btn.inactive]:text-slate-500 [&.toggle-sidebar-btn.inactive]:hover:bg-slate-100 [&.toggle-sidebar-btn.inactive]:hover:text-slate-900" title="Tìm kiếm" aria-label="Tìm kiếm">
                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.toggle-sidebar-btn]:text-blue-600 [&.toggle-sidebar-btn]:bg-blue-100 [&.toggle-sidebar-btn]:[width:2.125rem] [&.toggle-sidebar-btn]:[height:2.125rem] [&.toggle-sidebar-btn]:[margin-left:0.15rem] [&.toggle-sidebar-btn]:hover:bg-blue-200 [&.toggle-sidebar-btn.inactive]:bg-transparent [&.toggle-sidebar-btn.inactive]:text-slate-500 [&.toggle-sidebar-btn.inactive]:hover:bg-slate-100 [&.toggle-sidebar-btn.inactive]:hover:text-slate-900" title="Thông tin" aria-label="Thông tin">
                        <i className="fa-solid fa-circle-info" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={onToggleSidebar} className={`w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.toggle-sidebar-btn]:text-blue-600 [&.toggle-sidebar-btn]:bg-blue-100 [&.toggle-sidebar-btn]:[width:2.125rem] [&.toggle-sidebar-btn]:[height:2.125rem] [&.toggle-sidebar-btn]:[margin-left:0.15rem] [&.toggle-sidebar-btn]:hover:bg-blue-200 [&.toggle-sidebar-btn.inactive]:bg-transparent [&.toggle-sidebar-btn.inactive]:text-slate-500 [&.toggle-sidebar-btn.inactive]:hover:bg-slate-100 [&.toggle-sidebar-btn.inactive]:hover:text-slate-900 toggle-sidebar-btn ${isSidebarOpen ? '' : 'inactive'}`} title={isSidebarOpen ? 'Đóng thông tin hội thoại' : 'Mở thông tin hội thoại'} aria-label="Thu gọn/mở rộng thanh thông tin">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect width="18" height="18" x="3" y="3" rx="2" />
                            <path d="M15 3v18" />
                        </svg>
                    </button>
                </div>
            </header>
            {isGroupChat && (
                <div className="flex items-center justify-between [padding:0.5rem_1.25rem] bg-white [border-bottom:1px_solid_var(--palette-f1f5f9)] [font-size:0.8125rem] shrink-0 [z-index:5]">
                    <div className="flex items-center gap-2 text-slate-700 min-w-0 overflow-hidden">
                        <span className="text-sm text-blue-600 shrink-0">
                            <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                        </span>
                        <span className="whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                            <strong>Tin ghim:</strong> Hạn chót demo đồ án giữa kỳ: Thứ 6 (20:00). Nhớ...
                        </span>
                    </div>
                    <button type="button" className="text-blue-600 [font-size:0.8125rem] font-medium bg-transparent border-0 cursor-pointer whitespace-nowrap shrink-0 ml-3 hover:[text-decoration:underline]">Mở danh sách (3)</button>
                </div>
            )}
            <div className="flex-1 overflow-y-auto [padding:1.25rem_1.75rem] bg-slate-50 flex flex-col gap-5 select-text">
                {!isGroupChat && (
                    <div className="flex justify-center mb-3">
                        <div className="[padding:0.3rem_0.875rem] bg-white [border:1px_solid_var(--palette-f1f5f9)] rounded-full text-slate-500 text-xs font-medium [box-shadow:0_1px_2px_rgba(0,_0,_0,_0.04)]">Hôm nay, 10:40</div>
                    </div>
                )}
                {messages.map((msg) => (
                    <div key={msg.id} className={`chat-message-row flex items-start gap-3 [max-width:70%] [&.sent]:[align-self:flex-end] [&.sent]:[flex-direction:row-reverse] [&.received]:[align-self:flex-start] ${msg.sender === 'user' ? 'sent' : 'received'}`}>
                        {msg.sender !== 'user' && msg.avatar && (
                            <img src={msg.avatar} alt={msg.senderName} className="w-9 h-9 rounded-full [object-fit:cover] shrink-0"/>)}
                        <div className="flex flex-col">
                            {msg.sender !== 'user' && msg.senderName && (
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-bold text-slate-900">{msg.senderName}</span>
                                    <span className="[font-size:0.6875rem] text-slate-400">{msg.time}</span>
                                </div>
                            )}
                            <div className="[padding:0.625rem_1.125rem] text-sm [line-height:1.45] [word-break:break-word] [.chat-message-row.received_&]:bg-white [.chat-message-row.received_&]:text-slate-800 [.chat-message-row.received_&]:[border-radius:1.25rem] [.chat-message-row.received_&]:[border-bottom-left-radius:0.375rem] [.chat-message-row.received_&]:[box-shadow:0_1px_3px_rgba(0,_0,_0,_0.05)] [.message-group.received_&]:bg-white [.message-group.received_&]:text-slate-800 [.message-group.received_&]:[border-radius:1.25rem] [.message-group.received_&]:[border-bottom-left-radius:0.375rem] [.message-group.received_&]:[box-shadow:0_1px_3px_rgba(0,_0,_0,_0.05)] [.chat-message-row.sent_&]:bg-blue-700 [.chat-message-row.sent_&]:text-white [.chat-message-row.sent_&]:[border-radius:1.25rem] [.chat-message-row.sent_&]:[border-bottom-right-radius:0.375rem] [.chat-message-row.sent_&]:[box-shadow:0_2px_4px_rgba(29,_78,_216,_0.25)] [.message-group.sent_&]:bg-blue-700 [.message-group.sent_&]:text-white [.message-group.sent_&]:[border-radius:1.25rem] [.message-group.sent_&]:[border-bottom-right-radius:0.375rem] [.message-group.sent_&]:[box-shadow:0_2px_4px_rgba(29,_78,_216,_0.25)]">{msg.text}</div>
                            {msg.sender === 'user' && (<span className="[font-size:0.6875rem] text-slate-400 mt-1 [padding:0_0.25rem]">{msg.time}</span>)}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <footer className="bg-white [border-top:1px_solid_var(--palette-e2e8f0)] flex flex-col select-none">
                <div className="flex items-center gap-2 [padding:0.45rem_1.25rem] [border-bottom:1px_solid_var(--palette-f1f5f9)]" role="toolbar" aria-label="Công cụ soạn thảo">
                    <button type="button" onClick={() => toggleFormat('h')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] font-extrabold ${activeFormats['h'] ? 'active' : ''}`} title="Tiêu đề (Heading)">H</button>
                    <button type="button" onClick={() => toggleFormat('b')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [font-weight:900] ${activeFormats['b'] ? 'active' : ''}`} title="In đậm (Bold)">B</button>
                    <button type="button" onClick={() => toggleFormat('i')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [font-style:italic] [font-family:Georgia,_'Times_New_Roman',_serif] font-semibold ${activeFormats['i'] ? 'active' : ''}`} title="In nghiêng (Italic)">I</button>
                    <button type="button" onClick={() => toggleFormat('u')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [text-decoration:underline] [text-underline-offset:2px] font-bold ${activeFormats['u'] ? 'active' : ''}`} title="Gạch chân (Underline)">U</button>
                    <button type="button" onClick={() => toggleFormat('align')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['align'] ? 'active' : ''}`} title="Căn lề">
                        <i className="fa-solid fa-align-left" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => toggleFormat('link')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['link'] ? 'active' : ''}`} title="Chèn liên kết">
                        <i className="fa-solid fa-link" aria-hidden="true" />
                    </button>
                    <div className="[width:1px] [height:1.125rem] bg-slate-300 [margin:0_0.375rem]" />
                    <button type="button" onClick={() => toggleFormat('ul')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['ul'] ? 'active' : ''}`} title="Danh sách dấu đầu dòng">
                        <i className="fa-solid fa-list-ul" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => toggleFormat('ol')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['ol'] ? 'active' : ''}`} title="Danh sách số">
                        <i className="fa-solid fa-list-ol" aria-hidden="true" />
                    </button>
                </div>
                <div className="flex items-center gap-1.5 [padding:0.5rem_1rem_0.625rem_1rem]">
                    <div className="flex-1 relative flex items-center min-w-0">
                        <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleKeyDown} placeholder="Nhập tin nhắn..." className="w-full min-w-0 h-10 bg-slate-100 [border:1px_solid_transparent] rounded-full [padding:0_1rem] [font-size:0.84375rem] text-slate-800 outline-none [transition:all_0.15s_ease] focus:bg-white focus:border-blue-300 focus:[box-shadow:0_0_0_3px_rgba(37,_99,_235,_0.1)] placeholder:text-slate-400" aria-label="Nội dung tin nhắn"/>
                    </div>
                    <button type="button" className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900" title="Gửi hình ảnh" aria-label="Gửi hình ảnh">
                        <i className="fa-regular fa-image" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900" title="Nhãn dán" aria-label="Nhãn dán">
                        <i className="fa-regular fa-note-sticky" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900" title="Biểu cảm" aria-label="Biểu cảm">
                        <i className="fa-regular fa-face-smile" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={handleSendMessage} className="w-9 h-9 rounded-full border-0 [background-color:var(--palette-0d6efd)] text-white flex items-center justify-center text-sm cursor-pointer [box-shadow:0_2px_6px_rgba(13,_110,_253,_0.35)] [transition:all_0.15s_ease] ml-0.5 shrink-0 hover:[background-color:var(--palette-0b5ed7)] hover:[transform:scale(1.04)] active:[transform:scale(0.96)] [&_i]:[transform:translate(-1px,_1px)]" title="Gửi tin nhắn" aria-label="Gửi tin nhắn">
                        <i className="fa-solid fa-paper-plane" aria-hidden="true" />
                    </button>
                </div>
            </footer>
        </section>
    )
}