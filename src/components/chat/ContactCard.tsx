import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCurrentChatTarget } from '@/store/slices/chatSlice'
import { checkUserExist, checkUserOnline } from '@/store/slices/userSlice'

const AVATAR_PALETTES = [
    { bg: 'dbe4ff', color: '1d4ed8' },
    { bg: 'dbeafe', color: '2563eb' },
    { bg: 'd1fae5', color: '059669' },
    { bg: 'e0e7ff', color: '3730a3' },
    { bg: 'fef3c7', color: 'b45309' },
    { bg: 'fce7f3', color: 'be185d' },
]

function getPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}

interface ContactCardProps {
    user: string
    sender: string
    isMine: boolean
    time: string
}

export default function ContactCard({ user, sender, isMine, time }: ContactCardProps) {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const online = useAppSelector((state) => state.user.userOnlineMap[user])
    const [isChecking, setIsChecking] = useState(false)
    const palette = getPalette(user)
    const isSelf = Boolean(currentUser && currentUser.trim().toLowerCase() === user.toLowerCase())

    useEffect(() => {
        if (online === undefined) void dispatch(checkUserOnline(user))
    }, [dispatch, user, online])

    const handleMessage = async () => {
        if (isChecking) return
        setIsChecking(true)
        try {
            const exists = await dispatch(checkUserExist(user)).unwrap()
            if (!exists) {
                toast.error(`Tài khoản "${user}" không tồn tại`)
                return
            }
            dispatch(setCurrentChatTarget({ name: user, type: 0 }))
        } catch (err) {
            toast.error(typeof err === 'string' ? err : 'Không thể kiểm tra tài khoản')
        } finally {
            setIsChecking(false)
        }
    }

    return (
        <div className="w-full flex justify-center my-3 select-none">
            <div className="w-64 max-w-[90%] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="px-4 pt-3 pb-1 text-[11px] text-slate-400">{isMine ? 'Bạn đã gửi danh thiếp' : `${sender} đã gửi danh thiếp`}</div>
                <div className="flex items-center gap-3 px-4 py-2">
                    <span className="relative shrink-0">
                        <span className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-base" style={{ backgroundColor: `#${palette.bg}`, color: `#${palette.color}` }}>{user.charAt(0).toUpperCase() || '?'}</span>
                        <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${online ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} title={online ? 'Đang hoạt động' : 'Ngoại tuyến'} />
                    </span>
                    <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{user}</span>
                        <span className={`text-[11px] ${online ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>{online ? 'Đang hoạt động' : 'Ngoại tuyến'}</span>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-1">
                    <span className="text-[10px] text-slate-400">{time}</span>
                    {!isSelf && (
                        <button type="button" onClick={() => void handleMessage()} disabled={isChecking} className="px-3.5 py-1.5 rounded-full border-0 bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">
                            {isChecking ? 'Đang mở...' : 'Nhắn tin'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
