import { Upload, X, Lock, Clock, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastingContext';
import { useSettings } from '../contexts/SettingContext';
import { useUploading } from '../contexts/UploadingContext';
import { generateRandomPassword } from '../utils/fileUtils';
import { generateId, getExpiresTime } from '../config';
import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import UploadButtonWithProgress from '../components/layouts/UploadButtonWithProgress';
import logger from '../utils/logger.utils';

// React & libs
import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';

export const UploadPage = () => {
	const { uploadFile, uploading, progresses } = useUploading();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { toast } = useToast();
	const navigate = useNavigate();

	// Local state
	const [files, setFiles] = useState([]);
	const [shareIds, setShareIds] = useState({}); // map original temp file id -> generated share id
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isExpanded, setIsExpanded] = useState(true);
	const [expiration, setExpiration] = useState('60m');
	const [maxUploadingSize, setMaxUploadingSize] = useState(7);
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	// Smart Expiry & Ephemeral
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');

	// Dropzone
	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
		setFiles(prev => [...prev, ...newFiles]);
	}, []);
	const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxSize: maxUploadingSize * 1024 * 1024 * 1024 });

	// Adjust max upload size when settings or user change
	useEffect(() => {
		setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
	}, [Setting, user]);

	const removeFile = useCallback((id) => setFiles(f => f.filter(x => x.id !== id)), []);
	const toggleEncryption = useCallback(() => {
		if (!user) {
			toast('error', 'You must be logged in to encrypt files');
			return;
		}
		setIsEncrypted(prev => {
			if (!prev && !password) setPassword(generateRandomPassword());
			return !prev;
		});
	}, [user, password]);

	const handleSubmit = useCallback(async (e) => {
		e.preventDefault();
		if (!files.length) return;

		// Validate unlock time
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast('error', 'Expiration time must be later than the unlock time.');
				return;
			}
		}

		// Emails
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast('error', 'Invalid email addresses');
			return;
		}

		toast('info', files.length > 1 ? 'Uploading files sequentially...' : 'Uploading file...');
		try {
			if (files.length === 1) {
				const tempId = files[0].id;
				const id = generateId();
				// map early so progress updates reference correct share id
				setShareIds(prev => ({ ...prev, [tempId]: id }));
				const shareDetails = {
					id,
					file: files[0],
					sendingEmail: sendingEmails.length ? sendingEmails : [],
					note: note.trim(),
					type: files[0].type,
					createdAt: Date.now(),
					expiresAt: expiration,
					downloadCount: 0,
					encrypted: isEncrypted,
					password: isEncrypted ? password : '',
					isLocked,
					unlockTime: isLocked ? unlockTime : null,
					deleteAfterDownload,
					deleteAfterFirstView,
					maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
					inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
					autoExtend,
					autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
					autoExtendBy: autoExtend ? autoExtendBy : null,
				};
				
				const { fileUrl } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					setShareIds(prev => ({ ...prev, [tempId]: id }));
					navigate(`/share/${id}`);
				}
				return;
			}
			const uploadedIds = [];
			for (let i = 0; i < files.length; i++) {
				const f = files[i];
			const tempId = f.id;
			const id = generateId();
			// map early for progress tracking
			setShareIds(prev => ({ ...prev, [tempId]: id }));
				toast('info', `Uploading ${f.name} (${i + 1}/${files.length})`);
				const shareDetails = {
					id,
					file: f,
					sendingEmail: sendingEmails.length ? sendingEmails : [],
					note: note.trim(),
					type: f.type,
					createdAt: Date.now(),
					expiresAt: expiration,
					downloadCount: 0,
					encrypted: isEncrypted,
					password: isEncrypted ? password : '',
					isLocked,
					unlockTime: isLocked ? unlockTime : null,
					deleteAfterDownload,
					deleteAfterFirstView,
					maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
					inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
					autoExtend,
					autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
					autoExtendBy: autoExtend ? autoExtendBy : null,
				};
				
				const { fileUrl } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					uploadedIds.push(id);
					setShareIds(prev => ({ ...prev, [tempId]: id }));
				} else break;
			}
			if (uploadedIds.length) {
				toast('success', `Uploaded ${uploadedIds.length} file${uploadedIds.length > 1 ? 's' : ''}`);
				// navigate(`/share/${uploadedIds[0]}`);
			}
		} catch (err) {
			logger.error('Sequential upload failed', err);
			toast('error', err.message || 'Upload failed');
		}
	}, [
		files,
		sendingEmails,
		note,
		isEncrypted,
		password,
		isLocked,
		unlockTime,
		expiration,
		uploadFile,
		toast,
		navigate,
		deleteAfterDownload,
		deleteAfterFirstView,
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
	]);
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center mb-12">
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload & Share Files
					</h1>
					<p className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share files with anyone, anywhere. No account required.
					</p>
				</div>

				<div className="max-w-3xl mx-auto">
					<Card>
						<CardHeader>
							<CardTitle>Select Files</CardTitle>
						</CardHeader>
						<CardContent>
							<div>
								<FileDropZone
									getRootProps={getRootProps}
									getInputProps={getInputProps}
									isDragActive={isDragActive}
									user={user}
									Setting={Setting}
								/>
								{files.length > 0 && (
									<SelectedFilesList
										files={files}
										isExpanded={isExpanded}
										toggleExpand={() => setIsExpanded(!isExpanded)}
										removeFile={removeFile}
										clearAllFiles={() => setFiles([])}
										shareIds={shareIds}
									/>
								)}

								<div className="mt-6 space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add a Message (Optional)
										</label>
										<NotesForm onChangeNotes={(value) => setNote(value)} />
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add Recipient Email (Optional)
										</label>
										<TagInputForm
											isEditing
											placeholder='Add the recipient email...'
											className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
											onChange={(value) => setSendingEmails(value)}
										/>
									</div>

									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
												<Clock className="h-4 w-4 mr-1" />
												Set Expiration
											</label>
											<select
												value={expiration}
												onChange={(e) => setExpiration(e.target.value)}
												className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
											>
												{Setting && Setting.fileExpiresTime && Setting.fileExpiresTime.map((expire, index) => {
													let locked = false;
													if (expire?.requiredLogin) {
														locked = !user;
													}
													return (
														<option disabled={locked} key={index} value={expire.value}>{expire.label} {locked && '🔒(Locked for Guest)'}</option>
													);
												})}
											</select>
										</div>
										{/* Smart Expiry & Ephemeral Options */}
										<div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-6 space-y-4">
											<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Smart Expiry & Ephemeral</h3>
											<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
												<label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
													<input type="checkbox" className="h-4 w-4" checked={deleteAfterDownload} onChange={e=>setDeleteAfterDownload(e.target.checked)} />
													Delete After Download
												</label>
												<label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
													<input type="checkbox" className="h-4 w-4" checked={deleteAfterFirstView} onChange={e=>setDeleteAfterFirstView(e.target.checked)} />
													Delete After First View
												</label>
												<div>
													<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Max Accesses (Total)</label>
													<Input type="number" min="1" value={maxAccesses} onChange={e=>setMaxAccesses(e.target.value)} placeholder="e.g. 10" />
												</div>
												<div>
													<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Inactivity Days</label>
													<Input type="number" min="1" value={inactivityDays} onChange={e=>setInactivityDays(e.target.value)} placeholder="e.g. 7" />
												</div>
												<label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
													<input type="checkbox" className="h-4 w-4" checked={autoExtend} onChange={e=>setAutoExtend(e.target.checked)} />
													Auto Extend Near Expiry
												</label>
												{autoExtend && (
													<>
														<div>
															<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Extend Threshold (Activity)</label>
															<Input type="number" min="1" value={autoExtendThreshold} onChange={e=>setAutoExtendThreshold(e.target.value)} placeholder="Downloads+Shares" />
														</div>
														<div>
															<label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Extend By</label>
															<select value={autoExtendBy} onChange={e=>setAutoExtendBy(e.target.value)} className="w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white text-sm px-2 py-2">
																<option value="30m">30 Minutes</option>
																<option value="1h">1 Hour</option>
																<option value="6h">6 Hours</option>
																<option value="12h">12 Hours</option>
																<option value="1d">1 Day</option>
																<option value="3d">3 Days</option>
																<option value="7d">7 Days</option>
															</select>
														</div>
													</>
												)}
											</div>
											<p className="text-[11px] leading-snug text-gray-500 dark:text-gray-400">
												Ephemeral options let you enforce single-use links, cap total accesses, remove files after inactivity, or auto-extend popular files before expiry.
											</p>
										</div>
										<div>
											<div className="flex items-center mb-2">
												<button
													type="button"
													disabled={!user}
													onClick={() => setIsLocked(!isLocked)}
													className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isLocked ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
													role="switch"
													aria-checked={isLocked}
												>
													<span
														className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isLocked ? 'translate-x-5' : 'translate-x-0'}`}
													></span>
												</button>
												<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
													<Clock className="h-4 w-4 inline-block mr-1" />
													Set Unlock Time
												</span>
											</div>
											{isLocked && (
												<div className="space-y-1">
													<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
														<Clock className="h-4 w-4 inline-block mr-1" />
														Unlock Time
													</label>
													<div className="relative">
														<span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
															<Clock className="h-5 w-5 text-gray-400 dark:text-gray-500" />
														</span>
														<Input
															type="datetime-local"
															value={unlockTime}
															onChange={(e) => setUnlockTime(e.target.value)}
															className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
														/>
													</div>
												</div>
											)}
										</div>
										<div>
											<div className="flex items-center mb-2">
												<button
													type="button"
													disabled={!user}
													onClick={toggleEncryption}
													className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${isEncrypted ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
													role="switch"
													aria-checked={isEncrypted}
												>
													<span
														className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${isEncrypted ? 'translate-x-5' : 'translate-x-0'}`}
													></span>
												</button>
												<span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
													<Shield className="h-4 w-4 inline-block mr-1" />
													Enable Encryption
												</span>
											</div>
											{isEncrypted && (
												<div className="space-y-1">
													<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
														<Shield className="h-4 w-4 inline-block mr-1" />
														Encryption Password
													</label>
													<div className="relative">
														<Input
															type="text"
															value={password}
															onChange={(e) => setPassword(e.target.value)}
															placeholder="Password for encryption"
															leftIcon={<Lock className="h-4 w-4" />}
															className="pl-10 block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
														/>
													</div>
												</div>
											)}
										</div>
									</div>
								</div>

								<UploadButtonWithProgress
									handleSubmit={handleSubmit}
									uploading={uploading}
									files={files}
									progresses={progresses}
								/>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};