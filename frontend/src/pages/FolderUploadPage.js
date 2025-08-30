import { useCallback, useEffect, useState } from 'react';
import {
	FolderOpen,
	File as FileIcon,
	Folder,
	Clock,
	Eye,
	Trash
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes, generateRandomPassword } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { useNavigate , useLocation} from 'react-router-dom';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingContext';
import { useToast } from '../contexts/ToastingContext';
import AdvanceSettings from '../components/layouts/AdvanceSettings';
import logger from '../utils/logger.utils';
import { CLIENT_URL, getExpiresTime } from '../config';
import {motion} from 'framer-motion';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { useDispatch } from 'react-redux';
import { removeFolder, removeFolderBulkUniqueId, removeFoldersBulk, removeFolderUniqueId } from '../store-slice/upload-slice';
import SEOManager from '../hooks/SEOManager';
import { useData } from '../contexts/DataContext';

export const FolderUploadPage = () => {
	const{
		seoSettings
	} = useData();
	const navigate = useNavigate();
	const location = useLocation();
	const{folderTree,fetchRecentFolders,uploadFolder,uploads,clearUpload} = useFolderUpload();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { toast } = useToast();
	const [progress,setProgress] = useState(0);

	const [folders, setFolders] = useState([]);
	const [maxUploadingSize,setMaxUploadingSize] = useState(Setting?.maximumUploadSizeOffline * 1024 * 1024 * 1024); // 1GB default
	const[uploadingFolder,setUploadFolder] = useState([]);
	const [isUploading, setIsUploading] = useState(false);
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('60m'); // days
	const [requiredAccess, setRequiredAccess] = useState(false);


	// Smart Expiry & Ephemeral
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');

	


	const getFilesFromDataTransferItems = async (items) => {
		const traverseFileTree = (item, path = '') => {
			return new Promise((resolve) => {
				if (item.isFile) {
					item.file((file) => {
						file.fullPath = path + file.name;
						resolve([file]);
					});
				} else if (item.isDirectory) {
					const dirReader = item.createReader();
					const entries = [];

					const readEntries = () => {
						dirReader.readEntries(async (batch) => {
							if (!batch.length) {
								const promises = entries.map((entry) => traverseFileTree(entry, path + item.name + '/'));
								const nestedFiles = await Promise.all(promises);
								resolve(nestedFiles.flat());
							} else {
								entries.push(...batch);
								readEntries();
							}
						});
					};

					readEntries();
				}
			});
		};

		const entries = Array.from(items)
			.map(item => item.webkitGetAsEntry())
			.filter(entry => entry); // Filter nulls

		const filePromises = entries.map(entry => traverseFileTree(entry));
		const results = await Promise.all(filePromises);
		return results.flat();
	};

	const processFiles = (acceptedFiles) => {
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast('error', `Total upload size- ${formatBytes(totalSize)} exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`);
			return;
		}

		const folderGroups = new Map();
		acceptedFiles.forEach(file => {
			const rootFolder = file.fullPath?.split('/')[0] || file.webkitRelativePath.split('/')[0];
			if (!folderGroups.has(rootFolder)) {
				folderGroups.set(rootFolder, []);
			}
			folderGroups.get(rootFolder).push(file);
		});

		const newFolders = [];
		folderGroups.forEach((files, folderName) => {
			const tree = buildFileTree(files);
			const { totalFiles, totalSize } = calculateFolderStats(tree);

			const folderStructure = {
				id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				name: folderName,
				totalFiles,
				totalSize,
				uploadedFiles: 0,
				uploadedSize: 0,
				status: 'pending',
				tree,
				createdAt: new Date().toISOString()
			};

			newFolders.push(folderStructure);
		});

		setFolders(prev => [...prev, ...newFolders]);
		setUploadFolder(acceptedFiles);
	};


	const buildFileTree = (files) => {
		const tree = [];
		const pathMap = new Map();

		const sortedFiles = files.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath));

		sortedFiles.forEach((file) => {
			const pathParts = file.webkitRelativePath.split('/');
			let currentPath = '';
			let currentParent = tree;

			pathParts.forEach((part, index) => {
				const isLast = index === pathParts.length - 1;
				currentPath = currentPath ? `${currentPath}/${part}` : part;

				if (!pathMap.has(currentPath)) {
					const node = {
						id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
						name: part,
						path: currentPath,
						type: isLast ? 'file' : 'folder',
						size: isLast ? file.size : undefined,
						file: isLast ? file : undefined,
						children: isLast ? undefined : [],
						parent: index > 0 ? pathParts.slice(0, index).join('/') : undefined,
						isExpanded: true,
						uploadStatus: 'pending',
						uploadProgress: 0
					};

					pathMap.set(currentPath, node);
					currentParent.push(node);
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		});

		return tree;
	};

	const calculateFolderStats = (tree) => {
		let totalFiles = 0;
		let totalSize = 0;

		const traverse = (nodes) => {
			nodes.forEach(node => {
				if (node.type === 'file') {
					totalFiles++;
					totalSize += node.size || 0;
				} else if (node.children) {
					traverse(node.children);
				}
			});
		};

		traverse(tree);
		return { totalFiles, totalSize };
	};

  	const handleFolderInput = (event) => {
		const acceptedFiles = Array.from(event.target.files);
		if (acceptedFiles.length === 0) return;
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast('error', `Total upload size exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`);
			return;
		}

		const folderGroups = new Map();
		acceptedFiles.forEach(file => {
			const rootFolder = file.webkitRelativePath.split('/')[0];
			if (!folderGroups.has(rootFolder)) {
				folderGroups.set(rootFolder, []);
			}
			folderGroups.get(rootFolder).push(file);
		});

		const newFolders = [];
		folderGroups.forEach((files, folderName) => {
			const tree = buildFileTree(files);
			const { totalFiles, totalSize } = calculateFolderStats(tree);

			const folderStructure = {
				id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				name: folderName,
				totalFiles,
				totalSize,
				uploadedFiles: 0,
				uploadedSize: 0,
				status: 'pending',
				tree,
				createdAt: new Date().toISOString()
			};

			newFolders.push(folderStructure);
		});

		setFolders(prev => [...prev, ...newFolders]);
		setUploadFolder(acceptedFiles);
	};


	const toggleEncryption = useCallback(() => {
		setIsEncrypted((prev) => {
			if (!prev && !password) {
				setPassword(generateRandomPassword());
			}
			return !prev;
		});
	}, [ password]);

	const handleStartUpload = useCallback((guestEmail)=>{
		// Validate unlock time
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast('error', 'Expiration time must be later than the unlock time.');
				return;
			}
		}

		// Emails
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast('error', 'Invalid email addresses');
			return;
		}

		try {
			const options = {
				uploadedBy: user ? user.email : guestEmail,
				sendingEmail:sendingEmails > 0 ? sendingEmails : [],
				note: note.trim() || '',
				createdAt: Date.now(),
				expiresAt: expiration,
				downloadCount: 0,
				encrypted: user ? isEncrypted : false,
				password: user ? (isEncrypted ? password : '') : '',
				isLocked,
				unlockTime: user ? (isLocked ? unlockTime : null) : null,
				deleteAfterDownload: user ? deleteAfterDownload : false,
				deleteAfterFirstView: user ? deleteAfterFirstView : false,
				maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
				inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
				autoExtend: user ? autoExtend : false,
				autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
				autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
				requiredAccess: user ? requiredAccess : false,
			};
			uploadFolder(uploadingFolder,options,(progress)=>{
				setProgress(Math.round(progress));
			});
		} catch (error) {
			logger.error("Folder upload failed", error);
		}
	}, [
		uploadingFolder,
		sendingEmails,
		note,
		isEncrypted,
		password,
		isLocked,
		unlockTime,
		expiration,
		toast,
		navigate,
		deleteAfterDownload,
		deleteAfterFirstView,
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
	]);
	useEffect(()=>{
		fetchRecentFolders?.()
	},[])
	useEffect(()=>{
		if(uploads){
			window.open(`/folder-preview/${uploads?.folderId}`, "_blank", "noopener,noreferrer");
			// navigate(`/folder-preview/${uploads?.folderId}`,{state:location});
			clearUpload();
		}
	},[uploads])
	useEffect(() => {
		const size = user 
			? (Setting?.maximumUploadSizeRegistered ?? 1) * 1024 * 1024 * 1024 
			: (Setting?.maximumUploadSizeOffline ?? 1) * 1024 * 1024 * 1024;

		setMaxUploadingSize(size);
		logger.log("maxUploadingSize: ", size); // log the actual calculated size
	}, [Setting, user]);

	const FileTree = ({ nodes }) => {
		return (
			<ul className="ml-4 border-l border-gray-300">
				{nodes.map((node,index) => (
					<li key={index} className="py-1 pl-2 relative">
						{node.type === 'folder' ? (
							<>
								<div className="flex items-center gap-1 font-semibold text-blue-700">
									<Folder className="w-4 h-4" />
									{node.name}
								</div>
								{node.children && <FileTree nodes={node.children} />}
							</>
						) : (
							<div className="flex items-center gap-1 text-sm text-gray-700">
								<FileIcon className="w-4 h-4 text-gray-600" />
								{node.name} • {formatBytes(node.size)}
							</div>
						)}
					</li>
				))}
			</ul>
		);
	};
	

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={seoSettings?.FolderUploadPageSeo?.title || "Folder Upload – Openbeam"}
				description={
					seoSettings?.FolderUploadPageSeo?.description ||
					"Upload entire folders securely and easily with Openbeam. Enjoy fast, encrypted, and unlimited folder uploads with simple drag & drop. Perfect for teams and individuals who need reliable cloud storage and sharing."
				}
				keywords={
					seoSettings?.FolderUploadPageSeo?.keywords ||
					"folder upload, upload folders online, secure folder sharing, encrypted folder upload, cloud folder storage, drag and drop upload, bulk file upload, unlimited folder upload, private folder transfer, online folder sharing, Openbeam"
				}
				canonical={
					seoSettings?.FolderUploadPageSeo?.cannonical ||
					`${CLIENT_URL}/folder-upload`
				}
			/>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center mb-12">
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload Folder & Share
					</h1>
					<h2 className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share Folders with anyone, anywhere.
					</h2>
				</div>
				<div className='py-12 flex flex-col md:flex-row'>
					<div className="mx-auto max-w-3xl">
						<h1 className="text-3xl dark:text-white font-bold mb-4">Select Folders</h1>

						<div
							className="cursor-pointer border-2 border-dashed p-8 text-center block rounded-lg relative"
							onDrop={async (e) => {
								e.preventDefault();
								e.stopPropagation();
								const items = e.dataTransfer.items;
								if (items) {
									const files = await getFilesFromDataTransferItems(items);
									processFiles(files);
								}
							}}
							onDragOver={(e) => {
								e.preventDefault();
								e.stopPropagation();
								e.dataTransfer.dropEffect = 'copy';
							}}
						>
							<input
								type="file"
								webkitdirectory=""
								directory=""
								multiple
								onChange={(e) => processFiles(Array.from(e.target.files))}
								className="hidden cursor-pointer"
								id="folderUploadInput"
							/>
							<label htmlFor="folderUploadInput" className="cursor-pointer">
								<FolderOpen className="mx-auto h-12 w-12 text-gray-500 mb-2" />
								<p className="text-lg dark:text-white font-semibold">Click or Drag Folder to Upload</p>
								<p className="text-sm text-gray-500">Drag-and-drop folders supported. Folder structure preserved.</p>
							</label>
						</div>


						{folders.map((folder,index) => (
							<CardContent key={index}>
								<div className="mb-2 text-sm text-gray-600">
									{folder.uploadedFiles} of {folder.totalFiles} uploaded
								</div>
								<div className="w-full bg-gray-200 rounded-full h-2 mb-3">
									<div
										className="bg-blue-500 h-2 rounded-full"
										style={{ width: `${(folder.uploadedFiles / folder.totalFiles) * 100}%` }}
									/>
								</div>
								<FileTree nodes={folder.tree} />
							</CardContent>
						))}
						<div className="mt-6 space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
									Add a Message (Optional)
								</label>
								<NotesForm
									onChangeNotes={(value,files) => {
										setNote(value);
									}}
								/>
							</div>
							<div>
								<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
									Add Recipient Email (Optional)
								</label>
								<TagInputForm
									isEditing
									placeholder='Add the recipient email...'
									className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 "
									onChange={(value) => setSendingEmails(value)}
								/>
							</div>

							<div className="mt-6 space-y-4">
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
										{Setting && Setting.fileExpiresTime && Setting.fileExpiresTime.map((expire, index) => {
											let locked = false;
											if (expire?.requiredLogin) {
												locked = !user;
											}
											return (
												<option disabled={locked} key={index} value={expire.value}>{expire.label} {locked && '🔒(Locked for Guest)'}</option>
											);
										})}
									</select>
								</div>
								<AdvanceSettings
									unlockTime ={unlockTime}
									setUnlockTime ={	setUnlockTime}
									isLocked ={	isLocked}
									setIsLocked ={	setIsLocked}
									isEncrypted ={	isEncrypted}
									toggleEncryption ={	toggleEncryption}
									password ={	password}
									setPassword ={	setPassword}
									deleteAfterDownload ={	deleteAfterDownload}
									setDeleteAfterDownload ={	setDeleteAfterDownload}
									deleteAfterFirstView ={	deleteAfterFirstView}
									setDeleteAfterFirstView ={	setDeleteAfterFirstView}
									maxAccesses ={	maxAccesses}
									setMaxAccesses ={	setMaxAccesses}
									autoExtend ={	autoExtend}
									setAutoExtend ={	setAutoExtend}
									autoExtendThreshold ={	autoExtendThreshold}
									setAutoExtendThreshold ={	setAutoExtendThreshold}
									autoExtendBy ={	autoExtendBy}
									setAutoExtendBy ={	setAutoExtendBy}
									inactivityDays={inactivityDays}
									setInactivityDays={setInactivityDays}
									handleSubmit={handleStartUpload}
									requiredAccess={requiredAccess}
									setRequiredAccess={setRequiredAccess}
									uploadType={'folder'}
									uploadingFolder={uploadingFolder}
									uploading={isUploading}
									folderUploadProgress = {progress}
								/>
							</div>
						</div>
					</div>
					<RecentFolderCard
						folderTree={folderTree}
					/>
				</div>
			</div>
		</div>
	);
};

