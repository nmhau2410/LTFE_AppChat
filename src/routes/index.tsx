import { createBrowserRouter } from 'react-router-dom'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Chat from '@/pages/Chat'
import Contacts from '@/pages/Contacts'
import Settings from '@/pages/Settings/settings.tsx'
import NotFound from '@/pages/NotFound'
import ComingSoon from '@/pages/ComingSoon'
import Terms from '@/pages/Terms'
import Privacy from '@/pages/Privacy'
import Support from '@/pages/Support'
import QuickGuide from '@/pages/QuickGuide'
import Security from '@/pages/Security'
import JoinRoomByLink from '@/pages/JoinRoom'
import ProtectedRoute from '@/routes/ProtectedRoute'
import GuestRoute from '@/routes/GuestRoute'

export enum RouterBase {
    Dev = '/',
    Prod = '/LTFE_AppChat/',}
export const router = createBrowserRouter(
        [{ path: '/', element: <Home /> },
        {element: <GuestRoute />,
            children: [
        { path: '/login', element: <Login /> },
        { path: '/register', element: <Register /> },
        ],},
        {element: <ProtectedRoute />,
        children: [
        { path: '/chat', element: <Chat /> },
        { path: '/contacts', element: <Contacts /> },
        { path: '/settings', element: <Settings /> },
        { path: '/join/:roomName', element: <JoinRoomByLink /> },
        ],
        },
        { path: '/terms', element: <Terms /> },
        { path: '/privacy', element: <Privacy /> },
        { path: '/support', element: <Support /> },
        { path: '/guide', element: <QuickGuide /> },
        { path: '/security', element: <Security /> },
        { path: '/coming-soon', element: <ComingSoon /> },
        { path: '*', element: <NotFound /> },],
    {basename: import.meta.env.DEV ? RouterBase.Dev : RouterBase.Prod,})