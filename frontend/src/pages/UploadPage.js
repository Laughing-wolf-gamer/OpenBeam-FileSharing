import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, Lock, Clock, File as FileIcon, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { generateId, saveShare } from '../lib/fireStore';
import { encryptFile, formatBytes, generateRandomPassword, readFileAsDataURL } from '../utils/fileUtils';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';


export const UploadPage = () => {
	const [files, setFiles] = useState([]);
	const [note, setNote] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('7'); // days
	const [isLoading, setIsLoading] = useState(false);
	const navigate = useNavigate();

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
		maxSize: 2 * 1024 * 1024 * 1024, // 2GB
	});

	const removeFile = (id) => {
		setFiles(files.filter(file => file.id !== id));
	};

	const toggleEncryption = () => {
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
			// Create a random ID for the share
			const shareId = generateId();
			
			// Calculate expiration date
			const expiresAt = new Date();
			expiresAt.setDate(expiresAt.getDate() + parseInt(expiration));
			
			// Process files
			const processedFiles = await Promise.all(
				files.map(async file => {
				// Read file as data URL
				const dataUrl = await readFileAsDataURL(file);
				
				// Encrypt if needed
				const finalData = isEncrypted 
					? encryptFile(dataUrl, password)
					: dataUrl;
				
				return {
					id: file.id,
					name: file.name,
					size: file.size,
					type: file.type,
					createdAt: Date.now(),
					expiresAt: expiresAt.getTime(),
					encrypted: isEncrypted,
					password: isEncrypted ? password : undefined,
					data: finalData,
				};
				})
			);
			
			// Create share object
			const shareDetails = {
				id: shareId,
				files: processedFiles,
				note: note.trim() || undefined,
				createdAt: Date.now(),
				expiresAt: expiresAt.getTime(),
				downloadCount: 0,
				encrypted: isEncrypted,
				password: isEncrypted ? password : undefined,
			};
			
			// Save to storage
			saveShare(shareDetails);
			
			// Redirect to share page
			navigate(`/share/${shareId}`);
		} catch (error) {
			console.error('Error processing files:', error);
			// Handle error
		} finally {
			setIsLoading(false);
		}
	};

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
													(Up to 2GB per file for free users)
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
											className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
											placeholder="Add a message for the recipient..."
										></textarea>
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
											<option value="1">1 day</option>
											<option value="3">3 days</option>
											<option value="7">7 days</option>
											<option value="14">14 days</option>
											<option value="30">30 days (Pro)</option>
											<option value="90">90 days (Team)</option>
										</select>
									</div>

									<div>
										<div className="flex items-center mb-2">
											<button
												type="button"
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
											<Input
												type="text"
												value={password}
												onChange={(e) => setPassword(e.target.value)}
												placeholder="Password for encryption"
												leftIcon={<Lock className="h-4 w-4" />}
											/>
										)}
									</div>
									</div>
								</div>

								<div className="mt-6">
									<Button
										type="submit"
										fullWidth
										size="lg"
										isLoading={isLoading}
										disabled={files.length === 0 || isLoading}
										leftIcon={<Upload className="h-5 w-5" />}
									>
										Upload & Generate Link
									</Button>
								</div>
							</form>
						</CardContent>
					
					</Card>
				</div>
			</div>
		</div>
	);
};