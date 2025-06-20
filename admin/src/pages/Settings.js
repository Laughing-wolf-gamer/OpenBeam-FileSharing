import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fileExpires } from '../config';
import { fetchFullSettings, updateEmailTemplates, updateStaticValues } from '../store-slice/settings-slice';
export const Settings = () => {
	const {Setting} = useSelector((state) => state.setting);
	const dispatch = useDispatch();
	const [settings, setSettings] = useState({
		defaultExpiration: '7',
		maximumUploadSize: 53687091200,
		maxLiveShareFileSize: 53687091200,
		allowPasswordProtection: false,
		notifyOnDownload: false,
	});
	const [emailTemplates, setEmailTemplates] = useState({
		downloadNotificationEmail: `<div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto;">
			<h2 style="color: #4f46e5;">File Uploaded Successfully</h2>
			<p>Your file <strong>{filename}</strong> is ready.</p>
			<a href="{link}" 
				style="background: #4f46e5; color: white; padding: 10px 15px; border-radius: 5px; text-decoration: none;">
				Download File
			</a>
			<p style="font-size: 12px; color: #888;">If you didn’t request this, just ignore this email.</p>
		</div>`,

		shareDownloadLinkEmail: `<div style="font-family: Verdana, Geneva, Tahoma, sans-serif; background: #f0f4ff; padding: 20px; max-width: 600px; margin: auto; border-radius: 10px;">
			<h1 style="color: #1a3e72;">You've Received a File!</h1>
			<p>Hello,</p>
			<p><strong>{senderName}</strong> has shared a file with you:</p>
			<p style="font-weight: bold; font-size: 18px;">{filename}</p>
			<a href="{link}" 
				style="display: inline-block; background: #1a3e72; color: white; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
				Click here to download
			</a>
			<p style="margin-top: 20px; font-size: 12px; color: #555;">{additionalInfo}</p>
		</div>`,

		someoneDownloadingNotificationEmail: `<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #fff8e1; border-radius: 8px; color: #5d4037;">
			<h2 style="color: #ffa726;">File Download Alert</h2>
			<p>Your file <strong>{filename}</strong> was just downloaded.</p>
			<p>Downloaded by: <strong>{downloaderName}</strong> ({downloaderEmail})</p>
			<p>At: <strong>{downloadTime}</strong></p>
			<p style="font-size: 12px; color: #8d6e63;">If this wasn't you, please check your account security.</p>
		</div>`
	});

	const handleSettingChange = (setting, value) => {
		setSettings({
			...settings,
			[setting]: value
		});
	};

	const handleTemplateChange = (template, value) => {
		setEmailTemplates({
			...emailTemplates,
			[template]: value
		});
	};

	const handleSaveStaitcData = ()=>{
		dispatch(updateStaticValues(settings));
	}
	const handleSaveEmailTemplates = async()=>{
		dispatch(updateEmailTemplates(emailTemplates));
	}
	useEffect(()=>{
		dispatch(fetchFullSettings());
	},[])

	useEffect(()=>{
		if(Setting){
			const staticSettings = {
				defaultExpiration:Setting.defaultExpiration,
				maximumUploadSize:Setting.maximumUploadSize,
				allowPasswordProtection:Setting.allowPasswordProtection,
				allowAnonymousUploads:Setting.allowAnonymousUploads,
				notifyOnDownload:Setting.notifyOnDownload,
				maxLiveShareFileSize:Setting.maxLiveShareFileSize,
			}
			setSettings(staticSettings);

			setEmailTemplates(Setting.emailTemplate);

		}
	},[Setting])
	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
			</div>

			<div className="bg-white shadow rounded-lg overflow-hidden">
				<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
					<h3 className="text-lg leading-6 font-medium text-gray-900">General Settings</h3>
					<p className="mt-1 max-w-2xl text-sm text-gray-500">
						Configure your file sharing preferences
					</p>
				</div>
				<div className="px-4 py-5 sm:p-6">
					<div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
						<div className="sm:col-span-3">
							<label htmlFor="defaultExpiration" className="block text-sm font-medium text-gray-700">
								Default Expiration (days)
							</label>
							<div className="mt-1">
								<select
									id="defaultExpiration"
									name="defaultExpiration"
									value={settings.defaultExpiration}
									onChange={(e) => handleSettingChange('defaultExpiration', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								>

									{
										fileExpires.map((option) => (
											<option key={option.value} value={option.value}>
												{option.label}
											</option>
										))
									}
								
								</select>
								{/* <input
									type="number"
									name="defaultExpirationDays"
									id="defaultExpiration"
									value={settings.defaultExpiration}
									onChange={(e) => handleSettingChange('defaultExpiration', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								/> */}
							</div>
						</div>

						<div className="sm:col-span-3">
							<label htmlFor="maximumUploadSize" className="block text-sm font-medium text-gray-700">
								Maximum File Upload Size (byte)
							</label>
							<div className="mt-1">
								<input
									type="number"
									name="maximumUploadSize"
									id="maximumUploadSize"
									value={settings.maximumUploadSize}
									onChange={(e) => handleSettingChange('maximumUploadSize', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								/>
							</div>
						</div>
						<div className="sm:col-span-3">
							<label htmlFor="maximumUploadSize" className="block text-sm font-medium text-gray-700">
								Maximum Live Share Upload Size (byte)
							</label>
							<div className="mt-1">
								<input
									type="number"
									name="maxLiveShareFileSize"
									id="maxLiveShareFileSize"
									value={settings.maxLiveShareFileSize}
									onChange={(e) => handleSettingChange('maxLiveShareFileSize', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								/>
							</div>
						</div>

						<div className="sm:col-span-6">
							<div className="flex items-start">
								<div className="flex items-center h-5">
									<input
										id="allowPasswordProtection"
										name="allowPasswordProtection"
										type="checkbox"
										checked={settings.allowPasswordProtection}
										onChange={(e) => handleSettingChange('allowPasswordProtection', e.target.checked)}
										className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
									/>
								</div>
								<div className="ml-3 text-sm">
									<label htmlFor="allowPasswordProtection" className="font-medium text-gray-700">
										Allow Password Protection
									</label>
									<p className="text-gray-500">Enable users to password-protect their shared files</p>
								</div>
							</div>
						</div>

						<div className="sm:col-span-6">
							<div className="flex items-start">
								<div className="flex items-center h-5">
									<input
										id="notifyOnDownload"
										name="notifyOnDownload"
										type="checkbox"
										checked={settings.notifyOnDownload}
										onChange={(e) => handleSettingChange('notifyOnDownload', e.target.checked)}
										className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
									/>
								</div>
								<div className="ml-3 text-sm">
									<label htmlFor="notifyOnDownload" className="font-medium text-gray-700">
										Notify on Download
									</label>
									<p className="text-gray-500">Send email notifications when files are downloaded</p>
								</div>
							</div>
						</div>

						{/* <div className="sm:col-span-6">
							<div className="flex items-start">
								<div className="flex items-center h-5">
									<input
										id="autoDeleteExpired"
										name="autoDeleteExpired"
										type="checkbox"
										checked={settings.autoDeleteExpired}
										onChange={(e) => handleSettingChange('autoDeleteExpired', e.target.checked)}
										className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
									/>
								</div>
								<div className="ml-3 text-sm">
									<label htmlFor="autoDeleteExpired" className="font-medium text-gray-700">
										Auto-delete Expired Files
									</label>
									<p className="text-gray-500">Automatically remove files after they expire</p>
								</div>
							</div>
						</div> */}

						<div className="sm:col-span-6">
							<div className="flex items-start">
								<div className="flex items-center h-5">
									<input
										id="trackDownloadHistory"
										name="trackDownloadHistory"
										type="checkbox"
										checked={settings.trackDownloadHistory}
										onChange={(e) => handleSettingChange('trackDownloadHistory', e.target.checked)}
										className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
									/>
								</div>
								<div className="ml-3 text-sm">
									<label htmlFor="trackDownloadHistory" className="font-medium text-gray-700">
										Track Download History
									</label>
									<p className="text-gray-500">Keep a log of all file downloads</p>
								</div>
							</div>
						</div>
					</div>
					<div className="flex justify-end">
						<button
							onClick={handleSaveStaitcData}
							className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							<Save className="h-4 w-4 mr-2" />
							Save Setting
						</button>
					</div>
				</div>
			</div>

			{/* Email Templates */}
			{/* <div className="bg-white shadow rounded-lg overflow-hidden">
				<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
				<h3 className="text-lg leading-6 font-medium text-gray-900">Email Templates</h3>
				<p className="mt-1 max-w-2xl text-sm text-gray-500">
					Customize the emails sent to users
				</p>
				</div>
				<div className="px-4 py-5 sm:p-6 space-y-6">
				<div>
					<label htmlFor="fileSharedTemplate" className="block text-sm font-medium text-gray-700">
					File Shared Notification
					</label>
					<div className="mt-1">
					<textarea
						id="fileSharedTemplate"
						name="fileSharedTemplate"
						rows={6}
						value={emailTemplates.fileShared}
						onChange={(e) => handleTemplateChange('fileShared', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
					/>
					</div>
					<p className="mt-2 text-sm text-gray-500">
					Available variables: {'{{recipient}}, {{sender}}, {{fileName}}, {{downloadLink}}, {{expiryDate}}'}
					</p>

				</div>

				<div>
					<label htmlFor="passwordDeliveryTemplate" className="block text-sm font-medium text-gray-700">
					Password Delivery
					</label>
					<div className="mt-1">
					<textarea
						id="passwordDeliveryTemplate"
						name="passwordDeliveryTemplate"
						rows={6}
						value={emailTemplates.passwordDelivery}
						onChange={(e) => handleTemplateChange('passwordDelivery', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
					/>
					</div>
					<p className="mt-2 text-sm text-gray-500">
						Available variables: {'{{recipient}}, {{sender}}, {{fileName}}, {{downloadLink}}, {{expiryDate}}'}
					</p>

				</div>

				<div>
					<label htmlFor="expirationReminderTemplate" className="block text-sm font-medium text-gray-700">
					Expiration Reminder
					</label>
					<div className="mt-1">
					<textarea
						id="expirationReminderTemplate"
						name="expirationReminderTemplate"
						rows={6}
						value={emailTemplates.expirationReminder}
						onChange={(e) => handleTemplateChange('expirationReminder', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
					/>
					</div>
					<p className="mt-2 text-sm text-gray-500">
						Available variables: {'{{recipient}}, {{sender}}, {{fileName}}, {{downloadLink}}, {{expiryDate}}'}
					</p>

				</div>
				</div>
			</div> */}
			{/* Download Notification Email */}
			<div>
				<label htmlFor="downloadNotificationEmail" className="block text-sm font-medium text-gray-700">
				Download Notification Email
				</label>
				<div className="mt-1">
					<textarea
						id="downloadNotificationEmail"
						name="downloadNotificationEmail"
						rows={6}
						value={emailTemplates.downloadNotificationEmail}
						onChange={(e) => handleTemplateChange('downloadNotificationEmail', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md font-mono"
					/>
				</div>
				<p className="mt-2 text-sm text-gray-500">
					Available variables: {'{title}, {filename}, {link}, {body}'}
				</p>
			</div>

			{/* Share Download Link Email */}
			<div>
				<label htmlFor="shareDownloadLinkEmail" className="block text-sm font-medium text-gray-700">
				Share Download Link Email
				</label>
				<div className="mt-1">
					<textarea
						id="shareDownloadLinkEmail"
						name="shareDownloadLinkEmail"
						rows={6}
						value={emailTemplates.shareDownloadLinkEmail}
						onChange={(e) => handleTemplateChange('shareDownloadLinkEmail', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md font-mono"
					/>
				</div>
				<p className="mt-2 text-sm text-gray-500">
				Available variables: {'{senderName}, {filename}, {link}, {additionalInfo}'}
				</p>
			</div>

			{/* Someone Downloading Notification Email */}
			<div>
				<label htmlFor="someoneDownloadingNotificationEmail" className="block text-sm font-medium text-gray-700">
				Someone Downloaded Your File Email
				</label>
				<div className="mt-1">
					<textarea
						id="someoneDownloadingNotificationEmail"
						name="someoneDownloadingNotificationEmail"
						rows={6}
						value={emailTemplates.someoneDownloadingNotificationEmail}
						onChange={(e) => handleTemplateChange('someoneDownloadingNotificationEmail', e.target.value)}
						className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md font-mono"
					/>
				</div>
				<p className="mt-2 text-sm text-gray-500">
				Available variables: {'{filename}, {downloaderName}, {downloaderEmail}, {downloadTime}'}
				</p>
			</div>


			{/* Save Button */}
			<div className="flex justify-end">
				<button
					onClick={handleSaveEmailTemplates}
					className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
				>
					<Save className="h-4 w-4 mr-2" />
					Save Email Templates
				</button>
			</div>
		</div>
	);
};