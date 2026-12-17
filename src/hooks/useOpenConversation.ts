import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCurrentChatTarget } from '@/store/slices/chatSlice'
import { getConversationPinKey, getDisplayName, setPendingSecretTarget, type PendingSecretTarget,} from '@/store/slices/uiSlice'
export interface OpenConversationOptions {
    name: string
    type: 0 | 1
    navigateToChat?: boolean
    action?: PendingSecretTarget['action']
}
export default function useOpenConversation() {
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const secretChats = useAppSelector((state) => state.ui.secretChats)
    const secretPinHash = useAppSelector((state) => state.ui.secretPinHash)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    return useCallback(
        ({ name, type, navigateToChat = true, action = 'open' }: OpenConversationOptions): boolean => {
            const trimmed = name.trim()
            if (!trimmed) return false
            const key = getConversationPinKey(trimmed, type)
            const isSecret = secretChats.includes(key) && Boolean(secretPinHash)
            if (isSecret) {
                dispatch(setPendingSecretTarget({name: trimmed, type, displayName: type === 0 ? getDisplayName(nicknames, trimmed) : trimmed, navigateToChat, action}))
                return false
            }
            if (action === 'open') {
                dispatch(setCurrentChatTarget({ name: trimmed, type }))
                if (navigateToChat) {
                    navigate('/chat')
                }
            }
            return true
        },
        [dispatch, navigate, secretChats, secretPinHash, nicknames],
    )
}