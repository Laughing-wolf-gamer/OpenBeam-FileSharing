import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Shield, Clock, File, Eye, Image, FileText, Video, Music } from 'lucide-react';
import { getShare, incrementDownloadCount } from '../lib/fireStore';
import { decryptFile, formatBytes } from '../utils/fileUtils';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';


export const DownloadPage = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const [share, setShare] = useState(null);
	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [expirationText, setExpirationText] = useState('');
	const [loading, setLoading] = useState(true);
	const [selectedFileIndex, setSelectedFileIndex] = useState(null);
	const [previewUrl, setPreviewUrl] = useState(null);

	useEffect(() => {
		if (!id) {
			navigate('/upload');
			return;
		}

		const shareData = getShare(id);
		setShare(shareData);
		setLoading(false);

		if (!shareData) return;

		if (!shareData.encrypted) {
			setIsUnlocked(true);
		}

		const now = new Date();
		const expiry = new Date(shareData.expiresAt);
		const diffTime = Math.abs(expiry.getTime() - now.getTime());
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

		if (diffDays > 1) {
			setExpirationText(`Expires in ${diffDays} days`);
		} else {
			const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
			if (diffHours > 1) {
				setExpirationText(`Expires in ${diffHours} hours`);
			} else {
				const diffMinutes = Math.ceil(diffTime / (1000 * 60));
				setExpirationText(`Expires in ${diffMinutes} minutes`);
			}
		}
	}, [id, navigate]);

	const unlockFiles = () => {
		if (!share || !share.encrypted) return;

		if (password === share.password) {
		setIsUnlocked(true);
		setPasswordError('');
		} else {
		setPasswordError('Invalid password');
		}
	};

	const handleDownload = (fileIndex) => {
		if (!share || !isUnlocked) return;

		const file = share.files[fileIndex];
		let fileData = file.data;

		if (file.encrypted && file.password) {
		try {
			fileData = decryptFile(fileData, file.password);
		} catch (error) {
			console.error('Failed to decrypt file:', error);
			return;
		}
		}

		const link = document.createElement('a');
		link.href = fileData;
		link.download = file.name;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);

		incrementDownloadCount(share.id);
	};

	const handleDownloadAll = () => {
		if (!share || !isUnlocked) return;

		share.files.forEach((_, index) => {
		setTimeout(() => {
			handleDownload(index);
		}, index * 500);
		});
	};

	const handlePreview = (fileIndex) => {
		if (!share || !isUnlocked) return;

		const file = share.files[fileIndex];
		let fileData = file.data;

		if (file.encrypted && file.password) {
		try {
			fileData = decryptFile(fileData, file.password);
		} catch (error) {
			console.error('Failed to decrypt file for preview:', error);
			return;
		}
		}

		setSelectedFileIndex(fileIndex);
		setPreviewUrl(fileData);
	};

	const closePreview = () => {
		setSelectedFileIndex(null);
		setPreviewUrl(null);
	};

	const getFileIcon = (type) => {
		if (type.startsWith('image/')) return <Image className="h-5 w-5" />;
		if (type.startsWith('video/')) return <Video className="h-5 w-5" />;
		if (type.startsWith('audio/')) return <Music className="h-5 w-5" />;
		if (type === 'application/pdf') return <FileText className="h-5 w-5" />;
		return <File className="h-5 w-5" />;
	};

	const canPreview = (type) => {
		return (
			type.startsWith('image/') ||
			type.startsWith('video/') ||
			type.startsWith('audio/') ||
			type === 'application/pdf'
		);
	};

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
			</div>
		);
	}

	if (!share) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Files Not Found</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					This link may have expired or been removed.
				</p>
				<div className="mt-8">
					<Button onClick={() => navigate('/upload')}>Upload New Files</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
				className="text-center mb-12"
			>
				<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
				Download Files
				</h1>
				<p className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
				{isUnlocked ? 'Files are ready to download' : 'Enter the password to access these files'}
				</p>
			</motion.div>

			<div className="max-w-3xl mx-auto">
				{!isUnlocked && share.encrypted ? (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center">
							<Shield className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
							Password Protected Files
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="space-y-4">
							<p className="text-gray-700 dark:text-gray-300">
							These files are protected with a password. Enter the password provided by the sender to access them.
							</p>
							<Input
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							error={passwordError}
							placeholder="Enter password"
							onKeyDown={(e) => e.key === 'Enter' && unlockFiles()}
							/>
							<Button
							fullWidth
							onClick={unlockFiles}
							leftIcon={<Shield className="h-5 w-5" />}
							>
							Unlock Files
							</Button>
						</div>
					</CardContent>
				</Card>
				) : (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center">
							<Download className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
							Files ({share.files.length})
						</CardTitle>
					</CardHeader>
					<CardContent>
						{share.note && (
							<div className="mb-6">
								<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
									Message from sender
								</h3>
								<div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 mb-4">
									<p className="text-gray-800 dark:text-gray-200">{share.note}</p>
								</div>
							</div>
						)}

						<ul className="divide-y divide-gray-200 dark:divide-gray-700">
							{share.files.map((file, index) => (
							<li key={file.id} className="py-4 flex justify-between items-center">
								<div className="flex items-center">
									<span className="flex-shrink-0 h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
										{getFileIcon(file.type)}
									</span>
									<div className="ml-3 flex-1 overflow-hidden">
										<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
											{file.name}
										</p>
										<p className="text-xs text-gray-500 dark:text-gray-400">
											{formatBytes(file.size)}
										</p>
									</div>
								</div>
								<div className="ml-4 flex-shrink-0 flex">
									{canPreview(file.type) && (
										<Button
											variant="outline"
											size="sm"
											className="mr-2"
											onClick={() => handlePreview(index)}
										>
										<Eye className="h-4 w-4" />
										</Button>
									)}
									<Button
										variant="outline"
										size="sm"
										onClick={() => handleDownload(index)}
									>
										<Download className="h-4 w-4" />
									</Button>
								</div>
							</li>
						))}
					</ul>

					<div className="mt-6">
						<Button
						fullWidth
						leftIcon={<Download className="h-5 w-5" />}
						onClick={handleDownloadAll}
						>
						Download All Files
						</Button>
					</div>

					<div className="mt-4 flex items-center justify-center text-sm text-gray-600 dark:text-gray-400">
						<Clock className="h-4 w-4 mr-1" />
						{expirationText}
					</div>
					</CardContent>
				</Card>
				)}
			</div>

			{previewUrl && selectedFileIndex !== null && (
				<div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
				<div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
					<div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
					<h3 className="text-lg font-medium text-gray-900 dark:text-white truncate">
						{share.files[selectedFileIndex].name}
					</h3>
					<button
						onClick={closePreview}
						className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
					>
						<svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
						</svg>
					</button>
					</div>
					<div className="flex-1 overflow-auto p-4">
					{share.files[selectedFileIndex].type.startsWith('image/') && (
						<img src={previewUrl} alt={share.files[selectedFileIndex].name} className="max-w-full h-auto mx-auto" />
					)}
					{share.files[selectedFileIndex].type.startsWith('video/') && (
						<video src={previewUrl} controls className="max-w-full h-auto mx-auto" />
					)}
					{share.files[selectedFileIndex].type.startsWith('audio/') && (
						<audio src={previewUrl} controls className="w-full mt-4" />
					)}
					{share.files[selectedFileIndex].type === 'application/pdf' && (
						<iframe src={previewUrl} title={share.files[selectedFileIndex].name} className="w-full h-[70vh]" />
					)}
					</div>
					<div className="p-4 border-t border-gray-200 dark:border-gray-700">
					<Button
						fullWidth
						onClick={() => handleDownload(selectedFileIndex)}
						leftIcon={<Download className="h-5 w-5" />}
					>
						Download File
					</Button>
					</div>
				</div>
				</div>
			)}
		</div>
	);
};
