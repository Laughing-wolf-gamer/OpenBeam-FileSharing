import { useCallback, useEffect, useState } from 'react';
import {
	FolderOpen,
	File as FileIcon,
	Upload,
	Folder,
	Clock,
	Shield,
	Lock
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { CardContent } from '../components/ui/Card';
import { formatBytes, generateRandomPassword } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { useNavigate } from 'react-router-dom';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingContext';
import { useToast } from '../contexts/ToastingContext';
import { ProgressBar } from '../components/ui/ProgressBar';

export const FolderUploadPage = () => {
	const navigate = useNavigate();
	const{uploadFolder,uploads,clearUpload} = useFolderUpload();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { createCheckToast } = useToast();
	const [progress,setProgress] = useState(0);

	const [folders, setFolders] = useState([]);
	const[uploadingFolder,setUploadFolder] = useState([]);
	const [isUploading, setIsUploading] = useState(false);
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('60m'); // days

	const getFilesFromDataTransferItems = async (items) => {
		const files = [];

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
		if (!user) {
			createCheckToast("You must be logged in to encrypt files");
			return; // early exit without toggling
		}
		setIsEncrypted((prev) => {
			if (!prev && !password) {
				setPassword(generateRandomPassword());
			}
			return !prev;
		});
	}, [user, password]);

	const handleStartUpload = ()=>{
		const options = {
			sendingEmail:sendingEmails > 0 ? sendingEmails : [],
			note: note.trim() || '',
			createdAt: Date.now(),
			expiresAt: expiration,
			downloadCount: 0,
			encrypted: isEncrypted,
			password: isEncrypted ? password : '',
			isLocked,
			unlockTime: isLocked ? unlockTime : null,
		};
		uploadFolder(uploadingFolder,options,(progress)=>{
			console.log("progress",Math.round(progress));
			setProgress(Math.round(progress));
		});
	}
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
	useEffect(()=>{
		if(uploads){
			console.log("uploads: ",uploads);
			navigate(`/share/${uploads?.folderId}`);
			clearUpload();
		}
	},[uploads])

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-4xl mx-auto px-4">
				<h1 className="text-3xl dark:text-white font-bold mb-4">Folder Upload</h1>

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
						className="hidden"
						id="folderUploadInput"
					/>
					<label htmlFor="folderUploadInput">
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
									Setting && Setting.fileExpiresTime && Setting.fileExpiresTime.map((expire, index) => {
										let locked = false;
										if(expire?.requiredLogin){
											if(!user){
												locked = true
											}else{
												locked = false
											}
										}
										return(
											<option disabled={locked} key={index} value={expire.value}>{expire.label} {locked && "🔒(Locked for Guest)"}</option>
										)
									})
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
				<div className="mt-6 relative gap-4 flex flex-col justify-center items-center w-full">
					<Button
						onClick={handleStartUpload}
						fullWidth
						size="lg"
						isLoading={isUploading}
						disabled={uploadingFolder.length === 0 || isUploading}
						leftIcon={<Upload className="h-5 w-5" />}
					>
						Upload & Generate Link {progress > 0 && `(${progress}%)`}
					</Button>
					{
						(progress > 0 && progress < 100) ? (
							<ProgressBar value={progress} />
						) : null
					}
				</div>
			</div>
		</div>
	);
};
