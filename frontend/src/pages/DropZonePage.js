import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Clock, ChevronLeft } from 'lucide-react';

import { useUploading } from '../contexts/UploadingContext';
import { useSettings } from '../contexts/SettingContext';
import { useToast } from '../contexts/ToastingContext';

import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import TagInputForm from '../components/layouts/TagInputForm';
import { Button } from '../components/ui/Button';
import { generateId } from '../config';
import logger from '../utils/logger.utils';
import UploadButtonWithProgress from '../components/layouts/UploadButtonWithProgress';
import { useAuth } from '../contexts/AuthContext';


export const DropZonePage = () => {
	const { ownerId: ownerIdParam } = useParams();
	const navigate = useNavigate();
	const { Setting } = useSettings();
	const { toast } = useToast();
	const { user } = useAuth();
	
	const {
		uploadFile,
		uploading,
		getFileProgress,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail
	} = useUploading();

	const [ownerId, setOwnerId] = useState(ownerIdParam || '');
	const [files, setFiles] = useState([]);
	const [sendingEmails, setSendingEmails] = useState([]);
	const [expiration, setExpiration] = useState('60m');
	const [isExpanded, setIsExpanded] = useState(true);
	const [shareIds, setShareIds] = useState({});
	const [mergingFileIds, setMergingFileIds] = useState([]);
	const [isFullLoading, setIsFullLoading] = useState(false);
	const [maxUploadingSize, setMaxUploadingSize] = useState(7);


	// Adjust max upload size when settings or user change
    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
    }, [Setting, user]);


	useEffect(() => {
		if (ownerIdParam) setOwnerId(ownerIdParam);
	}, [ownerIdParam]);

	const totalBytes = useMemo(() => files.reduce((s, f) => s + (f.size || 0), 0), [files]);

	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
		setFiles(prev => [...prev, ...newFiles]);
	}, []);

	const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

	const removeFile = useCallback((id) => setFiles(f => f.filter(x => x.id !== id)), []);
	const clearAllFiles = useCallback(() => setFiles([]), []);

	// Single percentage for overall progress (0-100)
	const totalProgress = useMemo(() => {
		if (!files.length || !getFileProgress) return 0;
		const vals = files
		.map(f => Number(getFileProgress(f.id) || 0))
		.filter(v => Number.isFinite(v));
		if (!vals.length) return 0;
		return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
	}, [files, getFileProgress]);

	const validate = () => {
		if (!ownerId || ownerId.trim().length === 0) {
			toast('error', 'Owner userId is required.');
			return false;
		}
		if (ownerId && !/^[a-f\d]{24}$/i.test(ownerId)) {
			// still allow, but warn (Mongo ObjectId format)
			toast('info', 'Owner userId is not a 24-char ObjectId. Proceeding anyway.');
		}
		if (!files.length) {
			toast('error', 'Please add files to upload.');
			return false;
		}
		const MAX_TOTAL_BYTES = user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1) * 1024 * 1024 * 1024; // 50GB
		if (totalBytes > MAX_TOTAL_BYTES) {
			toast('error', 'Selected files exceed 50GB total limit.');
			return false;
		}
			const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			if (!sendingEmails.every(e => emailRegex.test(e))) {
				toast('error', 'Invalid recipient email(s).');
				return false;
			}
		return true;
	};

	const handleSubmit = useCallback(async () => {
		if (!validate()) return;
		setIsFullLoading(true);
		try {
			await createUploadAttempt({
				userId: ownerId,            // record attempt for target owner
				guestEmail: null,
				recipientEmails: sendingEmails,
				files,
				note: 'DropZone upload',
				zipMerged: false
			});

			const uploadedIds = [];
			for (let i = 0; i < files.length; i++) {
				const f = files[i];
				const id = f.id;
				// map early to track progress UI
				setShareIds(prev => ({ ...prev, [id]: id }));

				const shareDetails = {
					id,
					file: f,
					uploadedBy: `DropZone:${ownerId}`, // notification label
					sendingEmail: sendingEmails.length ? sendingEmails : [],
					note: 'DropZone upload',
					type: f.type,
					createdAt: Date.now(),
					expiresAt: expiration,
					encrypted: false,
					password: '',
					isLocked: false,
					unlockTime: null,

					// Important: make the OWNER the passed userId
					userId: ownerId
				};

				const { fileUrl } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					uploadedIds.push(id);
					setShareIds(prev => ({ ...prev, [id]: id }));
				} else {
					break;
				}
			}

			if (uploadedIds.length) {
				await markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
				setFiles([]);
				toast('success', 'Files sent to receiver successfully.');
			}
		} catch (err) {
			logger.error('DropZone upload failed', err);
			toast('error', err?.message || 'Upload failed');
			await markUploadFail({ errorMessage: err?.message || 'Upload failed' });
		} finally {
			setIsFullLoading(false);
		}
	}, [
		files,
		ownerId,
		sendingEmails,
		expiration,
		uploadFile,
		toast,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		shareIds,
		markUploadSuccess,
	]);

	return (
		<div className="bg-gray-50 dark:bg-gray-900 py-10">
			<div className="max-w-5xl mx-auto px-4 sm:px-6">
				<div className="mb-4">
					<Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="flex items-center gap-2">
						<ChevronLeft className="h-5 w-5" />
						Back
					</Button>
				</div>

				<div className="rounded-xl relative border p-4 mx-auto bg-white dark:bg-gray-800 overflow-hidden">
					<h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">Drop Zone</h1>
					<p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Send files directly to the specified owner. Limit: 50GB total per upload.</p>

					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
						{/* Left: Uploader */}
						<div className="lg:col-span-2">
							<div className="min-h-[420px] w-full">
								{files.length <= 0 ? (
									<div className="h-full flex">
										<FileDropZone
											className="rounded-2xl flex-1"
											getRootProps={getRootProps}
											getInputProps={getInputProps}
											isDragActive={isDragActive}
											user={null}
											Setting={Setting}
											disabled={uploading || isFullLoading}
										/>
									</div>
								) : (
									<div className="h-full flex flex-col">
										<SelectedFilesList
											files={files}
											isExpanded={isExpanded}
											toggleExpand={() => setIsExpanded(!isExpanded)}
											removeFile={removeFile}
											clearAllFiles={clearAllFiles}
											shareIds={shareIds}
											mergeTozipFileIds={mergingFileIds}
											setMergeToZip={setMergingFileIds}
										/>

										<div className="mt-6 space-y-4">
											<div>
												<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
													Owner userId
												</label>
												<input
													value={ownerId}
													onChange={(e) => setOwnerId(e.target.value)}
													placeholder="Receiver's userId"
													disabled={uploading || isFullLoading}
													className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white px-3 py-2"
												/>
												<p className="text-xs text-gray-500 mt-1">
													Tip: If accessed via QR, this may be auto-filled from the URL.
												</p>
											</div>

											<div>
												<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
													Add Recipient Email (Optional)
												</label>
												<TagInputForm
													isEditing
													placeholder="Add the recipient email..."
													className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
													onChange={(value) => setSendingEmails(value)}
													disabled={uploading || isFullLoading}
												/>
											</div>

											<div>
												<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
													<Clock className="h-4 w-4 mr-1" />
													Set Expiration
												</label>
												<select
													value={expiration}
													onChange={(e) => setExpiration(e.target.value)}
													disabled={uploading || isFullLoading}
													className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
												>
													{Setting?.fileExpiresTime?.map((expire, index) => (
														<option key={index} value={expire.value}>
														{expire.label}
														</option>
													))}
												</select>
											</div>

											<div className="pt-2">
												<UploadButtonWithProgress
													handleSubmit={handleSubmit}
													totalProgress={totalProgress}
													uploading={uploading || isFullLoading}
													files={files}
												/>
												<div className="mt-2 text-xs text-gray-500">
													Selected: {files.length} file(s) · {(totalBytes / (1024 ** 3)).toFixed(2)} GB
												</div>
											</div>
										</div>
									</div>
								)}
							</div>
						</div>

						{/* Right: Info */}
						<div className="lg:col-span-1">
							<div className="rounded-lg border p-4 bg-white/50 dark:bg-gray-900/30">
								<h3 className="font-medium text-gray-900 dark:text-white mb-2">How it works</h3>
								<ul className="text-sm text-gray-600 dark:text-gray-300 list-disc pl-5 space-y-1">
									<li>Enter the receiver’s userId (auto-filled if opened via QR).</li>
									<li>Drop files or choose from your device.</li>
									<li>Optionally add recipient email(s) and set expiration.</li>
									<li>Click Upload. Files are saved under the receiver’s account.</li>
								</ul>
								<div className="mt-3 text-xs text-gray-500">
									Note: Total upload size must be 50GB or less per submission.
								</div>
							</div>
						</div>
					</div>

					{(uploading || isFullLoading) && (
						<div className="absolute inset-0 z-20 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm pointer-events-auto flex items-center justify-center">
							<div className="text-center">
								<div className="inline-flex items-center gap-3">
									<svg className="animate-spin h-6 w-6 text-indigo-600" viewBox="0 0 24 24" fill="none">
										<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
										<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
									</svg>
									<span className="text-sm font-medium text-gray-900 dark:text-gray-100">Uploading — please wait</span>
								</div>
								{typeof totalProgress === 'number' && (
									<div className="mt-3 w-64 mx-auto">
										<div className="h-2 bg-gray-200 rounded overflow-hidden">
										<div className="h-full bg-indigo-600" style={{ width: `${totalProgress}%` }} />
										</div>
										<div className="text-xs text-gray-600 mt-2">{totalProgress}%</div>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

