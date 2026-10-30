import { createBrowserRouter } from 'react-router-dom'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Chat from '@/pages/Chat'
import Contacts from '@/pages/Contacts'
import Settings from '@/pages/Settings/settings.tsx'
import NotFound from '@/pages/NotFound'

export enum RouterBase {
    Dev = '/',
    Prod = '/LTFE_AppChat/',}
export const router = createBrowserRouter(
        [{ path: '/', element: <Home /> },
        { path: '/login', element: <Login /> },
        { path: '/register', element: <Register /> },
        { path: '/chat', element: <Chat /> },
        { path: '/contacts', element: <Contacts /> },
        { path: '/settings', element: <Settings /> },
        { path: '*', element: <NotFound /> },],
    {basename: import.meta.env.DEV ? RouterBase.Dev : RouterBase.Prod,})