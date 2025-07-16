import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderOpen,
  File as FileIcon,
  Upload,
  X,
  Folder,
  ChevronRight,
  ChevronDown,
  Download,
  Share2,
  Trash2,
  Eye,
  Archive,
  AlertCircle,
  CheckCircle,
  Pause,
  Play,
  RotateCcw
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';

export const FolderUploadPage = () => {
	const [folders, setFolders] = useState([]);
	const{uploadFolder,uploads} = useFolderUpload();
	const [isUploading, setIsUploading] = useState(false);
		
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
		console.log("acceptedFiles: ",acceptedFiles);
		/* const folderGroups = new Map();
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

		setFolders(prev => [...prev, ...newFolders]); */
		uploadFolder(acceptedFiles);
		// newFolders.forEach(folder => simulateUpload(folder));

	};

	const simulateUpload = async (folder) => {
		setIsUploading(true);
		setFolders(prev => prev.map(f => f.id === folder.id ? { ...f, status: 'uploading' } : f));

		const uploadFile = async (node) => {
			if (node.type === 'file') {
				for (let progress = 0; progress <= 100; progress += Math.random() * 20) {
					await new Promise(resolve => setTimeout(resolve, 100));
					setFolders(prev => prev.map(f => {
						if (f.id === folder.id) {
							const updateNodeProgress = (nodes) => nodes.map(n => {
								if (n.id === node.id) {
									return {
										...n,
										uploadProgress: Math.min(progress, 100),
										uploadStatus: progress >= 100 ? 'completed' : 'uploading'
									};
								}
								if (n.children) {
									return { ...n, children: updateNodeProgress(n.children) };
								}
								return n;
							});

							const updatedTree = updateNodeProgress(f.tree);
							const uploadedFiles = progress >= 100 ? f.uploadedFiles + 1 : f.uploadedFiles;
							const uploadedSize = progress >= 100 ? f.uploadedSize + (node.size || 0) : f.uploadedSize;

							return {
								...f,
								tree: updatedTree,
								uploadedFiles,
								uploadedSize,
								status: uploadedFiles === f.totalFiles ? 'completed' : 'uploading'
							};
						}
						return f;
					}));
				}
			} else if (node.children) {
				for (const child of node.children) {
					await uploadFile(child);
				}
			}
		};

		for (const rootNode of folder.tree) {
			await uploadFile(rootNode);
		}

		setIsUploading(false);
	};

	return (
		<div className="py-12 max-w-4xl mx-auto px-4">
		<h1 className="text-3xl font-bold mb-4">Folder Upload</h1>

		<div className="mb-6">
			<input
				type="file"
				webkitdirectory=""
				directory=""
				multiple
				onChange={handleFolderInput}
				className="hidden"
				id="folderUploadInput"
			/>
			<label htmlFor="folderUploadInput" className="cursor-pointer border-2 border-dashed p-8 text-center block rounded-lg">
				<FolderOpen className="mx-auto h-12 w-12 text-gray-500 mb-2" />
				<p className="text-lg font-semibold">Click to select folders</p>
				<p className="text-sm text-gray-500">Drag-and-drop not supported. Use this to preserve folder structure.</p>
			</label>
		</div>

		{folders.map(folder => (
			<Card key={folder.id} className="mb-6">
				<CardHeader>
					<div className="flex justify-between items-center">
						<div className="flex items-center gap-3">
							<Folder className="text-blue-500" />
							<CardTitle>{folder.name}</CardTitle>
						</div>
						<div className="text-sm text-gray-500">
							{folder.totalFiles} files • {formatBytes(folder.totalSize)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<div className="mb-2 text-sm text-gray-600">
						{folder.uploadedFiles} of {folder.totalFiles} uploaded
					</div>
					<div className="w-full bg-gray-200 rounded-full h-2 mb-3">
						<div
							className="bg-blue-500 h-2 rounded-full"
							style={{ width: `${(folder.uploadedFiles / folder.totalFiles) * 100}%` }}
						/>
					</div>
				</CardContent>
			</Card>
		))}
		</div>
	);
};
