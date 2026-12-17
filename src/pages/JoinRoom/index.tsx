import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { isQrExpired } from '@/utils/messageUtil'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getRoomChatMes, joinRoom } from '@/store/slices/chatSlice'
import { getConversationPinKey } from '@/store/slices/uiSlice'
import useOpenConversation from '@/hooks/useOpenConversation'

export default function JoinRoomByLink() {
    const { roomName = '' } = useParams()
    const navigate = useNavigate()
    const { search } = useLocation()
    const dispatch = useAppDispatch()
    const openConversation = useOpenConversation()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const [error, setError] = useState('')
    const startedRef = useRef(false)
    const name = roomName.trim()

    const isMember = conversations.some((c) => c.type === 1 && c.name.toLowerCase() === name.toLowerCase())
    const isExpired = !isMember && isQrExpired(search)
    const shownError = !name ? 'Link tham gia nhóm không hợp lệ' : isExpired ? 'Mã QR đã hết hạn' : error

    useEffect(() => {
        if (startedRef.current || !name || isExpired) return
        startedRef.current = true

        const openRoom = (room: string) => {
            openConversation({ name: room, type: 1 })
        }
        if (secretChats.includes(getConversationPinKey(name, 1)) && secretPinHash) {
            openConversation({name, type: 1, action: 'joinRoom'})
            return
        }
        const existing = conversations.find((c) => c.type === 1 && c.name.toLowerCase() === name.toLowerCase())
        if (existing) {
            openRoom(existing.name)
            return
        }

        const join = async () => {
            try {
                const result = await dispatch(joinRoom(name)).unwrap()
                openRoom(result.name || name)
            } catch (joinError) {
                try {
                    const room = await dispatch(getRoomChatMes({ name, page: 1 })).unwrap()
                    openRoom(room.name || name)
                } catch {
                    const message = typeof joinError === 'string' ? joinError : ''
                    setError(message.toLowerCase().includes('not found') ? `Nhóm "${name}" không tồn tại` : message || 'Không thể tham gia nhóm')
                }
            }
        }
        void join()
    }, [conversations, dispatch, name, navigate, isExpired, openConversation, secretChats, secretPinHash])

    return (
        <main className="flex min-h-screen w-full items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
                {shownError ? (
                    <>
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600 dark:bg-red-950/40 dark:text-red-400">
                            <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        </div>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Không thể tham gia nhóm</h1>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 break-words">{shownError}</p>
                        <Link to="/chat" replace className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-blue-700">
                            <i className="fa-regular fa-message" aria-hidden="true" />
                            Về trang chat
                        </Link>
                    </>
                ) : (
                    <>
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-2xl text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                        </div>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Đang tham gia nhóm</h1>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 break-words">
                            Đang vào nhóm <span className="font-semibold text-slate-700 dark:text-slate-200">"{name}"</span>…
                        </p>
                    </>
                )}
            </div>
        </main>
    )
}
