import { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FileUp, Clock, Settings, Users, Inbox, FolderOpen, Files } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, fetchAllUploads, fetchRecentUploads, setShareFile } from '../store-slice/upload-slice';
import { useToast } from '../contexts/ToastingContext';
import RecentUploadsWithActions from '../components/layouts/RecentUploadsWithActions';
import logger from '../config/logger.utils';

export const DashboardPage = () => {
	const navigate = useNavigate();
	const { user } = useAuth();
	const { files,RecentUploads } = useSelector(state => state.uploads);
	const dispatch = useDispatch();
	const{ toast } = useToast();

	useEffect(() => {
		if (!user) {
			navigate('/login');
		} else {
			dispatch(fetchAllUploads());
			dispatch(fetchRecentUploads());
		}
	}, []);

	const stats = useMemo(() => {
		return [
			{ label: 'Files Shared', value: files?.length ?? 0, icon: FileUp },
			{ label: 'Storage Used', value: formatBytes(user?.currentUploadedSize || 0), icon: FolderOpen },
			{ label: 'Active Links', value: files?.length ?? 0, icon: Clock },
			{ label: 'Recipients', value: '45', icon: Users }, // Replace with actual logic if available
		];
	}, [files, user]);

	const quickActions = [
		{ label: 'Upload Files', path: '/upload', icon: FileUp },
		{ label: 'My Files', path: '/files', icon: Files },
		{ label: 'My Inbox', path: '/inbox', icon: Inbox },
		{ label: 'My Folders', path: '/folder-history', icon: FolderOpen },
		{ label: 'Settings', path: '/settings', icon: Settings },
	];

	const removeFile = async (fileId) => {
		try {
			await dispatch(deleteUploads(fileId)).unwrap();
		} catch (error) {
			logger.error("Error deleting file:", error);
		}finally{
			dispatch(fetchRecentUploads());
		}
	};
	const handleCopy = (fileId) => {
		const shareUrl = `${window.location.origin}/d/${fileId}`;
		
		navigator.clipboard.writeText(shareUrl).then(() => (toast('success',"Link Copied!"),dispatch(setShareFile(fileId))))
  		.catch((err) => toast("error","Copy failed"));
	};
	
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">
							Welcome back, {user?.name || 'User'}!
						</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Here's what's happening with your files
						</p>
					</div>
					<div className="mt-4 md:mt-0">
						<Button
							onClick={() => navigate('/upload')}
							leftIcon={<FileUp className="h-5 w-5" />}
						>
							Upload Files
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-6 mb-8 sm:grid-cols-2 lg:grid-cols-4">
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
				</div>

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
											className='flex items-center justify-center mt-2'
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
						<CardHeader>
							<CardTitle>Recent Activity</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{RecentUploads && RecentUploads.length > 0 && RecentUploads.map((activity, index) => (
									<RecentUploadsWithActions key={index} file={activity} index={index} onDelete={removeFile} onCopy={handleCopy} />
								))}
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};
