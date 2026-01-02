import React, { useState, useEffect } from 'react';
import type { Employee, OrganizationSettings, NotificationPreferences } from '../types';
import * as supabaseService from '../services/supabaseService';
import { UpdatePasswordModal } from './UpdatePasswordModal';
import { Camera } from 'lucide-react';

type SettingTab = 'Profile' | 'Notifications' | 'Security' | 'Organization';

const SettingsTab: React.FC<{ tab: SettingTab, activeTab: SettingTab, onClick: (tab: SettingTab) => void }> = ({ tab, activeTab, onClick }) => (
    <button
        onClick={() => onClick(tab)}
        className={`px-4 py-2 text-sm font-medium rounded-md w-full text-left ${activeTab === tab
            ? 'bg-primary-100 text-primary-700'
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            }`}
    >
        {tab === 'Organization' ? 'Organization Settings' : tab}
    </button>
);

interface SettingsProps {
    user: Employee;
    onUpdateProfile: (updates: Partial<Employee>) => Promise<void>;
}

const defaultPreferences: NotificationPreferences = {
    tasks: { email: true, in_app: true },
    leave_requests: { email: true, in_app: true },
    company_news: { email: true, in_app: true },
    performance_reviews: { email: false, in_app: true },
};

const notificationSettingsConfig = [
    { key: 'tasks' as const, label: 'New Task Assigned', description: 'When a new task is assigned to you.' },
    { key: 'leave_requests' as const, label: 'Leave Request Updates', description: 'When your leave request is approved or rejected.' },
    { key: 'company_news' as const, label: 'Company News', description: 'When a new company-wide announcement is published.' },
    { key: 'performance_reviews' as const, label: 'Performance Reviews', description: 'Reminders for upcoming performance reviews.' },
];

