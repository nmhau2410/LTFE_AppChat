import { Link } from 'react-router-dom'

export default function MainSidebar() {
    return (
        <aside className="w-16 border-r p-4 flex flex-col space-y-4">
            <Link to="/chat">Chat</Link>
            <Link to="/contacts">Contacts</Link>
            <Link to="/settings">Settings</Link>
            <Link to="/login">Logout</Link>
        </aside>)
}