import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
	Settings,
	Bell,
	Lock,
	Moon,
	Sun,
	Shield,
	Save,
	User,
	Mail,
	Key,
	QrCode,
	RefreshCw,
	Link as LinkIcon,
	Copy,
	SunMoon
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { CLIENT_URL } from '../config';
import SEOManager from '../hooks/SEOManager';
import logger from '../utils/logger.utils';
import { useSettings } from '../contexts/SettingContext';
import { useToast } from '../hooks/use-toast';

export const SettingsPage = () => {
	const { Setting } = useSettings();
	const { user, isLoading, UpdateUser, UpdatePassword, GenerateDropZoneId, error, message,UpdateUserSetting } = useAuth();
	const { isDarkMode, mode, setThemeMode, toggleTheme, modes } = useTheme();
	const {toast} = useToast();
	const [copied,setCopied] = useState(false);

	const [displayName, setDisplayName] = useState(user?.name || '');
	const [email, setEmail] = useState(user?.email || '');
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [notifications, setNotifications] = useState({
		email: true,
		desktop: true,
		downloads: true,
		updates: false,
	});
	const [privacy, setPrivacy] = useState({
		publicProfile: true,
		showActivity: true,
		allowIndexing: false,
	});
	const [fileSettings, setFileSettings] = useState({
		defaultExpiry: '1',
		autoEncrypt: true,
		compression: true,
	});
	const initialFileSettings = useRef(fileSettings);

	// Set initialFileSettings when user loads
	useEffect(() => {
		logger.info("User file settings:", user?.fileSettings);
		if (user?.fileSettings) {
			setFileSettings(user.fileSettings);
			initialFileSettings.current = user.fileSettings;
		}
	}, [user?.fileSettings]);

	const dropZoneUrl = user?._id ? `${CLIENT_URL}/drop-zone/${user._id}` : '';

	const handleSaveProfile = async () => {
		// Handle profile update
		UpdateUser({name:displayName,email:email})
	};
	const updateUserSetting = ()=>{
		UpdateUserSetting({fileSettings, notifications, privacy})
	}

	const handleChangePassword = async () => {
		// Handle password change
		UpdatePassword({currentPassword,newPassword})
	};
	const handleGenerateQr = () => {
		if (!isLoading) GenerateDropZoneId();
	};

	const handleCopyLink = () => {
		if (!dropZoneUrl) return;
		navigator.clipboard.writeText(dropZoneUrl).then(()=>{
			setCopied(true);
			setTimeout(()=>setCopied(false),1500);
		});
	};

	useEffect(()=>{
		if(error){
			toast({
				title: "Error",
				description: error,
				variant: "destructive",
			});
		}
	},[error,message])

	const fileSettingsChanged =
		fileSettings.defaultExpiry !== initialFileSettings.current?.defaultExpiry ||
		fileSettings.autoEncrypt !== initialFileSettings.current?.autoEncrypt ||
		fileSettings.compression !== initialFileSettings.current?.compression;

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				pageType='download'
				title={"Settings - Openbeam"}
				description={
					"Manage your account settings and preferences on Openbeam."
				}
				keywords={
					"settings, account management, Openbeam, user preferences, profile settings, file sharing, cloud storage, file organization, file access, file retrieval, file management"
				}
				canonical={`${CLIENT_URL}/settings`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Manage your account preferences and settings
						</p>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-8 md:grid-cols-3">
					<div className="md:col-span-2 space-y-8">
						{/* Profile Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<User className="h-5 w-5 mr-2" />
										Profile Settings
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<Input
											label="Display Name"
											value={displayName}
											onChange={(e) => setDisplayName(e.target.value)}
											leftIcon={<User className="h-4 w-4" />}
										/>
										<Input
											label="Email Address"
											type="email"
											value={email}
											onChange={(e) => setEmail(e.target.value)}
											leftIcon={<Mail className="h-4 w-4" />}
										/>
										<Button onClick={handleSaveProfile} leftIcon={<Save className="h-5 w-5" />}>
											Save Changes
										</Button>
									</div>
								</CardContent>
							</Card>
						</motion.div>

						{/* Security Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<Lock className="h-5 w-5 mr-2" />
										Security Settings
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<Input
											label="Current Password"
											type="password"
											value={currentPassword}
											onChange={(e) => setCurrentPassword(e.target.value)}
											leftIcon={<Key className="h-4 w-4" />}
										/>
										<Input
											label="New Password"
											type="password"
											value={newPassword}
											onChange={(e) => setNewPassword(e.target.value)}
											leftIcon={<Key className="h-4 w-4" />}
										/>
										<Button onClick={handleChangePassword} leftIcon={<Save className="h-5 w-5" />}>
											Change Password
										</Button>
									</div>
								</CardContent>
							</Card>
						</motion.div>

						{/* Notification Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.2 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<Bell className="h-5 w-5 mr-2" />
										Notification Settings
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										{Object.entries(notifications).map(([key, value]) => (
											<div key={key} className="flex items-center justify-between">
												<span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
													{key.replace(/([A-Z])/g, ' $1').trim()}
												</span>
												<button
													className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
													value ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
													}`}
													onClick={() => setNotifications({ ...notifications, [key]: !value })}
												>
													<span
														className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
															value ? 'translate-x-5' : 'translate-x-0'
														}`}
													/>
												</button>
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						</motion.div>

						{/* Privacy Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.3 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<Shield className="h-5 w-5 mr-2" />
										Privacy Settings
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										{Object.entries(privacy).map(([key, value]) => (
											<div key={key} className="flex items-center justify-between">
												<span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
													{key.replace(/([A-Z])/g, ' $1').trim()}
												</span>
												<button
													className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
													value ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
													}`}
													onClick={() => setPrivacy({ ...privacy, [key]: !value })}
												>
													<span
														className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
															value ? 'translate-x-5' : 'translate-x-0'
														}`}
													/>
												</button>
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						</motion.div>
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.35 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<QrCode className="h-5 w-5 mr-2" />
										DropZone QR
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<p className="text-sm text-gray-600 dark:text-gray-400">
											Share this QR so others can send files directly to your DropZone.
										</p>
										{user?.qrCode ? (
											<div className="flex flex-col items-center gap-4">
												<div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
													<img
														src={user.qrCode.startsWith('data:') ? user.qrCode : `data:image/png;base64,${user.qrCode}`}
														alt="DropZone QR Code"
														className="h-48 w-48 object-contain"
													/>
												</div>
												<div className="flex flex-wrap gap-3">
													<Button
														variant="outline"
														onClick={handleGenerateQr}
														leftIcon={<RefreshCw className="h-4 w-4" />}
														disabled={isLoading}
													>
														{isLoading ? 'Refreshing...' : 'Regenerate'}
													</Button>
													<Button
														variant="outline"
														onClick={handleCopyLink}
														leftIcon={copied ? <Copy className="h-4 w-4 text-green-600" /> : <LinkIcon className="h-4 w-4" />}
													>
														{copied ? 'Copied' : 'Copy Link'}
													</Button>
												</div>
												{dropZoneUrl && (
													<p className="text-xs break-all text-gray-500 dark:text-gray-400 mt-2">
														{dropZoneUrl}
													</p>
												)}
											</div>
										) : (
											<div className="flex flex-col items-center gap-4">
												<div className="h-48 w-48 flex items-center justify-center rounded-lg border border-dashed border-gray-300 dark:border-gray-600">
													{isLoading ? (
														<span className="text-xs text-gray-500 dark:text-gray-400">Generating...</span>
													) : (
														<QrCode className="h-16 w-16 text-gray-300 dark:text-gray-600" />
													)}
												</div>
												<Button
													onClick={handleGenerateQr}
													leftIcon={<QrCode className="h-4 w-4" />}
													disabled={isLoading}
												>
													{isLoading ? 'Generating...' : 'Generate DropZone QR'}
												</Button>
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						</motion.div>
					</div>

					{/* Right Sidebar Settings */}
					<div className="space-y-8 md:sticky md:top-4 md:self-start">
						{/* Theme Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.4 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										{isDarkMode ? <Moon className="h-5 w-5 mr-2" /> : <Sun className="h-5 w-5 mr-2" />}
										Theme
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
												Color mode
											</label>
											<select
												value={mode}
												onChange={(e) => setThemeMode(e.target.value)}
												className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
												aria-label="Select theme mode"
											>
												{modes.map((m) => (
													<option key={m} value={m}>
														{m[0].toUpperCase() + m.slice(1)}
													</option>
												))}
											</select>
											<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
												System follows your OS/browser preference automatically.
											</p>
										</div>

										<Button
											variant="outline"
											fullWidth
											onClick={toggleTheme}
											leftIcon={
												mode === 'system' ? (
													<SunMoon size={20} />
												) : (
													<>
														{isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
													</>
												)
											}
										>

											Switch to {mode === 'system' ? 'System' : isDarkMode ? 'Light' : 'Dark'} Mode
										</Button>
										
									</div>
								</CardContent>
							</Card>
						</motion.div>

						{/* File Settings */}
						<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.5 }}>
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center">
										<Settings className="h-5 w-5 mr-2" />
										File Settings
									</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
												Default Expiry
											</label>
											<select
												value={fileSettings.defaultExpiry}
												onChange={(e) =>
													setFileSettings({ ...fileSettings, defaultExpiry: e.target.value })
												}
												className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
											>
												{/* {
													fileExpires.map((expire, index) => (
														<option key={index} value={expire.value}>{expire.label}</option>
													))
												} */}
												{Setting?.fileExpiresTime?.map((expire, index) => {
													return (
														<option
															key={index}
															value={expire.value}
														>
															{expire.label}
														</option>
													);
												})}
											</select>
										</div>

										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-700 dark:text-gray-300">
												Auto-encrypt files
											</span>
											<button
												className={`relative inline-flex h-6 w-11 cursor-pointer rounded-full transition-colors duration-200 ${
													fileSettings.autoEncrypt ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
												}`}
												onClick={() =>
													setFileSettings({ ...fileSettings, autoEncrypt: !fileSettings.autoEncrypt })
												}
											>
												<span
													className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
													fileSettings.autoEncrypt ? 'translate-x-5' : 'translate-x-0'
													}`}
												/>
											</button>
										</div>

										<div className="flex items-center justify-between">
											<span className="text-sm text-gray-700 dark:text-gray-300">
												Enable compression
											</span>
											<button
												className={`relative inline-flex h-6 w-11 cursor-pointer rounded-full transition-colors duration-200 ${
													fileSettings.compression ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
												}`}
												onClick={() =>
													setFileSettings({ ...fileSettings, compression: !fileSettings.compression })
												}
											>
												<span
													className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
													fileSettings.compression ? 'translate-x-5' : 'translate-x-0'
													}`}
												/>
											</button>
										</div>
										{fileSettingsChanged && (
											<div className="pt-2">
												<Button
													variant="primary"
													onClick={() => {
														updateUserSetting();
														initialFileSettings.current = fileSettings;
													}}
												>
													Save File Settings
												</Button>
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						</motion.div>
					</div>
				</div>
			</div>
		</div>
	);
};
