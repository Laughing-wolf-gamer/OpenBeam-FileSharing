import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Clock, ChevronLeft } from 'lucide-react';
import { Link as LinkIcon, Copy, RefreshCw, Download } from 'lucide-react';
import { formatBytes } from '../utils/fileUtils';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { getOrigin } from '../utils/browser';
import { useToast } from '../hooks/use-toast';
import logger from '../utils/logger.utils';
import { CLIENT_URL, fileExpires, generateId } from '../config';
import { useUploading } from '../contexts/UploadingContext';
import { useSettings } from '../contexts/SettingContext';
import {shareFilesSequentially} from '../utils/share.utils';

const FileDropZone =lazy(()=> import('../components/layouts/FileDropZone'));
const SelectedFilesList =lazy(()=> import('../components/layouts/SelectedFilesList'));
const TagInputForm =lazy(()=> import('../components/layouts/TagInputForm'));
const UploadButtonWithProgress =lazy(()=> import('../components/layouts/UploadButtonWithProgress'));
const DropZoneFilesList =lazy(()=> import('../components/dropzone/DropZoneFilesList'));
const PromoBanner =lazy(()=> import('../components/download/PromoBanner'));
const UploadLoadingOverlay =lazy(()=> import('../components/layouts/UploadLoadingOverlay'));
const UploadTotalsBar =lazy(()=> import('../components/layouts/UploadTotalsBar'));
const ShareQRCode =lazy(()=> import('../components/layouts/ShareQRCode'));
export const DropZonePage = () => {
	const { ownerId: ownerIdParam } = useParams();
	const navigate = useNavigate();
	const { Setting } = useSettings();
	const { toast } = useToast();
	const { user,isLoading:authLoading,UpdateUser, UpdatePassword } = useAuth();
	
	const {
		isLoading: filesLoading,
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
		const id = setInterval(() => setNow(Date.now()), 30_000);
		return () => clearInterval(id);
	}, []);
	const MAX_TOTAL_SIZE = 100 * 1024 * 1024;

	const totalBytes = useMemo(
		() => files.reduce((sum, f) => sum + (f.size || 0), 0),
		[files]
	);
	const maxGb = useMemo(() => MAX_TOTAL_SIZE, [user, Setting]);
	const maxBytes = useMemo(() => Math.max(0, maxGb), [maxGb]);
	const validator = useCallback(
		(file) => {
			if (totalBytes + file.size > maxBytes) {
				return {
					code: "total-size-exceeded",
					message: `Maximum upload size is ${formatBytes(maxBytes)}`,
				}
			}

			return null
		},
		[totalBytes, maxBytes]
	)
	const onDropValidator = useCallback(
		(file) => {
			const newTotal = totalBytes + file.size;

			if (newTotal > MAX_TOTAL_SIZE) {
				return {
					code: "total-size-exceeded",
					message: `Total upload size must be ${formatBytes(MAX_TOTAL_SIZE)} or less`,
				};
			}

			return null;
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
					toast({
						title: "Error",
						description: err.message,
						variant: "destructive",
					});
				}
			});
		});
	}, [fileRejections, toast]);

	const removeFile = useCallback((id) => setFiles(f => f.filter(x => x.id !== id)), []);
	const clearAllFiles = useCallback(() => setFiles([]), []);

	const totalProgress = useMemo(() => {
		if (!files.length) return 0

		let sum = 0
		let count = 0

		for (const file of files) {
			const progress = getFileProgress(file.id)

			if (Number.isFinite(progress)) {
				sum += progress
				count++
			}
		}

		return count ? Math.round(sum / count) : 0
	}, [files, getFileProgress])

	const validate = () => {
		if (!ownerId || ownerId.trim().length === 0) {
			toast({
				title: "Error",
				description: "Owner userId is required.",
				variant: "destructive",
			});
			return false;
		}
		if (ownerId && !/^[a-f\d]{24}$/i.test(ownerId)) {
			toast({
				title: "Info",
				description: "Owner userId is not a 24-char ObjectId. Proceeding anyway.",
				variant: "info",
			});
		}
		const maxGb = user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1);
		const MAX_TOTAL_BYTES = maxGb * 1024 * 1024 * 1024;
		if (totalBytes > MAX_TOTAL_BYTES) {
			toast({
				title: "Error",
				description: `Selected files exceed ${maxGb}GB total limit.`,
				variant: "destructive",
			});
			return false;
		}
		return true;
	};

	const handleSubmit = useCallback(async () => {
		if (!validate()) return;
		if (uploading || isFullLoading) return;
		setIsFullLoading(true);
		try {
			const uploadedIds = await shareFilesSequentially({
				files,
				user,
				dropzoneFile:true,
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
				uploadedBy: `DropZone:${ownerId}`,
				userIdForUpload: ownerId,
				uploadFile,
				toast,
				dropzoneFile: true,
				onBeforeFileUpload: (tempId, id) => setShareIds(prev => ({ ...prev, [tempId]: id })),
				onFileUploaded: (id) => setShareIds(prev => ({ ...prev, [id]: id })),
			});
			if (uploadedIds.length) {
				setFiles([]);
				toast({
					title: "Success",
					description: "Files sent to receiver successfully.",
					variant: "success",
				});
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
	const dropZoneUrl = useMemo(()=> user?._id ? `${CLIENT_URL}/drop-zone/${user._id}` : '', [user]);
	const handleCopyLink = useCallback(async () => {
		if (!dropZoneUrl) return;
		setCopied(true);
		try {
			await navigator.clipboard.writeText(dropZoneUrl);
		} catch (error) {
			logger.error('Failed to copy DropZone link', error);
			toast({
				title: 'Error',
				description: 'Failed to copy link. Please try manually copying: ' + dropZoneUrl,
				variant: 'destructive',
			});
		}finally{
			setTimeout(() => setCopied(false), 2000);	
		}

	},[dropZoneUrl, toast])
	useEffect(()=>{
		getDropZoneFiles?.();
	},[user])
	return (
		<div className="bg-gray-50 dark:bg-gray-900 py-10">
			<div className="max-w-5xl mx-auto px-4 sm:px-6">
				<div className={`mb-8 ${ownerIdParam ? "hidden":""}`}>
					<h2 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-1">Drop Zone</h2>
					<p className="text-sm text-gray-600 dark:text-gray-300">Send files directly to the specified owner. Limit: 100MB total.</p>
				</div>

				<div className={`rounded-xl relative border p-4 mx-auto bg-white dark:bg-gray-800 overflow-hidden ${ownerIdParam ? "":"hidden"}`}>
					<h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">Drop Zone</h2>
					<p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Send files directly to the specified owner. Limit: 100MB total.</p>

					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
						<div className="lg:col-span-2">
							<div className="min-h-[420px] w-full">
								<div className="h-full flex flex-col gap-6">
									<FileDropZone
										className="rounded-2xl flex-1"
										getRootProps={getRootProps}
										getInputProps={getInputProps}
										isDragActive={isDragActive}
										user={null}
										Setting={Setting}
										disabled={uploading || isFullLoading}
										maximumUploadSize={formatBytes(maxGb)}
									/>
									<div className="h-full flex flex-col">
										{
											files.length > 0 && (
												<Suspense
													fallback={
														<div className="mt-4 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
															<div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-3" />
															<div className="space-y-2">
																{[...Array(3)].map((_, i) => (
																	<div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded" />
																))}
															</div>
														</div>
													}
												>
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
												</Suspense>
											)
										}

										<div className="mt-6 space-y-4">
											<UploadTotalsBar
												filesCount={files.length}
												totalBytes={totalBytes}
												maxBytes={maxBytes}
												barBaseColor="emerald"
											/>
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
											</div>
										</div>
									</div>
								</div>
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
					<UploadLoadingOverlay
						uploading={uploading}
						isFullLoading={isFullLoading}
						totalProgress={totalProgress}
					/>
				</div>
				<PromoBanner/>
				<div className="mt-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
					{!ownerIdParam && (
						<div className="max-w-3xl mx-auto mb-8">
							<div className="flex flex-col items-center gap-4 py-8">
								<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Share your DropZone</h2>
								<p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
									Others can send files directly to you by scanning your QR code or using your DropZone link.
								</p>
								<ShareQRCode
									shareUrl={dropZoneUrl}
									lable = {`QR Code to Send Files to My DropZone`}
									shareText={`Scan to send files to my OpenBeam DropZone\n\nLink: ${dropZoneUrl}\n\nPowered by OpenBeam`}
									fileName={`openbeam-dropzone-qr-${user._id}.png`}
								/>
								<div className="flex flex-wrap gap-3">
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
										{`${getOrigin()}/dropzone/${user._id}`}
									</p>
								)}
							</div>
						</div>
					)}
					<div className={`mt-8 rounded-xl border p-4 bg-white dark:bg-gray-800 ${ownerIdParam ? "hidden":""}`}>
						<DropZoneFilesList
							filesLoading={filesLoading}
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

