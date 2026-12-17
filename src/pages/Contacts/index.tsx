import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import MainSidebar from '@/components/layout/MainSidebar'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { refreshConversationList } from '@/store/slices/chatSlice'
import useOpenConversation from '@/hooks/useOpenConversation'
import { checkUserExist } from '@/store/slices/userSlice'
import { getConversationPinKey, getDisplayName } from '@/store/slices/uiSlice'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import { isValidUsername } from '@/utils/validators'

interface MockContact {
    name: string
    displayName: string
    online: boolean
}
const AVATAR_PALETTES = [
    { bg: '#dbe4ff', color: '#1d4ed8' },
    { bg: '#dbeafe', color: '#2563eb' },
    { bg: '#d1fae5', color: '#059669' },
    { bg: '#e0e7ff', color: '#3730a3' },
    { bg: '#fef3c7', color: '#b45309' },
    { bg: '#fce7f3', color: '#be185d' },
]
function getAvatarPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}
type ContactTab = 'all' | 'online' | 'offline'
export default function Contacts() {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const chatStatus = useAppSelector((state) => state.chat.status)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const authStatus = useAppSelector((state) => state.user.authStatus)
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const [activeTab, setActiveTab] = useState<ContactTab>('all')
    const [filterQuery, setFilterQuery] = useState('')
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
    const [usernameQuery, setUsernameQuery] = useState('')
    const [isCheckingUser, setIsCheckingUser] = useState(false)
    useEffect(() => {
        if (authStatus === 'authenticated') {
            void dispatch(refreshConversationList())
        }
    }, [authStatus, dispatch])
    const directNames = useMemo(() => {
        const selfLower = currentUser?.trim().toLowerCase() ?? ''
        const unique = new Set<string>()
        for (const conv of conversations) {
            if (conv.type !== 0) continue
            const name = conv.name.trim()
            if (!name) continue
            if (selfLower && name.toLowerCase() === selfLower) continue
            if (secretChats.includes(getConversationPinKey(name, 0))) continue
            unique.add(name)
        }
        return Array.from(unique)
    }, [conversations, currentUser, secretChats])
    useOnlineStatusPolling(directNames)
    const contacts: MockContact[] = useMemo(() => directNames.map((name) => ({
                name,
                displayName: getDisplayName(nicknames, name),
                online: Boolean(userOnlineMap[name]),
            })),
        [directNames, userOnlineMap, nicknames],)
    const filteredContacts = useMemo(() => {
        const q = filterQuery.trim().toLowerCase()
        return contacts.filter((c) => {
            if (q && !c.name.toLowerCase().includes(q) && !c.displayName.toLowerCase().includes(q)) return false
            if (activeTab === 'online') return c.online
            if (activeTab === 'offline') return !c.online
            return true
        }).sort((a, b) => sortOrder === 'asc' ? a.displayName.localeCompare(b.displayName) : b.displayName.localeCompare(a.displayName),)
    }, [contacts, filterQuery, activeTab, sortOrder])
    const groupedContacts = useMemo(() => {
        const groups: Record<string, MockContact[]> = {}
        for (const contact of filteredContacts) {
            const letter = contact.displayName.charAt(0).toUpperCase() || '#'
            if (!groups[letter]) groups[letter] = []
            groups[letter].push(contact)
        }
        return Object.entries(groups).sort(([a], [b]) => sortOrder === 'asc' ? a.localeCompare(b) : b.localeCompare(a),)
    }, [filteredContacts, sortOrder])
    const openConversation = useOpenConversation()
    const handleOpenChat = (name: string) => {
        openConversation({ name, type: 0 })
    }
    const handleAddFriend = () => {
        navigate(`/coming-soon?feature=${encodeURIComponent('Kết bạn')}`)
    }
    const handleFindUser = async (e: React.FormEvent) => {
        e.preventDefault()
        if (isCheckingUser) return
        const trimmed = usernameQuery.trim()
        if (!trimmed) {
            toast.error('Vui lòng nhập tên đăng nhập')
            return
        }
        if (!isValidUsername(trimmed)) {
            toast.error('Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới')
            return
        }
        if (currentUser && trimmed.toLowerCase() === currentUser.trim().toLowerCase()) {
            toast.error('Không thể thêm chính mình')
            return
        }
        setIsCheckingUser(true)
        try {
            const exists = await dispatch(checkUserExist(trimmed)).unwrap()
            if (exists) {
                handleOpenChat(trimmed)
            } else {
                toast.error('Tài khoản không tồn tại')
            }
        } catch (err) {
            toast.error(typeof err === 'string' && err ? err : 'Không thể kiểm tra tài khoản, vui lòng thử lại')
        } finally {
            setIsCheckingUser(false)
        }
    }
    const tabTitle = activeTab === 'online' ? 'Hoạt động' : activeTab === 'offline' ? 'Không hoạt động' : 'Danh sách bạn nhắn tin'
    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
            <MainSidebar />

            <aside className="w-72 lg:w-80 shrink-0 bg-white border-r border-slate-200 flex flex-col dark:bg-slate-900 dark:border-slate-800">
                <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
                    <form onSubmit={(e) => void handleFindUser(e)} className="flex items-center gap-2">
                        <div className="flex-1 flex items-center gap-2 bg-slate-100 rounded-lg px-2.5 h-9 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 dark:bg-slate-800 dark:focus-within:bg-slate-900">
                            <i className="fa-solid fa-user-plus text-slate-400 text-xs" aria-hidden="true" />
                            <input id="add-username" type="text" value={usernameQuery} onChange={(e) => setUsernameQuery(e.target.value)} placeholder="Nhập tên đăng nhập..." aria-label="Tìm người để nhắn tin" disabled={isCheckingUser} className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-slate-800 placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100"/>
                        </div>
                        <button type="submit" disabled={isCheckingUser} className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer transition shrink-0 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-1.5">
                            {isCheckingUser ? (
                                <>
                                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                                    <span>Đang tìm</span>
                                </>) : ('Tìm')}
                        </button>
                    </form>
                </div>
                <nav className="flex-1 py-2 flex flex-col gap-0.5" aria-label="Bộ lọc danh bạ">
                    <button type="button" onClick={() => setActiveTab('all')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium border-0 cursor-pointer text-left transition ${
                            activeTab === 'all' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' : 'bg-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}>
                        <i className="fa-regular fa-address-book w-5 text-center" aria-hidden="true" />
                        <span>Danh sách bạn nhắn tin</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('online')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium border-0 cursor-pointer text-left transition ${
                            activeTab === 'online' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' : 'bg-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}>
                        <span className="w-5 flex items-center justify-center">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        </span>
                        <span>Hoạt động</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('offline')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium border-0 cursor-pointer text-left transition ${
                            activeTab === 'offline' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' : 'bg-transparent text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}>
                        <span className="w-5 flex items-center justify-center">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                        </span>
                        <span>Không hoạt động</span>
                    </button>
                </nav>
            </aside>
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
                <header className="shrink-0 px-6 py-4 bg-white border-b border-slate-200 flex items-center gap-2.5 dark:bg-slate-900 dark:border-slate-800">
                    <i className="fa-regular fa-address-book text-slate-600 text-lg dark:text-slate-300" aria-hidden="true" />
                    <h1 className="text-base font-bold m-0">{tabTitle}</h1>
                </header>
                <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-3">
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Danh bạ ({filteredContacts.length})
                    </div>
                    <section className="flex-1 min-h-0 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                        <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5 dark:border-slate-800">
                            <div className="flex-1 flex items-center gap-2 bg-slate-100 rounded-lg px-3 h-9 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 dark:bg-slate-800 dark:focus-within:bg-slate-900">
                                <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" aria-hidden="true" />
                                <input type="text" value={filterQuery} onChange={(e) => setFilterQuery(e.target.value)} placeholder="Tìm trong danh bạ..." aria-label="Tìm trong danh bạ" className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-slate-800 placeholder:text-slate-400 dark:text-slate-100"/>
                                {filterQuery && (
                                    <button type="button" onClick={() => setFilterQuery('')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 bg-transparent border-0 cursor-pointer p-0" aria-label="Xóa tìm kiếm">
                                        <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')} aria-label="Sắp xếp" className="h-9 px-3 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 outline-none cursor-pointer dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200">
                                <option value="asc">Tên (A-Z)</option>
                                <option value="desc">Tên (Z-A)</option>
                            </select>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            {chatStatus === 'loading' && contacts.length === 0 ? (
                                <div className="py-16 text-center text-sm text-slate-400 flex items-center justify-center gap-2">
                                    <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                                    <span>Đang tải danh bạ</span>
                                </div>
                            ) : chatStatus === 'failed' && contacts.length === 0 ? (
                                <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2.5">
                                    <span>Không thể tải danh sách liên hệ</span>
                                    <button type="button" onClick={() => void dispatch(refreshConversationList())} className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer transition">
                                        Thử lại
                                    </button>
                                </div>
                            ) : groupedContacts.length === 0 ? (
                                <div className="py-16 text-center text-sm text-slate-400">
                                    {contacts.length === 0 ? 'Chưa có liên hệ nào' : 'Không có liên hệ nào phù hợp'}
                                </div>) : (
                                <div className="pb-3">
                                    {groupedContacts.map(([letter, list]) => (
                                        <div key={letter}>
                                            <div className="px-5 pt-4 pb-1.5 text-xs font-bold text-slate-400 uppercase">{letter}</div>
                                            {list.map((contact) => {
                                                const palette = getAvatarPalette(contact.name)
                                                const initial = contact.displayName.charAt(0).toUpperCase() || '?'
                                                return (
                                                    <div key={contact.name} className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-b-0 dark:hover:bg-slate-800/60 dark:border-slate-800">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className="relative shrink-0">
                                                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm" style={{ backgroundColor: palette.bg, color: palette.color }}>{initial}</div>
                                                                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
                                                                        contact.online ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                                                                    }`}/>
                                                            </div>
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="text-sm font-semibold text-slate-900 truncate dark:text-white">
                                                                    {contact.displayName}
                                                                </span>
                                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                                                                            contact.online ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                                                                        }`}/>
                                                                    <span className={`text-xs ${contact.online ? 'text-emerald-600 font-medium dark:text-emerald-400' : 'text-slate-400'}`}>
                                                                        {contact.online ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                                                </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <button type="button" onClick={() => handleOpenChat(contact.name)} className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 text-xs font-semibold border-0 cursor-pointer transition dark:bg-blue-950/40 dark:text-blue-400">Nhắn tin</button>
                                                            <button type="button" onClick={handleAddFriend} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 text-xs font-semibold border-0 cursor-pointer transition dark:bg-slate-800 dark:text-slate-200">Kết bạn</button>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    )
}