import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { router } from './routes'
import ws from '@/services/websocket/WebSocketInstance'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { connectionLost, reconnectSocket, retryReconnectNow, startConnectionWatchdog } from '@/store/slices/socketSlice'
import { initChatWebSocketListener, releasePendingMessageFiles, restorePendingMessages, startOutboxSync } from '@/store/slices/chatSlice'
import ReconnectBanner from '@/components/common/ReconnectBanner'

export default function App() {
    const dispatch = useAppDispatch()
    const currentUser = useAppSelector((s) => s.user.currentUser)

    useEffect(() => {
        const handleOffline = () => {
            dispatch(connectionLost())
            ws.dropConnection()
        }
        const handleOnline = () => {
            ws.abortConnecting()
            retryReconnectNow()
            void dispatch(reconnectSocket())
        }
        ws.onClose = () => {
            void dispatch(reconnectSocket())
        }
        window.addEventListener('offline', handleOffline)
        window.addEventListener('online', handleOnline)
        return () => {
            ws.onClose = null
            window.removeEventListener('offline', handleOffline)
            window.removeEventListener('online', handleOnline)
        }
    }, [dispatch])

    useEffect(() => {
        if (!currentUser) {
            releasePendingMessageFiles()
            return
        }
        const stopChatListener = initChatWebSocketListener(dispatch)
        void dispatch(restorePendingMessages())
        const stopOutboxSync = dispatch(startOutboxSync())
        const stopConnectionWatchdog = dispatch(startConnectionWatchdog())
        return () => {
            stopChatListener()
            stopOutboxSync()
            stopConnectionWatchdog()
        }
    }, [currentUser, dispatch])

    return (<> <RouterProvider router={router} />
    <ReconnectBanner />
    <Toaster position="top-right" reverseOrder={false} /></>)}
