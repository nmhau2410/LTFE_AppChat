import { useState, useRef, useEffect, useLayoutEffect, type KeyboardEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { getRoomChatMes, getPeopleChatMes, joinRoom, sendChat, retrySendChat, discardFailedMessage, initChatWebSocketListener, isPendingMessage, SEND_CHAT_DELIVERY_FAILED, SEND_CHAT_ALREADY_DELIVERED } from '@/store/slices/chatSlice'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import toast from 'react-hot-toast'
import { createStickerPayload, createEmojiPayload, extractMessageContent, isOnlyEmojiMessage, formatFileSize, getFileIconInfo,} from '@/utils/messageUtil'
import ImageModal from '@/components/common/ImageModal.tsx'
import EmojiPickerPopover from './EmojiPickerPopover'
import StickerPickerPopover from './StickerPickerPopover'
import { Emoji, EmojiStyle } from 'emoji-picker-react'
import { LIKE_EMOJI_UNIFIED, LIKE_EMOJI_LABEL } from '@/constants/chatConstants'
import type { StickerItem } from '@/data/stickers'
interface ChatAreaProps {
    isSidebarOpen?: boolean
    onToggleSidebar?: () => void
    conversationName?: string
    isGroup?: boolean
}
const AVATAR_PALETTES = [
    { bg: 'dbe4ff', color: '1d4ed8' },
    { bg: 'dbeafe', color: '2563eb' },
    { bg: 'd1fae5', color: '059669' },
    { bg: 'e0e7ff', color: '3730a3' },
    { bg: 'fef3c7', color: 'b45309' },
    { bg: 'fce7f3', color: 'be185d' },
]

function getAvatarPalette(name: string) {
    let hash = 0
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}

function getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?'
}

