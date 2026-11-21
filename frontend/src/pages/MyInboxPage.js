import { useCallback, useEffect, useState } from 'react';
import { Upload, Settings, AlertCircle, Clock, Shield, Lock } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes, generateRandomPassword } from '../utils/fileUtils';
import { useNavigate } from 'react-router-dom';
import { fileExpires, generateId, getExpiresTime } from '../config';
import { useDropzone } from 'react-dropzone';
import { useUploading } from '../contexts/UploadingContext';
import RecentUploadsData from '../components/layouts/RecentUploadsData';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import UploadButtonWithProgress from '../components/layouts/UploadButtonWithProgress';
import logger from '../utils/logger.utils';
import { getOrigin, isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';
import { useData } from '../contexts/DataContext';

export const MyInboxPage = () => {
	const { user } = useAuth();
    const { Setting } = useData();
	const [isExpanded, setIsExpanded] = useState(true);
	const [files, setFiles] = useState([]);
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('60m'); // days
    const[isLocked,setIsLocked] = useState(false);
    const[unlockTime,setUnlockTime] = useState('');
	const{toast} = useToast();
	const navigate = useNavigate();
	const {
		uploadFile,
		uploading,
		handleMerge,
		progresses,
		RecentUploads,
		fetchRecentFiles,
		createUploadAttempt,
		markUploadSuccess,
	} = useUploading();
	

	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(file => 
			Object.assign(file, {
				id: generateId(),
			})
		);
		
		setFiles(prev => [...prev, ...newFiles]);
	}, []);
	const[maxUploadingSize, setMaxUploadingSize] = useState(7);
	const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        maxSize: maxUploadingSize * 1024 * 1024 * 1024
    });
    useEffect(()=>{
        setMaxUploadingSize(user 
            ? (Setting?.maximumUploadSizeRegistered ?? 1) 
            : (Setting?.maximumUploadSizeOffline ?? 1));
    },[Setting,user])

	const removeFile = (id) => {
		setFiles(files.filter(file => file.id !== id));
	};

	const toggleEncryption = useCallback(() => {
        if (!user) {
            toast({
                title: "Error",
                description: "You must be logged in to encrypt files",
                variant: "destructive",
            });
            return; // early exit without toggling
        }
        setIsEncrypted((prev) => {
            if (!prev && !password) {
                setPassword(generateRandomPassword());
            }
            return !prev;
        });
    }, [user, password]);


	const handleSubmit = useCallback(
        async (e) => {
            // e.preventDefault();
            if (files.length === 0) return;

            if (isLocked && unlockTime) {
                const unlockDate = new Date(unlockTime);
                const expiresAt = getExpiresTime(expiration);

                if (expiresAt.getTime() <= unlockDate.getTime()) {
                    toast({
                        title: "Error",
                        description: "Expiration time must be later than the unlock time.",
                        variant: "destructive",
                    });
                    return;
                }
            }
            try {
				// Preflight: create upload attempt (enforces guest session limit)
				try {
					const attemptFiles = files.map((f) => ({
						id: f?.id,
						name: f?.name,
						size: typeof f?.size === 'number' ? f.size : Number(f?.size) || 0,
						type: f?.type,
					}));
					const attemptResp = await createUploadAttempt(
						{
							userId: user?._id,
							expiresAt: getExpiresTime(expiration),
							recipientEmails: sendingEmails,
							files: attemptFiles,
							totalBytes: attemptFiles.reduce((s, f) => s + (f.size || 0), 0),
							note: note.trim(),
							zipMerged: files.length > 1,
							uploadAsSingleArchive: files.length > 1,
							// premium flags for token estimation (server ignores for guests)
							isLocked,
							requiredAccess: false,
							autoExtend: false,
							maxAccesses: null,
							inactivityDays: null,
						},
						{ enforce: true }
					);
					if (attemptResp && attemptResp.canUpload === false) {
						if (isBrowser) {
							window.dispatchEvent(new CustomEvent('pricing:open-modal', {
								detail: {
									reason: attemptResp?.code || 'INSUFFICIENT_TOKENS',
									message: attemptResp?.message,
									requiredTokens: attemptResp?.meta?.requiredTokens,
									tokenBalance: attemptResp?.meta?.tokenBalance,
								},
							}));
						}
						toast({
							title: 'Not enough tokens',
							description: attemptResp?.message || 'Insufficient tokens to upload. Recharge tokens or subscribe to continue.',
							variant: 'destructive',
						});
						return;
					}
				} catch (err) {
					toast({
						title: 'Unable to start upload',
						description: err?.message || 'Could not start upload. Please try again.',
						variant: 'destructive',
					});
					return;
				}

                const currentFilesData = files.length > 1 ? await handleMerge(files) : files[0];
                const shareId = generateId();
                const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
                const allEmailsValid = sendingEmails.every(isValidEmail);
                if (!allEmailsValid) {
                    logger.error('All Emails Are Valid:',allEmailsValid);
                    toast({
                        title: "Error",
                        description: "Invalid email addresses",
                        variant: "destructive",
                    });
                    return;
                }
                if (sendingEmails.length && !allEmailsValid) {
                    toast({
                        title: "Error",
                        description: "Invalid email addresses",
                        variant: "destructive",
                    });
                    return;
                }
                const shareDetails = {
                    id: shareId,
                    file: currentFilesData,
                    sendingEmail:sendingEmails > 0 ? sendingEmails : [],
                    note: note.trim() || '',
                    type: currentFilesData.type,
                    createdAt: Date.now(),
                    expiresAt: expiration,
                    downloadCount: 0,
                    encrypted: isEncrypted,
                    password: isEncrypted ? password : '',
                    isLocked,
                    unlockTime: isLocked ? unlockTime : null,
                };

                const { fileUrl, fileId } = (await uploadFile(shareDetails)) || {};
                if (fileUrl) {
                    await markUploadSuccess({ shareIds: [fileId || shareId] }).catch(() => logger.warn('Could not acknowledge upload'));
                    navigate(`/share/${shareId}`);
                }
            } catch (error) {
                logger.error('Error processing files:', error);
                toast({
                    title: "Error",
                    description: error.message || 'Upload failed',
                    variant: "destructive",
                });
            }
        },
        [
            files,
            handleMerge,
            uploadFile,
            createUploadAttempt,
            markUploadSuccess,
            sendingEmails,
            note,
            isEncrypted,
            password,
            expiration,
            isLocked,
            unlockTime,
            toast,
            navigate,
        ]
    );

	useEffect(()=>{
		fetchRecentFiles?.()
	},[])
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:relative ">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Inbox</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Receive files from anyone securely
						</p>
					</div>
					<div className="mt-4 md:mt-0">
						<Button
							variant="outline"
							leftIcon={<Settings className="h-5 w-5" />}
							onClick={() => {
								if(!isBrowser) return;
								window.location.href = '/settings'
							}}
						>
							Inbox Settings
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
					<div className="md:col-span-2">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center">
									<Upload className="h-5 w-5 mr-2" />
									Drop Files Here
								</CardTitle>
							</CardHeader>
							<CardContent>
								<form onSubmit={handleSubmit}>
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
											toggleExpand={()=> setIsExpanded(!isExpanded)}
											removeFile={removeFile}
											clearAllFiles = {()=> {
												setFiles([])
											}}
										/>
									)}

									<div className="mt-6 space-y-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
												Add a Messages (Optional)
											</label>
											<NotesForm
												onChangeNotes={(value,files) => {
													setNote(value);
												}}
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
												Add Recipient Emails (Optional)
											</label>
											<TagInputForm
												isEditing
												placeholder='Add the recipient email...'
												className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 "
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
													className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
												>
													{
														fileExpires.map((expire, index) => (
															<option key={index} value={expire.value}>{expire.label}</option>
														))
													}
												</select>
											</div>
											<div>
												<div className="flex items-center mb-2">
													<button
														type="button"
														disabled = {!user}
														onClick={() => setIsLocked(!isLocked)}
														className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${
															isLocked ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
														}`}
														role="switch"
														aria-checked={isLocked}
													>
														<span
															className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${
																isLocked ? 'translate-x-5' : 'translate-x-0'
															}`}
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
														disabled = {!user}
														onClick={toggleEncryption}
														className={`relative inline-flex flex-shrink-0 h-6 w-11 border-2 border-transparent rounded-full cursor-pointer transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${
														isEncrypted ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
														}`}
														role="switch"
														aria-checked={isEncrypted}
													>
														<span
															className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition ease-in-out duration-200 ${
																isEncrypted ? 'translate-x-5' : 'translate-x-0'
															}`}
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
								</form>

							</CardContent>
						</Card>
					</div>

					<div className='md:sticky md:top-4 self-start h-fit space-y-6'>
						<Card>
							<CardHeader>
								<CardTitle>Inbox Info</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									<div>
										<h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
											Your Inbox URL
										</h3>
										<p className="mt-1 text-sm text-gray-900 dark:text-white break-all">
											{`${getOrigin()}/inbox/${user?._id}`}
										</p>
									</div>
									<div>
										<h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
											Storage Used
										</h3>
										<div className="mt-1">
											<div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
											<div
												className="bg-primary-600 h-2 rounded-full"
												style={{ width: `${user?.currentUploadedSize / user?.maxUploadSize}%` }}
											/>
											</div>
											<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
												{formatBytes(user?.currentUploadedSize)} GB of {formatBytes(user.maxUploadSize)} GB used
											</p>
										</div>
									</div>
									<div className="pt-4 border-t border-gray-200 dark:border-gray-700">
										<div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
											<AlertCircle className="h-4 w-4 mr-2" />
											Files are automatically deleted after 365 days
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						<Card className="mt-6">
							<CardHeader>
								<CardTitle>Recent Uploads</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="space-y-4 max-h-[200px] overflow-y-auto">
									{RecentUploads && RecentUploads.length > 0 ? (
										RecentUploads.map((file,index) => (
											<RecentUploadsData key={file._id} file={file} index={index} />
										))
									) : (
										<div className="py-8 text-center text-gray-500 dark:text-gray-400">
											No Recent Uploads found.
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};
