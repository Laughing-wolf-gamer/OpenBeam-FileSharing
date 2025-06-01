import React, { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FileUp, Clock, Settings, Users, Inbox, FolderOpen, Share2, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, fetchAllUploads, fetchRecentUploads, setShareFile } from '../store-slice/upload-slice';
import { useToast } from '../contexts/ToastingContext';

export const DashboardPage = () => {
	const navigate = useNavigate();
	const { user } = useAuth();
	const { files,RecentUploads } = useSelector(state => state.uploads);
	const dispatch = useDispatch();
	const{createCheckToast} = useToast();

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
		{ label: 'My Files', path: '/files', icon: FolderOpen },
		{ label: 'My Inbox', path: '/inbox', icon: Inbox },
		{ label: 'Settings', path: '/settings', icon: Settings },
	];

	console.log("Recent Uploads: ",RecentUploads);
	const removeFile = async (fileId) => {
		console.log("fileId: ",fileId);
		await dispatch(deleteUploads(fileId));
		dispatch(fetchRecentUploads());
	};
	const handleCopy = (fileId) => {
		const shareUrl = `${window.location.origin}/d/${fileId}`;
		
		navigator.clipboard.writeText(shareUrl).then(() => (createCheckToast('success',"Link Copied!"),dispatch(setShareFile(fileId))))
  		.catch((err) => createCheckToast("error","Copy failed"));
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
									<motion.div
										key={index}
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ duration: 0.3, delay: index * 0.1 }}
										className="flex items-center justify-between p-3 hover:cursor-pointer bg-gray-50 dark:bg-gray-800 rounded-lg"
										onClick={()=> navigate(`/share/${activity.fileId}`)}
									>
										<div className="flex flex-1 items-center">
											<FileUp className="h-5 w-5 text-gray-500 dark:text-gray-400 mr-3" />
											<div>
												<p className="text-sm font-medium text-gray-900 dark:text-white">
													{activity?.filename}
												</p>
												<p className="text-xs text-gray-500 dark:text-gray-400">
													{new Date(activity?.createdAt).toLocaleString()}
												</p>
											</div>
										</div>
										<div className='gap-3 flex'>
											<Button 
												onClick = {(e)=> (e.stopPropagation(),handleCopy(activity?.fileId))}
												variant="outline" size="sm" leftIcon={<Share2 className="h-4 w-4" />}>
												Share
											</Button>
											<Button
												onClick={(e) => (e.stopPropagation(),removeFile(activity?.fileId))}
												variant="outline"
												size="sm"
												leftIcon={<Trash2 className="h-4 w-4" />}
												className="text-error-600 hover:text-error-700"
											>
												Delete
											</Button>
										</div>

									</motion.div>
								))}
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};
