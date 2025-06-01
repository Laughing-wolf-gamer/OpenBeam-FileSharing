import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  FileUp, 
  Search, 
  Filter, 
  Grid, 
  List, 
  Download, 
  Share2, 
  Trash2, 
  MoreVertical,
  File as FileIcon,
  Image,
  FileText,
  Video,
  Music,
  Archive
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { deleteUploads, fetchAllUploads } from '../store-slice/upload-slice';

export const MyFilesPage = () => {
	const{files} = useSelector(state => state.uploads);
	const dispatch = useDispatch();
	const {user} = useAuth();
	const [viewMode, setViewMode] = useState('grid');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedFiles, setSelectedFiles] = useState(null);
	const[filteredFiles,setFilteredFiles] = useState([]);
	const navigate = useNavigate();

	// Mock data - replace with actual data from your file store
	/* const files = [
		{
			id: '1',
			name: 'presentation.pdf',
			type: 'application/pdf',
			size: 2500000,
			uploadedAt: '2024-02-20T10:30:00Z',
			downloads: 5,
		},
		{
			id: '2',
			name: 'profile-picture.jpg',
			type: 'image/jpeg',
			size: 1200000,
			uploadedAt: '2024-02-19T15:45:00Z',
			downloads: 2,
			thumbnail: 'https://images.pexels.com/photos/2486168/pexels-photo-2486168.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
		},
	]; */
	useEffect(()=>{
		if(!user){
			navigate('/login');
		}else{
			dispatch(fetchAllUploads());
		}

	},[dispatch])
	useEffect(()=>{
		if(files){
			setFilteredFiles(files.filter(file =>
				file.filename.toLowerCase().includes(searchQuery.toLowerCase())
			));
		}
	},[files,searchQuery])
	console.log("files: ",files);

	const getFileIcon = (type, filename = '') => {
		if (type.startsWith('image/')) return Image;
		if (type.startsWith('video/')) return Video;
		if (type.startsWith('audio/')) return Music;
		if (type === 'application/pdf') return FileText;

		// Check for ZIP or compressed files by MIME or extension
		if (
			type === 'application/zip' || 
			type === 'application/x-zip-compressed' || 
			filename.endsWith('.zip') || 
			filename.endsWith('.rar') || 
			filename.endsWith('.7z')
		) {
			return Archive; // Replace with an appropriate icon like `Archive`
		}

		return FileIcon;
	};


	const toggleFileSelection = (fileId) => {
		if(selectedFiles){
			setSelectedFiles(null);
		}else{
			setSelectedFiles(fileId);
		}
	};
	const removeFile = async (fileId) => {
		console.log("fileId: ",fileId);
		await dispatch(deleteUploads(fileId));
		dispatch(fetchAllUploads());
	};
	console.log("selectedFiles: ",files);


	return (
		<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Files</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Manage and organize your uploaded files
						</p>
					</div>
					<div className="mt-4 md:mt-0">
						<Button
							leftIcon={<FileUp className="h-5 w-5" />}
							onClick={() => window.location.href = '/upload'}
						>
							Upload New Files
						</Button>
					</div>
				</div>

				<Card className="mb-8">
					<CardContent className="p-6">
						<div className="flex flex-col sm:flex-row gap-4">
							<div className="flex-1">
								<Input
									type="text"
									placeholder="Search files..."
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									leftIcon={<Search className="h-5 w-5" />}
									fullWidth
								/>
							</div>
							<div className="flex gap-2">
								<Button variant="outline" leftIcon={<Filter className="h-5 w-5" />}>
									Filter
								</Button>
							<div className="border-l border-gray-200 dark:border-gray-700" />
								<Button
									variant={viewMode === 'grid' ? 'primary' : 'outline'}
									onClick={() => setViewMode('grid')}
								>
									<Grid className="h-5 w-5" />
								</Button>
								<Button
									variant={viewMode === 'list' ? 'primary' : 'outline'}
									onClick={() => setViewMode('list')}
								>
									<List className="h-5 w-5" />
								</Button>
							</div>
						</div>
					</CardContent>
				</Card>

				{selectedFiles && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 flex items-center gap-4 z-50"
					>
						<div className="flex gap-2 relative">
							<Button variant="outline" size="sm" leftIcon={<Download className="h-4 w-4" />}>
								Download
							</Button>
							<Button variant="outline" size="sm" leftIcon={<Share2 className="h-4 w-4" />}>
								Share
							</Button>
							<Button
								onClick={() => removeFile(selectedFiles)}
								variant="outline"
								size="sm"
								leftIcon={<Trash2 className="h-4 w-4" />}
								className="text-error-600 hover:text-error-700"
							>
								Delete
							</Button>
						</div>
					</motion.div>
				)}

				{viewMode === 'grid' ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
					{filteredFiles && filteredFiles.length > 0 && filteredFiles.map((file, index) => (
						<motion.div
							key={file._id}
							initial={{ opacity: 0, scale: 0.9 }}
							animate={{ opacity: 1, scale: 1 }}
							transition={{ duration: 0.2, delay: index * 0.05 }}
						>
							<Card className={`cursor-pointer transition-shadow hover:shadow-lg ${
								selectedFiles === file?._id ? 'ring-2 ring-primary-500' : ''
							}`}>
								<div
									className="relative aspect-square"
									onClick={() => toggleFileSelection(file._id)}
								>
								{file?.thumbnail ? (
									<img
										src={file?.thumbnail}
										alt={file?.filename}
										className="w-full h-full object-cover rounded-t-lg"
									/>
								) : (
									<div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-t-lg">
										{React.createElement(getFileIcon(file.filename.split('.').pop() || 'application/zip'), {
											className: "h-16 w-16 text-gray-400"
										})}
									</div>
								)}
								</div>
								<CardContent className="p-4">
									<div className="flex items-start justify-between">
										<div className="flex-1 min-w-0">
											<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
												{file?.filename}
											</p>
											<p className="text-xs text-gray-500 dark:text-gray-400">
												{formatBytes(file?.size)}
											</p>
										</div>
										<Button variant="ghost" size="sm" className="ml-2">
											<MoreVertical className="h-4 w-4" />
										</Button>
									</div>
								</CardContent>
							</Card>
						</motion.div>
					))}
					</div>
				) : (
					<Card>
						<div className="divide-y divide-gray-200 dark:divide-gray-700">
							{filteredFiles && filteredFiles.length > 0 && filteredFiles.map((file, index) => (
								<motion.div
									key={file._id}
									initial={{ opacity: 0, x: -20 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ duration: 0.2, delay: index * 0.05 }}
									className={`p-4 flex items-center hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer ${
										selectedFiles === file?._id ? 'bg-primary-50 dark:bg-primary-900/20' : ''
									}`}
									onClick={() => toggleFileSelection(file._id)}
								>
									<div className="flex-shrink-0 h-10 w-10">
										{file.thumbnail ? (
											<img
												src={file?.thumbnail}
												alt={file?.filename}
												className="h-10 w-10 rounded object-cover"
											/>
										) : (
											<div className="h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
												{React.createElement(getFileIcon('application/zip'), {
													className: "h-5 w-5 text-gray-400"
												})}
											</div>
										)}
									</div>
									<div className="ml-4 flex-1 min-w-0">
										<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
											{file.name}
										</p>
										<p className="text-xs text-gray-500 dark:text-gray-400">
											{formatBytes(file.size)} • Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
										</p>
									</div>
									<div className="ml-4 flex items-center gap-2">
										<Button variant="ghost" size="sm" leftIcon={<Download className="h-4 w-4" />}>
											Download
										</Button>
										<Button variant="ghost" size="sm" leftIcon={<Share2 className="h-4 w-4" />}>
											Share
										</Button>
										<Button
											onClick={() => removeFile(selectedFiles)}
											variant="outline"
											size="sm"
											leftIcon={<Trash2 className="h-4 w-4" />}
											className="text-error-600 hover:text-error-700"
										>
											Delete
										</Button>
										<Button variant="ghost" size="sm">
											<MoreVertical className="h-4 w-4" />
										</Button>
									</div>
								</motion.div>
							))}
						</div>
					</Card>
				)}
			</div>
		</div>
	);
};
