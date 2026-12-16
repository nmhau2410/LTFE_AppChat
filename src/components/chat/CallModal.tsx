import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { CALL_LIMIT_MS, endCall, getCallConfig, getCallMessage, getCallStartTime, NO_ANSWER_MS, sendCallEnd, sendCallEndNow, sendCallMessageNow, sendCallSignal } from '@/store/slices/callSlice'
export default function CallModal() {
    const dispatch = useAppDispatch()
    const call = useAppSelector((state) => state.call.call)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const endedAt = useAppSelector((state) => state.call.call ? state.call.history[state.call.call.roomId]?.endAt : undefined)
    const boxRef = useRef<HTMLDivElement>(null)
    const membersRef = useRef(new Set<string>())
    const leftRef = useRef(false)
    const joinedRef = useRef(false)
    const [readyRoom, setReadyRoom] = useState('')
    const isLastPerson = () => !call?.isGroup || (membersRef.current.size === 0 && (call.isCaller || joinedRef.current))
    const leaveCall = () => {
        if (!call || leftRef.current) return
        leftRef.current = true
        if (isLastPerson()) dispatch(sendCallEnd(call))
        dispatch(endCall())
    }
    useEffect(() => {
        const box = boxRef.current
        if (!call || !currentUser || !box) return
        const config = getCallConfig()
        if (!config) {toast.error('Chưa cấu hình dịch vụ gọi thoại'); dispatch(endCall()); return}
        const timeLeft = getCallStartTime(call.roomId) + CALL_LIMIT_MS - Date.now()
        if (timeLeft <= 0) {toast('Cuộc gọi đã kết thúc'); dispatch(endCall()); return}
        membersRef.current = new Set()
        leftRef.current = false
        joinedRef.current = false
        const people = () => [currentUser, ...membersRef.current]
        const lastPerson = () => !call.isGroup || (membersRef.current.size === 0 && (call.isCaller || joinedRef.current))
        const endSender = () => (people().includes(call.caller) ? call.caller === currentUser : [...people()].sort()[0] === currentUser)
        let emptyTimer: ReturnType<typeof setTimeout> | undefined
        let joined = false
        let stopped = false
        let destroy = () => {}
        const endIfEmpty = (text: string) => {
            if (membersRef.current.size > 0 || leftRef.current) return
            leftRef.current = true
            toast(text)
            dispatch(sendCallEnd(call))
            dispatch(endCall())
        }
        if (call.isCaller) emptyTimer = setTimeout(() => endIfEmpty('Không có ai tham gia cuộc gọi'), NO_ANSWER_MS)
        const warnTimer = setTimeout(() => toast('Cuộc gọi sẽ kết thúc sau 5 phút'), timeLeft - 5 * 60 * 1000)
        const limitTimer = setTimeout(() => {
            if (leftRef.current) return
            leftRef.current = true
            toast('Cuộc gọi đã đạt giới hạn 2 giờ')
            if (endSender()) dispatch(sendCallEnd(call))
            dispatch(endCall())
        }, timeLeft)
        const handleCloseTab = () => {
            if (joined) sendCallMessageNow(call, getCallMessage(call, 'call_leave', currentUser))
            joined = false
            if (!leftRef.current && lastPerson()) sendCallEndNow(call)
        }
        window.addEventListener('pagehide', handleCloseTab)
        import('@zegocloud/zego-uikit-prebuilt').then(({ ZegoUIKitPrebuilt }) => {
            if (stopped || leftRef.current) return
            setReadyRoom(call.roomId)
            const token = ZegoUIKitPrebuilt.generateKitTokenForTest(config.appId, config.secret, call.roomId, currentUser, currentUser)
            const zp = ZegoUIKitPrebuilt.create(token)
            destroy = () => zp.destroy()
            zp.joinRoom({
                container: box,
                scenario: { mode: call.isGroup ? ZegoUIKitPrebuilt.GroupCall : ZegoUIKitPrebuilt.OneONoneCall },
                showPreJoinView: false, turnOnCameraWhenJoining: Boolean(call.isVideo), showMyCameraToggleButton: Boolean(call.isVideo),
                showScreenSharingButton: Boolean(call.isVideo), showTextChat: false, showLayoutButton: false,
                showRoomTimer: true, showLeavingView: false, showLeaveRoomConfirmDialog: false,
                onJoinRoom: () => {
                    joined = true
                    joinedRef.current = true
                    dispatch(sendCallSignal({ call, action: 'call_join' }))
                    if (!call.isCaller) emptyTimer = setTimeout(() => endIfEmpty('Cuộc gọi đã kết thúc'), 5000)
                },
                onUserJoin: (users) => {users.forEach((u) => membersRef.current.add(u.userID)); clearTimeout(emptyTimer)},
                onUserLeave: (users) => {
                    users.forEach((u) => membersRef.current.delete(u.userID))
                    if (!call.isGroup && membersRef.current.size === 0 && !leftRef.current) {
                        leftRef.current = true
                        toast('Người kia đã kết thúc cuộc gọi')
                        dispatch(sendCallEnd(call))
                        dispatch(endCall())
                    }
                    if (call.isGroup && membersRef.current.size === 0 && !leftRef.current) {
                        toast('Chỉ còn mình bạn, cuộc gọi sẽ tự kết thúc sau 1 phút')
                        clearTimeout(emptyTimer)
                        emptyTimer = setTimeout(() => endIfEmpty('Không còn ai trong cuộc gọi'), 60000)
                    }
                },
                onLeaveRoom: () => {
                    if (leftRef.current) return
                    leftRef.current = true
                    if (lastPerson()) dispatch(sendCallEnd(call))
                    dispatch(endCall())
                },
            })
        }).catch(() => {
            if (stopped || leftRef.current) return
            leftRef.current = true
            toast.error('Không thể mở cuộc gọi, vui lòng kiểm tra mạng')
            if (call.isCaller) dispatch(sendCallEnd(call))
            dispatch(endCall())
        })
        return () => {
            stopped = true
            window.removeEventListener('pagehide', handleCloseTab)
            if (joined) dispatch(sendCallSignal({ call, action: 'call_leave' }))
            clearTimeout(emptyTimer)
            clearTimeout(warnTimer)
            clearTimeout(limitTimer)
            destroy()
        }
    }, [call, currentUser, dispatch])
    useEffect(() => {
        if (!call || call.isGroup || !endedAt || leftRef.current) return
        leftRef.current = true
        toast(call.isCaller && membersRef.current.size === 0 ? 'Người kia đã từ chối cuộc gọi' : 'Người kia đã kết thúc cuộc gọi')
        dispatch(endCall())
    }, [call, endedAt, dispatch])
    if (!call) return null
    return (<div className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95">
            <div className="flex items-center justify-between px-5 py-3 text-white">
                <span className="truncate text-sm font-semibold"><i className={`fa-solid ${call.isVideo ? 'fa-video' : 'fa-phone'} mr-2 text-emerald-400`} aria-hidden="true" />{call.isVideo ? 'Cuộc gọi video' : 'Cuộc gọi thoại'} · {call.name}</span>
                <button type="button" onClick={leaveCall} className="px-4 py-1.5 rounded-full border-0 bg-red-600 text-white text-sm font-semibold cursor-pointer hover:bg-red-700" title="Kết thúc cuộc gọi">Kết thúc</button>
            </div>
            <div className="relative flex-1 min-h-0">
                <div ref={boxRef} className="w-full h-full" />
                {readyRoom !== call.roomId && <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white"><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />Đang mở cuộc gọi…</div>}
            </div>
        </div>)
}