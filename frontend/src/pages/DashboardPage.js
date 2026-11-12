import { openRecharge } from '../utils/recharge';
import { useEffect, useMemo, useCallback, useState } from 'react';
import { motion, LazyMotion, domAnimation } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { FileUp, Clock, Settings, Inbox, FolderOpen, Files, Download, Lock, Trash, Coins, Workflow } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, fetchAllUploads, fetchAllFolders, setShareFile, deleteBulk, replaceUploadedFile } from '../store-slice/upload-slice';
import RecentUploadsWithActions from '../components/layouts/RecentUploadsWithActions';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { useUploading } from '../contexts/UploadingContext';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
import { getOrigin, isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

const motionFeatures = domAnimation;

export const DashboardPage = () => {
	const {open} = useAuthOverlay();
	const [selectedFiles, setSelectedFiles] = useState([]);
	const { RecentUploads = [], fetchRecentFiles } = useUploading();
	const navigate = useNavigate();
	const dispatch = useDispatch();
	const location = useLocation();
	const { user } = useAuth();
	const { files, isLoading, folderTree } = useSelector((state) => state.uploads);
	const { toast } = useToast();
	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	const stats = useMemo(() => {
		const totalUploads = user?.totalUploads ?? files?.length ?? 0;
		const totalDownloads = files?.reduce((sum, f) => sum + (f.downloadCount || 0), 0) || 0;

		const encryptedFileCount = files?.filter((f) => f.encrypted)?.length || 0;
		const encryptedFilePct = files?.length ? Math.round((encryptedFileCount / files.length) * 100) : 0;
		const expiringFilesSoon = files?.filter((f) => {
		if (!f.expiresAt) return false;
			const diff = new Date(f.expiresAt).getTime() - Date.now();
			return diff > 0 && diff < 1000 * 60 * 60 * 48;
		})?.length || 0;

		const totalFolders = folderTree?.length || 0;
		const totalFolderSize = folderTree?.reduce((sum, f) => sum + (f.totalSize || 0), 0) || 0;

		const encryptedFolders = folderTree?.filter((f) => f.encrypted)?.length || 0;
		const encryptedFolderPct = totalFolders ? Math.round((encryptedFolders / totalFolders) * 100) : 0;
		const expiringFoldersSoon = folderTree?.filter((f) => {
			if (!f.expiresAt) return false;
			const diff = new Date(f.expiresAt).getTime() - Date.now();
			return diff > 0 && diff < 1000 * 60 * 60 * 48;
		})?.length || 0;

		return [
			{ label: 'Tokens', value: user?.tokenBalance ?? 0, icon: Coins },
			{ label: 'Uploads', value: totalUploads, icon: FileUp },
			{ label: 'Downloads', value: totalDownloads, icon: Download },
			{ label: 'Encrypted Files', value: `${encryptedFileCount} (${encryptedFilePct}%)`, icon: Lock },
			{ label: 'Files Expiring <48h', value: expiringFilesSoon, icon: Clock },
			{ label: 'Folders', value: totalFolders, icon: FolderOpen },
			{ label: 'Folder Storage', value: formatBytes(totalFolderSize), icon: FolderOpen },
			{ label: 'Encrypted Folders', value: `${encryptedFolders} (${encryptedFolderPct}%)`, icon: Lock },
			{ label: 'Folders Expiring <48h', value: expiringFoldersSoon, icon: Clock },
		];
	}, [files, folderTree, user]);

	const quickActions = useMemo(
		() => [
			{ label: 'Upload Files', path: '/upload', icon: FileUp },
			{ label: 'Workspaces', path: '/workspace', icon: Workflow },
			{ label: 'My Files', path: '/files', icon: Files },
			// { label: 'My Inbox', path: '/inbox', icon: Inbox },
			{ label: 'My Folders', path: '/folder-history', icon: FolderOpen },
			{ label: 'Settings', path: '/settings', icon: Settings },
		],
		[]
	);

	const handleSelect = useCallback(
		(id) => {
			setSelectedFiles((prev) =>
				prev.includes(id) ? prev.filter((fileId) => fileId !== id) : [...prev, id]
			);
		},
		[]
	);
	logger.info('DashboardPage rendered with stats:', user);

	const HandleDeletFiles = useCallback(async () => {
		if (!selectedFiles.length) return;
		try {
			if (selectedFiles.length > 1) {
				await dispatch(deleteBulk(selectedFiles)).unwrap();
			} else {
				await dispatch(deleteUploads(selectedFiles[0])).unwrap();
			}
			await Promise.all([
				dispatch(fetchAllUploads({ page: 1, limit: 10 })).unwrap(),
				dispatch(fetchAllFolders({ page: 1, limit: 10 })).unwrap(),
			]);
		} catch (error) {
			logger.error('Error deleting files:', error);
			toast({
				title: "Error",
				description: "Failed to delete files. Please try again.",
				variant: "destructive",
			});
			return;
		}

		setSelectedFiles([]);
	}, [dispatch, selectedFiles]);

	const handleCopy = useCallback(
		(fileId) => {
			const shareUrl = `${getOrigin()}/download/${fileId}`;
			navigator.clipboard
				.writeText(shareUrl)
				.then(() => {
					toast({
						title: "Success",
						description: "Link Copied!",
						variant: "success",
					});
					dispatch(setShareFile(fileId));
				})
				.catch(() => {
					toast({
						title: "Error",
						description: "Copy failed",
						variant: "destructive",
					});
				});
		},
		[dispatch, toast,isBrowser]
	);

	const handleReplace = useCallback(async (fileId, replacementFile) => {
		if (!isPremiumUser) {
			toast({
				title: 'Premium Feature',
				description: 'Replace File Without Changing Link requires premium subscription.',
				variant: 'warning',
			});
			return;
		}

		try {
			await dispatch(replaceUploadedFile({ id: fileId, file: replacementFile })).unwrap();
			await Promise.all([
				dispatch(fetchAllUploads({ page: 1, limit: 10 })).unwrap(),
				dispatch(fetchAllFolders({ page: 1, limit: 10 })).unwrap(),
			]);
			fetchRecentFiles?.();
			toast({
				title: 'Success',
				description: 'File replaced without changing link.',
				variant: 'success',
			});
		} catch (error) {
			toast({
				title: 'Replace Failed',
				description: error?.message || 'Unable to replace file',
				variant: 'destructive',
			});
		}
	}, [dispatch, fetchRecentFiles, isPremiumUser, toast]);

	useEffect(() => {
		if (!user) {
			open('/login');
			return;
		}
		dispatch(fetchAllUploads({ page: 1, limit: 10 }));
		dispatch(fetchAllFolders({ page: 1, limit: 10 }));
		fetchRecentFiles?.();
	}, [user, open, dispatch, location]);

	if (isLoading) return <LoadingSpinner />;

	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				playeType='profile'
				title="Dashboard - Openbeam"
				description="Manage and organize your files on Openbeam."
				keywords="dashboard, file management, Openbeam, secure file sharing, online collaboration, cloud storage, file organization, file access, file retrieval, file sharing"
				canonical={`${CLIENT_URL}/profile`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Welcome Section */}
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">
							Welcome, {user?.name || 'User'}!
						</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Here's what's happening with your files
						</p>
					</div>
					<div className="mt-4 md:mt-0 flex items-center gap-2">
						<Button
							variant="outline"
							onClick={() => openRecharge('balance')}
						>
							Recharge Tokens
						</Button>
						<Button onClick={() => navigate('/upload')} leftIcon={<FileUp className="h-5 w-5" />}>
							Upload Files
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-6 mb-8 sm:grid-cols-2 lg:grid-cols-4">
					<LazyMotion features={motionFeatures}>
						{stats.map((stat, index) => {
							const Icon = stat.icon;
							return (
								<motion.div
									key={stat.label}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.3, delay: index * 0.1 }}
								>
									<Card>
										<CardContent className="p-6">
											<div className="flex items-center">
												<div className="p-3 rounded-full bg-primary-100 dark:bg-primary-900">
													<Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
												</div>
												<div className="ml-4">
													<h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
														{stat.label}
													</h3>
													<p className="text-2xl font-semibold text-gray-900 dark:text-white">
														{stat.value}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							);
						})}
					</LazyMotion>
				</div>

				{/* Quick Actions + Recent Uploads */}
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					<Card>
						<CardHeader>
							<CardTitle>Quick Actions</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-4">
								{quickActions.map((action, index) => {
									const Icon = action.icon;
									return (
										<motion.div
											key={action.label}
											initial={{ opacity: 0, scale: 0.9 }}
											animate={{ opacity: 1, scale: 1 }}
											transition={{ duration: 0.2, delay: index * 0.1 }}
											className="flex items-center justify-center mt-2"
										>
											<Button
												variant="outline"
												fullWidth
												className="h-24 flex-col"
												onClick={() => navigate(action.path)}
											>
												<Icon className="h-6 w-6 mb-2" />
												{action.label}
											</Button>
										</motion.div>
									);
								})}
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className={`pb-2 flex flex-row items-center justify-between`}>
							<CardTitle>Recent Uploads ({RecentUploads.length})</CardTitle>
							<Button
								variant="danger"
								size="sm"
								disabled={!selectedFiles.length}
								className={`ml-2 rounded-lg ${selectedFiles?.length <= 0 ? 'opacity-0 cursor-not-allowed' : ''}`}
								onClick={HandleDeletFiles}
							>
								<Trash className="h-4 w-4 mr-1 text-red-500" />
								Delete Selected
							</Button>
						</CardHeader>
						<CardContent>
							{RecentUploads.length ? (
								<div className="space-y-4">
									{RecentUploads.map((activity, index) => (
										<RecentUploadsWithActions
											key={activity._id || index}
											file={activity}
											index={index}
											isSelected  = {selectedFiles?.includes(activity.fileId)}
											selectedFiles={selectedFiles}
											onSelect={handleSelect}
											onCopy={handleCopy}
											onReplace={handleReplace}
											canReplace={isPremiumUser}
										/>
									))}
								</div>
							) : (
								<div className="py-8 text-center text-gray-500 dark:text-gray-400">
									No Recent Uploads found.
								</div>
							)}
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};