export const Settings: React.FC<SettingsProps> = ({ user, onUpdateProfile }) => {
    const [activeTab, setActiveTab] = useState<SettingTab>('Profile');
    const [firstName, setFirstName] = useState(user.first_name || '');
    const [lastName, setLastName] = useState(user.last_name || '');
    const [phone, setPhone] = useState(user.phone || '');
    const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    // Notifications
    const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(defaultPreferences);

    // Organization
    const [orgSettings, setOrgSettings] = useState<OrganizationSettings>({
        id: '',
        company_name: '',
        contact_email: '',
        address: '',
        website: '',
    });
    const [orgLoading, setOrgLoading] = useState(false);

    // States
    const [isDirty, setIsDirty] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setFirstName(user.first_name || '');
        setLastName(user.last_name || '');
        setPhone(user.phone || '');
        setAvatarUrl(user.avatar_url || '');

        const userPrefs = user.notification_preferences || {};
        const mergedPrefs = JSON.parse(JSON.stringify(defaultPreferences));
        Object.keys(defaultPreferences).forEach(key => {
            const category = key as keyof NotificationPreferences;
            if (userPrefs[category]) {
                mergedPrefs[category] = { ...mergedPrefs[category], ...userPrefs[category] };
            }
        });
        setNotificationPrefs(mergedPrefs);
        setIsDirty(false);
    }, [user]);

    useEffect(() => {
        if (activeTab === 'Organization' && user.role === 'Admin') {
            loadOrgSettings();
        }
    }, [activeTab, user.role]);

    const loadOrgSettings = async () => {
        setOrgLoading(true);
        try {
            const settings = await supabaseService.getOrganizationSettings();
            if (settings) {
                setOrgSettings(settings);
            }
        } catch (err) {
            console.error("Failed to load org settings", err);
        } finally {
            setOrgLoading(false);
        }
    };

    const handlePrefChange = (category: keyof NotificationPreferences, type: 'email' | 'in_app', checked: boolean) => {
        setIsDirty(true);
        setSaveSuccess(false);
        setNotificationPrefs(prev => ({
            ...prev,
            [category]: {
                ...(prev[category] || { email: false, in_app: false }),
                [type]: checked,
            },
        }));
    };

    const handleOrgChange = (field: keyof OrganizationSettings, value: string) => {
        setOrgSettings(prev => ({ ...prev, [field]: value }));
        setIsDirty(true);
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        setUploadingAvatar(true);

        try {
            const publicUrl = await supabaseService.uploadAvatar(file);
            if (publicUrl) {
                setAvatarUrl(publicUrl);
                setIsDirty(true);
            }
        } catch (error) {
            console.error("Failed to upload avatar", error);
            setError("Failed to upload profile picture");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleSave = async () => {
        if (!isDirty && activeTab !== 'Organization') return; // Org might be dirty differently
        setIsSaving(true);
        setError('');
        try {
            if (activeTab === 'Organization') {
                await supabaseService.updateOrganizationSettings(orgSettings);
            } else {
                await onUpdateProfile({
                    first_name: firstName,
                    last_name: lastName,
                    phone: phone,
                    notification_preferences: notificationPrefs,
                    avatar_url: avatarUrl
                });
            }
            setSaveSuccess(true);
            setIsDirty(false);
            setTimeout(() => setSaveSuccess(false), 2000);
        } catch (error: any) {
            console.error("Failed to save settings:", error);
            setError(error.message || 'Failed to save settings.');
        } finally {
            setIsSaving(false);
        }
    };

    const isAdmin = user.role === 'Admin';

    const renderContent = () => {
        switch (activeTab) {
            case 'Profile': return (
                <div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Profile Settings</h3>

                    {/* Avatar Upload Section */}
                    <div className="flex items-center space-x-6 mb-8">
                        <div className="relative">
                            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-gray-100 flex items-center justify-center">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-3xl text-gray-400 font-bold">
                                        {(firstName?.[0] || 'U').toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <label
                                htmlFor="avatar-upload"
                                className="absolute bottom-0 right-0 bg-white p-1.5 rounded-full shadow border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                                title="Change Profile Picture"
                            >
                                <Camera className="w-4 h-4 text-gray-600" />
                                <input
                                    id="avatar-upload"
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleAvatarChange}
                                    disabled={uploadingAvatar}
                                />
                            </label>
                        </div>
                        <div>
                            <h4 className="font-medium text-gray-900">Profile Picture</h4>
                            <p className="text-sm text-gray-500 mb-2">Upload a picture to make your profile stand out.</p>
                            {uploadingAvatar && <span className="text-xs text-indigo-600 animate-pulse font-medium">Uploading...</span>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">First Name</label>
                            <input
                                type="text"
                                value={firstName}
                                onChange={(e) => { setFirstName(e.target.value); setIsDirty(true); }}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Last Name</label>
                            <input
                                type="text"
                                value={lastName}
                                onChange={(e) => { setLastName(e.target.value); setIsDirty(true); }}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Phone</label>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => { setPhone(e.target.value); setIsDirty(true); }}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                        <div className="md:col-span-2 border-t pt-4 mt-2">
                            <p className="text-xs text-gray-500 uppercase font-semibold mb-3">Read Only Information</p>
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700">Job Title</label>
                            <input type="text" value={user.job_title || ''} disabled className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 text-gray-500" />
                        </div>
                        <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700">Department</label>
                            <input type="text" value={user.department || ''} disabled className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 text-gray-500" />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700">Email Address</label>
                            <input type="email" value={user.email} disabled className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 text-gray-500" />
                            <p className="mt-1 text-xs text-gray-500">Contact HR/Admin to change your job title, department or email.</p>
                        </div>
                    </div>
                    <div className="mt-6 flex items-center">
                        <button
                            onClick={handleSave}
                            disabled={!isDirty || isSaving}
                            className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                        {saveSuccess && <span className="ml-4 text-sm text-green-600">Profile updated successfully!</span>}
                    </div>
                </div>
            );
            case 'Notifications': return (
                <div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Notification Settings</h3>
                    <p className="text-sm text-gray-500 mb-6">Choose how you want to be notified for different events.</p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr>
                                    <th className="py-2 text-left text-sm font-medium text-gray-600">Event</th>
                                    <th className="py-2 px-4 text-center text-sm font-medium text-gray-600 w-24">Email</th>
                                    <th className="py-2 px-4 text-center text-sm font-medium text-gray-600 w-24">In-App</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {notificationSettingsConfig.map(({ key, label, description }) => (
                                    <tr key={key}>
                                        <td className="py-4">
                                            <p className="font-medium text-gray-800">{label}</p>
                                            <p className="text-sm text-gray-500">{description}</p>
                                        </td>
                                        <td className="py-4 px-4 text-center">
                                            <input
                                                type="checkbox"
                                                className="h-5 w-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                                checked={notificationPrefs[key]?.email ?? false}
                                                onChange={(e) => handlePrefChange(key, 'email', e.target.checked)}
                                            />
                                        </td>
                                        <td className="py-4 px-4 text-center">
                                            <input
                                                type="checkbox"
                                                className="h-5 w-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                                checked={notificationPrefs[key]?.in_app ?? false}
                                                onChange={(e) => handlePrefChange(key, 'in_app', e.target.checked)}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-6 flex items-center">
                        <button
                            onClick={handleSave}
                            disabled={!isDirty || isSaving}
                            className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                        {saveSuccess && <span className="ml-4 text-sm text-green-600">Settings saved successfully!</span>}
                    </div>
                </div>
            );
            case 'Security': return (
                <div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Security Settings</h3>
                    <div className="bg-gray-50 p-4 rounded-md border border-gray-200 mb-6">
                        <h4 className="font-medium text-gray-800">Password</h4>
                        <p className="text-sm text-gray-600 mt-1">Update your password regularly to keep your account secure.</p>
                        <button
                            onClick={() => setShowPasswordModal(true)}
                            className="mt-4 px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                        >
                            Change Password
                        </button>
                    </div>
                </div>
            );
            case 'Organization':
                if (!isAdmin) return <div className="text-red-500">Access Denied</div>;
                return (
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-4">Organization Settings</h3>
                        {orgLoading ? <div className="text-gray-500">Loading settings...</div> : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700">Company Name</label>
                                    <input
                                        type="text"
                                        value={orgSettings.company_name}
                                        onChange={(e) => handleOrgChange('company_name', e.target.value)}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                                        placeholder="My Company LLC"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Contact Email</label>
                                    <input
                                        type="email"
                                        value={orgSettings.contact_email || ''}
                                        onChange={(e) => handleOrgChange('contact_email', e.target.value)}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                                        placeholder="contact@company.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
                                    <input
                                        type="tel"
                                        value={orgSettings.contact_phone || ''}
                                        onChange={(e) => handleOrgChange('contact_phone', e.target.value)}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                                        placeholder="+1 555-0100"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700">Address</label>
                                    <textarea
                                        rows={3}
                                        value={orgSettings.address || ''}
                                        onChange={(e) => handleOrgChange('address', e.target.value)}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                                        placeholder="123 Main St, City, Country"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Website</label>
                                    <input
                                        type="url"
                                        value={orgSettings.website || ''}
                                        onChange={(e) => handleOrgChange('website', e.target.value)}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500"
                                        placeholder="https://company.com"
                                    />
                                </div>
                            </div>
                        )}
                        <div className="mt-6 flex items-center">
                            <button
                                onClick={handleSave}
                                disabled={orgLoading || isSaving}
                                className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            >
                                {isSaving ? 'Saving...' : 'Save Organization Settings'}
                            </button>
                            {saveSuccess && <span className="ml-4 text-sm text-green-600">Organization Settings saved!</span>}
                            {error && <span className="ml-4 text-sm text-red-600">{error}</span>}
                        </div>
                    </div>
                );
            default: return null;
        }
    }

    return (
        <div className="bg-white rounded-lg shadow-sm">
            <div className="p-4 border-b">
                <h1 className="text-xl font-bold text-gray-800">Settings</h1>
            </div>
            <div className="flex flex-col md:flex-row">
                <div className="w-full md:w-1/4 p-4 border-b md:border-b-0 md:border-r">
                    <nav className="flex flex-row md:flex-col space-x-2 md:space-x-0 md:space-y-2 overflow-x-auto">
                        <SettingsTab tab="Profile" activeTab={activeTab} onClick={setActiveTab} />
                        <SettingsTab tab="Notifications" activeTab={activeTab} onClick={setActiveTab} />
                        <SettingsTab tab="Security" activeTab={activeTab} onClick={setActiveTab} />
                        {isAdmin && <SettingsTab tab="Organization" activeTab={activeTab} onClick={setActiveTab} />}
                    </nav>
                </div>
                <div className="w-full md:w-3/4 p-6">
                    {renderContent()}
                </div>
            </div>
            {showPasswordModal && <UpdatePasswordModal onClose={() => setShowPasswordModal(false)} />}
        </div>
    );
};