const RecentFolderCard = ({ folderTree }) => {
	const dispatch = useDispatch();
	const [selectedFolders, setSelectedFolders] = useState([]);
	const {user} = useAuth();
	const toggleFolderSelection = (folderId) => {
		setSelectedFolders((prev) =>
		prev.includes(folderId)
			? prev.filter((id) => id !== folderId)
			: [...prev, folderId]
		);
	};

	const handlePreviewFolder = (folderId) => {
		window.open(`/folder-preview/${folderId}`, "_blank", "noopener,noreferrer");
	};
	const HandleDeleteFolders = () => {
		if(user){
			if(selectedFolders.length > 1) {
				dispatch(removeFoldersBulk(selectedFolders));
			}else{
				dispatch(removeFolder(selectedFolders[0]));
			}
		}else{
			if(selectedFolders.length > 1) {
				dispatch(removeFolderBulkUniqueId(selectedFolders));
			}else{
				dispatch(removeFolderUniqueId(selectedFolders[0]));
			}
		}
		setSelectedFolders([]);
	};

	return (
		<Card className="shadow-md rounded-2xl mt-12 border min-w-full md:min-w-[400px] border-gray-200 dark:border-gray-700">
			<CardHeader className="pb-2 flex flex-row">
				<CardTitle>Recent Uploads 📁 ({folderTree?.length || 0})</CardTitle>
				<Button
					variant="danger"
					size="sm"
					className={`ml-2 rounded-lg ${selectedFolders.length === 0 ? 'opacity-0 cursor-not-allowed' : ''}`}
					onClick={HandleDeleteFolders}
				>
					<Trash color='red' className={`h-4 w-4 mr-1`} />
					<span>Delete Selected</span>
				</Button>
			</CardHeader>
			<CardContent>
				<div className="space-y-3">
					{folderTree.map((folder, index) => (
						<motion.div
							key={index}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.2, delay: index * 0.05 }}
							className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition ${
								selectedFolders.includes(folder.folderId)
								? "bg-primary-50 dark:bg-primary-900/20 border-primary-300"
								: "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
							}`}
							onClick={() => toggleFolderSelection(folder.folderId)}
						>
							{/* Thumbnail */}
							<div className="flex-shrink-0 h-12 w-12">
								{folder.thumbnail ? (
									<LazyLoadImage
										src={folder.thumbnail}
										alt={folder.name}
										className="h-12 w-12 rounded-lg object-cover shadow-sm"
										effect="blur"
									/>
								) : (
									<div className="h-12 w-12 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shadow-sm">
										<FolderOpen className="h-6 w-6 text-gray-400" />
									</div>
								)}
							</div>

							{/* Details */}
							<div className="flex-1 min-w-0">
								<p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
									{folder.name}
								</p>
								<p className="text-xs text-gray-500 dark:text-gray-400 truncate">
									{folder?.description || "No description"}
								</p>

								{/* Meta info */}
								<div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
									<span>{folder.totalFiles} files</span>
									<span>{formatBytes(folder.totalFolderSize)}</span>
									<span>{new Date(folder.createdAt).toLocaleDateString()}</span>
								</div>
							</div>

							{/* Preview Button */}
							<Button
								variant="outline"
								size="sm"
								className="rounded-lg"
								onClick={(e) => {
									e.stopPropagation();
									handlePreviewFolder(folder.folderId);
								}}
							>
								<Eye className="h-4 w-4 mr-1" />
								Preview
							</Button>
						</motion.div>
					))}
				</div>
			</CardContent>
		</Card>
	);
};
