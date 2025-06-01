import React, { useState } from 'react';
import { Save } from 'lucide-react';

export const Settings = () => {
	const [settings, setSettings] = useState({
		defaultExpirationDays: 7,
		allowPasswordProtection: true,
		maxFileSize: 100,
		notifyOnDownload: true,
		autoDeleteExpired: true,
		trackDownloadHistory: true,
	});

	const [emailTemplates, setEmailTemplates] = useState({
		fileShared: `Hello {{recipient}},

			{{sender}} has shared a file with you: {{fileName}}

			You can download it here: {{downloadLink}}
			{{#if password}}
			The file is password protected. The password will be sent separately.
			{{/if}}

			This link will expire on {{expiryDate}}.

			Best regards,
			The FileShare Team`,
				
				passwordDelivery: `Hello {{recipient}},

			Here is the password to access the file "{{fileName}}" shared by {{sender}}:

			Password: {{password}}

			Best regards,
			The FileShare Team`,
				
				expirationReminder: `Hello {{recipient}},

			This is a reminder that the file "{{fileName}}" shared with you by {{sender}} will expire in 24 hours.

			If you need access to this file after the expiration date, please contact the sender.

			Best regards,
			The FileShare Team`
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
				<label htmlFor="defaultExpirationDays" className="block text-sm font-medium text-gray-700">
					Default Expiration (days)
				</label>
				<div className="mt-1">
					<input
					type="number"
					name="defaultExpirationDays"
					id="defaultExpirationDays"
					value={settings.defaultExpirationDays}
					onChange={(e) => handleSettingChange('defaultExpirationDays', parseInt(e.target.value))}
					className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
					/>
				</div>
				</div>

				<div className="sm:col-span-3">
				<label htmlFor="maxFileSize" className="block text-sm font-medium text-gray-700">
					Maximum File Size (MB)
				</label>
				<div className="mt-1">
					<input
					type="number"
					name="maxFileSize"
					id="maxFileSize"
					value={settings.maxFileSize}
					onChange={(e) => handleSettingChange('maxFileSize', parseInt(e.target.value))}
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

				<div className="sm:col-span-6">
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
				</div>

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
			</div>
		</div>

		{/* Email Templates */}
		<div className="bg-white shadow rounded-lg overflow-hidden">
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
		</div>

		{/* Save Button */}
		<div className="flex justify-end">
			<button
			type="button"
			className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
			>
			<Save className="h-4 w-4 mr-2" />
			Save Settings
			</button>
		</div>
		</div>
	);
};