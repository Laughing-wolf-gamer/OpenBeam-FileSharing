import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Inbox, Upload, Settings, AlertCircle, CheckCircle, FileIcon, X, Clock, Shield, Lock } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useDispatch, useSelector } from 'react-redux';
import { fetchRecentUploads } from '../store-slice/upload-slice';
import { formatBytes, generateRandomPassword, mergeFilesIntoOne } from '../utils/fileUtils';
import axios from 'axios';
import { useToast } from '../contexts/ToastingContext';
import { useNavigate } from 'react-router-dom';
import { BASE_URL, CHUNK_SIZE, fileExpires, getExpiresTime, MAX_RETRIES } from '../config';
import { generateId } from '../lib/fireStore';
import { useDropzone } from 'react-dropzone';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useUploading } from '../contexts/UploadingContext';
import RecentUploadsData from '../components/layouts/RecentUploadsData';

export const MyInboxPage = () => {
	const { user } = useAuth();
	const dispatch = useDispatch();
	const {RecentUploads} = useSelector(state => state.uploads);
	const [files, setFiles] = useState([]);
	const [note, setNote] = useState('');
	const[sendingEmail,setSendingEmail] = useState('')
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('1m'); // days
	const [isLoading, setIsLoading] = useState(false);
    const[isLocked,setIsLocked] = useState(false);
    const[unlockTime,setUnlockTime] = useState('');
	const{createCheckToast} = useToast();
	const navigate = useNavigate();
	const {
		uploadFile,
		uploadChunks,
		handleMerge,
		uploadProgress,
		mergeProgress,
		uploading
	} = useUploading();
	

	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(file => 
			Object.assign(file, {
				id: generateId(),
			})
		);
		
		setFiles(prev => [...prev, ...newFiles]);
	}, []);
	
	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop,
		maxSize: 7 * 1024 * 1024 * 1024, // 7GB
	});

	const removeFile = (id) => {
		setFiles(files.filter(file => file.id !== id));
	};

	const toggleEncryption = () => {
		if(!user){
			createCheckToast("You must be logged in to encrypt files");
			setIsEncrypted(false);
			return;
		}
		setIsEncrypted(!isEncrypted);
		if (!isEncrypted && !password) {
			setPassword(generateRandomPassword());
		}
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (files.length === 0) return;
		
		setIsLoading(true);
		
		try {
			let mergedFile;
			if(files.length > 1){
				mergedFile = await handleMerge(files);
			}else{
				mergedFile = files[0];
			}
			
			// console.log("Merged file: ",mergedFile);
			// Create a random ID for the share
			const shareId = generateId();
			
			// Calculate expiration date
			const expiresAt = getExpiresTime(expiration);
			
			// Create share object
			const shareDetails = {
				id: shareId,
				file:mergedFile,
				sendingEmail,
				note: note.trim() || '',
				createdAt: Date.now(),
				expiresAt: expiresAt.getTime(),
				downloadCount: 0,
				encrypted: isEncrypted,
				password: isEncrypted ? password : '',
				isLocked: isLocked,
                unlockTime: isLocked ? unlockTime : null,
			};
			
			const fileUrl = await uploadFile(shareDetails);
			// saveShare(shareDetails);
			if(fileUrl){
				// Redirect to share page
				navigate(`/share/${shareId}`);
			}
		} catch (error) {
			console.error('Error processing files:', error);
			createCheckToast('error',error.message)
			// Handle error
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(()=>{
		dispatch(fetchRecentUploads());
	},[])
	// console.log("user: ",RecentUploads);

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
							onClick={() => window.location.href = '/settings'}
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
								<div 
									{...getRootProps()} 
									className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
									isDragActive 
										? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
										: 'border-gray-300 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-500'
									}`}
								>
									<input {...getInputProps()} />
									<div className="flex flex-col items-center justify-center">
										<Upload className="h-12 w-12 text-primary-500 mb-4" />
										{isDragActive ? (
											<p className="text-lg text-gray-900 dark:text-white font-medium">Drop the files here...</p>
										) : (
											<>
												<p className="text-lg text-gray-900 dark:text-white font-medium">
													Drag & drop files here, or click to select files
												</p>
												<p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
													(Up to 7GB per file for free users)
												</p>
											</>
										)}
									</div>
								</div>

								{files.length > 0 && (
									<div className="mt-6">
										<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
											Selected Files ({files.length})
										</h3>
										<ul className="divide-y divide-gray-200 dark:divide-gray-700">
											<AnimatePresence>
												{files.map((file) => (
													<motion.li
														key={file.id}
														initial={{ opacity: 0, height: 0 }}
														animate={{ opacity: 1, height: 'auto' }}
														exit={{ opacity: 0, height: 0 }}
														transition={{ duration: 0.2 }}
														className="py-3 flex justify-between items-center"
													>
														<div className="flex items-center">
															<span className="flex-shrink-0 h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
																<FileIcon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
															</span>
															<div className="ml-3 flex-1 overflow-hidden">
																<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
																	{file.name}
																</p>
																<p className="text-sm text-gray-500 dark:text-gray-400">
																	{formatBytes(file.size)}
																</p>
															</div>
														</div>
														<button
															type="button"
															onClick={() => removeFile(file.id)}
															className="ml-2 flex-shrink-0 p-1 rounded-full text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
														>
															<span className="sr-only">Remove file</span>
															<X className="h-5 w-5" />
														</button>
													</motion.li>
												))}
											</AnimatePresence>
										</ul>
									</div>
								)}

								<div className="mt-6 space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add a Message (Optional)
										</label>
										<textarea
											rows={3}
											value={note}
											onChange={(e) => setNote(e.target.value)}
											className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
											placeholder="Add a message for the recipient..."
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add Recipient Email (Optional)
										</label>
										<input
											value={sendingEmail}
											onChange={(e) => setSendingEmail(e.target.value)}
											className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
											placeholder="Add the recipient email..."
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
												{
													fileExpires.map((expire, index) => (
														<option key={index} value={expire.value}>{expire.label}</option>
													))
												}
											</select>
										</div>
                                        <div>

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
													Set Unloack Time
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

								<div className="mt-6 relative gap-4">
									<Button
										type="submit"
										fullWidth
										size="lg"
										isLoading={isLoading}
										disabled={files.length === 0 || isLoading}
										leftIcon={<Upload className="h-5 w-5" />}
									>
										Upload & Generate Link {mergeProgress > 0 && `(${mergeProgress}%)`}
									</Button>
									{mergeProgress > 0 && mergeProgress < 100 && (
										<ProgressBar value={mergeProgress} />
									)}
									{uploadProgress > 0 && uploadProgress < 100 && (
										<ProgressBar value={uploadProgress} />
									)}
								</div>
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
											{`${window.location.origin}/inbox/${user?._id}`}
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
									{RecentUploads && RecentUploads.length > 0 && RecentUploads.map((file,index) => (
										<RecentUploadsData key={file._id} file={file} index={index} />
									))}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};
