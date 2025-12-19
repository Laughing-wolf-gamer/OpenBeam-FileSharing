import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Clock, ChevronLeft } from 'lucide-react';
import { Link as LinkIcon, Copy, RefreshCw, Download } from 'lucide-react';
import { formatBytes } from '../utils/fileUtils';

import { useUploading } from '../contexts/UploadingContext';
import { useSettings } from '../contexts/SettingContext';
import { useToast } from '../contexts/ToastingContext';

import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import TagInputForm from '../components/layouts/TagInputForm';
import { Button } from '../components/ui/Button';
import { CLIENT_URL, fileExpires, generateId } from '../config';
import logger from '../utils/logger.utils';
import UploadButtonWithProgress from '../components/layouts/UploadButtonWithProgress';
import { useAuth } from '../contexts/AuthContext';
import {shareFilesSequentially} from '../utils/share.utils';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import DropZoneFilesList from '../components/dropzone/DropZoneFilesList';
import PromoBanner from '../components/download/PromoBanner';
import UploadLoadingOverlay from '../components/layouts/UploadLoadingOverlay';
export const DropZonePage = () => {
	const { ownerId: ownerIdParam } = useParams();
	const navigate = useNavigate();
	const { Setting } = useSettings();
	const { toast } = useToast();
	const { user,isLoading:authLoading,UpdateUser, UpdatePassword, GenerateDropZoneId, } = useAuth();
	
	const {
		dropZoneFiles,
		uploadFile,
		uploading,
		getFileProgress,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		getDropZoneFiles,
	} = useUploading();

	const [ownerId, setOwnerId] = useState(ownerIdParam || '');
	const [files, setFiles] = useState([]);
	const [sendingEmails, setSendingEmails] = useState([]);
	const [expiration, setExpiration] = useState('60m');
	const [isExpanded, setIsExpanded] = useState(true);
	const [shareIds, setShareIds] = useState({});
	const [mergingFileIds, setMergingFileIds] = useState([]);
	const [isFullLoading, setIsFullLoading] = useState(false);
	const [now, setNow] = useState(Date.now());
	const [copied,setCopied] = useState(false);
	useEffect(() => {
		if (ownerIdParam) setOwnerId(ownerIdParam);
	}, [ownerIdParam]);

	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 30_000); // refresh every 30s
		return () => clearInterval(id);
	}, []);
	const MAX_TOTAL_SIZE = 20 * 1024 * 1024; // 20MB

	const totalBytes = useMemo(
        () => files.reduce((sum, f) => sum + (f.size || 0), 0),
        [files]
    );

    const totalFiles = files.length;
    const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);
    const totalGB = (MAX_TOTAL_SIZE / (1024 * 1024)).toFixed(3);
	const onDropValidator = useCallback(
		(file) => {
			const newTotal = totalBytes + file.size;

			if (newTotal > MAX_TOTAL_SIZE) {
				return {
					code: "total-size-exceeded",
					message: "Total upload size must be 2MB or less",
				};
			}

			return null; // valid
		},
		[totalBytes]
	);

	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(f =>
			Object.assign(f, { id: generateId() })
		);

		setFiles(prev => [...prev, ...newFiles]);
	}, []);

	const { getRootProps, getInputProps, isDragActive, fileRejections } =
		useDropzone({
			onDrop,
			validator: onDropValidator,
			multiple: true,
		});

	useEffect(() => {
		if (!fileRejections.length) return;

		fileRejections.forEach(({ errors }) => {
			errors.forEach((err) => {
				if (err.code === "total-size-exceeded") {
					toast("error",err.message);
				}
			});
		});
	}, [fileRejections, toast]);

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
			toast('info', 'Owner userId is not a 24-char ObjectId. Proceeding anyway.');
		}
		const maxGb = user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1);
		const MAX_TOTAL_BYTES = maxGb * 1024 * 1024 * 1024;
		if (totalBytes > MAX_TOTAL_BYTES) {
			toast('error', `Selected files exceed ${maxGb}GB total limit.`);
			return false;
		}
		return true;
	};

	const handleSubmit = useCallback(async () => {
		if (!validate()) return;
		if (uploading || isFullLoading) return; // prevent double-fire
		setIsFullLoading(true);
		try {
			const uploadedIds = await shareFilesSequentially({
				files,
				user,
				guestEmail: null,
				sendingEmails,
				expiration,
				isEncrypted: false,
				password: '',
				isLocked: false,
				unlockTime: null,
				deleteAfterDownload: false,
				deleteAfterFirstView: false,
				maxAccesses: '',
				inactivityDays: '',
				autoExtend: false,
				autoExtendThreshold: 5,
				autoExtendBy: '1d',
				requiredAccess: false,
				note: 'DropZone upload',
				uploadedBy: `DropZone:${ownerId}`,   // was uploadedByLabel
				userIdForUpload: ownerId,            // receiver’s userId
				uploadFile,
				toast,
				dropzoneFile: true,
				onBeforeFileUpload: (tempId, id) => setShareIds(prev => ({ ...prev, [tempId]: id })),
				onFileUploaded: (id) => setShareIds(prev => ({ ...prev, [id]: id })),
			});
			if (uploadedIds.length) {
				setFiles([]);
				toast('success', 'Files sent to receiver successfully.');
			}
		} catch (err) {
			logger.error('DropZone upload failed', err);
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
		user,
		uploading,
		isFullLoading,
	]);
	const dropZoneUrl = user?._id ? `${CLIENT_URL}/drop-zone/${user._id}` : '';
	
	const handleGenerateQr = () => {
		if (!authLoading) GenerateDropZoneId();
	};

	const handleCopyLink = () => {
		if (!dropZoneUrl) return;
		navigator.clipboard.writeText(dropZoneUrl).then(()=>{
			setCopied(true);
			setTimeout(()=>setCopied(false),1500);
		});
	};
	useEffect(()=>{
		getDropZoneFiles?.();
	},[user])
	return (
		<div className="bg-gray-50 dark:bg-gray-900 py-10">
			<div className="max-w-5xl mx-auto px-4 sm:px-6">
				<div className={`mb-8 ${ownerIdParam ? "hidden":""}`}>
					<h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-1">Drop Zone</h1>
					<p className="text-sm text-gray-600 dark:text-gray-300">Send files directly to the specified owner. Limit: 50GB total.</p>
				</div>

				<div className={`rounded-xl relative border p-4 mx-auto bg-white dark:bg-gray-800 overflow-hidden ${ownerIdParam ? "":"hidden"}`}>
					<h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">Drop Zone</h1>
					<p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Send files directly to the specified owner. Limit: 50GB total.</p>

					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
													{fileExpires?.map((expire, index) => (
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
												<div className="mb-4">
													<span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
														Total files dropped: <span className="font-bold">{totalFiles}</span>
													</span>
													<span className="ml-4 text-sm text-gray-700 dark:text-gray-300 font-medium">
														Total size: <span className="font-bold">{totalMB} MB</span> / <span className="font-bold">{totalGB} GB</span>
													</span>
												</div>
											</div>
										</div>
									</div>
								)}
							</div>
						</div>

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

					{/* {(uploading || isFullLoading) && (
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
					)} */}
					<UploadLoadingOverlay
						uploading={uploading}
						isFullLoading={isFullLoading}
						totalProgress={totalProgress}
					/>
				</div>
				<PromoBanner/>
				<div className="mt-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Share DropZone section */}
					{!ownerIdParam && (
						<div className="max-w-3xl mx-auto mb-8">
							<div className="flex flex-col items-center gap-4 py-8">
								<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Share your DropZone</h2>
								<p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
									Others can send files directly to you by scanning your QR code or using your DropZone link.
								</p>
								{user?.qrCode ? (
									<div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
										<img
											src={user.qrCode.startsWith('data:') ? user.qrCode : `data:image/png;base64,${user.qrCode}`}
											alt="DropZone QR Code"
											className="h-48 w-48 object-contain"
										/>
									</div>
								) : (
									<div className="h-48 w-48 flex items-center justify-center rounded-lg border border-dashed border-gray-300 dark:border-gray-600">
										<span className="text-xs text-gray-500 dark:text-gray-400">No QR code yet</span>
									</div>
								)}
								<div className="flex flex-wrap gap-3">
									<Button
										variant="outline"
										onClick={handleGenerateQr}
										leftIcon={<RefreshCw className="h-4 w-4" />}
										disabled={authLoading}
									>
										{authLoading ? 'Generating...' : 'Generate QR'}
									</Button>
									<Button
										variant="outline"
										onClick={handleCopyLink}
										leftIcon={copied ? <Copy className="h-4 w-4 text-green-600" /> : <LinkIcon className="h-4 w-4" />}
									>
										{copied ? 'Copied' : 'Copy Link'}
									</Button>
								</div>
								{user?._id && (
									<p className="text-xs break-all text-gray-500 dark:text-gray-400 mt-2">
										{`${window.location.origin}/dropzone/${user._id}`}
									</p>
								)}
							</div>
						</div>
					)}
					{/* DropZone received files section */}
					<div className={`mt-8 rounded-xl border p-4 bg-white dark:bg-gray-800 ${ownerIdParam ? "hidden":""}`}>
						<DropZoneFilesList
							files={dropZoneFiles}
							onRefresh={getDropZoneFiles}
							refreshDisabled={uploading || isFullLoading}
						/>
					</div>
				</div>
			</div>
		</div>
	);
};

