import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import SettingsSidebar from './SettingsSidebar'
import HeaderSetting from '@/components/settings/SettingsHeader'
import ProfileTab from './ProfileTab'
import AppearanceTab from './AppearanceTab'
import PrivacyTab from './PrivacyTab'

export default function Settings() {
    const [activeTab, setActiveTab] = useState('appearance')

    const tabTitleMap: Record<string, string> = {
        appearance: 'Giao diện',
        profile: 'Hồ sơ',
        privacy: 'Quyền riêng tư',
    }

    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            <MainSidebar />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <HeaderSetting breadcrumb={tabTitleMap[activeTab] || 'Giao diện'} />
                <div className="flex flex-1 min-h-0 overflow-hidden">
                    <SettingsSidebar setActiveTab={setActiveTab} />
                    <div className="flex-1 p-6 overflow-y-auto">
                        {activeTab === 'profile' && <ProfileTab />}
                        {activeTab === 'appearance' && <AppearanceTab />}
                        {activeTab === 'privacy' && <PrivacyTab />}
                    </div>
                </div>
            </div>
        </div>
    )
}

