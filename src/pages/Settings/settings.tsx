import { useState } from 'react'
import MainSidebar from '@/components/layout/MainSidebar'
import SettingsSidebar from './SettingsSidebar'
import HeaderSetting from '@/components/settings/SettingsHeader'
import ProfileTab from './ProfileTab'
import AppearanceTab from './AppearanceTab'
import PrivacyTab from './PrivacyTab'
import QuickRepliesTab from './QuickRepliesTab'
import NotificationTab from './NotificationTab'
import MyStatsTab from './MyStatsTab'
export default function Settings() {
    const [activeTab, setActiveTab] = useState('profile')

    const tabTitleMap: Record<string, string> = {
        profile: 'Hồ sơ cá nhân',
        appearance: 'Giao diện',
        privacy: 'Quyền riêng tư',
        quickReplies: 'Câu trả lời nhanh',
        notifications: 'Thông báo',
        stats: 'Thống kê của tôi',
        contact: 'Liên hệ & Trợ giúp',
    }

    return (
        <div className="flex h-screen bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 overflow-hidden">
            <MainSidebar />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <HeaderSetting breadcrumb={tabTitleMap[activeTab] || 'Hồ sơ cá nhân'} />
                <div className="flex flex-1 min-h-0 overflow-hidden">
                    <SettingsSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
                    <div className="flex-1 p-6 overflow-y-auto">
                        {activeTab === 'profile' && <ProfileTab />}
                        {activeTab === 'appearance' && <AppearanceTab />}
                        {activeTab === 'privacy' && <PrivacyTab />}
                        {activeTab === 'quickReplies' && <QuickRepliesTab />}
                        {activeTab === 'notifications' && <NotificationTab />}
                        {activeTab === 'stats' && <MyStatsTab />}
                        {activeTab === 'contact' && <div>Liên hệ & Trợ giúp</div>}
                    </div>
                </div>
            </div>
        </div>
    )
}