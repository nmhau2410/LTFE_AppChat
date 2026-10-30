import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import SettingsSidebar from './SettingsSidebar'
import HeaderSetting from '@/components/settings/SettingsHeader'
import ProfileTab from './ProfileTab'
import AppearanceTab from './AppearanceTab'
import PrivacyTab from './PrivacyTab'
import './Settings.css'

export default function Settings() {
    const [activeTab, setActiveTab] = useState('profile')

    const tabTitleMap: Record<string, string> = {
        profile: 'Hồ sơ cá nhân',
        appearance: 'Giao diện',
        privacy: 'Quyền riêng tư',
        contact: 'Liên hệ & Trợ giúp',
    }

    return (
        <div className="settings-layout">
            <MainSidebar />
            <div className="settings-main">
                <HeaderSetting breadcrumb={tabTitleMap[activeTab] || 'Hồ sơ cá nhân'} />
                <div className="settings-content-wrapper">
                    <SettingsSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
                    <div className="settings-tab-content">
                        {activeTab === 'profile' && <ProfileTab />}
                        {activeTab === 'appearance' && <AppearanceTab />}
                        {activeTab === 'privacy' && <PrivacyTab />}
                        {activeTab === 'contact' && <div>Liên hệ & Trợ giúp</div>}
                    </div>
                </div>
            </div>
        </div>
    )
}