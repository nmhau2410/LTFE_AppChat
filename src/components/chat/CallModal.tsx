import { useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { endCall } from '@/store/slices/callSlice'

export default function CallModal() {
    const dispatch = useAppDispatch()
    const call = useAppSelector((state) => state.call.call)
    const currentUser = useAppSelector((state) => state.user.currentUser)
    const boxRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const box = boxRef.current
        if (!call || !currentUser || !box) return
        const appId = Number(import.meta.env.VITE_ZEGO_APP_ID)
        const secret = import.meta.env.VITE_ZEGO_SERVER_SECRET
        if (!appId || !secret) {
            toast.error('Chưa cấu hình dịch vụ gọi thoại')
            dispatch(endCall())
            return
        }
        const token = ZegoUIKitPrebuilt.generateKitTokenForTest(appId, secret, call.roomId, currentUser, currentUser)
        const zp = ZegoUIKitPrebuilt.create(token)
        zp.joinRoom({
            container: box,
            scenario: { mode: call.isGroup ? ZegoUIKitPrebuilt.GroupCall : ZegoUIKitPrebuilt.OneONoneCall },
            showPreJoinView: false,
            turnOnCameraWhenJoining: false,
            showMyCameraToggleButton: false,
            showScreenSharingButton: false,
            showTextChat: false,
            showLayoutButton: false,
            showRoomTimer: true,
            showLeavingView: false,
            onLeaveRoom: () => dispatch(endCall()),
        })
        return () => zp.destroy()
    }, [call, currentUser, dispatch])

    if (!call) return null
    return (
        <div className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95">
            <div className="flex items-center justify-between px-5 py-3 text-white">
                <span className="truncate text-sm font-semibold"><i className="fa-solid fa-phone mr-2 text-emerald-400" aria-hidden="true" />Cuộc gọi thoại · {call.name}</span>
                <button type="button" onClick={() => dispatch(endCall())} className="w-9 h-9 rounded-full border-0 bg-white/10 text-white flex items-center justify-center cursor-pointer hover:bg-white/20" title="Đóng cuộc gọi" aria-label="Đóng cuộc gọi">
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
            </div>
            <div ref={boxRef} className="flex-1 min-h-0" />
        </div>
    )
}
