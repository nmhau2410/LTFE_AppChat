import { Fragment, useState, useRef, useEffect, useLayoutEffect, useMemo, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from 'react-redux'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import type { RootState } from '@/store'
import { conversationPreviewReplaced, getRoomChatMes, getPeopleChatMes, joinRoom, sendChat, setCurrentChatTarget, retrySendChat, discardFailedMessage, setChatOpen, isPendingMessage, isWithinTimeWindow, parseDateSafe, SEND_CHAT_DELIVERY_FAILED, SEND_CHAT_ALREADY_DELIVERED } from '@/store/slices/chatSlice'
import useOnlineStatusPolling from '@/hooks/useOnlineStatusPolling'
import useSpeechInput, { canSpeech } from '@/hooks/useSpeechInput'
import toast from 'react-hot-toast'
import { createStickerPayload, createEmojiPayload, createReactionPayload, extractMessageContent, isOnlyEmojiMessage, formatFileSize, getFileIconInfo, parseSystemMessage, getMessageSearchText, getMessageCopyText, formatPreviewMessage, getReactionTargetPreview, createPinPayload, createUnpinPayload, createPollPayload, createPollVotePayload, createPollClosePayload, createContactCardPayload, createLocationPayload, createCallPayload, createMessagePayload, formatCallDuration, toMineText, isValidLink, normalizeLink, isPinAction, type PinData, type PollData } from '@/utils/messageUtil'
import ImageModal from '@/components/common/ImageModal.tsx'
import LabelMenu from './LabelMenu'
import HideMessageModal from './HideMessageModal'
import ForwardModal from './ForwardModal'
import CreatePollModal, { type NewPoll } from './CreatePollModal'
import CameraModal from './CameraModal'
import ImageEditorModal from './ImageEditorModal'
import ContactCard from './ContactCard'
import LocationCard from './LocationCard'
import VoiceRecorder from './VoiceRecorder'
import VoicePlayer from './VoicePlayer'
import { uploadVideoToCloudinary } from '@/services/upload/uploadService'
import SendContactCardModal from './SendContactCardModal'
import ReactionListModal from './ReactionListModal'
import { getChatBackgroundStyle } from './BackgroundPickerModal'
import MemberProfileModal from './MemberProfileModal'
import { checkUserOnline } from '@/store/slices/userSlice'
import PollCard, { type PollVoter } from './PollCard'
import SuggestionPopup, { type SuggestionItem } from './SuggestionPopup'
import EmojiPickerPopover from './EmojiPickerPopover'
import StickerPickerPopover from './StickerPickerPopover'
import { Emoji, EmojiStyle } from 'emoji-picker-react'
import { EMOJI_SHORTCUTS, LIKE_EMOJI_UNIFIED, LIKE_EMOJI_LABEL, MAX_PINNED_MESSAGES } from '@/constants/chatConstants'
import { DEFAULT_EFFECTS, findEffect, playMessageEffect, toMessageEffect } from '@/utils/chatEffect'
import type { StickerItem } from '@/data/stickers'
import type { ChatMessageItem } from '@/types/chat'
import { addCustomSticker, getConversationPinKey, getDisplayName, hideMessage, isClearedFromHistory, isHiddenMessage, isRealId, normalizeBlockedName, toggleBlock, toStickerUrl, updateHiddenIds } from '@/store/slices/uiSlice'
import { createRoomId, getCallConfig, getCallKey, getUnseenMissedCalls, isCallEnded, markChatCallsSeen, sendCallEnd, startCall } from '@/store/slices/callSlice'
import { applyFormat, findParent, getActiveFormats, getAlignMode, highlightMentions, toMessageText } from '@/utils/richText'
import useShortcuts from '@/hooks/useShortcuts'
export type HistoryLoader = (options?: { background?: boolean }) => Promise<void>
interface ChatAreaProps {
    isSidebarOpen?: boolean
    onToggleSidebar?: () => void
    onOpenMembers?: () => void
    conversationName?: string
    isGroup?: boolean
    keepHistoryLoading?: boolean
    onHistoryLoaderReady?: (loader: HistoryLoader | null) => void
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
        const parts = timeStr.trim().split(/[ T]/)
        if (parts.length >= 2 && parts[1].length >= 5) {
            return parts[1].slice(0, 5)
        }
        const d = new Date(timeStr)
        if (!Number.isNaN(d.getTime())) {
            const h = String(d.getHours()).padStart(2, '0')
            const m = String(d.getMinutes()).padStart(2, '0')
            return `${h}:${m}`
        }
        return timeStr
    } catch {
        return timeStr
    }
}
function parseMessageDate(timeStr?: string): Date | null {
    if (!timeStr) return null
    const date = new Date(timeStr.trim().replace(' ', 'T'))
    return Number.isNaN(date.getTime()) ? null : date
}
function getLocalDayKey(date: Date): string {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}
function formatDateSeparatorLabel(date: Date, now: Date): string {
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    const dayKey = getLocalDayKey(date)
    if (dayKey === getLocalDayKey(now)) return 'Hôm nay'
    if (dayKey === getLocalDayKey(yesterday)) return 'Hôm qua'
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    return `${day}/${month}/${date.getFullYear()}`
}
function getDateSeparatorLabels(messages: ChatMessageItem[]): Map<number, string> {
    const labels = new Map<number, string>()
    const now = new Date()
    let previousDayKey: string | null = null
    for (const message of messages) {
        const date = parseMessageDate(message.createAt)
        if (!date) continue
        const dayKey = getLocalDayKey(date)
        if (dayKey !== previousDayKey) labels.set(message.id, formatDateSeparatorLabel(date, now))
        previousDayKey = dayKey
    }
    return labels
}
function PushpinIcon() {
    return (
        <svg width="20" height="28" viewBox="0 0 24 34" aria-hidden="true" className="drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]">
            <rect x="11.3" y="19" width="1.4" height="14" rx="0.7" fill="#94a3b8" />
            <path d="M7.5 6.5 L9.3 15.5 H14.7 L16.5 6.5 Z" fill="#b91c1c" />
            <ellipse cx="12" cy="17.2" rx="8" ry="3.4" fill="#dc2626" />
            <ellipse cx="12" cy="16.4" rx="6.8" ry="2.4" fill="#ef4444" />
            <ellipse cx="12" cy="5.2" rx="7" ry="3.6" fill="#dc2626" />
            <ellipse cx="12" cy="4.6" rx="6" ry="2.7" fill="#ef4444" />
            <ellipse cx="9.6" cy="3.9" rx="2.2" ry="1" fill="#ffffff" opacity="0.55" />
        </svg>
    )
}
function findPinnedMessage(messages: ChatMessageItem[], pin: PinData): ChatMessageItem | undefined {
    const senderLower = pin.name.trim().toLowerCase()
    const candidates = messages.filter((m) => !isPendingMessage(m)
        && m.name.trim().toLowerCase() === senderLower
        && (m.createAt === pin.createAt || isWithinTimeWindow(m.createAt, pin.createAt, 10000))
        && getReactionTargetPreview(m.mes) === pin.preview)
    return candidates.find((m) => m.createAt === pin.createAt) ?? candidates[0]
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
interface ComposerDraft {
    html: string
    text: string
    files: File[]
    previewUrls: string[]
    docFiles: File[]
}
const htmlSchema = {
    ...defaultSchema,
    tagNames: [...(defaultSchema.tagNames ?? []).filter((tag) => !['img', 'picture', 'source'].includes(tag)), 'u', 'center'],
    attributes: { ...defaultSchema.attributes, span: [...(defaultSchema.attributes?.span ?? []), 'dataMention'] },
    strip: ['script', 'style', 'iframe'],
}
export default function ChatArea({
                                     isSidebarOpen = true,
                                     onToggleSidebar,
                                     onOpenMembers,
                                     conversationName = '',
                                     isGroup = false,
                                     keepHistoryLoading = false,
                                     onHistoryLoaderReady,
                                 }: ChatAreaProps) {
    const dispatch = useAppDispatch()
    const store = useStore<RootState>()
    const navigate = useNavigate()
    const openComingSoon = (feature: string) => navigate(`/coming-soon?feature=${encodeURIComponent(feature)}`)
    const currentChatTarget = useAppSelector((state) => state.chat.currentChatTarget)
    const roomMessages = useAppSelector((state) => state.chat.messages)
    const messagesStatus = useAppSelector((state) => state.chat.messagesStatus)
    const messagesError = useAppSelector((state) => state.chat.messagesError)
    const messagesPage = useAppSelector((state) => state.chat.messagesPage)
    const hasMoreServerMessages = useAppSelector((state) => state.chat.hasMoreMessages)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const hiddenMessages = useAppSelector((state) => state.ui.hidden)
    const blockedUsers = useAppSelector((state) => state.ui.blocked)
    const nicknames = useAppSelector((state) => state.ui.nicknames)
    const effectOn = useAppSelector((state) => state.ui.effectOn)
    const effects = useAppSelector((state) => state.ui.effects)
    const emojiShortcutOn = useAppSelector((state) => state.ui.emojiShortcutOn)
    const quickReplies = useAppSelector((state) => state.ui.quickReplies)
    const historyClearedAt = useAppSelector((state) => currentChatTarget ? state.ui.historyClearedAt[getConversationPinKey(currentChatTarget.name, currentChatTarget.type)] : undefined)
    const customBackground = useAppSelector((state) => currentChatTarget ? state.ui.backgrounds[getConversationPinKey(currentChatTarget.name, currentChatTarget.type)] : undefined)
    const customBackgroundStyle = getChatBackgroundStyle(customBackground)
    const hasCustomBackground = Boolean(customBackgroundStyle)
    const visibleMessages = useMemo(() => {
        const shownEndIds = new Set<string>()
        const currentLower = currentUser?.trim().toLowerCase() ?? ''
        return roomMessages.filter((m) => {
            if (isHiddenMessage(hiddenMessages, m) || isClearedFromHistory(historyClearedAt, m.createAt)) return false
            const senderLower = normalizeBlockedName(m.name)
            if (senderLower && senderLower !== currentLower && blockedUsers.includes(senderLower)) return false
            const sys = parseSystemMessage(m.mes)
            if (sys.isSystem && sys.action === 'call_end' && typeof sys.raw?.roomId === 'string') {
                if (shownEndIds.has(sys.raw.roomId)) return false
                shownEndIds.add(sys.raw.roomId)
            }
            return !(sys.isSystem && (sys.action === 'reaction' || sys.action === 'poll_vote' || sys.action === 'call_join' || sys.action === 'call_leave'))
        })
    }, [roomMessages, hiddenMessages, blockedUsers, currentUser, historyClearedAt])
    useEffect(() => {if (hiddenMessages.some((h) => !isRealId(h.id))) dispatch(updateHiddenIds(roomMessages))}, [roomMessages, hiddenMessages, dispatch])
    const isOlderHistoryCleared = roomMessages.length > 0 && isClearedFromHistory(historyClearedAt, roomMessages[0].createAt)
    const hasMoreMessages = hasMoreServerMessages && !isOlderHistoryCleared
    const INVITE_EXPIRE_MS = 24 * 60 * 60 * 1000
    const [now, setNow] = useState(() => Date.now())
    const [reactionModalState, setReactionModalState] = useState<{ messageId: number; initialEmoji?: string } | null>(null)
    const { calls, callMembers, callJoins, callEnds } = useMemo(() => {
        const list: { roomId: string; caller: string }[] = []
        const members = new Map<string, string[]>()
        const joins = new Map<string, Map<string, number>>()
        const ends = new Map<string, number>()
        roomMessages.forEach((m) => {
            const sys = parseSystemMessage(m.mes)
            const roomId = sys.raw?.roomId
            if (!sys.isSystem || typeof roomId !== 'string') return
            const time = parseDateSafe(m.createAt)
            const name = m.name.trim().toLowerCase()
            if (sys.action === 'call') list.push({ roomId, caller: name })
            const others = (members.get(roomId) ?? []).filter((n) => n !== m.name)
            if (sys.action === 'call_join') {
                members.set(roomId, [...others, m.name])
                const join = joins.get(roomId) ?? new Map<string, number>()
                if (!join.has(name) || time < (join.get(name) ?? 0)) join.set(name, time)
                joins.set(roomId, join)
            }
            if (sys.action === 'call_leave') members.set(roomId, others)
            if (sys.action === 'call_end') {
                members.set(roomId, [])
                if (!ends.has(roomId) || time < (ends.get(roomId) ?? 0)) ends.set(roomId, time)
            }
        })
        return { calls: list, callMembers: members, callJoins: joins, callEnds: ends }
    }, [roomMessages])
    const getAnswered = (roomId: string, caller: string) => [...(callJoins.get(roomId) ?? [])].filter(([name]) => name !== caller.trim().toLowerCase()).map(([, time]) => time)
    const isRoomEnded = (roomId: string, caller: string) => isCallEnded(roomId, now, { hasEnd: callEnds.has(roomId), hasAnswer: getAnswered(roomId, caller).length > 0, allLeft: callMembers.get(roomId)?.length === 0 })
    const hasLiveCall = calls.some((c) => !isRoomEnded(c.roomId, c.caller))
    useEffect(() => {const timer = setInterval(() => setNow(Date.now()), hasLiveCall ? 10000 : 60000); return () => clearInterval(timer)}, [hasLiveCall])
    const callSeenKey = currentChatTarget ? getCallKey(currentChatTarget.name, currentChatTarget.type) : ''
    const callState = useAppSelector((state) => state.call)
    useEffect(() => {
        const missed = getUnseenMissedCalls(callState, currentUser, Date.now()).filter((r) => getCallKey(r.record.name, r.record.type) === callSeenKey)
        if (missed.length > 0) dispatch(markChatCallsSeen({ key: callSeenKey, time: Math.max(Date.now(), ...missed.map((r) => r.endTime)) }))
    }, [callState, callSeenKey, currentUser, now, dispatch])
    const dateSeparatorLabels = getDateSeparatorLabels(visibleMessages)
    const latestSentOwnMessageId = [...visibleMessages].reverse().find((m) => m.name === currentUser && !isPendingMessage(m))?.id
    const userOnlineMap = useAppSelector((state) => state.user.userOnlineMap)
    const roomUsers = useAppSelector((state) => state.chat.roomUsers)
    const groupAvatars = useAppSelector((state) => state.chat.groupAvatars)
    const conversations = useAppSelector((state) => state.chat.conversations)
    const joinedRooms = useMemo(() => new Set(conversations.filter((c) => c.type === 1).map((c) => c.name.trim().toLowerCase())), [conversations])
    const uploadProgressMap = useAppSelector((state) => state.chat.uploadProgressMap)
    const activeName = currentChatTarget?.name ?? conversationName
    const isGroupChat = currentChatTarget ? currentChatTarget.type === 1 : isGroup
    const isSelfChat = !isGroupChat && Boolean(currentUser && activeName.toLowerCase() === currentUser.toLowerCase())
    const isBlocked = !isGroupChat && !isSelfChat && Boolean(activeName && blockedUsers.includes(normalizeBlockedName(activeName)))
    const isNotInRoom = isGroupChat && messagesError === 'Room not found or You not in room'
    const isOnline = !isGroupChat && !isSelfChat && activeName ? Boolean(userOnlineMap[activeName.trim()]) : false
    const currentGroupAvatar = isGroupChat ? groupAvatars[activeName] : undefined
    const headerDisplayName = isSelfChat ? 'Cloud của tôi' : isGroupChat ? activeName : getDisplayName(nicknames, activeName)
    const hasHeaderNickname = !isSelfChat && !isGroupChat && Boolean(headerDisplayName && headerDisplayName !== activeName.trim())
    const [profileName, setProfileName] = useState<string | null>(null)
    const openProfile = (name: string) => {
        setProfileName(name.trim())
        dispatch(checkUserOnline(name.trim()))
    }
    const profileIndex = profileName && isGroupChat ? roomUsers.findIndex((u) => u.name.trim().toLowerCase() === profileName.toLowerCase()) : -1
    const headerPalette = getAvatarPalette(activeName)
    const headerInitial = getInitial(headerDisplayName || activeName)
    const [inputValue, setInputValue] = useState('')
    const [loadingMore, setLoadingMore] = useState(false)
    const [alignMode, setAlignMode] = useState<'left' | 'center' | 'right'>('left')
    const [activeFormats, setActiveFormats] = useState<{ [key: string]: boolean }>({})
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [showCamera, setShowCamera] = useState(false)
    const [previewUrls, setPreviewUrls] = useState<string[]>([])
    const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null)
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
    const editorRef = useRef<HTMLDivElement>(null)
    const draftHtmlRef = useRef('')
    const savedRangeRef = useRef<Range | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const docFileInputRef = useRef<HTMLInputElement>(null)
    const emojiButtonRef = useRef<HTMLButtonElement>(null)
    const stickerButtonRef = useRef<HTMLButtonElement>(null)
    const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false)
    const [isStickerPickerOpen, setIsStickerPickerOpen] = useState(false)

    const updateDraft = () => {
        const editor = editorRef.current
        if (!editor) return
        draftHtmlRef.current = editor.innerHTML
        setInputValue(toMessageText(editor))
    }
    const [suggestionTrigger, setSuggestionTrigger] = useState<{ kind: 'mention' | 'quickReply'; query: string } | null>(null)
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0)
    const suggestionRangeRef = useRef<Range | null>(null)
    const closeSuggestions = () => {
        suggestionRangeRef.current = null
        setSuggestionTrigger(null)
    }
    const detectSuggestionTrigger = () => {
        const editor = editorRef.current
        const selection = window.getSelection()
        const caretNode = selection?.anchorNode
        if (!editor || !selection || !selection.isCollapsed || !caretNode || caretNode.nodeType !== Node.TEXT_NODE || !editor.contains(caretNode)) {
            closeSuggestions()
            return
        }
        const caretOffset = selection.anchorOffset
        const triggerRange = document.createRange()
        triggerRange.setStart(editor, 0)
        triggerRange.setEnd(caretNode, caretOffset)
        const quickReplyMatch = /^\/(.*)$/.exec(triggerRange.toString())
        const mentionMatch = quickReplyMatch ? null : /(?:^|\s)@(\S*)$/.exec((caretNode.textContent ?? '').slice(0, caretOffset))
        if (!quickReplyMatch && !mentionMatch) {
            closeSuggestions()
            return
        }
        const kind = quickReplyMatch ? 'quickReply' : 'mention'
        const query = quickReplyMatch ? quickReplyMatch[1] : mentionMatch![1]
        if (kind === 'mention') triggerRange.setStart(caretNode, caretOffset - query.length - 1)
        suggestionRangeRef.current = triggerRange
        if (kind !== suggestionTrigger?.kind || query !== suggestionTrigger.query) setActiveSuggestionIndex(0)
        setSuggestionTrigger({ kind, query })
    }
    const applyEmojiShortcut = () => {
        if (!emojiShortcutOn) return
        const selection = window.getSelection()
        if (!selection || !selection.isCollapsed) return
        const caretNode = selection.anchorNode
        const caretOffset = selection.anchorOffset
        if (!caretNode || caretNode.nodeType !== Node.TEXT_NODE || caretOffset < 2) return
        const textBefore = (caretNode.textContent ?? '').slice(0, caretOffset)
        if (!textBefore.endsWith(' ') && !textBefore.endsWith('\u00A0')) return
        const withoutSpace = textBefore.slice(0, -1)
        const match = /(?:^|[\s\u00A0])(\S+)$/.exec(withoutSpace)
        if (!match) return
        const token = match[1]
        const shortcutEmoji = EMOJI_SHORTCUTS[token]
        if (!shortcutEmoji) return
        const tokenStart = caretOffset - 1 - token.length
        const replaceRange = document.createRange()
        replaceRange.setStart(caretNode, tokenStart)
        replaceRange.setEnd(caretNode, caretOffset)
        selection.removeAllRanges()
        selection.addRange(replaceRange)
        document.execCommand('insertText', false, `${shortcutEmoji} `)
    }
    const handleEditorInput = () => {
        applyEmojiShortcut()
        updateDraft()
        detectSuggestionTrigger()
    }
    const insertSuggestion = (text: string) => {
        const editor = editorRef.current
        const triggerRange = suggestionRangeRef.current
        const selection = window.getSelection()
        closeSuggestions()
        if (!editor || !triggerRange || !selection) return
        editor.focus()
        selection.removeAllRanges()
        selection.addRange(triggerRange)
        document.execCommand('insertText', false, text)
        updateDraft()
    }
    const setEditorHtml = (html: string) => {
        draftHtmlRef.current = html
        savedRangeRef.current = null
        if (editorRef.current) editorRef.current.innerHTML = html
    }

    const handleEmojiSelect = (emoji: string) => {
        const editor = editorRef.current
        if (!editor) return
        editor.focus()
        const selection = window.getSelection()
        if (selection && savedRangeRef.current) {
            selection.removeAllRanges()
            selection.addRange(savedRangeRef.current)
        }
        document.execCommand('insertText', false, emoji)
        updateDraft()
    }
    const speechRef = useRef<{ node: Text; prefix: string } | null>(null)
    const speech = useSpeechInput((text) => {
        const cur = speechRef.current
        if (!cur || !editorRef.current?.contains(cur.node)) return false
        cur.node.textContent = cur.prefix + text
        updateDraft()
    })
    const toggleSpeech = () => {
        if (speech.listening) return speech.stop()
        const editor = editorRef.current
        if (!editor) return
        const last = editor.textContent ?? ''
        if (!last.trim()) editor.innerHTML = ''
        const node = document.createTextNode('')
        editor.appendChild(node)
        speechRef.current = { node, prefix: last.trim() && !/\s$/.test(last) ? ' ' : '' }
        speech.start()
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
        const replyTo = activeReply ? { name: activeReply.name, preview: activeReply.preview } : undefined
        setReplyTarget(null)
        const payload = createStickerPayload(sticker.url, sticker.name, replyTo)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Gửi nhãn dán thất bại'))
    }
    const [recordKey, setRecordKey] = useState('')
    const handleSendVoice = (file: File, duration: number) => {
        setRecordKey('')
        const target = currentChatTarget ?? undefined
        const replyTo = activeReply ? { name: activeReply.name, preview: activeReply.preview } : undefined
        setReplyTarget(null)
        const id = toast.loading('Đang gửi tin nhắn thoại…')
        uploadVideoToCloudinary(file).then((url) => dispatch(sendChat({ text: createMessagePayload('', [{ type: 'audio', url, duration }], replyTo), target })).unwrap()).then(() => toast.dismiss(id)).catch((err) => { toast.dismiss(id); notifySendFailed(err, 'Gửi tin nhắn thoại thất bại') })
    }

    const previewUrlsRef = useRef<string[]>([])
    useEffect(() => {
        previewUrlsRef.current = previewUrls
    }, [previewUrls])
    const composerDraftsRef = useRef(new Map<string, ComposerDraft>())
    useEffect(() => {
        const composerDrafts = composerDraftsRef.current
        return () => {
            previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
            composerDrafts.forEach((draft) => draft.previewUrls.forEach((url) => URL.revokeObjectURL(url)))
        }
    }, [])
    const MAX_VIDEO_SIZE = 50 * 1024 * 1024
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        if (files.length === 0) return
        const mediaFiles = files.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))
        if (mediaFiles.length === 0) {
            toast.error('Vui lòng chọn file hình ảnh hoặc video')
            return
        }
        const oversizedVideo = mediaFiles.find((f) => f.type.startsWith('video/') && f.size > MAX_VIDEO_SIZE)
        if (oversizedVideo) {
            toast.error(`Video "${oversizedVideo.name}" vượt quá dung lượng tối đa 50MB!`)
            return
        }
        const newPreviews = mediaFiles.map((file) => URL.createObjectURL(file))
        setSelectedFiles((prev) => [...prev, ...mediaFiles])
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
        setEditingImageIndex(null)
    }
    const handleSaveEditedImage = (editedFile: File) => {
        if (editingImageIndex === null) return
        const idx = editingImageIndex
        if (previewUrls[idx]) {
            URL.revokeObjectURL(previewUrls[idx])
        }
        const nextUrl = URL.createObjectURL(editedFile)
        setSelectedFiles((prev) => prev.map((f, i) => (i === idx ? editedFile : f)))
        setPreviewUrls((prev) => prev.map((u, i) => (i === idx ? nextUrl : u)))
        setEditingImageIndex(null)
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
    const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
        e.preventDefault()
        const text = e.clipboardData?.getData('text/plain')
        if (text) {
            document.execCommand('insertText', false, text)
            updateDraft()
        }
        const items = e.clipboardData?.items
        if (!items) return
        const mediaFiles: File[] = []
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith('image/') || items[i].type.startsWith('video/')) {
                const file = items[i].getAsFile()
                if (file) {
                    if (file.type.startsWith('video/') && file.size > MAX_VIDEO_SIZE) {
                        toast.error(`Video "${file.name}" vượt quá dung lượng tối đa 50MB!`)
                        continue
                }
                    mediaFiles.push(file)
            }
        }
        }
        if (mediaFiles.length > 0) {
            const newPreviews = mediaFiles.map((file) => URL.createObjectURL(file))
            setSelectedFiles((prev) => [...prev, ...mediaFiles])
            setPreviewUrls((prev) => [...prev, ...newPreviews])
        }
    }
    useEffect(() => {
        dispatch(setChatOpen(true))
        return () => {
            dispatch(setChatOpen(false))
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
    useOnlineStatusPolling(isGroupChat || isSelfChat ? [] : [activeName])
    const conversationKey = `${isGroupChat ? 1 : 0}-${activeName?.trim().toLowerCase() ?? ''}`
    const playedEffectIdsRef = useRef<Set<number>>(new Set())
    const lastPlayedSigRef = useRef<{ sig: string; at: number } | null>(null)
    useEffect(() => {
        playedEffectIdsRef.current.clear()
        lastPlayedSigRef.current = null
    }, [conversationKey])
    const lastVisibleMessage = visibleMessages[visibleMessages.length - 1]
    useEffect(() => {
        if (!effectOn || !lastVisibleMessage) return
        if (playedEffectIdsRef.current.has(lastVisibleMessage.id)) return
        const msgTime = parseDateSafe(lastVisibleMessage.createAt)
        if (!msgTime || Date.now() - msgTime > 10_000) return
        if (parseSystemMessage(lastVisibleMessage.mes).isSystem) return
        const extracted = extractMessageContent(lastVisibleMessage.mes)
        if (extracted.hasAttachments || !extracted.text.trim()) return
        const found = extracted.effect ? null : findEffect(extracted.text, effects)
        const effect = extracted.effect ?? (found ? toMessageEffect(found) : null)
        if (!effect) return
        const sig = `${lastVisibleMessage.name}|${lastVisibleMessage.mes}`
        const nowTs = Date.now()
        if (lastPlayedSigRef.current && lastPlayedSigRef.current.sig === sig && nowTs - lastPlayedSigRef.current.at < 10_000) {
            playedEffectIdsRef.current.add(lastVisibleMessage.id)
            return
        }
        playedEffectIdsRef.current.add(lastVisibleMessage.id)
        lastPlayedSigRef.current = { sig, at: nowTs }
        playMessageEffect(effect)
    }, [lastVisibleMessage, effectOn, effects])
    const latestComposerRef = useRef<Omit<ComposerDraft, 'html'>>({ text: '', files: [], previewUrls: [], docFiles: [] })
    useLayoutEffect(() => {
        latestComposerRef.current = { text: inputValue, files: selectedFiles, previewUrls, docFiles: selectedDocFiles }
    }, [inputValue, selectedFiles, previewUrls, selectedDocFiles])
    const draftConversationKeyRef = useRef(conversationKey)
    useLayoutEffect(() => {
        const previousKey = draftConversationKeyRef.current
        if (previousKey === conversationKey) return
        draftConversationKeyRef.current = conversationKey
        const drafts = composerDraftsRef.current
        const leavingDraft: ComposerDraft = { ...latestComposerRef.current, html: draftHtmlRef.current }
        if (leavingDraft.text.trim() || leavingDraft.files.length > 0 || leavingDraft.docFiles.length > 0) {
            drafts.set(previousKey, leavingDraft)
        } else {
            drafts.delete(previousKey)
        }
        const nextDraft = drafts.get(conversationKey)
        drafts.delete(conversationKey)
        suggestionRangeRef.current = null
        savedRangeRef.current = null
        draftHtmlRef.current = nextDraft?.html ?? ''
        if (editorRef.current) editorRef.current.innerHTML = draftHtmlRef.current
        setSuggestionTrigger(null)
        setInputValue(nextDraft?.text ?? '')
        setSelectedFiles(nextDraft?.files ?? [])
        setPreviewUrls(nextDraft?.previewUrls ?? [])
        setSelectedDocFiles(nextDraft?.docFiles ?? [])
    }, [conversationKey])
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
    const REACTION_EMOJIS = useMemo(() => [
        { unified: '1f44d', label: 'Thích' },
        { unified: '2764-fe0f', label: 'Yêu thích' },
        { unified: '1f602', label: 'Haha' },
        { unified: '1f62e', label: 'Wow' },
        { unified: '1f622', label: 'Buồn' },
        { unified: '1f621', label: 'Phẫn nộ' },
            ].map((item) => ({...item, emoji: String.fromCodePoint(...item.unified.split('-').map((code) => parseInt(code, 16))),})), [],)
    const reactionsByMessageId = useMemo(() => {
        const userReactionMap = new Map<number, Map<string, { displayName: string; emoji: string }>>()
        const targetPreviewCache = new Map<number, string>()
        const getCachedPreview = (m: ChatMessageItem) => {
            let p = targetPreviewCache.get(m.id)
            if (p === undefined) {
                p = getReactionTargetPreview(m.mes)
                targetPreviewCache.set(m.id, p)
            }
            return p
        }
        for (const msg of roomMessages) {
            const sys = parseSystemMessage(msg.mes)
            if (!sys.isSystem || sys.action !== 'reaction' || !sys.target) continue
            const targetNameLower = sys.target.name.trim().toLowerCase()
            if (!targetNameLower) continue
            const candidates = visibleMessages.filter((m) => m.name.trim().toLowerCase() === targetNameLower && getCachedPreview(m) === sys.target!.preview && (m.createAt === sys.target!.createAt || isWithinTimeWindow(m.createAt, sys.target!.createAt, 10000)),)
            if (candidates.length === 0) continue
            const exactMatch = candidates.find((m) => m.createAt === sys.target!.createAt)
            const matchedMsg = exactMatch ?? candidates.reduce((best, curr) => {
                    const targetTime = parseDateSafe(sys.target!.createAt)
                    const bestDiff = Math.abs(parseDateSafe(best.createAt) - targetTime)
                    const currDiff = Math.abs(parseDateSafe(curr.createAt) - targetTime)
                    return currDiff < bestDiff ? curr : best
                })
            let perMessage = userReactionMap.get(matchedMsg.id)
            if (!perMessage) {
                perMessage = new Map()
                userReactionMap.set(matchedMsg.id, perMessage)
            }
            const reactorDisplay = msg.name.trim() || 'Người dùng'
            perMessage.set(reactorDisplay.toLowerCase(), {
                displayName: reactorDisplay,
                emoji: sys.emoji ?? '',
            })
        }
        const result = new Map<number,
            {
                groups: Array<{ emoji: string; unified?: string; count: number; users: string[]; reactedByMe: boolean }>
                myReaction: string
            }>()
        const currentLower = currentUser?.trim().toLowerCase() ?? ''
        const unifiedByEmoji = new Map(REACTION_EMOJIS.map((r) => [r.emoji, r.unified]))
        userReactionMap.forEach((perUser, msgId) => {
            const grouped = new Map<string, { users: string[]; reactedByMe: boolean }>()
            let myReaction = ''
            perUser.forEach((entry, reactorLower) => {
                if (!entry.emoji) return
                if (currentLower && reactorLower === currentLower) {
                    myReaction = entry.emoji
                }
                const existing = grouped.get(entry.emoji)
                if (existing) {
                    existing.users.push(entry.displayName)
                    if (currentLower && reactorLower === currentLower) existing.reactedByMe = true
                } else {
                    grouped.set(entry.emoji, {
                        users: [entry.displayName],
                        reactedByMe: Boolean(currentLower && reactorLower === currentLower),
                    })
                }
            })
            if (grouped.size > 0) {
                const groups = Array.from(grouped.entries()).map(([emoji, info]) => ({
                        emoji,
                        unified: unifiedByEmoji.get(emoji),
                        count: info.users.length,
                        users: info.users,
                        reactedByMe: info.reactedByMe,
                    })).sort((a, b) => b.count - a.count)
                result.set(msgId, { groups, myReaction })
            }
        })
        return result
    }, [roomMessages, visibleMessages, currentUser, REACTION_EMOJIS])
    const pinnedMessages = useMemo(() => {
        const activePins = new Map<string, { pin: PinData; pinnedBy: string }>()
        for (const msg of roomMessages) {
            const sys = parseSystemMessage(msg.mes)
            if (!sys.pin || isClearedFromHistory(historyClearedAt, msg.createAt)) continue
            if (sys.action === 'pin_message') {
                activePins.set(sys.pin.pinId, { pin: sys.pin, pinnedBy: msg.name })
            } else {
                activePins.delete(sys.pin.pinId)
            }
        }
        return Array.from(activePins.values()).reverse().map((entry) => ({ ...entry, messageId: findPinnedMessage(visibleMessages, entry.pin)?.id }))
    }, [roomMessages, visibleMessages, historyClearedAt])
    const pinIdByMessageId = useMemo(() => {
        const pinIds = new Map<number, string>()
        pinnedMessages.forEach((entry) => {
            if (entry.messageId !== undefined && !pinIds.has(entry.messageId)) pinIds.set(entry.messageId, entry.pin.pinId)
        })
        return pinIds
    }, [pinnedMessages])
    const latestPin = pinnedMessages[0]
    const groupOwnerName = isGroupChat ? roomUsers[0]?.name.trim().toLowerCase() : undefined
    const currentUserLower = currentUser?.trim().toLowerCase()
    const mentionableNames = useMemo(() => (isGroupChat && !isNotInRoom ? roomUsers.map((user) => user.name.trim()).filter(Boolean) : []), [isGroupChat, isNotInRoom, roomUsers])
    const normalizedSuggestionQuery = suggestionTrigger?.query.toLowerCase() ?? ''
    const getMentionSuggestions = (): SuggestionItem[] => mentionableNames
        .filter((name) => name.toLowerCase() !== currentUserLower && name.toLowerCase().includes(normalizedSuggestionQuery))
        .sort((a, b) => Number(!a.toLowerCase().startsWith(normalizedSuggestionQuery)) - Number(!b.toLowerCase().startsWith(normalizedSuggestionQuery)))
        .slice(0, 8)
        .map((name) => ({ id: name, label: name, badge: name.charAt(0).toUpperCase() }))
    const getQuickReplySuggestions = (): SuggestionItem[] => quickReplies
        .filter((quickReply) => quickReply.text.toLowerCase().includes(normalizedSuggestionQuery.trim()))
        .map((quickReply) => ({ id: quickReply.id, label: quickReply.text }))
    const suggestionItems: SuggestionItem[] = !suggestionTrigger ? [] : suggestionTrigger.kind === 'mention' ? getMentionSuggestions() : getQuickReplySuggestions()
    const isSuggestionOpen = suggestionItems.length > 0
    const handleSelectSuggestion = (item: SuggestionItem) => insertSuggestion(suggestionTrigger?.kind === 'mention' ? `@${item.label} ` : item.label)
    const isGroupOwner = Boolean(currentUserLower && currentUserLower === groupOwnerName)
    const { pollVotesById, closedPollIds } = useMemo(() => {
        const votesByPoll = new Map<string, Map<string, PollVoter>>()
        const creatorByPoll = new Map<string, string>()
        const closedPolls = new Set<string>()
        for (const msg of roomMessages) {
            if (msg.sendFailed) continue
            const sys = parseSystemMessage(msg.mes)
            const senderLower = msg.name.trim().toLowerCase()
            if (sys.poll) {
                creatorByPoll.set(sys.poll.pollId, senderLower)
            } else if (sys.closedPollId && creatorByPoll.has(sys.closedPollId) && (creatorByPoll.get(sys.closedPollId) === senderLower || senderLower === groupOwnerName)) {
                closedPolls.add(sys.closedPollId)
            } else if (sys.vote && !closedPolls.has(sys.vote.pollId)) {
                const voterName = msg.name.trim() || 'Người dùng'
                const pollVotes = votesByPoll.get(sys.vote.pollId) ?? new Map<string, PollVoter>()
                pollVotes.set(voterName.toLowerCase(), { displayName: voterName, choices: sys.vote.choices })
                votesByPoll.set(sys.vote.pollId, pollVotes)
            }
        }
        return { pollVotesById: votesByPoll, closedPollIds: closedPolls }
    }, [roomMessages, groupOwnerName])
    const getPollVoters = (poll: PollData): PollVoter[] => {
        const pollVotes = pollVotesById.get(poll.pollId)
        if (!pollVotes) return []
        return Array.from(pollVotes.values()).map((voter) => {
            const validChoices = voter.choices.filter((choice) => choice < poll.options.length)
            return { ...voter, choices: poll.multi ? validChoices : validChoices.slice(0, 1) }
        })
    }
    const [showCreatePoll, setShowCreatePoll] = useState(false)
    const [showContactCard, setShowContactCard] = useState(false)
    const [messageMenu, setMessageMenu] = useState<{ key: string; id: number; up?: boolean } | null>(null)
    const [showHideModal, setShowHideModal] = useState(false)
    const [hideTarget, setHideTarget] = useState<ChatMessageItem | null>(null)
    const [forwardMessage, setForwardMessage] = useState<string | null>(null)
    const handleHideMessage = () => {
        if (hideTarget) {
            const target = { id: hideTarget.id, name: hideTarget.name, to: hideTarget.to, mes: hideTarget.mes, createAt: hideTarget.createAt }
            dispatch(hideMessage(target))
            const shown = roomMessages.filter((m) => !isPendingMessage(m) && !isHiddenMessage([...hiddenMessages, target], m))
            const last = roomMessages.filter((m) => !isPendingMessage(m)).at(-1)
            if (currentChatTarget && last && isHiddenMessage([target], last)) {
                dispatch(conversationPreviewReplaced({ conversation: { name: currentChatTarget.name, type: currentChatTarget.type }, message: shown.at(-1) }))
            }
            toast.success('Đã ẩn tin nhắn')
        }
        setHideTarget(null)
        setShowHideModal(false)
    }
    const [reactionPicker, setReactionPicker] = useState<{ key: string; id: number } | null>(null)
    const [replyTarget, setReplyTarget] = useState<{ key: string; name: string; preview: string } | null>(null)
    const activeReply = replyTarget?.key === conversationKey ? replyTarget : null
    const openMenuMessageId = messageMenu?.key === conversationKey ? messageMenu.id : null
    const openReactionMessageId = reactionPicker?.key === conversationKey ? reactionPicker.id : null
    const toggleMessageMenu = (id: number, button: HTMLElement) => {
        setReactionPicker(null)
        const bottom = messagesContainerRef.current?.getBoundingClientRect().bottom ?? window.innerHeight
        const up = bottom - button.getBoundingClientRect().bottom < 300
        setMessageMenu((prev) => (prev?.key === conversationKey && prev.id === id ? null : { key: conversationKey, id, up }))
    }
    const closeMessageMenu = () => {
        setMessageMenu(null)
    }
    const handleReplyMessage = (msg: ChatMessageItem) => {
        closeMessageMenu()
        const preview = formatPreviewMessage(msg.mes) || 'Tin nhắn'
        setReplyTarget({
            key: conversationKey,
            name: msg.name,
            preview,
        })
        editorRef.current?.focus()
    }
    const toggleReactionPicker = (id: number) => {
        setMessageMenu(null)
        setReactionPicker((prev) => (prev?.key === conversationKey && prev.id === id ? null : { key: conversationKey, id }))
    }
    const handleSelectReaction = (targetMsg: ChatMessageItem, emoji: string) => {
        setReactionPicker(null)
        const currentMyReaction = reactionsByMessageId.get(targetMsg.id)?.myReaction ?? ''
        const nextEmoji = currentMyReaction === emoji ? '' : emoji
        const payload = createReactionPayload(currentUser || 'Người dùng', nextEmoji, {
            name: targetMsg.name,
            createAt: targetMsg.createAt,
            preview: getReactionTargetPreview(targetMsg.mes),
        })
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Thả cảm xúc thất bại'))
    }
    const handlePinMessage = (targetMsg: ChatMessageItem) => {
        closeMessageMenu()
        if (pinnedMessages.length >= MAX_PINNED_MESSAGES) {
            toast.error(`Chỉ được ghim tối đa ${MAX_PINNED_MESSAGES} tin nhắn. Hãy bỏ ghim bớt để ghim tin mới.`)
            return
        }
        const payload = createPinPayload(currentUser || 'Người dùng', {
            pinId: crypto.randomUUID(),
            name: targetMsg.name,
            createAt: targetMsg.createAt,
            preview: getReactionTargetPreview(targetMsg.mes),
        })
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Ghim tin nhắn thất bại'))
    }
    const handleUnpinMessage = (pinId: string) => {
        closeMessageMenu()
        const payload = createUnpinPayload(currentUser || 'Người dùng', pinId)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Bỏ ghim tin nhắn thất bại'))
    }
    const handleCreatePoll = (newPoll: NewPoll) => {
        setShowCreatePoll(false)
        const creator = currentUser || 'Người dùng'
        const payload = createPollPayload(creator, { pollId: `${Date.now()}-${creator}`, ...newPoll })
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Tạo bình chọn thất bại'))
    }
    const handleSendContactCard = (user: string) => {
        setShowContactCard(false)
        dispatch(sendChat(createContactCardPayload(user))).unwrap().catch((err) => notifySendFailed(err, 'Gửi danh thiếp thất bại'))
    }
    const [showMore, setShowMore] = useState(false)
    const [locating, setLocating] = useState(false)
    const handleSendLocation = () => {
        if (!navigator.geolocation) return toast.error('Trình duyệt không hỗ trợ lấy vị trí')
        if (locating) return
        setLocating(true)
        const target = currentChatTarget ?? undefined
        navigator.geolocation.getCurrentPosition((pos) => {
            setLocating(false)
            const payload = createLocationPayload(currentUser || 'Người dùng', Number(pos.coords.latitude.toFixed(6)), Number(pos.coords.longitude.toFixed(6)))
            dispatch(sendChat({ text: payload, target })).unwrap().catch((err) => notifySendFailed(err, 'Gửi vị trí thất bại'))
        }, (err) => {
            setLocating(false)
            toast.error(err.code === err.PERMISSION_DENIED ? 'Bạn đã từ chối quyền vị trí. Hãy cho phép trong cài đặt trình duyệt.' : 'Không lấy được vị trí, thử lại sau')
        }, { enableHighAccuracy: true, timeout: 15000 })
    }
    const handleEndPoll = (poll: PollData) => {
        const payload = createPollClosePayload(currentUser || 'Người dùng', poll)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Kết thúc bình chọn thất bại'))
    }
    const handleVotePoll = (pollId: string, choices: number[]) => {
        const payload = createPollVotePayload(currentUser || 'Người dùng', { pollId, choices })
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Bình chọn thất bại'))
    }
    const [pinListKey, setPinListKey] = useState<string | null>(null)
    const isPinListOpen = pinListKey === conversationKey && pinnedMessages.length > 0
    const togglePinList = () => setPinListKey(isPinListOpen ? null : conversationKey)
    const [highlightedMessageId, setHighlightedMessageId] = useState<number | null>(null)
    const scrollToMessage = (messageId: number) => {
        const element = messagesContainerRef.current?.querySelector(`[data-message-id="${messageId}"]`)
        if (!element) return false
        element.scrollIntoView({ block: 'center', behavior: 'smooth' })
        setHighlightedMessageId(messageId)
        return true
    }
    const jumpToPinnedMessage = async (entry: { pin: PinData; messageId?: number }) => {
        setPinListKey(null)
        if (entry.messageId !== undefined && scrollToMessage(entry.messageId)) return
        const targetTime = parseDateSafe(entry.pin.createAt)
        if (!targetTime) {
            toast('Không tìm thấy tin nhắn')
            return
        }
        await loadOlderPages((list) =>
            Boolean(findPinnedMessage(list, entry.pin)) || list.some((m) => {
                const t = parseDateSafe(m.createAt)
                return t > 0 && t < targetTime - 60_000
            }),
        )
        await new Promise((resolve) => setTimeout(resolve, 100))
        toast.dismiss('jump-pin')
        const found = findPinnedMessage(visibleRef.current, entry.pin)
        if (!found || !scrollToMessage(found.id)) {
            toast('Không tìm thấy tin nhắn')
        }
    }
    useEffect(() => {
        if (highlightedMessageId === null) return
        const timer = setTimeout(() => setHighlightedMessageId(null), 2000)
        return () => clearTimeout(timer)
    }, [highlightedMessageId])
    useEffect(() => {
        if (!isPinListOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (!(e.target as HTMLElement).closest('[data-pin-list]')) setPinListKey(null)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [isPinListOpen])
    const handleCopyMessage = async (text: string) => {
        setMessageMenu(null)
        try {
            await navigator.clipboard.writeText(text)
            toast.success('Đã sao chép')
        } catch {
            toast.error('Không thể sao chép nội dung')
        }
    }
    useEffect(() => {
        if (openMenuMessageId === null) return
        const handleClickOutside = (e: MouseEvent) => {
            if (!(e.target as HTMLElement).closest('[data-message-menu]')) setMessageMenu(null)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [openMenuMessageId])
    useEffect(() => {
        if (openReactionMessageId === null) return
        const handleClickOutside = (e: MouseEvent) => {
            if (!(e.target as HTMLElement).closest('[data-reaction-picker]')) setReactionPicker(null)
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [openReactionMessageId])
    const [searchKey, setSearchKey] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedSearchId, setSelectedSearchId] = useState<number | null>(null)
    const [searchSender, setSearchSender] = useState('')
    const [searchRange, setSearchRange] = useState<'all' | 'today' | '7' | '30' | 'custom'>('all')
    const [searchFrom, setSearchFrom] = useState('')
    const [searchTo, setSearchTo] = useState('')
    const [searchLoadedCount, setSearchLoadedCount] = useState<number | null>(null)
    const [autoSearchKey, setAutoSearchKey] = useState<string | null>(null)
    const stopSearchLoadRef = useRef(false)
    const historyLoadRef = useRef<{ conversationKey: string; background: boolean; controller: AbortController } | null>(null)
    const isSearchOpen = searchKey === conversationKey
    const normalizeSearch = (text: string) => text.normalize('NFC').toLowerCase()
    const searchKeyword = normalizeSearch(searchQuery.trim())
    const hasSearchFilter = searchSender !== '' || searchRange !== 'all'
    const todayStart = new Date(now).setHours(0, 0, 0, 0)
    const rangeStart = searchRange === 'today' ? todayStart : searchRange === '7' ? todayStart - 6 * 86400000 : searchRange === '30' ? todayStart - 29 * 86400000 : searchRange === 'custom' && searchFrom ? new Date(`${searchFrom}T00:00`).getTime() : 0
    const rangeEnd = searchRange === 'custom' && searchTo ? new Date(`${searchTo}T23:59:59.999`).getTime() : Infinity
    const timeMatches = isSearchOpen
        ? visibleMessages.filter((m) => {
            const time = parseDateSafe(m.createAt)
            if (time < rangeStart || time > rangeEnd) return false
            return searchKeyword ? normalizeSearch(getMessageSearchText(m.mes)).includes(searchKeyword) : !parseSystemMessage(m.mes).isSystem
        })
        : []
    const searchSenders = [...new Set(timeMatches.map((m) => m.name))]
    const searchResults = searchKeyword || hasSearchFilter ? timeMatches.filter((m) => !searchSender || m.name === searchSender).map((m) => m.id) : []
    const clearSearchFilter = () => {
        setSearchSender('')
        setSearchRange('all')
        setSearchFrom('')
        setSearchTo('')
        setSelectedSearchId(null)
    }
    const activeSearchId = selectedSearchId !== null && searchResults.includes(selectedSearchId) ? selectedSearchId : searchResults[searchResults.length - 1] ?? null
    const activeSearchIndex = activeSearchId === null ? -1 : searchResults.indexOf(activeSearchId)
    const searchRunKey = isSearchOpen && (searchKeyword || hasSearchFilter) ? `${conversationKey}|${searchKeyword}|${searchSender}|${searchRange}|${searchFrom}|${searchTo}` : null
    const openSearch = () => {
        setSearchKey(conversationKey)
        setSearchQuery('')
        clearSearchFilter()
    }
    const closeSearch = () => {
        stopSearchLoad()
        setSearchKey(null)
        setSearchQuery('')
        clearSearchFilter()
    }
    const stopSearchLoad = () => {
        stopSearchLoadRef.current = true
        const run = historyLoadRef.current
        if (run && keepHistoryLoading) {
            run.background = true
            setSearchLoadedCount(null)
        } else {
            run?.controller.abort()
        }
    }
    const moveSearch = (step: number) => {
        if (activeSearchIndex === -1) return
        const nextId = searchResults[activeSearchIndex + step]
        if (nextId !== undefined) setSelectedSearchId(nextId)
    }
    const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault()
            closeSearch()
        } else if (e.key === 'Enter') {
            e.preventDefault()
            moveSearch(e.shiftKey ? 1 : -1)
        }
    }
    useEffect(() => () => {
        historyLoadRef.current?.controller.abort()
    }, [conversationKey])
    useEffect(() => {
        if (activeSearchId === null) return
        messagesContainerRef.current?.querySelector(`[data-message-id="${activeSearchId}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, [activeSearchId])
    const loadOlderPages = async (isDone: (list: ChatMessageItem[]) => boolean, { background = false }: { background?: boolean } = {}) => {
        const trimmed = activeName?.trim()
        const activeRun = historyLoadRef.current
        if (activeRun?.conversationKey === conversationKey && !activeRun.controller.signal.aborted) {
            if (background) {
                activeRun.background = true
                setSearchLoadedCount(null)
            }
            return
        }
        if (loadingMore || messagesStatus !== 'succeeded' || !hasMoreMessages || !trimmed || isDone(roomMessages)) return
        const startKey = conversationKey
        const run = { conversationKey: startKey, background, controller: new AbortController() }
        historyLoadRef.current = run
        const shouldStop = () => {
            const target = store.getState().chat.currentChatTarget
            return run.controller.signal.aborted || !target || getConversationPinKey(target.name, target.type) !== startKey || (!run.background && stopSearchLoadRef.current)
        }
        let page = store.getState().chat.messagesPage
        let loaded = 0
        let retries = 0
        stopSearchLoadRef.current = false
        setSearchLoadedCount(background ? null : 0)
        try {
            for (;;) {
                if (shouldStop()) break
                const state = store.getState()
                const clearedAt = state.ui.historyClearedAt[startKey]
                if (!state.chat.hasMoreMessages || state.chat.messages.some((m) => isClearedFromHistory(clearedAt, m.createAt))) break
                const container = messagesContainerRef.current
                const firstMessageId = state.chat.messages[0]?.id
                olderMessagesAnchorRef.current = container && firstMessageId !== undefined
                    ? { conversationKey: startKey, firstMessageId, scrollHeight: container.scrollHeight, scrollTop: container.scrollTop }
                    : null
                try {
                    const result = isGroupChat ? await dispatch(getRoomChatMes({ name: trimmed, page: page + 1 }, { signal: run.controller.signal })).unwrap(): await dispatch(getPeopleChatMes({ name: trimmed, page: page + 1 }, { signal: run.controller.signal })).unwrap()
                    if (shouldStop()) break
                    page = result.page
                    loaded += result.chatMess.length
                    retries = 0
                    if (!run.background) setSearchLoadedCount(loaded)
                    const latestClearedAt = store.getState().ui.historyClearedAt[startKey]
                    if (result.chatMess.length < 50 || result.chatMess.some((m) => isClearedFromHistory(latestClearedAt, m.createAt)) || (!run.background && isDone(result.chatMess))) break
                    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
                } catch (err) {
                    if (shouldStop()) break
                    olderMessagesAnchorRef.current = null
                    if (!run.background) {
                        toast.error(typeof err === 'string' ? err : 'Không thể tải thêm tin nhắn cũ')
                        break
                    }
                    if (retries >= 3) break
                    retries += 1
                    await new Promise<void>((resolve) => {
                        const finish = () => {
                            clearTimeout(timer)
                            run.controller.signal.removeEventListener('abort', finish)
                            resolve()
                        }
                        const timer = setTimeout(finish, 3000)
                        run.controller.signal.addEventListener('abort', finish, { once: true })
                    })
                }
            }
        } finally {
            if (historyLoadRef.current === run) {
                historyLoadRef.current = null
                setSearchLoadedCount(null)
            }
        }
    }
    const handleSearchLoadAll: HistoryLoader = (options) => loadOlderPages(() => false, options)
    const [jumpOpen, setJumpOpen] = useState(false)
    const [jumpDate, setJumpDate] = useState('')
    const visibleRef = useRef(visibleMessages)
    useEffect(() => {visibleRef.current = visibleMessages})
    useEffect(() => {
        if (!jumpOpen) return
        const handleClickOutside = (e: MouseEvent) => {if (!(e.target as HTMLElement).closest('[data-jump-date]')) setJumpOpen(false)}
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [jumpOpen])
    const hasOpenPopup = openMenuMessageId !== null || openReactionMessageId !== null || isPinListOpen || jumpOpen
    useShortcuts({
        onEscape: hasOpenPopup ? () => {
            setMessageMenu(null)
            setReactionPicker(null)
            setPinListKey(null)
            setJumpOpen(false)
        } : undefined,
    })
    const formatDay = (time: number) => new Date(time).toLocaleDateString('vi-VN')
    const handleJumpToDate = async () => {
        if (!jumpDate) return
        setJumpOpen(false)
        const dayStart = new Date(`${jumpDate}T00:00`).getTime()
        toast.loading('Đang tải tin nhắn cũ…', { id: 'jump-date' })
        await loadOlderPages((list) => list.some((m) => parseDateSafe(m.createAt) > 0 && parseDateSafe(m.createAt) < dayStart))
        await new Promise((resolve) => setTimeout(resolve, 100))
        toast.dismiss('jump-date')
        const target = visibleRef.current.filter((m) => parseDateSafe(m.createAt) >= dayStart).find((m) => scrollToMessage(m.id))
        if (!target) return toast('Không có tin nhắn nào từ ngày này trở đi')
        const targetTime = parseDateSafe(target.createAt)
        if (new Date(targetTime).toDateString() !== new Date(dayStart).toDateString()) toast(`Ngày ${formatDay(dayStart)} không có tin nhắn, đã chuyển tới ngày ${formatDay(targetTime)}`)
    }
    const todayValue = new Date(now - new Date(now).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    const searchLoadRef = useRef(handleSearchLoadAll)
    useLayoutEffect(() => {
        searchLoadRef.current = handleSearchLoadAll
    })
    useEffect(() => {
        onHistoryLoaderReady?.((options) => searchLoadRef.current(options))
        return () => onHistoryLoaderReady?.(null)
    }, [onHistoryLoaderReady, conversationKey])
    useEffect(() => {
        if (keepHistoryLoading) {
            void searchLoadRef.current({ background: true })
        } else if (historyLoadRef.current?.background && !isSearchOpen) {
            historyLoadRef.current.controller.abort()
        }
    }, [keepHistoryLoading, isSearchOpen, messagesStatus, hasMoreMessages, loadingMore])
    useEffect(() => {
        if (!searchRunKey || !hasMoreMessages || loadingMore || searchLoadedCount !== null || autoSearchKey === searchRunKey) return
        const timer = setTimeout(() => {
            setAutoSearchKey(searchRunKey)
            void searchLoadRef.current()
        }, 600)
        return () => clearTimeout(timer)
    }, [searchRunKey, hasMoreMessages, loadingMore, searchLoadedCount, autoSearchKey])
    const handleLoadMore = async () => {
        const trimmed = activeName?.trim()
        if (historyLoadRef.current || loadingMore || !hasMoreMessages || !trimmed) return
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
    const handleStartCall = (isVideo: boolean) => {
        if (!activeName.trim() || !currentUser) return
        if (!getCallConfig()) return toast.error('Chưa cấu hình dịch vụ gọi thoại')
        const roomId = createRoomId()
        dispatch(sendChat(createCallPayload(currentUser, roomId, isVideo))).unwrap().catch((err) => notifySendFailed(err, 'Không thể bắt đầu cuộc gọi'))
        dispatch(startCall({ roomId, isGroup: isGroupChat, name: activeName.trim(), isCaller: true, caller: currentUser, isVideo }))
    }
    const handleJoinCall = (roomId: string, caller: string, isVideo: boolean) => {dispatch(startCall({ roomId, isGroup: isGroupChat, name: activeName.trim(), caller, isVideo }))}
    const handleRejectCall = async (roomId: string, caller: string, isVideo: boolean) => {
        const sent = await dispatch(sendCallEnd({ roomId, isGroup: false, name: activeName.trim(), caller, isVideo })).unwrap()
        if (!sent) toast.error('Không thể từ chối, vui lòng kiểm tra kết nối')
    }
    const handleSendLike = () => {
        setIsEmojiPickerOpen(false)
        setIsStickerPickerOpen(false)
        const replyTo = activeReply ? { name: activeReply.name, preview: activeReply.preview } : undefined
        setReplyTarget(null)
        const payload = createEmojiPayload(LIKE_EMOJI_UNIFIED, LIKE_EMOJI_LABEL, replyTo)
        dispatch(sendChat(payload)).unwrap().catch((err) => notifySendFailed(err, 'Gửi biểu cảm thích thất bại'))
        editorRef.current?.focus()
    }

    const handleSendMessage = () => {
        speech.stop()
        setIsEmojiPickerOpen(false)
        setIsStickerPickerOpen(false)
        if (!hasContent) return
        const savedInput = inputValue
        const savedHtml = draftHtmlRef.current
        const savedFiles = [...selectedFiles]
        const savedDocFiles = [...selectedDocFiles]
        const savedReply = activeReply ? { name: activeReply.name, preview: activeReply.preview } : undefined
        const imageFiles = savedFiles.filter((f) => f.type.startsWith('image/'))
        const videoFiles = savedFiles.filter((f) => f.type.startsWith('video/'))
        setInputValue('')
        setEditorHtml('')
        handleClearSelectedFiles()
        setSelectedDocFiles([])
        setReplyTarget(null)
        editorRef.current?.focus()
        const mine = effectOn && savedFiles.length === 0 && savedDocFiles.length === 0 ? findEffect(savedInput, effects) : null
        const effect = mine && !(mine.builtin && findEffect(savedInput, DEFAULT_EFFECTS)?.id === mine.id) ? toMessageEffect(mine) : undefined
        dispatch(sendChat({ text: savedInput, images: imageFiles, videos: videoFiles, files: savedDocFiles, replyTo: savedReply, effect })).unwrap().catch((err) => {
            if (err !== SEND_CHAT_DELIVERY_FAILED && err !== SEND_CHAT_ALREADY_DELIVERED) {
                setInputValue(savedInput)
                setEditorHtml(savedHtml)
                setSelectedFiles(savedFiles)
                setPreviewUrls(savedFiles.map((file) => URL.createObjectURL(file)))
                setSelectedDocFiles(savedDocFiles)
                if (savedReply) {
                    setReplyTarget({ key: conversationKey, ...savedReply })
                }
            }
            notifySendFailed(err, 'Gửi tin nhắn thất bại')
        })
    }
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.nativeEvent.isComposing || (e as unknown as { keyCode?: number }).keyCode === 229) {
            return
        }
        if (isSuggestionOpen) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                const step = e.key === 'ArrowDown' ? 1 : -1
                setActiveSuggestionIndex((index) => (index + step + suggestionItems.length) % suggestionItems.length)
                return
            }
            if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
                e.preventDefault()
                handleSelectSuggestion(suggestionItems[Math.min(activeSuggestionIndex, suggestionItems.length - 1)])
                return
            }
            if (e.key === 'Escape') {
                e.preventDefault()
                closeSuggestions()
                return
            }
        }
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
            const key = e.key.toLowerCase()
            if (key === 'b') {
                e.preventDefault()
                toggleFormat('b')
                return
            }
            if (key === 'i') {
                e.preventDefault()
                toggleFormat('i')
                return
            }
            if (key === 'u') {
                e.preventDefault()
                toggleFormat('u')
                return
            }
        }
        if (e.key === 'Enter') {
            e.preventDefault()
            if (e.shiftKey) {
                const editor = e.currentTarget
                const isNewBlock = findParent(editor, 'LI') || findParent(editor, 'H3')
                document.execCommand(isNewBlock ? 'insertParagraph' : 'insertLineBreak')
                updateDraft()
                return
            }
            handleSendMessage()
        }
    }
    const refreshToolbar = () => {
        const editor = editorRef.current
        const selection = window.getSelection()
        if (!editor || !selection || selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) return
        savedRangeRef.current = selection.getRangeAt(0).cloneRange()
        setActiveFormats(getActiveFormats(editor))
        setAlignMode(getAlignMode())
    }
    const [linkBox, setLinkBox] = useState<{ text: string; url: string; error: string } | null>(null)
    const handleSendLink = () => {
        if (!linkBox) return
        if (!isValidLink(linkBox.url)) return setLinkBox({ ...linkBox, error: 'Đường dẫn không hợp lệ' })
        const url = normalizeLink(linkBox.url).replace(/\(/g, '%28').replace(/\)/g, '%29')
        const label = linkBox.text.trim().replace(/[[\]]/g, '')
        setLinkBox(null)
        dispatch(sendChat(label ? `[${label}](${url})` : url)).unwrap().catch((err) => notifySendFailed(err, 'Gửi link thất bại'))
    }
    const toggleFormat = (key: string) => {
        const editor = editorRef.current
        if (!editor) return
        if (key === 'link' && !findParent(editor, 'A')) {
            setLinkBox(linkBox ? null : { text: savedRangeRef.current?.toString() ?? '', url: '', error: '' })
            return
        }
        applyFormat(editor, key)
        updateDraft()
        refreshToolbar()
    }
    useEffect(() => {
        document.addEventListener('selectionchange', refreshToolbar)
        return () => document.removeEventListener('selectionchange', refreshToolbar)
    }, [])
    useEffect(() => {
        if (editorRef.current) editorRef.current.innerHTML = draftHtmlRef.current
    }, [isNotInRoom])
    return (
        <section className="flex-1 flex flex-col h-screen bg-white dark:bg-slate-900 min-w-0 relative select-none" aria-label="Khu vực trò chuyện">
            <header className="[height:4.25rem] [padding:0_1.25rem] flex items-center justify-between [border-bottom:1px_solid_var(--palette-e2e8f0)] dark:[border-bottom-color:var(--color-slate-800)] bg-white dark:bg-slate-900 shrink-0 [z-index:10]">
                <div className="flex items-center gap-3 min-w-0 overflow-hidden">
                    {isSelfChat ? (
                        <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shadow-sm shrink-0">
                                <i className="fa-solid fa-cloud" aria-hidden="true" />
                            </div>
                        </div>
                    ) : isGroupChat ? (
                        <div className="relative shrink-0">
                            {currentGroupAvatar ? (<img src={currentGroupAvatar} alt={activeName} className="w-10 h-10 rounded-full object-cover shrink-0"/>) : (
                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">{headerInitial}</div>
                            )}
                            <span className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm" title="Nhóm">
                                <i className="fa-solid fa-user-group text-blue-600 dark:text-blue-400 text-[9px]" aria-hidden="true" />
                            </span>
                        </div>) : (
                        <div className="relative shrink-0">
                            <button
                                type="button"
                                onClick={() => openProfile(activeName)}
                                title="Xem trang cá nhân"
                                className="w-10 h-10 p-0 border-0 cursor-pointer rounded-full flex items-center justify-center font-bold text-sm"
                                style={{
                                    backgroundColor: `var(--palette-${headerPalette.bg})`,
                                    color: `var(--palette-${headerPalette.color})`,
                                }}
                            >
                                {headerInitial}
                            </button>
                            <span
                                className="absolute [bottom:0] [right:0] w-3.5 h-3.5 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm"
                                title={isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                            >
                                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            </span>
                        </div>
                    )}
                    <div className="flex flex-col min-w-0">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="[font-size:1.0625rem] font-bold text-slate-900 dark:text-slate-100 [letter-spacing:-0.015em] whitespace-nowrap overflow-hidden [text-overflow:ellipsis] leading-tight">{headerDisplayName}</span>
                            {hasHeaderNickname && <span className="shrink-0 max-w-[45%] text-xs text-slate-400 whitespace-nowrap overflow-hidden [text-overflow:ellipsis] leading-tight">@{activeName}</span>}
                        </div>
                        {isSelfChat ? (
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                Lưu tin nhắn, ảnh và tệp của bạn
                            </span>
                        ) : isGroupChat ? (
                            <div className="flex items-center gap-1.5 mt-0.5">
                                {roomUsers.length > 0 ? <button type="button" onClick={onOpenMembers} className="p-0 border-0 bg-transparent text-xs text-slate-500 dark:text-slate-400 font-medium cursor-pointer hover:text-blue-600 dark:hover:text-blue-400" title="Xem thành viên">{roomUsers.length} thành viên</button> : <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Nhóm trò chuyện</span>}
                                <LabelMenu conversationKey={getConversationPinKey(activeName, 1)} /></div>) : (
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                <span className={`text-xs ${isOnline ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-400'}`}>
                                    {isOnline ? 'Đang hoạt động' : 'Ngoại tuyến'}
                                </span>
                                <LabelMenu conversationKey={getConversationPinKey(activeName, 0)} />
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex items-center [gap:0.2rem] shrink-0">
                    {!isSelfChat && (
                        <>
                            <button type="button" onClick={() => handleStartCall(false)} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100" title="Gọi thoại" aria-label="Gọi thoại">
                                <i className="fa-solid fa-phone" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => handleStartCall(true)} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100" title="Gọi video" aria-label="Gọi video">
                                <i className="fa-solid fa-video" aria-hidden="true" />
                            </button>
                        </>
                    )}
                    <button type="button" onClick={() => (isSearchOpen ? closeSearch() : openSearch())} className={`w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${isSearchOpen ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`} title="Tìm kiếm" aria-label="Tìm kiếm">                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                    </button>
                    <div className="relative" data-jump-date>
                        <button type="button" onClick={() => setJumpOpen((v) => !v)} className={`w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${jumpOpen ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`} title="Nhảy tới ngày" aria-label="Nhảy tới ngày"><i className="fa-regular fa-calendar" aria-hidden="true" /></button>
                        {jumpOpen && <div className="absolute right-0 top-10 z-20 w-64 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
                            <p className="m-0 mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Nhảy tới ngày</p>
                            <div className="flex gap-2"><input type="date" value={jumpDate} max={todayValue} onChange={(e) => setJumpDate(e.target.value)} onKeyDown={(e) => {if (e.key === 'Enter') void handleJumpToDate()}} className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-100 outline-none focus:ring-1 focus:ring-blue-500" aria-label="Chọn ngày" /><button type="button" onClick={() => void handleJumpToDate()} disabled={!jumpDate} className="px-3 rounded-lg border-0 bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">Đi tới</button></div>
                        </div>}
                    </div>
                    <button type="button" onClick={onToggleSidebar} className={`w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer text-sm [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 toggle-sidebar-btn ${isSidebarOpen ? '' : 'inactive'}`} title={isSidebarOpen ? 'Đóng thông tin hội thoại' : 'Mở thông tin hội thoại'} aria-label="Thu gọn/mở rộng thanh thông tin">                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect width="18" height="18" x="3" y="3" rx="2" />
                        <path d="M15 3v18" />
                    </svg>
                    </button>
                </div>
            </header>
            {isSearchOpen && (
                <div className="flex items-center gap-2 [padding:0.5rem_1.25rem] bg-white dark:bg-slate-900 [border-bottom:1px_solid_var(--palette-e2e8f0)] dark:[border-bottom-color:var(--color-slate-800)] shrink-0 [z-index:6]">
                    <div className="flex-1 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-full px-3 py-1.5 min-w-0">
                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs" aria-hidden="true" />
                        <input type="text" value={searchQuery} autoFocus onChange={(e) => { setSearchQuery(e.target.value); setSelectedSearchId(null) }} onKeyDown={handleSearchKeyDown} placeholder="Tìm tin nhắn trong cuộc trò chuyện..." className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400" aria-label="Tìm tin nhắn" />
                    </div>
                    {searchLoadedCount !== null && (
                        <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            <i className="fa-solid fa-spinner fa-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            Đang tìm trong tin cũ…
                            <button type="button" onClick={stopSearchLoad} className="px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-0 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">Dừng</button>
                        </span>
                    )}
                    {(searchQuery.trim() || hasSearchFilter) && (
                        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{searchResults.length > 0 ? `${activeSearchIndex + 1}/${searchResults.length}` : 'Không tìm thấy'}</span>
                    )}
                    <button type="button" onClick={() => moveSearch(-1)} disabled={activeSearchIndex <= 0} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-default" title="Kết quả cũ hơn" aria-label="Kết quả cũ hơn">
                        <i className="fa-solid fa-chevron-up text-xs" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => moveSearch(1)} disabled={activeSearchIndex === -1 || activeSearchIndex >= searchResults.length - 1} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-default" title="Kết quả mới hơn" aria-label="Kết quả mới hơn">
                        <i className="fa-solid fa-chevron-down text-xs" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={closeSearch} className="w-8 h-8 rounded-full bg-transparent border-0 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" title="Đóng tìm kiếm" aria-label="Đóng tìm kiếm">
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                    </button>
                </div>
            )}
            {isSearchOpen && (
                <div className="flex flex-wrap items-center gap-2 [padding:0.375rem_1.25rem] bg-white dark:bg-slate-900 [border-bottom:1px_solid_var(--palette-e2e8f0)] dark:[border-bottom-color:var(--color-slate-800)] shrink-0 text-xs">
                    <select value={searchSender} onChange={(e) => {setSearchSender(e.target.value); setSelectedSearchId(null)}} aria-label="Lọc theo người gửi" className={`h-7 px-2 rounded-full border text-xs outline-none cursor-pointer ${searchSender ? 'border-slate-300 bg-white text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
                        <option value="" className="font-normal">Mọi người gửi</option>
                        {[...new Set([searchSender, ...searchSenders].filter(Boolean))].map((name) => <option key={name} value={name} className="font-normal">{name === currentUser ? 'Bạn' : getDisplayName(nicknames, name)}</option>)}
                    </select>
                    <select value={searchRange} onChange={(e) => {setSearchRange(e.target.value as typeof searchRange); setSelectedSearchId(null)}} aria-label="Lọc theo thời gian" className={`h-7 px-2 rounded-full border text-xs outline-none cursor-pointer ${searchRange !== 'all' ? 'border-slate-300 bg-white text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>
                        <option value="all" className="font-normal">Mọi lúc</option>
                        <option value="today" className="font-normal">Hôm nay</option>
                        <option value="7" className="font-normal">7 ngày qua</option>
                        <option value="30" className="font-normal">30 ngày qua</option>
                        <option value="custom" className="font-normal">Tự chọn…</option>
                    </select>
                    {searchRange === 'custom' && <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">Từ<input type="date" value={searchFrom} max={searchTo || todayValue} onChange={(e) => {setSearchFrom(e.target.value); setSelectedSearchId(null)}} className="h-7 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 outline-none" aria-label="Từ ngày" />đến<input type="date" value={searchTo} min={searchFrom} max={todayValue} onChange={(e) => {setSearchTo(e.target.value); setSelectedSearchId(null)}} className="h-7 px-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 outline-none" aria-label="Đến ngày" /></span>}
                    {hasSearchFilter && <button type="button" onClick={clearSearchFilter} className="h-7 px-2.5 rounded-full border-0 bg-transparent text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"><i className="fa-solid fa-xmark mr-1" aria-hidden="true" />Xóa lọc</button>}
                </div>
            )}
            {latestPin && (
                <div data-pin-list className="relative shrink-0 [z-index:5]">
                    <div className="flex items-center justify-between gap-3 [padding:0.5rem_1.25rem] bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 [font-size:0.8125rem]">
                        <button type="button" onClick={() => void jumpToPinnedMessage(latestPin)} className="flex items-center gap-2 min-w-0 flex-1 p-0 bg-transparent border-0 text-left text-slate-700 dark:text-slate-200 cursor-pointer" title="Đi tới tin nhắn được ghim">
                            <span className="text-sm text-blue-600 dark:text-blue-400 shrink-0">
                                <i className="fa-solid fa-thumbtack" aria-hidden="true" />
                            </span>
                            <span className="whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                                <strong>{latestPin.pin.name}:</strong> {latestPin.pin.preview}
                            </span>
                        </button>
                        <button type="button" onClick={togglePinList} aria-expanded={isPinListOpen} className="text-blue-600 dark:text-blue-400 [font-size:0.8125rem] font-medium bg-transparent border-0 cursor-pointer whitespace-nowrap shrink-0 hover:[text-decoration:underline]">
                            {isPinListOpen ? 'Đóng danh sách' : `Mở danh sách (${pinnedMessages.length})`}
                        </button>
                    </div>
                    {isPinListOpen && (
                        <ul className="absolute left-0 right-0 top-full m-0 p-2 list-none max-h-72 overflow-y-auto bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-lg" aria-label="Tin nhắn đã ghim">
                            {pinnedMessages.map((entry) => (
                                <li key={entry.pin.pinId} className="flex items-center gap-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                                    <button type="button" onClick={() => void jumpToPinnedMessage(entry)} className="flex-1 min-w-0 flex flex-col items-start gap-0.5 px-3 py-2 bg-transparent border-0 text-left cursor-pointer">
                                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{entry.pin.name}</span>
                                        <span className="w-full text-sm text-slate-600 dark:text-slate-300 truncate">{entry.pin.preview}</span>
                                        <span className="text-[11px] text-slate-400">Ghim bởi {entry.pinnedBy}</span>
                                    </button>
                                    <button type="button" onClick={() => handleUnpinMessage(entry.pin.pinId)} className="shrink-0 mr-2 px-2.5 py-1 rounded-full border-0 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400">
                                        Bỏ ghim
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
            {messagesError && !isNotInRoom && (
                <div className="mx-4 mt-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 rounded-lg text-sm flex items-center justify-between shrink-0">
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

            <div ref={messagesContainerRef} onScroll={handleMessagesScroll} onLoadCapture={handleMessageMediaLoaded} style={customBackgroundStyle} className="isolate flex-1 min-h-0 overflow-y-auto [padding:1.25rem_1.75rem] bg-slate-100/75 dark:bg-slate-950 flex flex-col gap-4 select-text [&::-webkit-scrollbar]:[width:5px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-slate-400">
                {isNotInRoom ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto my-auto select-none">
                        <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-2xl mb-4 shadow-sm border border-blue-100 dark:border-blue-900/50">
                            <i className="fa-solid fa-users" aria-hidden="true" />
                        </div>
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1.5">
                            Bạn chưa tham gia phòng này
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
                            Hãy tham gia phòng <span className="font-semibold text-slate-700 dark:text-slate-200">"{activeName}"</span> để xem lịch sử cuộc trò chuyện và gửi tin nhắn cùng mọi người.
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
                                    disabled={loadingMore || searchLoadedCount !== null || keepHistoryLoading || messagesStatus === 'loading'}
                                    className="px-3.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition-colors"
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

                        { messagesStatus === 'loading' && visibleMessages.length === 0 && (
                            <div className="flex-1 flex flex-col items-center justify-center p-8">
                                <div className={`flex flex-col items-center gap-2 ${hasCustomBackground ? 'px-6 py-5 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs text-slate-700 dark:text-slate-200 shadow-sm border border-slate-200/60 dark:border-slate-800/60' : 'text-slate-400'}`}>
                                <i className="fa-solid fa-spinner fa-spin text-2xl text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                <span className="text-sm">Đang tải lịch sử tin nhắn...</span>
                                </div>
                            </div>
                        )}

                        {messagesStatus !== 'loading' && visibleMessages.length === 0 && !messagesError && (
                            <div className="flex-1 flex flex-col items-center justify-center p-8">
                                <div className={`flex flex-col items-center gap-2 ${hasCustomBackground ? 'px-6 py-5 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs text-slate-700 dark:text-slate-200 shadow-sm border border-slate-200/60 dark:border-slate-800/60' : 'text-slate-400'}`}>
                                <i className={`text-3xl ${isSelfChat ? 'fa-solid fa-cloud text-blue-500' : hasCustomBackground ? 'fa-regular fa-comments text-slate-500 dark:text-slate-300' : 'fa-regular fa-comments text-slate-300 dark:text-slate-600'}`} aria-hidden="true" />
                                <span className="text-sm">{isGroupChat
                                    ? 'Chưa có tin nhắn nào trong phòng này'
                                    : isSelfChat
                                    ? 'Gửi ghi chú, ảnh hoặc tệp để lưu lại'
                                    : 'Chưa có tin nhắn nào giữa hai bạn'}</span>
                                </div>
                            </div>
                        )}

                        {visibleMessages.map((msg) => {
                            const isSelf = currentUser ? msg.name === currentUser : false
                            const isWaitingToSend = isPendingMessage(msg) && !msg.sendFailed
                            const isLatestSent = msg.id === latestSentOwnMessageId
                            const uploadProgress = uploadProgressMap[msg.id]
                            const palette = getAvatarPalette(msg.name)
                            const initial = getInitial(msg.name)
                            const sysMsg = parseSystemMessage(msg.mes)
                            if (sysMsg.isSystem && sysMsg.action === 'reaction') {
                                return null
                            }
                            const isAvatarUpdateMessage = sysMsg.isSystem && sysMsg.action === 'update_group_avatar'
                            const dateSeparatorLabel = dateSeparatorLabels.get(msg.id)
                            const dateSeparator = dateSeparatorLabel && (
                                <div className="w-full flex items-center gap-3 my-1 select-none" role="separator" aria-label={dateSeparatorLabel}>
                                    <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold border border-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">{dateSeparatorLabel}</span>
                                    <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                </div>
                            )
                            const sideRow = (card: ReactNode) => <div data-message-id={msg.id} className={`flex items-start gap-3 my-1 max-w-[90%] ${isSelf ? 'self-end' : 'self-start'}`}>{!isSelf && <button type="button" onClick={() => openProfile(msg.name)} className="w-9 h-9 p-0 border-0 cursor-pointer rounded-full shrink-0 flex items-center justify-center text-xs font-bold" style={{ backgroundColor: `var(--palette-${palette.bg})`, color: `var(--palette-${palette.color})` }} title={msg.name}>{initial}</button>}{card}</div>
                            if (isAvatarUpdateMessage) {
                                const isRemove = !sysMsg.avatarUrl
                                return (
                                    <Fragment key={msg.id}>
                                    {dateSeparator}
                                    <div className="w-full flex items-center justify-center my-3 select-none">
                                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 text-xs font-medium border border-slate-200/60 dark:border-slate-800/60 shadow-xs">
                                            <i className={`fa-solid ${isRemove ? 'fa-trash-can' : 'fa-camera'} text-slate-400 text-[11px]`} aria-hidden="true" />
                                            <span><strong className="text-slate-700 dark:text-slate-200 font-semibold">{isSelf ? 'Bạn' : msg.name}</strong> {isRemove ? 'đã xóa ảnh nhóm' : 'đã cập nhật ảnh đại diện nhóm'}</span>
                                            <span className="text-[10px] text-slate-400 ml-1">
                                                {formatMessageTime(msg.createAt)}
                                            </span>
                                        </div>
                                    </div>
                                    </Fragment>
                                )
                            }
                            if (sysMsg.isSystem && sysMsg.action === 'call' && typeof sysMsg.raw?.roomId === 'string') {
                                const roomId = sysMsg.raw.roomId
                                const isEnded = isRoomEnded(roomId, msg.name)
                                const isVideoCall = sysMsg.raw?.video === true
                                const members = isEnded || !isGroupChat ? [] : callMembers.get(roomId) ?? []
                                const joins = callJoins.get(roomId) ?? new Map<string, number>()
                                const answered = getAnswered(roomId, msg.name)
                                const endAt = callEnds.get(roomId) ?? 0
                                const isMissed = isEnded && !isSelf && !joins.has(currentUserLower ?? '')
                                const status = !isEnded || isMissed ? '' : answered.length === 0 ? 'Không ai trả lời' : endAt ? formatCallDuration(endAt - Math.min(...answered)) : 'Đã kết thúc'
                                return (<Fragment key={msg.id}>
                                    {dateSeparator}
                                    {sideRow(<div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm select-none">
                                            <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${isMissed ? 'bg-red-50 dark:bg-red-950/40 text-red-500' : isEnded ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600'}`}><i className={isVideoCall ? (isEnded ? 'fa-solid fa-video-slash' : 'fa-solid fa-video') : (isEnded ? 'fa-solid fa-phone-slash' : 'fa-solid fa-phone')} aria-hidden="true" /></span>
                                            <div className="flex flex-col">
                                                <span className={`text-sm font-semibold ${isMissed ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-slate-100'}`}>{isMissed ? `Cuộc gọi ${isVideoCall ? 'video' : 'thoại'} nhỡ` : toMineText(sysMsg.text ?? '', msg.name, currentUser)}</span>
                                                <span className="text-[11px] text-slate-400">{formatMessageTime(msg.createAt)}{status && ` · ${status}`}{members.length > 0 && ` · ${members.length} người đang tham gia`}</span>
                                            </div>
                                            {!isEnded && !isGroupChat && !isSelf && <button type="button" onClick={() => void handleRejectCall(roomId, msg.name, isVideoCall)} className="ml-2 -mr-2 shrink-0 px-3.5 py-1.5 rounded-full border-0 bg-red-600 text-white text-xs font-semibold cursor-pointer hover:bg-red-700">Từ chối</button>}
                                            {isEnded ? <button type="button" onClick={() => handleStartCall(isVideoCall)} className="ml-2 shrink-0 px-3.5 py-1.5 rounded-full border-0 bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700">Gọi lại</button> : <button type="button" onClick={() => handleJoinCall(roomId, msg.name, isVideoCall)} className="ml-2 shrink-0 px-3.5 py-1.5 rounded-full border-0 bg-emerald-600 text-white text-xs font-semibold cursor-pointer hover:bg-emerald-700">Tham gia</button>}
                                        </div>)}
                                </Fragment>)
                            }
                            if (sysMsg.inviteRoom) {
                                const room = sysMsg.inviteRoom
                                const isMine = Boolean(currentUserLower && msg.name.trim().toLowerCase() === currentUserLower)
                                const isJoined = joinedRooms.has(room.toLowerCase())
                                const sentAt = parseDateSafe(msg.createAt)
                                const isExpired = sentAt > 0 && now - sentAt >= INVITE_EXPIRE_MS
                                const canJoin = isMine || (!isJoined && !isExpired)
                                return (<Fragment key={msg.id}>
                                    {dateSeparator}
                                    {sideRow(<div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm select-none min-w-0">
                                            <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"><i className="fa-solid fa-user-plus" aria-hidden="true" /></span>
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">{isMine ? `Bạn đã mời ${activeName} vào nhóm ${room}` : `${msg.name} mời bạn vào nhóm ${room}`}</span>
                                                <span className="text-[11px] text-slate-400">{formatMessageTime(msg.createAt)}</span>
                                            </div>
                                            <button type="button" onClick={() => navigate(`/join/${encodeURIComponent(room)}`)} disabled={!canJoin} className="ml-2 shrink-0 px-3.5 py-1.5 rounded-full border-0 bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed dark:disabled:bg-slate-800 dark:disabled:text-slate-500">{isMine ? 'Mở nhóm' : isJoined ? 'Đã tham gia' : isExpired ? 'Đã hết hạn' : 'Tham gia'}</button>
                                        </div>)}
                                </Fragment>)
                            }
                            if (sysMsg.location) return <Fragment key={msg.id}>{dateSeparator}{sideRow(<LocationCard lat={sysMsg.location.lat} lng={sysMsg.location.lng} sender={getDisplayName(nicknames, msg.name)} isMine={isSelf} time={formatMessageTime(msg.createAt)} />)}</Fragment>
                            if (sysMsg.contactUser) return <Fragment key={msg.id}>{dateSeparator}{sideRow(<ContactCard user={sysMsg.contactUser} sender={getDisplayName(nicknames, msg.name)} isMine={isSelf} time={formatMessageTime(msg.createAt)} />)}</Fragment>
                            if (sysMsg.poll) {
                                const poll = sysMsg.poll
                                const voters = getPollVoters(poll)
                                const myChoices = voters.find((voter) => voter.displayName.toLowerCase() === currentUser?.trim().toLowerCase())?.choices ?? []
                                const isPollCreator = Boolean(currentUserLower && msg.name.trim().toLowerCase() === currentUserLower)
                                return (
                                    <Fragment key={msg.id}>
                                        {dateSeparator}
                                        <PollCard poll={poll} creator={isPollCreator ? 'Bạn' : msg.name} createdTime={formatMessageTime(msg.createAt)} voters={voters} myChoices={myChoices} isClosed={closedPollIds.has(poll.pollId)} canEnd={(isPollCreator || isGroupOwner) && !isPendingMessage(msg)} onVote={(choices) => handleVotePoll(poll.pollId, choices)} onEnd={() => handleEndPoll(poll)} />
                                    </Fragment>
                                )
                            }
                            if (sysMsg.isSystem) {
                                return (
                                    <Fragment key={msg.id}>
                                    {dateSeparator}
                                    <div className="w-full flex items-center justify-center my-3 select-none">
                                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 text-xs font-medium border border-slate-200/60 dark:border-slate-800/60 shadow-xs">
                                            <i className={`fa-solid ${isPinAction(sysMsg.action) ? 'fa-thumbtack' : 'fa-circle-info'} text-slate-400 text-[11px]`} aria-hidden="true" />
                                            <span>{toMineText(sysMsg.text ?? '', msg.name, currentUser)}</span>
                                            <span className="text-[10px] text-slate-400 ml-1">
                                                {formatMessageTime(msg.createAt)}
                                            </span>
                                        </div>
                                    </div>
                                    </Fragment>
                                )
                            }
                            const extracted = extractMessageContent(msg.mes)
                            const imageAttachments = extracted.attachments.filter((a) => a.type === 'image')
                            const videoAttachments = extracted.attachments.filter((a) => a.type === 'video')
                            const fileAttachments = extracted.attachments.filter((a) => a.type === 'file')
                            const stickerAttachments = extracted.attachments.filter((a) => a.type === 'sticker')
                            const audioAttachments = extracted.attachments.filter((a) => a.type === 'audio')
                            const hasImages = imageAttachments.length > 0
                            const hasVideos = videoAttachments.length > 0
                            const hasFiles = fileAttachments.length > 0 || audioAttachments.length > 0
                            const hasStickers = stickerAttachments.length > 0
                            const isStickerOnly = hasStickers && !extracted.text && !hasImages && !hasVideos && !hasFiles
                            const emojiInfo = !hasImages && !hasVideos && !hasStickers && !hasFiles ? isOnlyEmojiMessage(extracted.text) : { isOnlyEmoji: false, count: 0 }
                            const isOnlyEmoji = !hasImages && !hasVideos && !hasStickers && !hasFiles && (extracted.isEmojiMessage || emojiInfo.isOnlyEmoji)
                            const copyText = getMessageCopyText(msg.mes)
                            const msgReactions = reactionsByMessageId.get(msg.id)
                            const reactionGroups = msgReactions?.groups ?? []
                            const myReaction = msgReactions?.myReaction ?? ''
                            const pinnedId = pinIdByMessageId.get(msg.id)
                            const pinBadge = pinnedId && (
                                <span role="img" aria-label="Tin nhắn đã ghim" className={`pointer-events-none absolute -top-4 z-10 ${isSelf ? '-left-2.5 -rotate-[30deg]' : '-right-2.5 rotate-[30deg]'}`}>
                                    <PushpinIcon />
                                </span>
                            )
                            return (
                                <Fragment key={msg.id}>
                                {dateSeparator}
                                <div
                                    data-message-id={msg.id}
                                    className={`chat-message-row group flex items-start gap-3 [max-width:70%] ${(isSearchOpen && activeSearchId === msg.id) || highlightedMessageId === msg.id ? 'rounded-2xl ring-2 ring-amber-400 ring-offset-4 dark:ring-offset-slate-950' : ''} ${isSelf ? 'self-end flex-row-reverse sent' : 'self-start received'
                                    }`}
                                >
                                    {!isSelf && (
                                        <button
                                            type="button"
                                            onClick={() => openProfile(msg.name)}
                                            className="w-9 h-9 p-0 border-0 cursor-pointer rounded-full shrink-0 flex items-center justify-center text-xs font-bold"
                                            style={{
                                                backgroundColor: `var(--palette-${palette.bg})`,
                                                color: `var(--palette-${palette.color})`,
                                            }}
                                            title={msg.name}
                                        >
                                            {initial}
                                        </button>
                                    )}
                                    <div className={`flex flex-col min-w-0 ${isSelf ? 'items-end' : 'items-start'}`}>
                                        {!isSelf && (
                                            <div className={`flex items-center gap-2 mb-1 ${hasCustomBackground ? 'px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs shadow-xs' : ''}`}>
                                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{getDisplayName(nicknames, msg.name)}</span>
                                                <span className={`[font-size:0.6875rem] ${hasCustomBackground ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400'}`}>{formatMessageTime(msg.createAt)}</span>
                                            </div>
                                        )}
                                        {isStickerOnly ? (
                                            <div className="relative flex flex-col items-center select-none py-0.5">
                                                {pinBadge}
                                                {extracted.replyTo && (
                                                    <div className={`mb-1.5 px-2.5 py-1.5 rounded-r-lg border-l-[3px] text-xs max-w-xs w-full min-w-0 ${isSelf ? 'bg-blue-600/15 border-blue-500 text-slate-700 dark:text-slate-200' : 'bg-white dark:bg-slate-900 border-blue-500 text-slate-600 dark:text-slate-300 shadow-xs'}`}>
                                                        <div className="font-semibold truncate text-slate-800 dark:text-slate-100">{extracted.replyTo.name}</div>
                                                        <div className="line-clamp-2 break-words [overflow-wrap:anywhere] opacity-85">{extracted.replyTo.preview}</div>
                                                    </div>
                                                )}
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
                                            <div className={`relative flex flex-col min-w-0 max-w-full ${isSelf ? 'items-end' : 'items-start'}`}>
                                                {pinBadge}
                                                {extracted.replyTo && (
                                                    <div className={`mb-1 px-2.5 py-1.5 rounded-r-lg border-l-[3px] text-xs max-w-xs w-full min-w-0 ${isSelf ? 'bg-blue-600/15 border-blue-500 text-slate-700 dark:text-slate-200' : 'bg-white dark:bg-slate-900 border-blue-500 text-slate-600 dark:text-slate-300 shadow-xs'}`}>
                                                        <div className="font-semibold truncate text-slate-800 dark:text-slate-100">{extracted.replyTo.name}</div>
                                                        <div className="line-clamp-2 break-words [overflow-wrap:anywhere] opacity-85">{extracted.replyTo.preview}</div>
                                                    </div>
                                                )}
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
                                            </div>
                                        ) : (
                                            <div
                                                className={`relative ${!extracted.text && !extracted.replyTo && (hasImages || hasVideos || fileAttachments.length > 0) && audioAttachments.length === 0 && !hasStickers ? 'p-0 bg-transparent rounded-xl' : `[padding:0.625rem_1.125rem] ${isSelf ? 'bg-[#e5f1ff] text-slate-900 border border-blue-200/70 dark:bg-blue-950/75 dark:text-slate-100 dark:border-blue-800/60 rounded-[1.25rem] rounded-br-[0.375rem] shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-[1.25rem] rounded-bl-[0.375rem] [box-shadow:0_1px_3px_rgba(0,_0,_0,_0.05)]'}`} text-sm [line-height:1.45] [word-break:break-word]`}
                                            >
                                                {pinBadge}
                                                {extracted.replyTo && (
                                                    <div className={`mb-2 px-2.5 py-1.5 rounded-r-lg border-l-[3px] text-xs max-w-full min-w-0 ${isSelf ? 'bg-blue-200/50 border-blue-500 text-slate-700 dark:bg-blue-900/50 dark:border-blue-400 dark:text-slate-200' : 'bg-slate-100 dark:bg-slate-800 border-blue-500 text-slate-600 dark:text-slate-300'}`}>
                                                        <div className={`font-semibold truncate ${isSelf ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-100'}`}>
                                                            {extracted.replyTo.name}
                                                        </div>
                                                        <div className="line-clamp-2 break-words [overflow-wrap:anywhere] opacity-85">
                                                            {extracted.replyTo.preview}
                                                        </div>
                                                    </div>
                                                )}
                                                {hasStickers && (
                                                    <div className={`mb-2 flex flex-wrap gap-2 ${extracted.text || hasImages || hasVideos || hasFiles ? 'border-b border-blue-200/70 dark:border-blue-800/60 pb-2' : ''}`}>
                                                        {stickerAttachments.map((stk, stkIdx) => (
                                                            <div key={stkIdx} className="w-24 h-24 p-1">
                                                                <img src={stk.url} alt={stk.name || 'Nhãn dán'} loading="lazy" className="w-full h-full object-contain" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {audioAttachments.map((au, auIdx) => <div key={auIdx} className={extracted.text || hasImages || hasVideos || fileAttachments.length > 0 ? 'mb-2' : ''}><VoicePlayer url={au.url} duration={au.duration} mine={isSelf} /></div>)}
                                                {hasVideos && (
                                                    <div className={`flex flex-col gap-2 ${extracted.text || hasImages || hasFiles ? 'mb-2' : ''}`}>
                                                        {videoAttachments.map((vid, vidIdx) => (
                                                            <div key={vidIdx} className="rounded-lg overflow-hidden bg-black/10 max-w-sm sm:max-w-md">
                                                                <video src={vid.url} controls playsInline preload="metadata" className="w-full max-h-80 rounded-lg bg-black object-contain shadow-xs" onLoadedData={handleMessageMediaLoaded}/>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {hasImages && (<div className={`grid gap-1.5 ${imageAttachments.length === 1 ? 'grid-cols-1' : imageAttachments.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} ${extracted.text || hasFiles ? 'mb-2' : ''}`}>
                                                    {imageAttachments.map((img, imgIdx) => (
                                                        <div key={imgIdx} onClick={() => handleOpenLightbox(imageAttachments.map((a) => a.url), imgIdx)} className="relative rounded-lg overflow-hidden bg-black/5 group cursor-pointer" title="Bấm để xem ảnh phóng to">
                                                            <img src={img.url} alt="Ảnh đính kèm" loading="lazy" className={`w-full object-cover rounded-lg transition duration-150 group-hover:opacity-95 ${imageAttachments.length === 1 ? 'max-h-80 w-auto' : 'h-32 sm:h-36'}`} onLoad={handleMessageMediaLoaded}/>
                                                        </div>
                                                    ))}
                                                </div>
                                                )}
                                                {fileAttachments.length > 0 && (
                                                    <div className={`flex flex-col gap-1.5 max-w-sm ${extracted.text ? 'mb-2' : ''}`}>
                                                        {fileAttachments.map((file, fileIdx) => {
                                                            const iconInfo = getFileIconInfo(file.name)
                                                            return (
                                                                <div key={fileIdx} className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition duration-150">
                                                                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0 ${iconInfo.bg} ${iconInfo.color}`}>
                                                                        <i className={iconInfo.icon} aria-hidden="true" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0 pr-1">
                                                                        <p className="text-xs font-semibold truncate leading-tight m-0" title={file.name || 'Tệp đính kèm'}>
                                                                            {file.name || 'Tệp đính kèm'}
                                                                        </p>
                                                                        {file.size ? (
                                                                            <span className="text-[10px] block mt-0.5 text-slate-500 dark:text-slate-400">
                                                                                {formatFileSize(file.size)}
                                                                            </span>) : null}
                                                                    </div>
                                                                    <a href={file.url} target="_blank" rel="noopener noreferrer" download={file.name || 'file'} className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition text-xs no-underline cursor-pointer bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300" title={`Tải xuống ${file.name || 'tệp'}`} aria-label={`Tải xuống ${file.name || 'tệp'}`}>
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
                                                        rehypePlugins={[rehypeRaw, [rehypeSanitize, htmlSchema]]}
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
                                                                    className={`underline underline-offset-2 font-medium break-all ${isSelf ? 'text-blue-700 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200' : 'text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300'}`}>
                                                                    <i className="fa-solid fa-link text-xs mr-1" aria-hidden="true" />
                                                                    {children}
                                                                </a>
                                                            ),
                                                            code: ({ className, children }) => {
                                                                const isBlock = Boolean(className) || String(children).includes('\n')
                                                                if (isBlock) {
                                                                    return (<code className={`block font-mono text-xs p-2.5 my-1.5 rounded-lg overflow-x-auto whitespace-pre ${isSelf ? 'bg-blue-200/50 text-slate-800 dark:bg-blue-900/60 dark:text-slate-100' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'}`}>{children}</code>)
                                                                }
                                                                return (
                                                                    <code
                                                                        className={`font-mono text-xs px-1.5 py-0.5 rounded ${isSelf ? 'bg-blue-200/50 text-pink-700 dark:bg-blue-900/60 dark:text-pink-300' : 'bg-slate-100 dark:bg-slate-800 text-pink-600 dark:text-pink-400'}`}>{children}
                                                                    </code>
                                                                )
                                                            },
                                                            pre: ({ children }) => <pre className="m-0 bg-transparent">{children}</pre>,
                                                            blockquote: ({ children }) => (
                                                                <blockquote
                                                                    className={`border-l-4 pl-3 py-0.5 my-1.5 italic rounded-r ${isSelf ? 'border-blue-500 bg-blue-200/40 text-slate-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-slate-200' : 'border-blue-500 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}>{children}
                                                                </blockquote>
                                                            ),
                                                            p: ({ children }) => <p className="m-0 whitespace-pre-wrap leading-relaxed">{children}</p>,
                                                            span: ({ node, children }) => (node?.properties?.dataMention ? <span className={`font-bold ${isSelf ? 'text-blue-700 dark:text-blue-300 underline underline-offset-2' : 'text-blue-700 dark:text-blue-400'}`}>{children}</span> : <span>{children}</span>),
                                                        }}>
                                                        {highlightMentions(formatMessageLinks(extracted.text), mentionableNames)}
                                                    </ReactMarkdown>
                                                )}
                                            </div>
                                        )}
                                        {reactionGroups.length > 0 && (
                                            <div className={`flex flex-wrap items-center gap-1 mt-1 ${isSelf ? 'justify-end' : 'justify-start'}`}>
                                                {reactionGroups.map((group) => (
                                                    <button
                                                        key={group.emoji}
                                                        type="button"
                                                        onClick={() => setReactionModalState({ messageId: msg.id, initialEmoji: group.emoji })}
                                                        title={group.users.join(', ')}
                                                        aria-label={`${group.emoji} (${group.count}): ${group.users.join(', ')}`}
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border cursor-pointer transition select-none ${
                                                            group.reactedByMe
                                                                ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-300'
                                                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700'
                                                        }`}
                                                    >
                                                        {group.unified ? (
                                                            <Emoji unified={group.unified} emojiStyle={EmojiStyle.NATIVE} size={14} />
                                                        ) : (
                                                            <span>{group.emoji}</span>
                                                        )}
                                                        <span>{group.count}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {isSelf && (
                                            <span className={`[font-size:0.6875rem] mt-1 ${hasCustomBackground ? 'px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs text-slate-700 dark:text-slate-200 shadow-xs' : 'text-slate-400 [padding:0_0.25rem]'}`}>
                                                {msg.sendFailed ? (
                                                    <span className="text-red-500">
                                                        <i className="fa-solid fa-circle-exclamation mr-1" aria-hidden="true" />Không thể gửi ·{' '}
                                                        <button type="button" onClick={() => handleRetrySend(msg.id)} className="bg-transparent border-0 p-0 font-semibold text-red-600 dark:text-red-400 underline underline-offset-2 cursor-pointer hover:text-red-700 dark:hover:text-red-400">Gửi lại</button>
                                                        {' · '}
                                                        <button type="button" onClick={() => dispatch(discardFailedMessage(msg.id))} className="bg-transparent border-0 p-0 font-semibold text-slate-500 dark:text-slate-400 underline underline-offset-2 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200">Xoá</button>
                                                    </span>
                                                ) : isWaitingToSend ? (
                                                    <><i className="fa-regular fa-clock mr-1" aria-hidden="true" />{typeof uploadProgress === 'number' ? `Đang tải lên ${uploadProgress}%` : 'Đang gửi…'}</>
                                                ) : (
                                                    <>
                                                        {formatMessageTime(msg.createAt)}
                                                        {isLatestSent && ' · Đã gửi'}
                                                    </>
                                                )}
                                            </span>
                                        )}
                                    </div>
                                    <div className={`flex items-center gap-0.5 self-center shrink-0 ${isSelf ? 'flex-row-reverse' : ''}`}>
                                        <div data-reaction-picker className="relative">
                                            <button type="button" onClick={() => toggleReactionPicker(msg.id)} className={`w-7 h-7 rounded-full border-0 flex items-center justify-center cursor-pointer transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 ${hasCustomBackground ? 'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 shadow-xs' : 'bg-transparent text-slate-400'} ${openReactionMessageId === msg.id ? 'opacity-100 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200' : 'opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'}`} title="Thả cảm xúc" aria-label="Thả cảm xúc" aria-haspopup="menu" aria-expanded={openReactionMessageId === msg.id}>
                                                <i className="fa-regular fa-face-smile" aria-hidden="true" />
                                            </button>
                                            {openReactionMessageId === msg.id && (
                                                <div role="menu" className={`absolute bottom-full mb-1.5 z-20 flex items-center gap-1 px-2 py-1.5 bg-white rounded-full border border-slate-200 shadow-lg select-none dark:bg-slate-800 dark:border-slate-700 ${isSelf ? 'right-0' : 'left-0'}`}>
                                                    {REACTION_EMOJIS.map((reaction) => (
                                                        <button key={reaction.unified} type="button" role="menuitem" onClick={() => handleSelectReaction(msg, reaction.emoji)} className={`w-8 h-8 rounded-full border-0 flex items-center justify-center cursor-pointer transition hover:scale-125 ${
                                                                myReaction === reaction.emoji ? 'bg-blue-100 dark:bg-blue-900/60 ring-1 ring-blue-400' : 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-700'
                                                            }`} title={reaction.label} aria-label={reaction.label}>
                                                            <Emoji unified={reaction.unified} emojiStyle={EmojiStyle.NATIVE} size={22} />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <div data-message-menu className="relative">
                                        <button type="button" onClick={(e) => toggleMessageMenu(msg.id, e.currentTarget)} className={`w-7 h-7 rounded-full border-0 flex items-center justify-center cursor-pointer transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 ${hasCustomBackground ? 'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 shadow-xs' : 'bg-transparent text-slate-400'} ${openMenuMessageId === msg.id ? 'opacity-100 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200' : 'opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'}`} title="Thao tác" aria-label="Thao tác với tin nhắn" aria-haspopup="menu" aria-expanded={openMenuMessageId === msg.id}>
                                            <i className="fa-solid fa-ellipsis" aria-hidden="true" />
                                        </button>
                                        {openMenuMessageId === msg.id && (
                                            <div role="menu" className={`absolute ${messageMenu?.up ? 'bottom-full mb-1' : 'top-full mt-1'} z-20 w-48 py-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg select-none ${isSelf ? 'right-0' : 'left-0'}`}>
                                                {copyText && (
                                                <button type="button" role="menuitem" onClick={() => void handleCopyMessage(copyText)} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-regular fa-copy w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    Sao chép nội dung
                                                </button>
                                                )}
                                                {hasImages && imageAttachments[0]?.url && (
                                                <button type="button" role="menuitem" onClick={() => {
                                                        closeMessageMenu()
                                                        dispatch(addCustomSticker(toStickerUrl(imageAttachments[0].url)))
                                                        toast.success('Đã thêm vào nhãn dán của tôi')
                                                    }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-regular fa-note-sticky w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    Thêm vào nhãn dán
                                                </button>
                                                )}
                                                <button type="button" role="menuitem" onClick={() => handleReplyMessage(msg)} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-solid fa-reply w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    Trả lời
                                                </button>
                                                {!isPendingMessage(msg) && (
                                                <button type="button" role="menuitem" onClick={() => { closeMessageMenu(); setForwardMessage(msg.mes) }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-solid fa-share w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    Chuyển tiếp
                                                </button>
                                                )}
                                                {!isPendingMessage(msg) && (
                                                <button type="button" role="menuitem" onClick={() => (pinnedId ? handleUnpinMessage(pinnedId) : handlePinMessage(msg))} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-solid fa-thumbtack w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    {pinnedId ? 'Bỏ ghim tin nhắn' : 'Ghim tin nhắn'}
                                                </button>
                                                )}
                                                <button type="button" role="menuitem" onClick={() => { closeMessageMenu(); openComingSoon('Đánh dấu tin nhắn') }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                                                    <i className="fa-regular fa-bookmark w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                                                    Đánh dấu
                                                </button>
                                                {isSelf && !isPendingMessage(msg) && (<button type="button" role="menuitem" onClick={() => { closeMessageMenu(); openComingSoon('Thu hồi tin nhắn') }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-transparent border-0 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"><i className="fa-solid fa-rotate-left w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />Thu hồi</button>)}
                                                <button type="button" role="menuitem" onClick={() => { closeMessageMenu(); setHideTarget(msg); setShowHideModal(true) }} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 dark:text-red-400 bg-transparent border-0 text-left cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30">
                                                    <i className="fa-regular fa-eye-slash w-4" aria-hidden="true" />
                                                    Ẩn tin nhắn
                                                </button>
                                            </div>
                                        )}
                                        </div>
                                    </div>
                                </div>
                                </Fragment>
                            )
                        })}
                    </>
                )}
            </div>
            <footer className="bg-white dark:bg-slate-900 [border-top:1px_solid_var(--palette-e2e8f0)] dark:[border-top-color:var(--color-slate-800)] flex flex-col select-none">
                {isNotInRoom ? (
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
                        <i className="fa-solid fa-lock text-slate-400" aria-hidden="true" />
                        <span>Bạn cần tham gia phòng để gửi tin nhắn</span>
                    </div>) : isBlocked ? (
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-3">
                        <span className="flex items-center gap-2">
                            <i className="fa-solid fa-ban text-red-500" aria-hidden="true" />
                            <span>Bạn đã chặn người này</span>
                        </span>
                        <button type="button" onClick={() => {
                                dispatch(toggleBlock(activeName))
                                toast.success(`Đã bỏ chặn ${activeName}`)
                            }} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer transition">
                            Bỏ chặn
                        </button>
                    </div> ) : (
                    <>
                        {activeReply && (
                            <div className="flex items-center justify-between gap-3 px-5 py-2 bg-slate-50 border-b border-slate-200 dark:bg-slate-800/70 dark:border-slate-800">
                                <div className="flex items-center gap-2.5 min-w-0 border-l-2 border-blue-500 pl-2.5">
                                    <i className="fa-solid fa-reply text-blue-500 text-xs shrink-0" aria-hidden="true" />
                                    <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
                                        Đang trả lời <strong className="font-semibold text-slate-900 dark:text-white">{activeReply.name}</strong>: <span className="text-slate-500 dark:text-slate-400">{activeReply.preview}</span>
                                    </span>
                                </div>
                                <button type="button" onClick={() => setReplyTarget(null)} className="w-6 h-6 rounded-full bg-transparent border-0 text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 flex items-center justify-center cursor-pointer shrink-0 transition dark:hover:bg-slate-700 dark:hover:text-slate-200" title="Hủy trả lời" aria-label="Hủy trả lời">
                                    <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                                </button>
                            </div>
                        )}
                        <div className="flex items-center gap-2 [padding:0.45rem_1.25rem] [border-bottom:1px_solid_var(--palette-f1f5f9)] dark:[border-bottom-color:var(--color-slate-800)]" role="toolbar" aria-label="Công cụ soạn thảo" onMouseDown={(e) => e.preventDefault()}>
                            <button type="button" onClick={() => toggleFormat('h')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [font-size:0.9375rem] font-extrabold ${activeFormats['h'] ? 'active' : ''}`} title="Tiêu đề (Heading)">H</button>
                            <button type="button" onClick={() => toggleFormat('b')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [font-size:0.9375rem] [font-weight:900] ${activeFormats['b'] ? 'active' : ''}`} title="In đậm (Ctrl + B)">B</button>
                            <button type="button" onClick={() => toggleFormat('i')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [font-size:0.9375rem] [font-style:italic] [font-family:Georgia,_'Times_New_Roman',_serif] font-semibold ${activeFormats['i'] ? 'active' : ''}`} title="In nghiêng (Ctrl + I)">I</button>
                            <button type="button" onClick={() => toggleFormat('u')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [font-size:0.9375rem] [text-decoration:underline] [text-underline-offset:2px] font-bold ${activeFormats['u'] ? 'active' : ''}`} title="Gạch chân (Ctrl + U)">U</button>
                            <button type="button" onClick={() => toggleFormat('s')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 [font-size:0.9375rem] [text-decoration:line-through] font-bold ${activeFormats['s'] ? 'active' : ''}`} title="Gạch ngang (Strikethrough)">S</button>
                            <button
                                type="button"
                                onClick={() => toggleFormat('align')}
                                className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${alignMode !== 'left' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`}
                                title={`Căn lề (Hiện tại: ${
                                alignMode === 'center' ? 'Giữa' : alignMode === 'right' ? 'Phải' : 'Trái'} - Bấm để chuyển tiếp)`}>
                                {alignMode === 'center' && <i className="fa-solid fa-align-center" aria-hidden="true" />}
                                {alignMode === 'right' && <i className="fa-solid fa-align-right" aria-hidden="true" />}
                                {alignMode === 'left' && <i className="fa-solid fa-align-left" aria-hidden="true" />}
                            </button>
                            <button type="button" onClick={() => toggleFormat('link')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 ${activeFormats['link'] ? 'active' : ''}`} title="Chèn liên kết">
                                <i className="fa-solid fa-link" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('code')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 ${activeFormats['code'] ? 'active' : ''}`} title="Chèn mã">
                                <i className="fa-solid fa-code" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('quote')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 ${activeFormats['quote'] ? 'active' : ''}`} title="Trích dẫn (Quote)">
                                <i className="fa-solid fa-quote-left" aria-hidden="true" />
                            </button>
                            <div className="[width:1px] [height:1.125rem] bg-slate-300 dark:bg-slate-600 [margin:0_0.375rem]" />
                            <button type="button" onClick={() => toggleFormat('ul')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 ${activeFormats['ul'] ? 'active' : ''}`} title="Danh sách dấu đầu dòng">
                                <i className="fa-solid fa-list-ul" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => toggleFormat('ol')} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 [&.active]:bg-blue-50 dark:[&.active]:bg-blue-950/40 [&.active]:text-blue-600 dark:[&.active]:text-blue-400 ${activeFormats['ol'] ? 'active' : ''}`} title="Danh sách số">
                                <i className="fa-solid fa-list-ol" aria-hidden="true" />
                            </button>
                            <div className="[width:1px] [height:1.125rem] bg-slate-300 dark:bg-slate-600 [margin:0_0.375rem]" />
                            <div className="relative">
                                <button type="button" onClick={() => setShowMore((v) => !v)} className={`[min-width:1.875rem] [height:1.875rem] [padding:0_0.35rem] [border-radius:0.375rem] border-0 bg-transparent text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${showMore ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`} title="Thêm" aria-label="Thêm" aria-expanded={showMore}><i className="fa-solid fa-ellipsis" aria-hidden="true" /></button>
                                {showMore && <>
                                    <div className="fixed inset-0 z-30" onClick={() => setShowMore(false)} />
                                    <div className="absolute left-0 bottom-full mb-2 z-40 w-48 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg" role="menu" onClick={() => setShowMore(false)}>
                                        <button type="button" role="menuitem" onClick={() => setShowCamera(true)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg border-0 bg-transparent text-sm text-slate-700 dark:text-slate-200 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"><i className="fa-solid fa-camera w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />Chụp ảnh</button>
                                        <button type="button" role="menuitem" onClick={() => setShowContactCard(true)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg border-0 bg-transparent text-sm text-slate-700 dark:text-slate-200 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"><i className="fa-regular fa-address-card w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />Gửi danh thiếp</button>
                                        <button type="button" role="menuitem" onClick={handleSendLocation} disabled={locating} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg border-0 bg-transparent text-sm text-slate-700 dark:text-slate-200 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"><i className={`fa-solid ${locating ? 'fa-spinner fa-spin' : 'fa-location-dot'} w-5 text-center text-slate-500 dark:text-slate-400`} aria-hidden="true" />Gửi vị trí</button>
                                        {isGroupChat && <button type="button" role="menuitem" onClick={() => setShowCreatePoll(true)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg border-0 bg-transparent text-sm text-slate-700 dark:text-slate-200 text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"><i className="fa-solid fa-square-poll-vertical w-5 text-center text-slate-500 dark:text-slate-400" aria-hidden="true" />Tạo bình chọn</button>}
                                    </div>
                                </>}
                            </div>
                        </div>
                        {linkBox && (
                            <div className="flex flex-wrap items-center gap-2 [padding:0.5rem_1rem] border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                                <i className="fa-solid fa-link text-slate-400 text-xs" aria-hidden="true" />
                                <input type="text" value={linkBox.text} onChange={(e) => setLinkBox({ ...linkBox, text: e.target.value })} placeholder="Chữ hiển thị" aria-label="Chữ hiển thị" className="w-44 h-8 px-3 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 outline-none focus:ring-1 focus:ring-blue-500" />
                                <input type="text" value={linkBox.url} autoFocus onChange={(e) => setLinkBox({ ...linkBox, url: e.target.value, error: '' })} onKeyDown={(e) => {if (e.key === 'Enter') {e.preventDefault(); handleSendLink()} else if (e.key === 'Escape') setLinkBox(null)}} placeholder="Dán đường dẫn, ví dụ: google.com" aria-label="Đường dẫn" className={`flex-1 min-w-40 h-8 px-3 rounded-full border bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 outline-none focus:ring-1 focus:ring-blue-500 ${linkBox.error ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`} />
                                {linkBox.error && <span className="text-xs text-red-500">{linkBox.error}</span>}
                                <button type="button" onClick={() => setLinkBox(null)} className="h-8 px-3 rounded-full border-0 bg-transparent text-xs text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer">Hủy</button>
                                <button type="button" onClick={handleSendLink} disabled={!linkBox.url.trim()} className="h-8 px-4 rounded-full border-0 bg-blue-600 text-white text-xs font-semibold cursor-pointer hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed">Gửi</button>
                            </div>
                        )}
                        {(previewUrls.length > 0 || selectedDocFiles.length > 0) && (
                            <div className="flex items-center gap-2 p-2 px-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-x-auto select-none">
                                {previewUrls.map((url, idx) => {
                                    const file = selectedFiles[idx]
                                    const isVideo = file?.type.startsWith('video/')
                                    return (
                                    <div key={idx} className="relative group shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-black/5">
                                            {isVideo ? (
                                                <div className="w-full h-full relative bg-slate-900 flex items-center justify-center">
                                                    <video src={url} className="w-full h-full object-cover opacity-80" muted playsInline />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                        <i className="fa-solid fa-play text-white text-xs" aria-hidden="true" />
                                                    </div>
                                                    <span className="absolute bottom-0.5 right-0.5 bg-black/75 text-white text-[8px] font-bold px-1 rounded">
                                                        VIDEO
                                                    </span>
                                                </div>) : (
                                        <img src={url} alt={`Ảnh xem trước ${idx + 1}`} className="w-full h-full object-cover"/>
                                            )}
                                        {!isVideo && (
                                            <button type="button" onClick={() => setEditingImageIndex(idx)} className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/65 hover:bg-blue-600 text-white rounded text-[9px] font-semibold cursor-pointer transition border-0 flex items-center gap-1" title="Chỉnh sửa ảnh" aria-label="Chỉnh sửa">
                                                <i className="fa-solid fa-pen text-[8px]" aria-hidden="true" />
                                                <span>Chỉnh sửa</span>
                                            </button>)}
                                        <button type="button" onClick={() => handleRemoveSelectedFile(idx)} className="absolute top-1 right-1 w-5 h-5 bg-black/60 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer transition border-0 disabled:opacity-50" title="Xóa tệp này">
                                            <i className="fa-solid fa-xmark" aria-hidden="true" />
                                        </button>
                                    </div>
                                    )
                                })}
                                {selectedDocFiles.map((doc, idx) => {
                                    const iconInfo = getFileIconInfo(doc.name)
                                    return (
                                        <div key={idx} className="relative group shrink-0 flex items-center gap-2 p-2 pr-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 max-w-[200px]">
                                            <div className={`w-8 h-8 rounded flex items-center justify-center text-sm shrink-0 ${iconInfo.bg} ${iconInfo.color}`}>
                                                <i className={iconInfo.icon} aria-hidden="true" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate m-0" title={doc.name}>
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
                            {isSuggestionOpen && (
                                <SuggestionPopup title={suggestionTrigger?.kind === 'mention' ? 'Nhắc đến thành viên' : 'Câu trả lời nhanh'} items={suggestionItems} activeIndex={Math.min(activeSuggestionIndex, suggestionItems.length - 1)} onActiveIndexChange={setActiveSuggestionIndex} onSelect={handleSelectSuggestion} />
                            )}
                            {recordKey === conversationKey && <VoiceRecorder onClose={() => setRecordKey('')} onSend={handleSendVoice} />}
                            <div className="flex-1 relative flex items-center min-w-0">
                                <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Nội dung tin nhắn" spellCheck={false}
                                    onInput={handleEditorInput} onClick={detectSuggestionTrigger} onBlur={closeSuggestions} onFocus={closeSearch} onKeyDown={handleKeyDown} onKeyUp={refreshToolbar} onPaste={handlePaste} onDrop={(e) => e.preventDefault()}
                                    data-empty={!inputValue} data-placeholder={previewUrls.length > 0 || selectedDocFiles.length > 0 ? "Thêm chú thích..." : "Nhập tin nhắn..."}
                                    className={`w-full min-w-0 min-h-[2.5rem] max-h-32 overflow-y-auto select-text whitespace-pre-wrap break-words bg-slate-100 dark:bg-slate-800 border border-transparent rounded-2xl py-2 pl-4 ${canSpeech ? 'pr-10' : 'pr-4'} text-[0.84375rem] text-slate-800 dark:text-slate-100 outline-none transition-all duration-150 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-300 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)] data-[empty=true]:before:content-[attr(data-placeholder)] before:text-slate-400 before:pointer-events-none before:float-left before:w-0 before:whitespace-nowrap [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:font-mono [&_code]:bg-slate-200 dark:[&_code]:bg-slate-700 [&_code]:rounded [&_code]:px-1 [&_pre]:font-mono [&_pre]:bg-slate-200 dark:[&_pre]:bg-slate-700 [&_pre]:rounded [&_pre]:p-2 [&_a]:text-blue-600 dark:[&_a]:text-blue-400 [&_a]:underline`}
                                />
                                {canSpeech && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={toggleSpeech} className={`absolute right-1.5 bottom-1 w-8 h-8 rounded-full border-0 flex items-center justify-center cursor-pointer [transition:all_0.15s_ease] ${speech.listening ? 'bg-red-500 text-white animate-pulse' : 'bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'}`} title={speech.listening ? 'Dừng nhập bằng giọng nói' : 'Nói để nhập chữ'} aria-label={speech.listening ? 'Dừng nhập bằng giọng nói' : 'Nói để nhập chữ'} aria-pressed={speech.listening}><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3" /></svg></button>}
                            </div>
                            <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,video/*" multiple className="hidden"/>
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50" title="Gửi hình ảnh, video" aria-label="Gửi hình ảnh, video">
                                <i className="fa-regular fa-image" aria-hidden="true" />
                            </button>
                            <input type="file" ref={docFileInputRef} onChange={handleDocFileSelect} multiple className="hidden"/>
                            <button type="button" onClick={() => docFileInputRef.current?.click()} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-50" title="Đính kèm tệp tin" aria-label="Đính kèm tệp tin">
                                <i className="fa-solid fa-paperclip" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => setRecordKey(conversationKey)} className="w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100" title="Ghi âm tin nhắn thoại" aria-label="Ghi âm tin nhắn thoại">
                                <i className="fa-solid fa-microphone" aria-hidden="true" />
                            </button>
                            <button
                                ref={stickerButtonRef}
                                type="button"
                                onClick={() => {
                                    setIsStickerPickerOpen((prev) => !prev)
                                    setIsEmojiPickerOpen(false)
                                }}
                                className={`w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${isStickerPickerOpen ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`}
                                title="Nhãn dán"
                                aria-label="Nhãn dán"
                            >
                                <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M21 13V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h7l8-8z" />
                                    <path d="M13 21v-5a3 3 0 0 1 3-3h5" />
                                    <circle cx="9" cy="9.5" r="0.6" fill="currentColor" />
                                    <circle cx="15" cy="9.5" r="0.6" fill="currentColor" />
                                    <path d="M8.5 13.5c1 1.2 2.5 1.6 3.5 1.3" />
                                </svg>
                            </button>
                            <button
                                ref={emojiButtonRef}
                                type="button"
                                onClick={() => {
                                    setIsEmojiPickerOpen((prev) => !prev)
                                    setIsStickerPickerOpen(false)
                                }}
                                className={`w-8 h-8 rounded-full border-0 bg-transparent text-slate-500 dark:text-slate-400 flex items-center justify-center [font-size:1.05rem] cursor-pointer [transition:all_0.15s_ease] shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ${isEmojiPickerOpen ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : ''}`}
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
            <HideMessageModal isOpen={showHideModal} onClose={() => setShowHideModal(false)} onConfirm={handleHideMessage} />
            <ForwardModal message={forwardMessage} onClose={() => setForwardMessage(null)} />
            <CameraModal isOpen={showCamera} onClose={() => setShowCamera(false)} onSend={(file) => { dispatch(sendChat({ text: '', images: [file] })).unwrap().catch((err) => notifySendFailed(err, 'Gửi ảnh thất bại')) }} />
            <ImageEditorModal isOpen={editingImageIndex !== null && Boolean(previewUrls[editingImageIndex])} imageUrl={editingImageIndex !== null ? (previewUrls[editingImageIndex] ?? null) : null} fileName={editingImageIndex !== null ? (selectedFiles[editingImageIndex]?.name ?? 'edited-image.png') : 'edited-image.png'} mimeType={editingImageIndex !== null ? selectedFiles[editingImageIndex]?.type : undefined} onSave={handleSaveEditedImage} onClose={() => setEditingImageIndex(null)}/>
            <SendContactCardModal isOpen={showContactCard} partner={!isGroupChat && !isSelfChat ? activeName : undefined} onClose={() => setShowContactCard(false)} onSend={handleSendContactCard} />
            <CreatePollModal isOpen={showCreatePoll} onClose={() => setShowCreatePoll(false)} onCreate={handleCreatePoll} />
            <MemberProfileModal member={profileName ? { name: profileName, role: profileIndex === 0 ? 'Trưởng nhóm' : profileIndex > 0 ? 'Thành viên' : '' } : null} isOnline={Boolean(profileName && userOnlineMap[profileName])} palette={getAvatarPalette(profileName ?? '')} onClose={() => setProfileName(null)} onMessage={isGroupChat ? (name) => { setProfileName(null); dispatch(setCurrentChatTarget({ name, type: 0 })) } : undefined} />
            <ReactionListModal isOpen={Boolean(reactionModalState)} groups={reactionModalState ? (reactionsByMessageId.get(reactionModalState.messageId)?.groups ?? []) : []} initialEmoji={reactionModalState?.initialEmoji} onClose={() => setReactionModalState(null)}/>
            <ImageModal
                isOpen={lightboxOpen}
                images={lightboxImages}
                initialIndex={lightboxIndex}
                onClose={() => setLightboxOpen(false)}
            />
        </section>
    )
}