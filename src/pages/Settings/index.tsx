import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import SettingsSidebar from './SettingsSidebar'
import ProfileTab from './ProfileTab'
import AppearanceTab from './AppearanceTab'
import PrivacyTab from './PrivacyTab'

export default function Settings() {
    const [activeTab, setActiveTab] = useState('profile')
    return (
        <div className="flex h-screen">
            <MainSidebar />
            <SettingsSidebar setActiveTab={setActiveTab} />
            <div className="p-4">
                {activeTab === 'profile' && <ProfileTab />}
                {activeTab === 'appearance' && <AppearanceTab />}
                {activeTab === 'privacy' && <PrivacyTab />}
            </div>
        </div>)}