function formatMessageTime(timeStr?: string): string {
    if (!timeStr) return ''
    try {
        const parts = timeStr.split(' ')
        if (parts.length >= 2) {
            return parts[1].slice(0, 5)
        }
        return timeStr
    } catch {
        return timeStr
    }
}
function getShortUrlLabel(href: string, rawUrl: string): string {
    try {
        const parsed = new URL(href)
        return parsed.hostname.replace(/^www\./i, '')
    } catch {
        return rawUrl.length > 28 ? `${rawUrl.slice(0, 25)}...` : rawUrl
    }
}
function formatMessageLinks(mes: string): string {
    const withNamedUrl = mes.replace(/\[([^\]]+)\]\s*url\(([^)]+)\)/gi, (_, label: string, rawUrl: string) => {
        const trimmedUrl = rawUrl.trim()
        const trimmedLabel = label.trim()
        if (!trimmedUrl) return `[${trimmedLabel}]url()`
        const href = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`
        return `[${trimmedLabel || trimmedUrl}](${href})`
    })
    return withNamedUrl.replace(/url\(([^)]+)\)/gi, (_, rawUrl: string) => {
        const trimmedUrl = rawUrl.trim()
        if (!trimmedUrl) return 'url()'
        const href = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`
        const shortLabel = getShortUrlLabel(href, trimmedUrl)
        return `[${shortLabel}](${href})`
    })
}
export default function ChatArea({
                                     isSidebarOpen = true,
                                     onToggleSidebar,
                                     conversationName = '',
                                     isGroup = false,
                                 }: ChatAreaProps) {
    const dispatch = useAppDispatch()
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const roomMessages = useAppSelector((state) => state.chat.messages)
    const messagesStatus = useAppSelector((state) => state.chat.messagesStatus)
    const messagesError = useAppSelector((state) => state.chat.messagesError)
    const messagesPage = useAppSelector((state) => state.chat.messagesPage)
    const hasMoreMessages = useAppSelector((state) => state.chat.hasMoreMessages)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const latestSentOwnMessageId = [...roomMessages].reverse().find((m) => m.name === currentUser && !isPendingMessage(m))?.id
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const roomUsers = useAppSelector((state) => state.chat.roomUsers)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const activeName = currentChatTarget?.name ?? conversationName
    const isGroupChat = currentChatTarget ? currentChatTarget.type === 1 : isGroup
    const isNotInRoom = isGroupChat && messagesError === 'Room not found or You not in room'
    const isOnline = !isGroupChat && activeName ? Boolean(userOnlineMap[activeName.trim()]) : false
    const currentGroupAvatar = isGroupChat ? groupAvatars[activeName] : undefined
    const headerPalette = getAvatarPalette(activeName)
    const headerInitial = getInitial(activeName)
    const [inputValue, setInputValue] = useState('')
    const [loadingMore, setLoadingMore] = useState(false)
    const [alignMode, setAlignMode] = useState<'left' | 'center' | 'right'>('left')
    const [activeFormats, setActiveFormats] = useState<{ [key: string]: boolean }>({})
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [previewUrls, setPreviewUrls] = useState<string[]>([])
    const [selectedDocFiles, setSelectedDocFiles] = useState<File[]>([])
    const [lightboxOpen, setLightboxOpen] = useState(false)
    const [lightboxImages, setLightboxImages] = useState<string[]>([])
    const [lightboxIndex, setLightboxIndex] = useState(0)
    const handleOpenLightbox = (images: string[], index = 0) => {
        setLightboxImages(images)
        setLightboxIndex(index)
        setLightboxOpen(true)
    }
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const scrolledConversationRef = useRef<string | null>(null)
    const isNearBottomRef = useRef(true)
    const olderMessagesAnchorRef = useRef<{ conversationKey: string; firstMessageId: number; scrollHeight: number; scrollTop: number } | null>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const docFileInputRef = useRef<HTMLInputElement>(null)
    const emojiButtonRef = useRef<HTMLButtonElement>(null)
    const stickerButtonRef = useRef<HTMLButtonElement>(null)
    const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false)
    const [isStickerPickerOpen, setIsStickerPickerOpen] = useState(false)

    const handleEmojiSelect = (emoji: string) => {
        const textarea = textareaRef.current
        if (!textarea) {
            setInputValue((prev) => prev + emoji)
            return
        }
        const start = textarea.selectionStart ?? inputValue.length
        const end = textarea.selectionEnd ?? inputValue.length
        const before = inputValue.slice(0, start)
        const after = inputValue.slice(end)
        const updated = `${before}${emoji}${after}`
        setInputValue(updated)

        setTimeout(() => {
            textarea.focus()
            const nextPos = start + emoji.length
            textarea.setSelectionRange(nextPos, nextPos)
        }, 0)
    }

    const notifySendFailed = (err: unknown, fallbackMessage: string) => {
        if (err === SEND_CHAT_ALREADY_DELIVERED) return
        const errorMsg = typeof err === 'string' ? err : fallbackMessage
        toast.error(errorMsg, { id: errorMsg === SEND_CHAT_DELIVERY_FAILED ? SEND_CHAT_DELIVERY_FAILED : undefined })
    }

    const handleRetrySend = (tempId: number) => {
        dispatch(retrySendChat(tempId)).unwrap().catch((err) => notifySendFailed(err, 'Gửi lại tin nhắn thất bại'))
    }

    const handleStickerSelect = (sticker: StickerItem) => {
        const payload = createStickerPayload(sticker.url, sticker.name)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Gửi nhãn dán thất bại'))
    }

    const previewUrlsRef = useRef<string[]>([])
    useEffect(() => {
        previewUrlsRef.current = previewUrls
    }, [previewUrls])
    useEffect(() => {
        return () => {
            previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
        }
    }, [])
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        if (files.length === 0) return
        const imageFiles = files.filter((f) => f.type.startsWith('image/'))
        if (imageFiles.length === 0) {
            toast.error('Vui lòng chọn file hình ảnh (JPG, PNG, WEBP, GIF,...)')
            return
        }
        const newPreviews = imageFiles.map((file) => URL.createObjectURL(file))
        setSelectedFiles((prev) => [...prev, ...imageFiles])
        setPreviewUrls((prev) => [...prev, ...newPreviews])
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }
    const handleRemoveSelectedFile = (index: number) => {
        if (previewUrls[index]) {
            URL.revokeObjectURL(previewUrls[index])
        }
        setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
        setPreviewUrls((prev) => prev.filter((_, i) => i !== index))
    }
    const handleClearSelectedFiles = () => {
        previewUrls.forEach((url) => URL.revokeObjectURL(url))
        setSelectedFiles([])
        setPreviewUrls([])
    }
    const MAX_DOC_SIZE = 25 * 1024 * 1024
    const handleDocFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        if (files.length === 0) return
        const oversized = files.find((f) => f.size > MAX_DOC_SIZE)
        if (oversized) {
            toast.error(`Tệp "${oversized.name}" vượt quá giới hạn 25MB!`)
            return
        }
        setSelectedDocFiles((prev) => [...prev, ...files])
        if (docFileInputRef.current) {
            docFileInputRef.current.value = ''
        }
    }
    const handleRemoveSelectedDocFile = (index: number) => {
        setSelectedDocFiles((prev) => prev.filter((_, i) => i !== index))
    }
    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const items = e.clipboardData?.items
        if (!items) return
        const imageFiles: File[] = []
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith('image/')) {
                const file = items[i].getAsFile()
                if (file) {
                    imageFiles.push(file)
                }
            }
        }
        if (imageFiles.length > 0) {
            const newPreviews = imageFiles.map((file) => URL.createObjectURL(file))
            setSelectedFiles((prev) => [...prev, ...imageFiles])
            setPreviewUrls((prev) => [...prev, ...newPreviews])
        }
    }
    useEffect(() => {
        const unsubscribe = initChatWebSocketListener(dispatch)
        return () => {
            unsubscribe()
        }
    }, [dispatch])
    useEffect(() => {
        const trimmed = activeName?.trim()
        if (trimmed) {
            if (isGroupChat) {
                dispatch(getRoomChatMes({ name: trimmed, page: 1 }))
            } else {
                dispatch(getPeopleChatMes({ name: trimmed, page: 1 }))
            }
        }
    }, [dispatch, isGroupChat, activeName])
    useOnlineStatusPolling(isGroupChat ? [] : [activeName])
    const conversationKey = `${isGroupChat ? 1 : 0}-${activeName?.trim().toLowerCase() ?? ''}`
    const scrollToLatestMessage = (behavior: ScrollBehavior) => {
        const container = messagesContainerRef.current
        if (!container) return
        container.scrollTo({ top: container.scrollHeight, behavior })
    }
    useLayoutEffect(() => {
        if (roomMessages.length === 0) return
        const container = messagesContainerRef.current
        const anchor = olderMessagesAnchorRef.current?.conversationKey === conversationKey ? olderMessagesAnchorRef.current : null
        if (!anchor) olderMessagesAnchorRef.current = null
        if (container && anchor && roomMessages[0].id !== anchor.firstMessageId) {
            container.scrollTop = container.scrollHeight - anchor.scrollHeight + anchor.scrollTop
            olderMessagesAnchorRef.current = null
            return
        }
        const isFirstScroll = scrolledConversationRef.current !== conversationKey
        scrollToLatestMessage(isFirstScroll ? 'auto' : 'smooth')
        if (messagesStatus !== 'loading') scrolledConversationRef.current = conversationKey
    }, [roomMessages.length, messagesStatus, conversationKey])
    const handleMessagesScroll = () => {
        const container = messagesContainerRef.current
        if (!container) return
        isNearBottomRef.current = container.scrollHeight - container.scrollTop - container.clientHeight < 80
    }
    const handleMessageMediaLoaded = () => {
        if (isNearBottomRef.current) scrollToLatestMessage('auto')
    }
    const handleLoadMore = async () => {
        const trimmed = activeName?.trim()
        if (loadingMore || !hasMoreMessages || !trimmed) return
        const container = messagesContainerRef.current
        olderMessagesAnchorRef.current = container && roomMessages.length > 0
            ? { conversationKey, firstMessageId: roomMessages[0].id, scrollHeight: container.scrollHeight, scrollTop: container.scrollTop }
            : null
        setLoadingMore(true)
        try {
            if (isGroupChat) {
            await dispatch(getRoomChatMes({ name: trimmed, page: messagesPage + 1 })).unwrap()
            } else {
                await dispatch(getPeopleChatMes({ name: trimmed, page: messagesPage + 1 })).unwrap()
            }
        } catch (err) {
            olderMessagesAnchorRef.current = null
            toast.error(typeof err === 'string' ? err : 'Không thể tải thêm tin nhắn cũ')
        } finally {
            setLoadingMore(false)
        }
    }

    const [isJoining, setIsJoining] = useState(false)

    const handleJoinCurrentRoom = async () => {
        const trimmed = activeName?.trim()
        if (!trimmed || isJoining) return
        setIsJoining(true)
        try {
            await dispatch(joinRoom(trimmed)).unwrap()
            dispatch(getRoomChatMes({ name: trimmed, page: 1 }))
        } catch {
        } finally {
            setIsJoining(false)
        }
    }
    const hasContent = inputValue.trim().length > 0 || selectedFiles.length > 0 || selectedDocFiles.length > 0

    const handleSendLike = () => {
        setIsEmojiPickerOpen(false)
        setIsStickerPickerOpen(false)
        const payload = createEmojiPayload(LIKE_EMOJI_UNIFIED, LIKE_EMOJI_LABEL)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Gửi biểu cảm thích thất bại'))
        textareaRef.current?.focus()
    }

    const handleSendMessage = () => {
        setIsEmojiPickerOpen(false)
        setIsStickerPickerOpen(false)
        if (!hasContent) return
        const savedInput = inputValue
        const savedFiles = [...selectedFiles]
        const savedDocFiles = [...selectedDocFiles]
        setInputValue('')
        handleClearSelectedFiles()
        setSelectedDocFiles([])
        textareaRef.current?.focus()
        dispatch(sendChat({ text: savedInput, images: savedFiles, files: savedDocFiles })).unwrap().catch((err) => {
            if (err !== SEND_CHAT_DELIVERY_FAILED && err !== SEND_CHAT_ALREADY_DELIVERED) {
                setInputValue(savedInput)
                setSelectedFiles(savedFiles)
                setPreviewUrls(savedFiles.map((file) => URL.createObjectURL(file)))
                setSelectedDocFiles(savedDocFiles)
            }
            notifySendFailed(err, 'Gửi tin nhắn thất bại')
        })
    }
    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.nativeEvent.isComposing || (e as unknown as { keyCode?: number }).keyCode === 229) {
            return
        }
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
            const key = e.key.toLowerCase()
            if (key === 'b') {
                e.preventDefault()
                applyBoldFormat()
                return
            }
            if (key === 'i') {
                e.preventDefault()
                applyItalicFormat()
                return
            }
            if (key === 'u') {
                e.preventDefault()
                applyUnderlineFormat()
                return
            }
        }
        if (e.key === 'Enter') {
            if (e.shiftKey) {
                return
            }
            e.preventDefault()
            handleSendMessage()
        }
    }
    const applyHeadingFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        let lineEnd = text.indexOf('\n', end)
        if (lineEnd === -1) lineEnd = text.length
        const selectedLines = text.slice(lineStart, lineEnd).split('\n')
        const allHaveHeading = selectedLines.every((line) => line.startsWith('### '))
        let newLines: string[]
        if (allHaveHeading) {
            newLines = selectedLines.map((line) => (line.startsWith('### ') ? line.slice(4) : line))
        } else {
            newLines = selectedLines.map((line) => (line.startsWith('### ') ? line : `### ${line}`))
        }
        const newText = newLines.join('\n')
        const newValue = text.slice(0, lineStart) + newText + text.slice(lineEnd)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            if (start === end) {
                const diff = allHaveHeading ? -4 : 4
                const newCursor = Math.max(lineStart, Math.min(start + diff, lineStart + newText.length))
                textarea.setSelectionRange(newCursor, newCursor)
            } else {
                textarea.setSelectionRange(lineStart, lineStart + newText.length)
            }
        }, 0)
    }
    const applyBoldFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            if (selectedText.startsWith('**') && selectedText.endsWith('**') && selectedText.length >= 4) {
                const unwrapped = selectedText.slice(2, -2)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)
                }, 0)
                return
            }
            if (start >= 2 && text.slice(start - 2, start) === '**' && text.slice(end, end + 2) === '**') {
                const newValue = text.slice(0, start - 2) + selectedText + text.slice(end + 2)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 2, end - 2)
                }, 0)
                return
            }
            const wrapped = `**${selectedText}**`
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start, start + wrapped.length)
            }, 0)
            return
        }
        if (start >= 2 && text.slice(start - 2, start) === '**' && text.slice(start, start + 2) === '**') {
            const newValue = text.slice(0, start - 2) + text.slice(start + 2)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 2, start - 2)
            }, 0)
            return
        }
        const newValue = text.slice(0, start) + '****' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 2, start + 2)
        }, 0)
    }
    const applyItalicFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            const isWrappedSingle = selectedText.startsWith('*') && selectedText.endsWith('*') &&
                !selectedText.startsWith('**') && !selectedText.endsWith('**') && selectedText.length >= 2
            if (isWrappedSingle) {
                const unwrapped = selectedText.slice(1, -1)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)
                }, 0)
                return
            }
            const hasOuterSingle = start >= 1 && end < text.length &&
                text[start - 1] === '*' && text[end] === '*' &&
                (start < 2 || text[start - 2] !== '*') &&
                (end + 1 >= text.length || text[end + 1] !== '*')
            if (hasOuterSingle) {
                const newValue = text.slice(0, start - 1) + selectedText + text.slice(end + 1)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 1, end - 1)
                }, 0)
                return
            }
            const wrapped = `*${selectedText}*`
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start, start + wrapped.length)
            }, 0)
            return
        }
        const isBetweenSingle = start >= 1 && start < text.length &&
            text[start - 1] === '*' && text[start] === '*' &&
            (start < 2 || text[start - 2] !== '*') &&
            (start + 1 >= text.length || text[start + 1] !== '*')
        if (isBetweenSingle) {
            const newValue = text.slice(0, start - 1) + text.slice(start + 1)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 1, start - 1)
            }, 0)
            return
        }
        const newValue = text.slice(0, start) + '**' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 1, start + 1)
        }, 0)
    }
    const applyUnderlineFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            if (selectedText.startsWith('<u>') && selectedText.endsWith('</u>') && selectedText.length >= 7) {
                const unwrapped = selectedText.slice(3, -4)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)
                }, 0)
                return
            }
            if (start >= 3 && text.slice(start - 3, start) === '<u>' && text.slice(end, end + 4) === '</u>') {
                const newValue = text.slice(0, start - 3) + selectedText + text.slice(end + 4)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 3, end - 3)
                }, 0)
                return
            }
            const wrapped = `<u>${selectedText}</u>`
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start, start + wrapped.length)
            }, 0)
            return
        }
        if (start >= 3 && text.slice(start - 3, start) === '<u>' && text.slice(start, start + 4) === '</u>') {
            const newValue = text.slice(0, start - 3) + text.slice(start + 4)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 3, start - 3)
            }, 0)
            return
        }
        const newValue = text.slice(0, start) + '<u></u>' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 3, start + 3)
        }, 0)
    }
    const applyStrikethroughFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            if (selectedText.startsWith('~~') && selectedText.endsWith('~~') && selectedText.length >= 4) {
                const unwrapped = selectedText.slice(2, -2)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)}, 0)
                return
            }
            if (start >= 2 && text.slice(start - 2, start) === '~~' && text.slice(end, end + 2) === '~~') {
                const newValue = text.slice(0, start - 2) + selectedText + text.slice(end + 2)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 2, end - 2)}, 0)
                return
            }
            const wrapped = `~~${selectedText}~~`
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start, start + wrapped.length)}, 0)
            return
        }
        if (start >= 2 && text.slice(start - 2, start) === '~~' && text.slice(start, start + 2) === '~~') {
            const newValue = text.slice(0, start - 2) + text.slice(start + 2)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 2, start - 2)}, 0)
            return
        }
        const newValue = text.slice(0, start) + '~~~~' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 2, start + 2)}, 0)
    }
    const applyAlignFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        let lineEnd = text.indexOf('\n', end)
        if (lineEnd === -1) lineEnd = text.length
        const currentLine = text.slice(lineStart, lineEnd)
        const centerMatch = currentLine.match(/^<center>(.*?)<\/center>$/s)
        const rightMatch = currentLine.match(/^<div align="right">(.*?)<\/div>$/s)
        let newLine = ''
        let nextMode: 'left' | 'center' | 'right' = 'center'
        if (centerMatch) {
            const inner = centerMatch[1]
            newLine = `<div align="right">${inner}</div>`
            nextMode = 'right'
        } else if (rightMatch) {
            const inner = rightMatch[1]
            newLine = inner
            nextMode = 'left'
        } else {
            newLine = `<center>${currentLine}</center>`
            nextMode = 'center'
        }
        setAlignMode(nextMode)
        const newValue = text.slice(0, lineStart) + newLine + text.slice(lineEnd)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(lineStart, lineStart + newLine.length)
        }, 0)
    }
    const applyLinkFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            const namedUrlMatch = selectedText.match(/^\[([^\]]+)\]url\(([^)]*)\)$/is)
            if (namedUrlMatch) {
                const unwrapped = namedUrlMatch[1]
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)}, 0)
                return
            }
            if (selectedText.startsWith('url(') && selectedText.endsWith(')') && selectedText.length >= 5) {
                const unwrapped = selectedText.slice(4, -1)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)}, 0)
                return
            }
            if (start >= 4 && text.slice(start - 4, start) === 'url(' && text.slice(end, end + 1) === ')') {
                const newValue = text.slice(0, start - 4) + selectedText + text.slice(end + 1)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 4, end - 4)}, 0)
                return
            }
            const isUrl = /^(https?:\/\/|www\.)\S+$/i.test(selectedText.trim())
            if (isUrl) {
                const wrapped = `url(${selectedText.trim()})`
                const newValue = text.slice(0, start) + wrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + wrapped.length)}, 0)
                return
            }
            const wrapped = `[${selectedText}]url()`
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                const cursor = start + selectedText.length + 6
                textarea.setSelectionRange(cursor, cursor)}, 0)
            return
        }
        if (start >= 4 && text.slice(start - 4, start) === 'url(' && text.slice(start, start + 1) === ')') {
            const newValue = text.slice(0, start - 4) + text.slice(start + 1)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 4, start - 4)}, 0)
            return
        }
        const newValue = text.slice(0, start) + 'url()' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 4, start + 4)}, 0)
    }
    const applyCodeFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        if (start !== end) {
            const selectedText = text.slice(start, end)
            if (selectedText.includes('\n')) {
                if (selectedText.startsWith('```\n') && selectedText.endsWith('\n```') && selectedText.length >= 8) {
                    const unwrapped = selectedText.slice(4, -4)
                    const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                    setInputValue(newValue)
                    setTimeout(() => {
                        textarea.focus()
                        textarea.setSelectionRange(start, start + unwrapped.length)}, 0)
                    return
                }
                const wrapped = `\`\`\`\n${selectedText}\n\`\`\``
                const newValue = text.slice(0, start) + wrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + wrapped.length)}, 0)
                return
            }
            if (selectedText.startsWith('`') && selectedText.endsWith('`') && selectedText.length >= 2) {
                const unwrapped = selectedText.slice(1, -1)
                const newValue = text.slice(0, start) + unwrapped + text.slice(end)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start, start + unwrapped.length)}, 0)
                return
            }
            if (start >= 1 && text[start - 1] === '`' && text[end] === '`') {
                const newValue = text.slice(0, start - 1) + selectedText + text.slice(end + 1)
                setInputValue(newValue)
                setTimeout(() => {
                    textarea.focus()
                    textarea.setSelectionRange(start - 1, end - 1)}, 0)
                return
            }
            const wrapped = `\`${selectedText}\``
            const newValue = text.slice(0, start) + wrapped + text.slice(end)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start, start + wrapped.length)}, 0)
            return
        }
        if (start >= 1 && text[start - 1] === '`' && text[start] === '`') {
            const newValue = text.slice(0, start - 1) + text.slice(start + 1)
            setInputValue(newValue)
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start - 1, start - 1)}, 0)
            return
        }
        const newValue = text.slice(0, start) + '``' + text.slice(start)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            textarea.setSelectionRange(start + 1, start + 1)}, 0)
    }
    const applyBulletListFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        let lineEnd = text.indexOf('\n', end)
        if (lineEnd === -1) lineEnd = text.length
        const selectedLines = text.slice(lineStart, lineEnd).split('\n')
        const allHaveBullet = selectedLines.every((line) => line.startsWith('- '))
        let newLines: string[]
        if (allHaveBullet) {
            newLines = selectedLines.map((line) => (line.startsWith('- ') ? line.slice(2) : line))
        } else {
            newLines = selectedLines.map((line) => (line.startsWith('- ') ? line : `- ${line}`))
        }
        const newText = newLines.join('\n')
        const newValue = text.slice(0, lineStart) + newText + text.slice(lineEnd)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            if (start === end) {
                const diff = allHaveBullet ? -2 : 2
                const newCursor = Math.max(lineStart, Math.min(start + diff, lineStart + newText.length))
                textarea.setSelectionRange(newCursor, newCursor)
            } else {
                textarea.setSelectionRange(lineStart, lineStart + newText.length)
            }
        }, 0)
    }
    const applyOrderedListFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        let lineEnd = text.indexOf('\n', end)
        if (lineEnd === -1) lineEnd = text.length
        const selectedLines = text.slice(lineStart, lineEnd).split('\n')
        const allHaveNumber = selectedLines.every((line) => /^\d+\.\s/.test(line))
        let newLines: string[]
        if (allHaveNumber) {
            newLines = selectedLines.map((line) => line.replace(/^\d+\.\s/, ''))
        } else {
            let startNum = 1
            if (selectedLines.length === 1 && lineStart > 0) {
                const prevLineStart = text.lastIndexOf('\n', lineStart - 2) + 1
                const prevLine = text.slice(prevLineStart, lineStart - 1)
                const prevMatch = prevLine.match(/^(\d+)\.\s/)
                if (prevMatch) {
                    startNum = Number(prevMatch[1]) + 1
                }
            }
            newLines = selectedLines.map((line, idx) => `${startNum + idx}. ${line.replace(/^\d+\.\s/, '')}`)
        }
        const newText = newLines.join('\n')
        const newValue = text.slice(0, lineStart) + newText + text.slice(lineEnd)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            if (start === end) {
                const diff = newText.length - (lineEnd - lineStart)
                const newCursor = Math.max(lineStart, Math.min(start + diff, lineStart + newText.length))
                textarea.setSelectionRange(newCursor, newCursor)
            } else {
                textarea.setSelectionRange(lineStart, lineStart + newText.length)
            }
        }, 0)
    }
    const applyQuoteFormat = () => {
        const textarea = textareaRef.current
        if (!textarea) return
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const text = inputValue
        const lineStart = text.lastIndexOf('\n', start - 1) + 1
        let lineEnd = text.indexOf('\n', end)
        if (lineEnd === -1) lineEnd = text.length
        const selectedLines = text.slice(lineStart, lineEnd).split('\n')
        const allHaveQuote = selectedLines.every((line) => line.startsWith('> '))
        let newLines: string[]
        if (allHaveQuote) {
            newLines = selectedLines.map((line) => (line.startsWith('> ') ? line.slice(2) : line))
        } else {
            newLines = selectedLines.map((line) => (line.startsWith('> ') ? line : `> ${line}`))
        }
        const newText = newLines.join('\n')
        const newValue = text.slice(0, lineStart) + newText + text.slice(lineEnd)
        setInputValue(newValue)
        setTimeout(() => {
            textarea.focus()
            if (start === end) {
                const diff = allHaveQuote ? -2 : 2
                const newCursor = Math.max(lineStart, Math.min(start + diff, lineStart + newText.length))
                textarea.setSelectionRange(newCursor, newCursor)
            } else {
                textarea.setSelectionRange(lineStart, lineStart + newText.length)}}, 0)
    }
    const toggleFormat = (key: string) => {
        if (key === 'h') {
            applyHeadingFormat()
            return
        }
        if (key === 'b') {
            applyBoldFormat()
            return
        }
        if (key === 'i') {
            applyItalicFormat()
            return
        }
        if (key === 'u') {
            applyUnderlineFormat()
            return
        }
        if (key === 's') {
            applyStrikethroughFormat()
            return
        }
        if (key === 'align') {
            applyAlignFormat()
            return
        }
        if (key === 'link') {
            applyLinkFormat()
            return
        }
        if (key === 'code') {
            applyCodeFormat()
            return
        }
        if (key === 'quote') {
            applyQuoteFormat()
            return
        }
        if (key === 'ul') {
            applyBulletListFormat()
            return
        }
        if (key === 'ol') {
            applyOrderedListFormat()
            return
        }
        setActiveFormats((prev) => ({ ...prev, [key]: !prev[key] }))
    }
    return (
        <section className="flex-1 flex flex-col h-screen bg-white min-w-0 relative select-none" aria-label="Khu vực trò chuyện">
            <header className="[height:4.25rem] [padding:0_1.25rem] flex items-center justify-between [border-bottom:1px_solid_var(--palette-e2e8f0)] bg-white shrink-0 [z-index:10]">
                <div className="flex items-center gap-3 min-w-0 overflow-hidden">
                    {isGroupChat ? (
                        <div className="relative shrink-0">
                            {currentGroupAvatar ? (<img src={currentGroupAvatar} alt={activeName} className="w-10 h-10 rounded-full object-cover shrink-0"/>) : (
                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 text-blue-700">{headerInitial}</div>
                            )}
                            <span className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-sm" title="Nhóm">
                                <i className="fa-solid fa-user-group text-blue-600 text-[9px]" aria-hidden="true" />
                            </span>
                        </div>) : (
                        <div className="relative shrink-0">
                            <div
                                className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm"
                                style={{
                                    backgroundColor: `var(--palette-${headerPalette.bg})`,
                                    color: `var(--palette-${headerPalette.color})`,
                                }}
                            >
                                {headerInitial}
                            </div>
                            <span
                                className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-sm"
                                title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                            >
                                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            </span>
                        </div>
                    )}
                    <div className="flex flex-col min-w-0">
                        <span className="[font-size:1.0625rem] font-bold text-slate-900 [letter-spacing:-0.015em] whitespace-nowrap overflow-hidden [text-overflow:ellipsis] leading-tight">
                            {activeName}
                        </span>
                        {isGroupChat ? (
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-xs text-slate-500 font-medium">
                                    {roomUsers.length > 0 ? `${roomUsers.length} thành viên` : 'Nhóm trò chuyện'}
                                </span></div>) : (
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                <span className={`text-xs ${isOnline ? 'text-emerald-600 font-medium' : 'text-slate-400'}`}>
                                    {isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center [gap:0.2rem] shrink-0">
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900" title="Gọi thoại" aria-label="Gọi thoại">                        <i className="fa-solid fa-phone" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900" title="Gọi video" aria-label="Gọi video">                        <i className="fa-solid fa-video" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900" title="Tìm kiếm" aria-label="Tìm kiếm">                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900" title="Thông tin" aria-label="Thông tin">                        <i className="fa-solid fa-circle-info" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={onToggleSidebar} className={`w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 toggle-sidebar-btn ${isSidebarOpen ? '' : 'inactive'}`} title={isSidebarOpen ? 'Đóng thông tin hội thoại' : 'Mở thông tin hội thoại'} aria-label="Thu gọn/mở rộng thanh thông tin">                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
            {messagesError && !isNotInRoom && (
                <div className="mx-4 mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-center justify-between shrink-0">
                    <span className="flex items-center gap-2">
                        <i className="fa-solid fa-circle-exclamation text-red-500" aria-hidden="true" />
                        {messagesError}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            const trimmed = activeName?.trim()
                            if (trimmed) {
                                if (isGroupChat) {
                                    dispatch(getRoomChatMes({ name: trimmed, page: 1 }))
                                } else {
                                    dispatch(getPeopleChatMes({ name: trimmed, page: 1 }))
                                }
                            }
                        }}
                        className="text-xs bg-red-600 text-white px-2.5 py-1 rounded hover:bg-red-700 cursor-pointer border-0"
                    >
                        Thử lại
                    </button>
                </div>
            )}

            <div ref={messagesContainerRef} onScroll={handleMessagesScroll} onLoadCapture={handleMessageMediaLoaded} className="flex-1 min-h-0 overflow-y-auto [padding:1.25rem_1.75rem] bg-slate-50 flex flex-col gap-4 select-text [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-slate-400">
                {isNotInRoom ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto my-auto select-none">
                        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-4 shadow-sm border border-blue-100">
                            <i className="fa-solid fa-users" aria-hidden="true" />
                        </div>
                        <h3 className="text-base font-bold text-slate-800 mb-1.5">
                            Bạn chưa tham gia phòng này
                        </h3>
                        <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                            Hãy tham gia phòng <span className="font-semibold text-slate-700">"{activeName}"</span> để xem lịch sử cuộc trò chuyện và gửi tin nhắn cùng mọi người.
                        </p>
                        <button
                            type="button"
                            onClick={handleJoinCurrentRoom}
                            disabled={isJoining}
                            className="px-5 py-2.5 bg-blue-600 text-white text-xs font-semibold rounded-full hover:bg-blue-700 cursor-pointer border-0 shadow-sm flex items-center gap-2 transition disabled:opacity-50"
                        >
                            <i className={`fa-solid ${isJoining ? 'fa-spinner fa-spin' : 'fa-right-to-bracket'}`} aria-hidden="true" />
                            <span>{isJoining ? 'Đang tham gia...' : 'Tham gia phòng ngay'}</span>
                        </button>
                    </div>
                ) : (
                    <>
                        {hasMoreMessages && roomMessages.length > 0 && (
                            <div className="flex justify-center my-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleLoadMore}
                                    disabled={loadingMore || messagesStatus === 'loading'}
                                    className="px-3.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-full hover:bg-blue-100 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                                >
                                    {loadingMore ? (
                                        <>
                                            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                                            <span>Đang tải tin nhắn cũ...</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                                            <span>Tải thêm tin nhắn cũ</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        { messagesStatus === 'loading' && roomMessages.length === 0 && (
                            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400 gap-2">
                                <i className="fa-solid fa-spinner fa-spin text-2xl text-blue-600" aria-hidden="true" />
                                <span className="text-sm">Đang tải lịch sử tin nhắn...</span>
                            </div>
                        )}

                        {messagesStatus !== 'loading' && roomMessages.length === 0 && !messagesError && (
                            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400 gap-2">
                                <i className="fa-regular fa-comments text-3xl text-slate-300" aria-hidden="true" />
                                <span className="text-sm">{isGroupChat
                                    ? 'Chưa có tin nhắn nào trong phòng này'
                                    : 'Chưa có tin nhắn nào giữa hai bạn'}</span>
                            </div>
                        )}

                        {roomMessages.map((msg) => {
                            const isSelf = currentUser ? msg.name === currentUser : false
                            const isWaitingToSend = isPendingMessage(msg) && !msg.sendFailed
                            const isLatestSent = msg.id === latestSentOwnMessageId
                            const palette = getAvatarPalette(msg.name)
                            const initial = getInitial(msg.name)
                            const extracted = extractMessageContent(msg.mes)
                            const rawText = (extracted.text || msg.mes).trim()
                            const isAvatarUpdateMessage = rawText.includes('đã cập nhật ảnh đại diện nhóm') || msg.mes.includes('đã cập nhật ảnh đại diện nhóm')
                            if (isAvatarUpdateMessage) {
                                return (
                                    <div key={msg.id} className="w-full flex items-center justify-center my-3 select-none">
                                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-slate-500 text-xs font-medium border border-slate-200/60 shadow-xs">
                                            <i className="fa-solid fa-camera text-slate-400 text-[11px]" aria-hidden="true" />
                                            <span><strong className="text-slate-700 font-semibold">{msg.name}</strong> đã cập nhật ảnh đại diện nhóm</span>
                                            <span className="text-[10px] text-slate-400 ml-1">
                                                {formatMessageTime(msg.createAt)}
                                            </span>
                                        </div>
                                    </div>
                                )
                            }
                            const imageAttachments = extracted.attachments.filter((a) => a.type === 'image')
                            const fileAttachments = extracted.attachments.filter((a) => a.type === 'file')
                            const stickerAttachments = extracted.attachments.filter((a) => a.type === 'sticker')
                            const hasImages = imageAttachments.length > 0
                            const hasFiles = fileAttachments.length > 0
                            const hasStickers = stickerAttachments.length > 0
                            const isStickerOnly = hasStickers && !extracted.text && !hasImages && !hasFiles
                            const emojiInfo = !hasImages && !hasStickers && !hasFiles ? isOnlyEmojiMessage(extracted.text) : { isOnlyEmoji: false, count: 0 }
                            const isOnlyEmoji = !hasImages && !hasStickers && !hasFiles && (extracted.isEmojiMessage || emojiInfo.isOnlyEmoji)
                            return (
                                <div
                                    key={msg.id}
                                    className={`chat-message-row flex items-start gap-3 [max-width:70%] ${isSelf ? 'self-end flex-row-reverse sent' : 'self-start received'
                                    }`}
                                >
                                    {!isSelf && (
                                        <div
                                            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold"
                                            style={{
                                                backgroundColor: `var(--palette-${palette.bg})`,
                                                color: `var(--palette-${palette.color})`,
                                            }}
                                            title={msg.name}
                                        >
                                            {initial}
                                        </div>
                                    )}
                                    <div className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                                        {!isSelf && (
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-bold text-slate-900">{msg.name}</span>
                                                <span className="[font-size:0.6875rem] text-slate-400">{formatMessageTime(msg.createAt)}</span>
                                            </div>
                                        )}
                                        {isStickerOnly ? (
                                            <div className="flex flex-col items-center select-none py-0.5">
                                                {stickerAttachments.map((stk, stkIdx) => (
                                                    <div
                                                        key={stkIdx}
                                                        className="w-32 h-32 sm:w-36 sm:h-36 p-1 flex items-center justify-center transition-transform hover:scale-105 duration-150 cursor-default"
                                                        title={stk.name || 'Nhãn dán'}
                                                    >
                                                        <img
                                                            src={stk.url}
                                                            alt={stk.name || 'Nhãn dán'}
                                                            loading="lazy"
                                                            className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : isOnlyEmoji ? (
                                            <div
                                                className={`select-none transition-transform hover:scale-110 duration-150 leading-none py-1.5 cursor-default ${
                                                    emojiInfo.count === 1 || extracted.isEmojiMessage ? 'text-5xl' : emojiInfo.count === 2 ? 'text-4xl' : 'text-3xl'
                                                }`}
                                                title={extracted.text}
                                            >
                                                {extracted.unifiedEmoji ? (
                                                    <Emoji
                                                        unified={extracted.unifiedEmoji}
                                                        size={emojiInfo.count === 1 || extracted.isEmojiMessage ? 56 : 40}
                                                        emojiStyle={EmojiStyle.FACEBOOK}
                                                    />
                                                ) : (
                                                    extracted.text
                                                )}
                                            </div>
                                        ) : (
                                            <div
                                                className={`${!extracted.text && hasImages && !hasFiles ? 'p-1.5' : '[padding:0.625rem_1.125rem]'} text-sm [line-height:1.45] [word-break:break-word] ${isSelf
                                                    ? 'bg-blue-700 text-white rounded-[1.25rem] rounded-br-[0.375rem] [box-shadow:0_2px_4px_rgba(29,_78,_216,_0.25)]'
                                                    : 'bg-white text-slate-800 rounded-[1.25rem] rounded-bl-[0.375rem] [box-shadow:0_1px_3px_rgba(0,_0,_0,_0.05)]'
                                                    }`}
                                            >
                                                {hasStickers && (
                                                    <div className={`mb-2 flex flex-wrap gap-2 ${extracted.text || hasImages || hasFiles ? 'border-b border-white/20 pb-2' : ''}`}>
                                                        {stickerAttachments.map((stk, stkIdx) => (
                                                            <div key={stkIdx} className="w-24 h-24 p-1">
                                                                <img src={stk.url} alt={stk.name || 'Nhãn dán'} loading="lazy" className="w-full h-full object-contain" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {hasImages && (<div className={`grid gap-1.5 ${imageAttachments.length === 1 ? 'grid-cols-1' : imageAttachments.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} ${extracted.text || hasFiles ? 'mb-2' : ''}`}>
                                                    {imageAttachments.map((img, imgIdx) => (
                                                        <div key={imgIdx} onClick={() => handleOpenLightbox(imageAttachments.map((a) => a.url), imgIdx)} className="relative rounded-lg overflow-hidden bg-black/5 group cursor-pointer" title="Bấm để xem ảnh phóng to">
                                                            <img src={img.url} alt="Ảnh đính kèm" loading="lazy" className={`w-full object-cover rounded-lg transition duration-150 group-hover:opacity-95 ${imageAttachments.length === 1 ? 'max-h-80 w-auto' : 'h-32 sm:h-36'}`}/>
                                                        </div>
                                                    ))}
                                                </div>
                                                )}
                                                {hasFiles && (
                                                    <div className={`flex flex-col gap-2 ${extracted.text ? 'mb-2' : ''}`}>
                                                        {fileAttachments.map((file, fileIdx) => {
                                                            const iconInfo = getFileIconInfo(file.name)
                                                            return (
                                                                <div key={fileIdx} className={`flex items-center gap-2.5 p-2 rounded-xl transition duration-150 border ${
                                                                        isSelf ? 'bg-white/15 border-white/25 hover:bg-white/20 text-white' : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'}`}>
                                                                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0 ${
                                                                            isSelf ? 'bg-white/20 text-white' : `${iconInfo.bg} ${iconInfo.color}`}`}>
                                                                        <i className={iconInfo.icon} aria-hidden="true" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0 pr-1">
                                                                        <p className="text-xs font-semibold truncate leading-tight m-0" title={file.name || 'Tệp đính kèm'}>
                                                                            {file.name || 'Tệp đính kèm'}
                                                                        </p>
                                                                        {file.size ? (
                                                                            <span className={`text-[10px] block mt-0.5 ${isSelf ? 'text-blue-100' : 'text-slate-500'}`}>
                                                                                {formatFileSize(file.size)}
                                                                            </span>) : null}
                                                                    </div>
                                                                    <a href={file.url} target="_blank" rel="noopener noreferrer" download={file.name || 'file'} className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition text-xs no-underline cursor-pointer ${
                                                                            isSelf ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-white hover:bg-slate-200 text-slate-700 shadow-xs border border-slate-200'}`} title={`Tải xuống ${file.name || 'tệp'}`} aria-label={`Tải xuống ${file.name || 'tệp'}`}>
                                                                        <i className="fa-solid fa-download" aria-hidden="true" />
                                                                    </a>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                )}
                                                {extracted.text && (
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm]}
                                                        rehypePlugins={[rehypeRaw]}
                                                        components={{
                                                            h1: ({ children }) => <h1 className="text-2xl font-bold my-1.5 text-inherit">{children}</h1>,
                                                            h2: ({ children }) => <h2 className="text-xl font-bold my-1 text-inherit">{children}</h2>,
                                                            h3: ({ children }) => <h3 className="text-lg font-bold my-1 text-inherit">{children}</h3>,
                                                            strong: ({ children }) => <strong className="font-bold text-inherit">{children}</strong>,
                                                            em: ({ children }) => <em className="italic text-inherit">{children}</em>,
                                                            u: ({ children }) => <u className="underline underline-offset-2 text-inherit">{children}</u>,
                                                            del: ({ children }) => <del className="line-through text-inherit">{children}</del>,
                                                            s: ({ children }) => <s className="line-through text-inherit">{children}</s>,
                                                            ul: ({ children }) => <ul className="list-disc pl-5 my-1 text-inherit">{children}</ul>,
                                                            ol: ({ children }) => <ol className="list-decimal pl-5 my-1 text-inherit">{children}</ol>,
                                                            li: ({ children }) => <li className="my-0.5 leading-relaxed text-inherit">{children}</li>,
                                                            a: ({ href, children }) => (
                                                                <a href={href} target="_blank" rel="noopener noreferrer"
                                                                    className={`underline underline-offset-2 font-medium break-all ${isSelf ? 'text-white hover:text-blue-100' : 'text-blue-600 hover:text-blue-800'}`}>
                                                                    <i className="fa-solid fa-link text-xs mr-1" aria-hidden="true" />
                                                                    {children}
                                                                </a>
                                                            ),
                                                            code: ({ className, children }) => {
                                                                const isBlock = Boolean(className) || String(children).includes('\n')
                                                                if (isBlock) {
                                                                    return (<code className={`block font-mono text-xs p-2.5 my-1.5 rounded-lg overflow-x-auto whitespace-pre ${isSelf ? 'bg-white/20 text-blue-50' : 'bg-slate-100 text-slate-800'}`}>{children}</code>)
                                                                }
                                                                return (
                                                                    <code
                                                                        className={`font-mono text-xs px-1.5 py-0.5 rounded ${isSelf ? 'bg-white/20 text-blue-50' : 'bg-slate-100 text-pink-600'}`}>{children}
                                                                    </code>
                                                                )
                                                            },
                                                            pre: ({ children }) => <pre className="m-0 bg-transparent">{children}</pre>,
                                                            blockquote: ({ children }) => (
                                                                <blockquote
                                                                    className={`border-l-4 pl-3 py-0.5 my-1.5 italic rounded-r ${isSelf ? 'border-blue-300 bg-white/20 text-blue-50' : 'border-blue-500 bg-slate-100 text-slate-700'}`}>{children}
                                                                </blockquote>
                                                            ),
                                                            p: ({ children }) => <p className="m-0 whitespace-pre-wrap leading-relaxed">{children}</p>,
                                                        }}>
                                                        {formatMessageLinks(extracted.text)}
                                                    </ReactMarkdown>
                                                )}
                                            </div>
                                        )}
                                        {isSelf && (
                                            <span className="[font-size:0.6875rem] text-slate-400 mt-1 [padding:0_0.25rem]">
                                                {msg.sendFailed ? (
                                                    <span className="text-red-500">
                                                        <i className="fa-solid fa-circle-exclamation mr-1" aria-hidden="true" />Không thể gửi ·{' '}
                                                        <button type="button" onClick={() => handleRetrySend(msg.id)} className="bg-transparent border-0 p-0 font-semibold text-red-600 underline underline-offset-2 cursor-pointer hover:text-red-700">Gửi lại</button>
                                                        {' · '}
                                                        <button type="button" onClick={() => dispatch(discardFailedMessage(msg.id))} className="bg-transparent border-0 p-0 font-semibold text-slate-500 underline underline-offset-2 cursor-pointer hover:text-slate-700">Xoá</button>
                                                    </span>
                                                ) : isWaitingToSend ? (
                                                    <><i className="fa-regular fa-clock mr-1" aria-hidden="true" />Đang gửi…</>
                                                ) : (
                                                    <>
                                                        {formatMessageTime(msg.createAt)}
                                                        {isLatestSent && ' · Đã gửi'}
                                                    </>
                                                )}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </>
                )}
            </div>
            <footer className="bg-white [border-top:1px_solid_var(--palette-e2e8f0)] flex flex-col select-none">
                {isNotInRoom ? (
                    <div className="p-4 bg-slate-50 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <i className="fa-solid fa-lock text-slate-400" aria-hidden="true" />
                        <span>Bạn cần tham gia phòng để gửi tin nhắn</span>
                    </div> ) : (
                    <>
                        <div className="flex items-center gap-2 [padding:0.45rem_1.25rem] [border-bottom:1px_solid_var(--palette-f1f5f9)]" role="toolbar" aria-label="Công cụ soạn thảo">
                            <button type="button" onClick={() => toggleFormat('h')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] font-extrabold ${activeFormats['h'] ? 'active' : ''}`} title="Tiêu đề (Heading)">H</button>
                            <button type="button" onClick={() => toggleFormat('b')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [font-weight:900] ${activeFormats['b'] ? 'active' : ''}`} title="In đậm (Ctrl + B)">B</button>
                            <button type="button" onClick={() => toggleFormat('i')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [font-style:italic] [font-family:Georgia,_'Times_New_Roman',_serif] font-semibold ${activeFormats['i'] ? 'active' : ''}`} title="In nghiêng (Ctrl + I)">I</button>
                            <button type="button" onClick={() => toggleFormat('u')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [text-decoration:underline] [text-underline-offset:2px] font-bold ${activeFormats['u'] ? 'active' : ''}`} title="Gạch chân (Ctrl + U)">U</button>
                            <button type="button" onClick={() => toggleFormat('s')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 [font-size:0.9375rem] [text-decoration:line-through] font-bold ${activeFormats['s'] ? 'active' : ''}`} title="Gạch ngang (Strikethrough)">S</button>
                            <button
                                type="button"
                                onClick={() => toggleFormat('align')}
                                className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 ${alignMode !== 'left' ? 'bg-blue-50 text-blue-600' : ''}`}
                                title={`Căn lề (Hiện tại: ${
                                alignMode === 'center' ? 'Giữa' : alignMode === 'right' ? 'Phải' : 'Trái'} - Bấm để chuyển tiếp)`}>
                                {alignMode === 'center' && <i className="fa-solid fa-align-center" aria-hidden="true" />}
                                {alignMode === 'right' && <i className="fa-solid fa-align-right" aria-hidden="true" />}
                                {alignMode === 'left' && <i className="fa-solid fa-align-left" aria-hidden="true" />}
                            </button>
                            <button type="button" onClick={() => toggleFormat('link')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['link'] ? 'active' : ''}`} title="Chèn liên kết">
                                <i className="fa-solid fa-link" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('code')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['code'] ? 'active' : ''}`} title="Chèn mã">
                                <i className="fa-solid fa-code" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('quote')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['quote'] ? 'active' : ''}`} title="Trích dẫn (Quote)">
                                <i className="fa-solid fa-quote-left" aria-hidden="true" />
                            </button>
                            <div className="[width:1px] [height:1.125rem] bg-slate-300 [margin:0_0.375rem]" />
                            <button type="button" onClick={() => toggleFormat('ul')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['ul'] ? 'active' : ''}`} title="Danh sách dấu đầu dòng">
                                <i className="fa-solid fa-list-ul" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('ol')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 hover:text-slate-900 [&.active]:bg-blue-50 [&.active]:text-blue-600 ${activeFormats['ol'] ? 'active' : ''}`} title="Danh sách số">
                                <i className="fa-solid fa-list-ol" aria-hidden="true" />
                            </button>
                        </div>
                        {(previewUrls.length > 0 || selectedDocFiles.length > 0) && (
                            <div className="flex items-center gap-2 p-2 px-4 bg-slate-50 border-b border-slate-200 overflow-x-auto select-none">
                                {previewUrls.map((url, idx) => (
                                    <div key={idx} className="relative group shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-slate-300 bg-black/5">
                                        <img src={url} alt={`Ảnh xem trước ${idx + 1}`} className="w-full h-full object-cover"/>
                                        <button type="button" onClick={() => handleRemoveSelectedFile(idx)} className="absolute top-1 right-1 w-5 h-5 bg-black/60 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer transition border-0 disabled:opacity-50" title="Xóa ảnh này">
                                            <i className="fa-solid fa-xmark" aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                                {selectedDocFiles.map((doc, idx) => {
                                    const iconInfo = getFileIconInfo(doc.name)
                                    return (
                                        <div key={idx} className="relative group shrink-0 flex items-center gap-2 p-2 pr-7 rounded-lg border border-slate-300 bg-white max-w-[200px]">
                                            <div className={`w-8 h-8 rounded flex items-center justify-center text-sm shrink-0 ${iconInfo.bg} ${iconInfo.color}`}>
                                                <i className={iconInfo.icon} aria-hidden="true" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium text-slate-800 truncate m-0" title={doc.name}>
                                                    {doc.name}
                                                </p>
                                                <span className="text-[10px] text-slate-400 block">
                                                    {formatFileSize(doc.size)}
                                                </span>
                                            </div>
                                            <button type="button" onClick={() => handleRemoveSelectedDocFile(idx)} className="absolute top-1 right-1 w-5 h-5 bg-black/60 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer transition border-0 disabled:opacity-50" title="Xóa tệp này">
                                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                                            </button>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 [padding:0.5rem_1rem_0.625rem_1rem] relative">
                            <div className="flex-1 relative flex items-center min-w-0">
                                <textarea ref={textareaRef} value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleKeyDown} onPaste={handlePaste} placeholder={previewUrls.length > 0 || selectedDocFiles.length > 0 ? "Thêm chú thích..." : "Nhập tin nhắn..."} rows={1} spellCheck={false} autoComplete="off" className="w-full min-w-0 min-h-[2.5rem] max-h-32 bg-slate-100 border border-transparent rounded-2xl py-2 px-4 text-[0.84375rem] text-slate-800 outline-none resize-none transition-all duration-150 focus:bg-white focus:border-blue-300 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)] placeholder:text-slate-400" aria-label="Nội dung tin nhắn"/>
                            </div>
                            <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" multiple className="hidden"/>
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50" title="Gửi hình ảnh" aria-label="Gửi hình ảnh">
                                <i className="fa-regular fa-image" aria-hidden="true" />
                            </button>
                            <input type="file" ref={docFileInputRef} onChange={handleDocFileSelect} multiple className="hidden"/>
                            <button type="button" onClick={() => docFileInputRef.current?.click()} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50" title="Đính kèm tệp tin" aria-label="Đính kèm tệp tin">
                                <i className="fa-solid fa-paperclip" aria-hidden="true" />
                            </button>
                            <button
                                ref={stickerButtonRef}
                                type="button"
                                onClick={() => {
                                    setIsStickerPickerOpen((prev) => !prev)
                                    setIsEmojiPickerOpen(false)
                                }}
                                className={`w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900 ${isStickerPickerOpen ? 'bg-blue-50 text-blue-600' : ''}`}
                                title="Nhãn dán"
                                aria-label="Nhãn dán"
                            >
                                <i className="fa-regular fa-note-sticky" aria-hidden="true" />
                            </button>
                            <button
                                ref={emojiButtonRef}
                                type="button"
                                onClick={() => {
                                    setIsEmojiPickerOpen((prev) => !prev)
                                    setIsStickerPickerOpen(false)
                                }}
                                className={`w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 hover:text-slate-900 ${isEmojiPickerOpen ? 'bg-blue-50 text-blue-600' : ''}`}
                                title="Biểu cảm"
                                aria-label="Biểu cảm"
                            >
                                <i className="fa-regular fa-face-smile" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={hasContent ? handleSendMessage : handleSendLike}
                                className={
                                    hasContent
                                        ? "w-9 h-9 rounded-full border-0 [background-color:var(--palette-0d6efd)] text-white flex items-center justify-center text-sm cursor-pointer [box-shadow:0_2px_6px_rgba(13,_110,_253,_0.35)] [transition:all_0.15s_ease] ml-0.5 shrink-0 hover:[background-color:var(--palette-0b5ed7)] hover:[transform:scale(1.08)] active:[transform:scale(0.92)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                                        : "w-8 h-8 rounded-full border-0 bg-transparent text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 flex items-center justify-center text-[1.25rem] cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/40 [transition:all_0.15s_ease] ml-0.5 shrink-0 hover:[transform:scale(1.15)] active:[transform:scale(0.88)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                                }
                                title={hasContent ? 'Gửi tin nhắn' : LIKE_EMOJI_LABEL}
                                aria-label={hasContent ? 'Gửi tin nhắn' : LIKE_EMOJI_LABEL}
                            >
                                <i
                                    className={`fa-solid ${
                                        hasContent
                                            ? 'fa-paper-plane [transform:translate(-1px,_1px)]'
                                            : 'fa-thumbs-up'
                                    }`}
                                    aria-hidden="true"
                                />
                            </button>

                            <EmojiPickerPopover isOpen={isEmojiPickerOpen} onClose={() => setIsEmojiPickerOpen(false)} onEmojiSelect={handleEmojiSelect} triggerRef={emojiButtonRef}/>
                            <StickerPickerPopover isOpen={isStickerPickerOpen} onClose={() => setIsStickerPickerOpen(false)} onStickerSelect={handleStickerSelect} triggerRef={stickerButtonRef}/>
                        </div>
                    </>
                )}
            </footer>
            <ImageModal
                isOpen={lightboxOpen}
                images={lightboxImages}
                initialIndex={lightboxIndex}
                onClose={() => setLightboxOpen(false)}
            />
        </section>
    )
}