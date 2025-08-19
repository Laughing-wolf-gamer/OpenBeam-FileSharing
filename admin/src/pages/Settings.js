import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fileExpires } from '../config';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { fetchFullSettings, updateEmailTemplates, updateStaticValues, updateEmailSettings, updateBrandingSettings, updateSeoSettings, updateAuthSettings } from '../store-slice/settings-slice';
import Spinner from '../components/helpers/Spinner';
import { useData } from '../context/DataContext';
export const Settings = () => {
	const {
		isLoading,
		Setting
	} = useSelector((state) => state.setting);
	const{
		medias,
	} = useData();
	const dispatch = useDispatch();
	const [newExpireOption, setNewExpireOption] = useState({
		label: '',
		value: '',
		requiredLogin: false,
		requiredPremium: false
	});
	const [settings, setSettings] = useState({
		defaultExpiration: '7',
		maximumUploadSizeRegistered: 7,
        maximumUploadSizeOffline: 7,
		maxLiveShareFileSize: 7,
		allowPasswordProtection: false,
		notifyOnDownload: false,
		fileExpiresTime:[]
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

	const [emailSettings,setEmailSettings] = useState({
		smtpService:'gmail',
		smtpHost:'',
		smtpPort:'',
		smtpUser:'',
		smtpSecure:true,
		smtpPass:'',
		fromEmail:'',
		fromName:'',
	});

	const [branding,setBranding] = useState({
		headerTitle:'OpenBeam',
		logo:'',favicon:'',lang:'en',timezone:'UTC',copyright:'',primaryColor:'#4f46e5',secondaryColor:'#f0f4ff',darkPrimaryColor:'#1f2937',darkSecondaryColor:'#4b5563'
	});
	const [seo,setSeo] = useState({
		siteTitle:'',siteDescription:'',siteKeywords:'',facebook:'',twitter:'',instagram:'',linkedin:'',github:'',reddit:''
	});
	const [auth,setAuth] = useState({
		allowEmailPassword:false,
		allowPhoneNumber:false,
		allowGitLogin:false,
		allowedGoogleLogin:false,
	});
	const handleNewExpireOptionChange = (field, val) => {
		
		setNewExpireOption(prev => ({
			...prev,
			[field]: field === 'requiredLogin' || field === 'requiredPremium' ? val.target.checked : val.target.value
		}));
	};

	const handleAddExpireOption = () => {
		if (!newExpireOption.label || !newExpireOption.value) return;
		setSettings(prev => ({
			...prev,
			fileExpiresTime: [...prev.fileExpiresTime, {
				label: newExpireOption.label,
				value: newExpireOption.value,
				requiredLogin: newExpireOption.requiredLogin || false,
				requiredPremium: newExpireOption.requiredPremium || false,
			}]
		}));
		setNewExpireOption({ label: '', value: '', requiredLogin: false });
	};

	const handleRemoveExpireOption = (index) => {
		setSettings(prev => ({
			...prev,
			fileExpiresTime: prev.fileExpiresTime.filter((_, i) => i !== index)
		}));
	};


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
				maximumUploadSizeRegistered:Setting.maximumUploadSizeRegistered,
				maximumUploadSizeOffline:Setting.maximumUploadSizeOffline,
				allowPasswordProtection:Setting.allowPasswordProtection,
				allowAnonymousUploads:Setting.allowAnonymousUploads,
				notifyOnDownload:Setting.notifyOnDownload,
				maxLiveShareFileSize:Setting.maxLiveShareFileSize,
				fileExpiresTime:Setting.fileExpiresTime || []
			}
			setSettings(staticSettings);

			setEmailTemplates(Setting.emailTemplate);
			if(Setting.emailSettings){ setEmailSettings(prev=>({...prev,...Setting.emailSettings})) }
			if(Setting.branding){ setBranding(prev=>({...prev,...Setting.branding})) }
			if(Setting.seo){
				// convert keywords array to comma string for input
				const kw = Array.isArray(Setting.seo.siteKeywords)? Setting.seo.siteKeywords.join(', '): (Setting.seo.siteKeywords||'');
				setSeo(prev=>({...prev,...Setting.seo, siteKeywords:kw}))
			}
			if(Setting.authSettings){ setAuth(prev=>({...prev,...Setting.authSettings})) }

		}
	},[Setting])

	const handleEmailSettingsChange = (field,value)=>{
		setEmailSettings(prev=>({...prev,[field]:value}))
	}

	const handleSaveEmailSettings = ()=>{
		const payload = {...emailSettings};
		if(payload.smtpPort) payload.smtpPort = parseInt(payload.smtpPort);
		dispatch(updateEmailSettings(payload));
	}

	const handleBrandingChange = (field,value)=>{ setBranding(prev=>({...prev,[field]:value})) }
	const handleSeoChange = (field,value)=>{ setSeo(prev=>({...prev,[field]:value})) }

	const handleSaveBranding = ()=>{ dispatch(updateBrandingSettings(branding)); }
	const handleSaveSeo = ()=>{
		const payload = {...seo};
		if(payload.siteKeywords){ payload.siteKeywords = payload.siteKeywords.split(',').map(k=>k.trim()).filter(Boolean); }
		dispatch(updateSeoSettings(payload));
	}
	const handleAuthChange = (field,val)=>{ setAuth(prev=>({...prev,[field]:val})) }
	const handleSaveAuth = ()=>{ dispatch(updateAuthSettings(auth)); }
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
							</div>
						</div>

						<div className="sm:col-span-3">
							<label htmlFor="maximumUploadSizeRegistered" className="block text-sm font-medium text-gray-700">
								Maximum File Upload Size Registered (GB)
							</label>
							<div className="mt-1">
								<input
									type="number"
									name="maximumUploadSizeRegistered"
									id="maximumUploadSizeRegistered"
									value={settings.maximumUploadSizeRegistered}
									onChange={(e) => handleSettingChange('maximumUploadSizeRegistered', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								/>
							</div>
						</div>
						<div className="sm:col-span-3">
							<label htmlFor="maximumUploadSizeOffline" className="block text-sm font-medium text-gray-700">
								Maximum File Upload Size Offline (GB)
							</label>
							<div className="mt-1">
								<input
									type="number"
									name="maximumUploadSizeOffline"
									id="maximumUploadSizeOffline"
									value={settings.maximumUploadSizeOffline}
									onChange={(e) => handleSettingChange('maximumUploadSizeOffline', parseInt(e.target.value))}
									className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
								/>
							</div>
						</div>
						<div className="sm:col-span-3">
							<label htmlFor="maxLiveShareFileSize" className="block text-sm font-medium text-gray-700">
								Maximum Live Share Upload Size (GB)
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
					{/* File Expire Options Form */}
					<div className="bg-white  mt-6">
						<h3 className="text-lg font-medium text-gray-900 mb-4">Custom File Expiration Options</h3>

						{/* Existing List */}
						<DragDropContext
							onDragEnd={(result) => {
								const { source, destination } = result;
								if (!destination) return;

								const updatedList = Array.from(settings.fileExpiresTime);
								const [movedItem] = updatedList.splice(source.index, 1);
								updatedList.splice(destination.index, 0, movedItem);

								setSettings(prev => ({
									...prev,
									fileExpiresTime: updatedList
								}));
							}}
						>
							<Droppable droppableId="fileExpiresTimeList">
								{(provided) => (
									<ul
										{...provided.droppableProps}
										ref={provided.innerRef}
										className="mb-4 space-y-2"
									>
										{settings.fileExpiresTime.map((item, index) => (
											<Draggable key={index} draggableId={String(index)} index={index}>
												{(provided, snapshot) => (
													<li
														ref={provided.innerRef}
														{...provided.draggableProps}
														{...provided.dragHandleProps}
														className={`flex justify-between items-center p-2 border rounded bg-white shadow-sm ${
															snapshot.isDragging ? 'bg-indigo-50' : ''
														}`}
													>
														<span>
															{item.label} - {item.value} - {item.requiredLogin ? 'Login Required' : 'No Login'} - {item.requiredPremium ? 'Premium' : 'Free'}
														</span>
														<button
															onClick={() => handleRemoveExpireOption(index)}
															className="text-red-600 hover:text-red-800 text-xs"
														>
															Remove
														</button>
													</li>
												)}
											</Draggable>
										))}
										{provided.placeholder}
									</ul>
								)}
							</Droppable>
						</DragDropContext>


						{/* Input Form */}
						<div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
							<input
								type="text"
								placeholder="Label"
								value={newExpireOption.label}
								onChange={(e) => handleNewExpireOptionChange('label', e)}
								className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
							/>
							<input
								type="text"
								placeholder="Value"
								value={newExpireOption.value}
								onChange={(e) => handleNewExpireOptionChange('value', e)}
								className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
							/>
							<div className="flex items-center">
								<input
									id="requiredLogin"
									type="checkbox"
									checked={newExpireOption.requiredLogin}
									onChange={(e) => handleNewExpireOptionChange('requiredLogin', e)}
									className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
								/>
								<label htmlFor="requiredLogin" className="ml-2 block text-sm text-gray-700">
									Require Login
								</label>
							</div>
							<div className="flex items-center">
								<input
									id="requiredPremium"
									type="checkbox"
									checked={newExpireOption.requiredPremium}
									onChange={(e) => handleNewExpireOptionChange('requiredPremium', e)}
									className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
								/>
								<label htmlFor="requiredPremium" className="ml-2 block text-sm text-gray-700">
									Require Premiam
								</label>
							</div>
						</div>

						{/* Add Button */}
						<div className="mt-4">
							<button
								type="button"
								onClick={handleAddExpireOption}
								className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
							>
								Add Expiration Option
							</button>
						</div>
					</div>
					<div className="flex justify-end">
						<button
							onClick={handleSaveStaitcData}
							className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							{isLoading && <Spinner className="h-4 w-4 mr-2" />}
							<Save className="h-4 w-4 mr-2" />
							Save Setting
						</button>
					</div>
				</div>
			</div>

			{/* Auth Settings */}
			<div className="bg-white shadow rounded-lg overflow-hidden">
				<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
					<h3 className="text-lg leading-6 font-medium text-gray-900">Authentication Methods</h3>
					<p className="mt-1 max-w-2xl text-sm text-gray-500">Enable or disable available login / signup methods.</p>
				</div>
				<div className="px-4 py-5 sm:p-6 space-y-4">
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<label className="flex items-start space-x-3">
							<input type="checkbox" className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 rounded" checked={auth.allowEmailPassword} onChange={e=>handleAuthChange('allowEmailPassword',e.target.checked)} />
							<span>
								<span className="font-medium text-gray-700">Email & Password</span>
								<p className="text-xs text-gray-500">Standard credential based auth.</p>
							</span>
						</label>
						<label className="flex items-start space-x-3">
							<input type="checkbox" className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 rounded" checked={auth.allowGitLogin} onChange={e=>handleAuthChange('allowGitLogin',e.target.checked)} />
							<span>
								<span className="font-medium text-gray-700">GitHub OAuth</span>
								<p className="text-xs text-gray-500">Allow users to sign in with GitHub.</p>
							</span>
						</label>
						<label className="flex items-start space-x-3">
							<input type="checkbox" className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 rounded" checked={auth.allowedGoogleLogin} onChange={e=>handleAuthChange('allowedGoogleLogin',e.target.checked)} />
							<span>
								<span className="font-medium text-gray-700">Google OAuth</span>
								<p className="text-xs text-gray-500">Enable Google login (frontend button appears).</p>
							</span>
						</label>
						<label className="flex items-start space-x-3">
							<input type="checkbox" className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 rounded" checked={auth.allowPhoneNumber} onChange={e=>handleAuthChange('allowPhoneNumber',e.target.checked)} />
							<span>
								<span className="font-medium text-gray-700">Phone Number (future)</span>
								<p className="text-xs text-gray-500">Placeholder for upcoming SMS / OTP auth.</p>
							</span>
						</label>
					</div>
					<div className="flex justify-end pt-4">
						<button onClick={handleSaveAuth} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
							{isLoading && <Spinner className='h-4 w-4 mr-2'/>}
							<Save className='h-4 w-4 mr-2'/>Save Auth Settings
						</button>
					</div>
				</div>
			</div>
			
			{/* Download Notification Email */}
			<div>
				<label htmlFor="downloadNotificationEmail" className="block text-sm font-medium text-gray-700">
					Download Notification Email
		{/* Branding Settings */}
		<div className="bg-white shadow rounded-lg overflow-hidden">
			<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
				<h3 className="text-lg leading-6 font-medium text-gray-900">Branding</h3>
				<p className="mt-1 max-w-2xl text-sm text-gray-500">Set visual identity and localization.</p>
			</div>
			<div className="px-4 py-5 sm:p-6 space-y-6">
				<div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Logo URL</label>
						<select
							value={branding.logo || ''}
							onChange={e => handleBrandingChange('logo', e.target.value)}
							className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
						>
							<option value="">Select a logo</option>
							{medias.map(media => (
								<option key={media._id} value={media.url}>
									{media.name}
								</option>
							))}
						</select>
						{
							branding.logo && (<img src={branding.logo} alt="Logo Preview" className="mt-2 h-10 w-10" />)
						}
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Favicon URL</label>
						<select
							value={branding.favicon || ''}
							onChange={e => handleBrandingChange('favicon', e.target.value)}
							className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
						>
							<option value="">Select a favicon</option>
							{medias.map(media => (
								<option key={media._id} value={media.url}>
									{media.name}
								</option>
							))}
						</select>
						{
							branding.favicon && (<img src={branding.favicon} alt="Favicon Preview" className="mt-2 h-10 w-10" />)
						}
					</div>
					<div className="sm:col-span-2">
						<label className="block text-sm font-medium text-gray-700">Header Title</label>
						<input value={branding.headerTitle ||''} onChange={e=>handleBrandingChange('headerTitle',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="OpenBeam" />
					</div>
					<div className="sm:col-span-2">
						<label className="block text-sm font-medium text-gray-700">Language</label>
						<input value={branding.lang||''} onChange={e=>handleBrandingChange('lang',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="en" />
					</div>
					<div className="sm:col-span-2">
						<label className="block text-sm font-medium text-gray-700">Timezone</label>
						<input value={branding.timezone||''} onChange={e=>handleBrandingChange('timezone',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="UTC" />
					</div>
					<div className="sm:col-span-2">
						<label className="block text-sm font-medium text-gray-700">Copyright</label>
						<input value={branding.copyright||''} onChange={e=>handleBrandingChange('copyright',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="© 2025 My Site" />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Primary Color</label>
						<input type="color" value={branding.primaryColor||'#4f46e5'} onChange={e=>handleBrandingChange('primaryColor',e.target.value)} className="mt-1 h-10 w-full border-gray-300 rounded-md" />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Secondary Color</label>
						<input type="color" value={branding.secondaryColor||'#f0f4ff'} onChange={e=>handleBrandingChange('secondaryColor',e.target.value)} className="mt-1 h-10 w-full border-gray-300 rounded-md" />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Dark Primary Color</label>
						<input type="color" value={branding.darkPrimaryColor||'#4f46e5'} onChange={e=>handleBrandingChange('darkPrimaryColor',e.target.value)} className="mt-1 h-10 w-full border-gray-300 rounded-md" />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Dark Secondary Color</label>
						<input type="color" value={branding.darkSecondaryColor||'#4b5563'} onChange={e=>handleBrandingChange('darkSecondaryColor',e.target.value)} className="mt-1 h-10 w-full border-gray-300 rounded-md" />
					</div>
				</div>
				<div className="flex justify-end"><button onClick={handleSaveBranding} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700">{isLoading && <Spinner className='h-4 w-4 mr-2'/>}<Save className='h-4 w-4 mr-2'/>Save Branding</button></div>
			</div>
		</div>

		{/* SEO Settings */}
		<div className="bg-white shadow rounded-lg overflow-hidden">
			<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
				<h3 className="text-lg leading-6 font-medium text-gray-900">SEO</h3>
				<p className="mt-1 max-w-2xl text-sm text-gray-500">Search engine optimization metadata.</p>
			</div>
			<div className="px-4 py-5 sm:p-6 space-y-6">
				<div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Site Title</label>
						<input value={seo.siteTitle||''} onChange={e=>handleSeoChange('siteTitle',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" />
					</div>
					<div className="sm:col-span-6">
						<label className="block text-sm font-medium text-gray-700">Description</label>
						<textarea rows={3} value={seo.siteDescription||''} onChange={e=>handleSeoChange('siteDescription',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" />
					</div>
					<div className="sm:col-span-6">
						<label className="block text-sm font-medium text-gray-700">Keywords (comma separated)</label>
						<input value={seo.siteKeywords||''} onChange={e=>handleSeoChange('siteKeywords',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="file sharing, uploads" />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Facebook URL</label>
						<input value={seo.facebook||''} onChange={e=>handleSeoChange('facebook',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://facebook.com/..." />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Twitter URL</label>
						<input value={seo.twitter||''} onChange={e=>handleSeoChange('twitter',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://x.com/..." />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Instagram URL</label>
						<input value={seo.instagram||''} onChange={e=>handleSeoChange('instagram',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://instagram.com/..." />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">LinkedIn URL</label>
						<input value={seo.linkedin||''} onChange={e=>handleSeoChange('linkedin',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://linkedin.com/company/..." />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">GitHub URL</label>
						<input value={seo.github||''} onChange={e=>handleSeoChange('github',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://github.com/..." />
					</div>
					<div className="sm:col-span-3">
						<label className="block text-sm font-medium text-gray-700">Reddit URL</label>
						<input value={seo?.reddit||''} onChange={e=>handleSeoChange('reddit',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="https://reddit.com/..." />
					</div>
				</div>
				<div className="flex justify-end"><button onClick={handleSaveSeo} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700">{isLoading && <Spinner className='h-4 w-4 mr-2'/>}<Save className='h-4 w-4 mr-2'/>Save SEO</button></div>
			</div>
		</div>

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
					Available variables: {'{senderName}, {filename}, {link}'}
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
					{isLoading && <Spinner className="h-4 w-4 mr-2" />}
					<Save className="h-4 w-4 mr-2" />
					Save Email Templates
				</button>
			</div>
			{/* Email Settings */}
			<div className="bg-white shadow rounded-lg overflow-hidden">
				<div className="px-4 py-5 sm:px-6 border-b border-gray-200">
					<h3 className="text-lg leading-6 font-medium text-gray-900">Email (SMTP) Settings</h3>
					<p className="mt-1 max-w-2xl text-sm text-gray-500">Configure outgoing email server credentials</p>
				</div>
				<div className="px-4 py-5 sm:p-6 space-y-6">
					<div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
						<div className="sm:col-span-2">
							<label className="block text-sm font-medium text-gray-700">Service</label>
							<select
								value={emailSettings.smtpService}
								onChange={e=>handleEmailSettingsChange('smtpService',e.target.value)}
								className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
							>
								<option value="gmail">Gmail</option>
								<option value="custom">Custom</option>
								<option value="mailgun">Mailgun</option>
								<option value="sendgrid">SendGrid</option>
							</select>
						</div>
						<div className="sm:col-span-2">
							<label className="block text-sm font-medium text-gray-700">Host</label>
							<input type="text" value={emailSettings.smtpHost||''} onChange={e=>handleEmailSettingsChange('smtpHost',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="smtp.example.com" />
						</div>
						<div className="sm:col-span-1">
							<label className="block text-sm font-medium text-gray-700">Port</label>
							<input type="number" value={emailSettings.smtpPort||''} onChange={e=>handleEmailSettingsChange('smtpPort',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="465" />
						</div>
						<div className="sm:col-span-1 flex items-center mt-6">
							<input id="smtpSecure" type="checkbox" checked={emailSettings.smtpSecure} onChange={e=>handleEmailSettingsChange('smtpSecure',e.target.checked)} className="h-4 w-4 text-indigo-600 border-gray-300 rounded" />
							<label htmlFor="smtpSecure" className="ml-2 text-sm text-gray-700">Secure (SSL)</label>
						</div>
						<div className="sm:col-span-3">
							<label className="block text-sm font-medium text-gray-700">Username</label>
							<input type="email" value={emailSettings.smtpUser||''} onChange={e=>handleEmailSettingsChange('smtpUser',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="user@example.com" />
						</div>
						<div className="sm:col-span-3">
							<label className="block text-sm font-medium text-gray-700">Password / App Key</label>
							<input type="password" value={emailSettings.smtpPass||''} onChange={e=>handleEmailSettingsChange('smtpPass',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="••••••••" />
						</div>
						<div className="sm:col-span-3">
							<label className="block text-sm font-medium text-gray-700">From Email</label>
							<input type="email" value={emailSettings.fromEmail||''} onChange={e=>handleEmailSettingsChange('fromEmail',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="noreply@example.com" />
						</div>
						<div className="sm:col-span-3">
							<label className="block text-sm font-medium text-gray-700">From Name</label>
							<input type="text" value={emailSettings.fromName||''} onChange={e=>handleEmailSettingsChange('fromName',e.target.value)} className="mt-1 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md" placeholder="FileShare" />
						</div>
					</div>
					<p className="text-xs text-gray-500">Use port 465 with Secure checked, or 587 with it unchecked (STARTTLS).</p>
					<div className="flex justify-end">
						<button onClick={handleSaveEmailSettings} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
							{isLoading && <Spinner className="h-4 w-4 mr-2" />}<Save className="h-4 w-4 mr-2" />Save Email Settings
						</button>
					</div>
				</div>
			</div>
			
		</div>
	);
};

// Email Settings Section insertion point below existing component render


// Auth Settings Section (insert before end return blocks if reorganizing)
// Added in-place above; UI below at end of component JSX after SEO section