import React, { useState } from 'react';
import { 
  User, 
  Lock, 
  Bell, 
  Shield, 
  Database, 
  Key, 
  Save,
  Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';

const SettingsView: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: ''
  });
  
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    securityAlerts: true,
    fileShares: true,
    fileDownloads: false
  });
  
  const [encryptionSettings, setEncryptionSettings] = useState({
    endToEndEncryption: true,
    passwordProtection: true,
    twoFactorAuth: false
  });
  
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate API call
    setTimeout(() => {
      toast.success('Profile updated successfully');
    }, 500);
  };
  
  const handleSecuritySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    
    // Simulate API call
    setTimeout(() => {
      toast.success('Password updated successfully');
      setSecurityForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    }, 500);
  };
  
  const handleNotificationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setNotificationSettings({
      ...notificationSettings,
      [name]: checked
    });
    
    toast.success('Notification settings updated');
  };
  
  const handleEncryptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setEncryptionSettings({
      ...encryptionSettings,
      [name]: checked
    });
    
    toast.success('Security settings updated');
  };
  
  const handleDeleteAccount = () => {
    // In a real app, this would show a confirmation modal
    const confirmed = window.confirm('Are you sure you want to delete your account? This action cannot be undone.');
    
    if (confirmed) {
      // Simulate API call
      setTimeout(() => {
        toast.success('Account deleted successfully');
        // In a real app, this would redirect to the homepage and clear auth
      }, 500);
    }
  };

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden">
      <div className="flex border-b border-gray-200">
        <button
          className={`px-4 py-4 text-sm font-medium flex items-center ${
            activeTab === 'profile' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('profile')}
        >
          <User className="h-5 w-5 mr-2" />
          Profile
        </button>
        <button
          className={`px-4 py-4 text-sm font-medium flex items-center ${
            activeTab === 'security' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('security')}
        >
          <Lock className="h-5 w-5 mr-2" />
          Security
        </button>
        <button
          className={`px-4 py-4 text-sm font-medium flex items-center ${
            activeTab === 'notifications' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('notifications')}
        >
          <Bell className="h-5 w-5 mr-2" />
          Notifications
        </button>
        <button
          className={`px-4 py-4 text-sm font-medium flex items-center ${
            activeTab === 'privacy' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('privacy')}
        >
          <Shield className="h-5 w-5 mr-2" />
          Privacy & Security
        </button>
        <button
          className={`px-4 py-4 text-sm font-medium flex items-center ${
            activeTab === 'data' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'
          }`}
          onClick={() => setActiveTab('data')}
        >
          <Database className="h-5 w-5 mr-2" />
          Data Management
        </button>
      </div>

      <div className="p-6">
        {/* Profile Settings */}
        {activeTab === 'profile' && (
          <form onSubmit={handleProfileSubmit}>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium leading-6 text-gray-900">Profile Information</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Update your account profile information and email address.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                <div className="sm:col-span-3">
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Name
                  </label>
                  <div className="mt-1">
                    <input
                      type="text"
                      name="name"
                      id="name"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email address
                  </label>
                  <div className="mt-1">
                    <input
                      type="email"
                      name="email"
                      id="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                <div className="sm:col-span-6">
                  <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
                    Bio
                  </label>
                  <div className="mt-1">
                    <textarea
                      id="bio"
                      name="bio"
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      className="input"
                    />
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    Brief description for your profile.
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn btn-primary flex items-center"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Security Settings */}
        {activeTab === 'security' && (
          <form onSubmit={handleSecuritySubmit}>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium leading-6 text-gray-900">Change Password</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Ensure your account is using a strong password to stay secure.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                <div className="sm:col-span-6">
                  <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
                    Current Password
                  </label>
                  <div className="mt-1">
                    <input
                      type="password"
                      name="currentPassword"
                      id="currentPassword"
                      value={securityForm.currentPassword}
                      onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                    New Password
                  </label>
                  <div className="mt-1">
                    <input
                      type="password"
                      name="newPassword"
                      id="newPassword"
                      value={securityForm.newPassword}
                      onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                    Confirm New Password
                  </label>
                  <div className="mt-1">
                    <input
                      type="password"
                      name="confirmPassword"
                      id="confirmPassword"
                      value={securityForm.confirmPassword}
                      onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                      className="input"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn btn-primary flex items-center"
                >
                  <Key className="h-4 w-4 mr-2" />
                  Update Password
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Notification Settings */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium leading-6 text-gray-900">Notification Settings</h3>
              <p className="mt-1 text-sm text-gray-500">
                Manage how you receive notifications and alerts.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="emailNotifications"
                    name="emailNotifications"
                    type="checkbox"
                    checked={notificationSettings.emailNotifications}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="emailNotifications" className="font-medium text-gray-700">
                    Email Notifications
                  </label>
                  <p className="text-gray-500">Receive email notifications for important updates.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="securityAlerts"
                    name="securityAlerts"
                    type="checkbox"
                    checked={notificationSettings.securityAlerts}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="securityAlerts" className="font-medium text-gray-700">
                    Security Alerts
                  </label>
                  <p className="text-gray-500">Get notified about security events like login attempts.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="fileShares"
                    name="fileShares"
                    type="checkbox"
                    checked={notificationSettings.fileShares}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="fileShares" className="font-medium text-gray-700">
                    File Shares
                  </label>
                  <p className="text-gray-500">Receive notifications when someone shares a file with you.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="fileDownloads"
                    name="fileDownloads"
                    type="checkbox"
                    checked={notificationSettings.fileDownloads}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="fileDownloads" className="font-medium text-gray-700">
                    File Downloads
                  </label>
                  <p className="text-gray-500">Get notified when your shared files are downloaded.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Privacy & Security Settings */}
        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium leading-6 text-gray-900">Privacy & Security Settings</h3>
              <p className="mt-1 text-sm text-gray-500">
                Configure your security and privacy preferences.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="endToEndEncryption"
                    name="endToEndEncryption"
                    type="checkbox"
                    checked={encryptionSettings.endToEndEncryption}
                    onChange={handleEncryptionChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="endToEndEncryption" className="font-medium text-gray-700">
                    End-to-End Encryption
                  </label>
                  <p className="text-gray-500">Encrypt your files before they leave your device.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="passwordProtection"
                    name="passwordProtection"
                    type="checkbox"
                    checked={encryptionSettings.passwordProtection}
                    onChange={handleEncryptionChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="passwordProtection" className="font-medium text-gray-700">
                    Default Password Protection
                  </label>
                  <p className="text-gray-500">Automatically add password protection to shared files.</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="twoFactorAuth"
                    name="twoFactorAuth"
                    type="checkbox"
                    checked={encryptionSettings.twoFactorAuth}
                    onChange={handleEncryptionChange}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="twoFactorAuth" className="font-medium text-gray-700">
                    Two-Factor Authentication
                  </label>
                  <p className="text-gray-500">Add an extra layer of security to your account.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Data Management */}
        {activeTab === 'data' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium leading-6 text-gray-900">Data Management</h3>
              <p className="mt-1 text-sm text-gray-500">
                Manage your account data and storage.
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-md">
              <h4 className="text-base font-medium text-gray-900">Storage Usage</h4>
              <div className="mt-2">
                <div className="bg-gray-200 rounded-full h-2.5">
                  <div className="bg-primary-600 h-2.5 rounded-full w-1/4"></div>
                </div>
                <p className="mt-2 text-sm text-gray-600">
                  <span className="font-medium">2.5 GB</span> of <span className="font-medium">10 GB</span> used
                </p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="text-base font-medium text-gray-900">Export Data</h4>
              <p className="mt-1 text-sm text-gray-500">
                Download a copy of all your data stored in SecureVault.
              </p>
              <button
                type="button"
                className="mt-4 btn btn-outline"
              >
                Request Data Export
              </button>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="text-base font-medium text-red-600">Danger Zone</h4>
              <p className="mt-1 text-sm text-gray-500">
                Permanently delete your account and all associated data.
              </p>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="mt-4 btn flex items-center bg-red-600 text-white hover:bg-red-700 focus:ring-red-500"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsView;