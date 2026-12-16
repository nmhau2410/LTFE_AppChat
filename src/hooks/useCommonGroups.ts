import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { loadRoomMembers } from '@/store/slices/chatSlice'
import { getConversationPinKey } from '@/store/slices/uiSlice'

export interface CommonGroup { name: string; memberCount: number; isMine: boolean }
export default function useCommonGroups(partner: string, refresh = false) {
    const dispatch = useAppDispatch()
    const conversations = useAppSelector((state) => state.chat.conversations)
    const roomMembers = useAppSelector((state) => state.chat.roomMembers)
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading')
    const groupKey = useMemo(() => conversations.filter((c) => c.type === 1 && c.name.trim() && !secretChats.includes(getConversationPinKey(c.name, 1))).map((c) => c.name.trim()).sort().join('\n'), [conversations, secretChats])
    useEffect(() => {
        let stopped = false
        const task = dispatch(loadRoomMembers({ names: groupKey ? groupKey.split('\n') : [], refresh }))
        task.unwrap().then(() => {if (!stopped) setStatus('done')}).catch(() => {if (!stopped) setStatus('error')})
        return () => {stopped = true; task.abort()}
    }, [groupKey, refresh, dispatch])
    const groups = useMemo(() => {
        const user = partner.trim().toLowerCase()
        const me = currentUser?.trim().toLowerCase()
        return (groupKey ? groupKey.split('\n') : []).flatMap((name): CommonGroup[] => {
            const members = roomMembers[name.toLowerCase()] ?? []
            return members.includes(user) ? [{ name, memberCount: members.length, isMine: members[0] === me }] : []
        }).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    }, [groupKey, roomMembers, partner, currentUser])
    return { groups, status }
}
