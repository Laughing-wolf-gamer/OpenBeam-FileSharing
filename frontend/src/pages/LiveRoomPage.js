import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { 
	Users, 
	Upload, 
	Download, 
	X, 
	File as FileIcon, 
	Image, 
	Video, 
	Music, 
	FileText,
	Copy,
	Check,
	Settings,
	LogOut,
	Pause,
	Play,
	Trash2,
	Eye,
	Share2,
	MessageCircle,
	Send
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes } from '../utils/fileUtils';


export const LiveRoomPage =() => {
	const { roomId } = useParams();
	const location = useLocation();
	const navigate = useNavigate();
	const { user } = useAuth();
	
	const room = location.state?.room;
	const [roomUsers, setRoomUsers] = useState([]);
	const [uploadingFiles, setUploadingFiles] = useState([]);
	const [receivedFiles, setReceivedFiles] = useState([]);
	const [chatMessages, setChatMessages] = useState([]);
	const [newMessage, setNewMessage] = useState('');
	const [activeTab, setActiveTab] = useState('files');
	const [copied, setCopied] = useState(false);
	const [isConnected, setIsConnected] = useState(true);

	// Mock data initialization
	useEffect(() => {
		if (!room || !user) {
			navigate('/live-share');
			return;
		}

		// Mock room users
		setRoomUsers([
			{
				id: user.id,
				name: user.displayName || user.email,
				isOnline: true,
				joinedAt: new Date().toISOString()
			},
			{
				id: 'user2',
				name: 'Alice Johnson',
				isOnline: true,
				joinedAt: new Date(Date.now() - 300000).toISOString()
			},
			{
				id: 'user3',
				name: 'Bob Smith',
				isOnline: true,
				joinedAt: new Date(Date.now() - 600000).toISOString()
			}
		]);

		// Mock received files
		setReceivedFiles([
			{
				id: 'file1',
				name: 'project-proposal.pdf',
				size: 2500000,
				type: 'application/pdf',
				uploadedBy: 'user2',
				uploadedAt: new Date(Date.now() - 180000).toISOString(),
				progress: 100,
				status: 'completed'
			},
			{
				id: 'file2',
				name: 'design-mockup.png',
				size: 1200000,
				type: 'image/png',
				uploadedBy: 'user3',
				uploadedAt: new Date(Date.now() - 120000).toISOString(),
				progress: 100,
				status: 'completed',
				thumbnail: 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
			}
		]);

		// Mock chat messages
		setChatMessages([
			{
				id: 'msg1',
				userId: 'system',
				userName: 'System',
				message: `${user.displayName || user.email} joined the room`,
				timestamp: new Date().toISOString(),
				type: 'system'
			},
			{
				id: 'msg2',
				userId: 'user2',
				userName: 'Alice Johnson',
				message: 'Welcome to the room! I\'ve shared the project proposal.',
				timestamp: new Date(Date.now() - 180000).toISOString(),
				type: 'message'
			},
			{
				id: 'msg3',
				userId: 'user3',
				userName: 'Bob Smith',
				message: 'Thanks! Just uploaded the design mockup for review.',
				timestamp: new Date(Date.now() - 120000).toISOString(),
				type: 'message'
			}
		]);

		// Simulate connection status
		const connectionInterval = setInterval(() => {
			setIsConnected(Math.random() > 0.1); // 90% uptime simulation
		}, 5000);

		return () => clearInterval(connectionInterval);
	}, [room, user, navigate]);

	const onDrop = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(file => ({
			id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
			name: file.name,
			size: file.size,
			type: file.type,
			uploadedBy: user?._id,
			uploadedAt: new Date().toISOString(),
			progress: 0,
			status: 'uploading',
			thumbnail: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
		}));

		setUploadingFiles(prev => [...prev, ...newFiles]);

		// Simulate file upload progress
		newFiles.forEach(file => {
			const interval = setInterval(() => {
				setUploadingFiles(prev => prev.map(f => {
					if (f.id === file.id) {
						const newProgress = Math.min(f.progress + Math.random() * 20, 100);
						const newStatus = newProgress === 100 ? 'completed' : 'uploading';
						
						if (newProgress === 100) {
							clearInterval(interval);
							// Move to received files after completion
							setTimeout(() => {
								setReceivedFiles(prev => [...prev, { ...f, progress: 100, status: 'completed' }]);
								setUploadingFiles(prev => prev.filter(uf => uf.id !== file.id));
							}, 1000);
						}
						
						return { ...f, progress: newProgress, status: newStatus };
					}
					return f;
				}));
			}, 500);
		});
	}, [user]);

	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop,
		maxSize: 100 * 1024 * 1024, // 100MB for live sharing
	});

	const getFileIcon = (type) => {
		if (type.startsWith('image/')) return Image;
		if (type.startsWith('video/')) return Video;
		if (type.startsWith('audio/')) return Music;
		if (type === 'application/pdf') return FileText;
		return FileIcon;
	};
	

	const handleDownload = (file) => {
		// Mock download
		const link = document.createElement('a');
		link.href = file.thumbnail || '#';
		link.download = file.name;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	};

	const handleSendMessage = () => {
		if (!newMessage.trim()) return;

		const message = {
			id: `msg_${Date.now()}`,
			userId: user?.id,
			userName: user?.name || user?.email,
			message: newMessage,
			timestamp: new Date().toISOString(),
			type: 'message'
		};

		setChatMessages(prev => [...prev, message]);
		setNewMessage('');
	};

	const copyRoomCode = () => {
		navigator.clipboard.writeText(room.code);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const leaveRoom = () => {
		navigate('/live-share');
	};

	const pauseFile = (fileId) => {
		setUploadingFiles(prev => prev.map(f => 
		f.id === fileId ? { ...f, status: 'paused' } : f
		));
	};

	const resumeFile = (fileId) => {
		setUploadingFiles(prev => prev.map(f => 
		f.id === fileId ? { ...f, status: 'uploading' } : f
		));
	};

	const removeFile = (fileId) => {
		setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
	};

	if (!room || !user) {
		return (
		<div className="flex items-center justify-center min-h-screen">
			<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
		</div>
		);
	}

	return (
		<div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
			{/* Header */}
			<div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
				<div className="flex items-center justify-between">
				<div className="flex items-center space-x-4">
					<div>
						<h1 className="text-xl font-bold text-gray-900 dark:text-white">{room.name}</h1>
						<div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
							<span>Room Code: {room.code}</span>
							<Button
							variant="ghost"
							size="sm"
							onClick={copyRoomCode}
							>
							{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
							</Button>
						</div>
					</div>
				</div>
				
				<div className="flex items-center space-x-4">
					<div className="flex items-center space-x-2">
						<div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-success-500' : 'bg-error-500'}`} />
						<span className="text-sm text-gray-600 dark:text-gray-400">
							{isConnected ? 'Connected' : 'Reconnecting...'}
						</span>
					</div>
					
					<div className="flex items-center space-x-2">
						<Users className="h-4 w-4 text-gray-600 dark:text-gray-400" />
						<span className="text-sm text-gray-600 dark:text-gray-400">
							{roomUsers.length} users
						</span>
					</div>
					
					<Button
						variant="outline"
						size="sm"
						onClick={leaveRoom}
						leftIcon={<LogOut className="h-4 w-4" />}
					>
					Leave Room
					</Button>
				</div>
				</div>
			</div>

			<div className="flex-1 flex overflow-hidden">
				{/* Main Content */}
				<div className="flex-1 flex flex-col">
				{/* Tab Navigation */}
				<div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6">
					<div className="flex space-x-8">
					<button
						onClick={() => setActiveTab('files')}
						className={`py-4 px-1 border-b-2 font-medium text-sm ${
						activeTab === 'files'
							? 'border-primary-500 text-primary-600 dark:text-primary-400'
							: 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
						}`}
					>
						Files ({uploadingFiles.length + receivedFiles.length})
					</button>
					<button
						onClick={() => setActiveTab('chat')}
						className={`py-4 px-1 border-b-2 font-medium text-sm ${
						activeTab === 'chat'
							? 'border-primary-500 text-primary-600 dark:text-primary-400'
							: 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
						}`}
					>
						Chat ({chatMessages.filter(m => m.type === 'message').length})
					</button>
					</div>
				</div>

				{/* Content Area */}
				<div className="flex-1 overflow-hidden">
					{activeTab === 'files' ? (
					<div className="h-full flex flex-col">
						{/* Upload Area */}
						<div className="p-6 border-b border-gray-200 dark:border-gray-700">
						<div 
							{...getRootProps()} 
							className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
							isDragActive 
								? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
								: 'border-gray-300 dark:border-gray-700 hover:border-primary-500'
							}`}
						>
							<input {...getInputProps()} />
							<Upload className="h-8 w-8 text-primary-500 mx-auto mb-2" />
							{isDragActive ? (
							<p className="text-gray-900 dark:text-white">Drop files here...</p>
							) : (
							<div>
								<p className="text-gray-900 dark:text-white font-medium">
								Drop files here or click to upload
								</p>
								<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
								Max 100MB per file for live sharing
								</p>
							</div>
							)}
						</div>
						</div>

						{/* Files List */}
						<div className="flex-1 overflow-y-auto p-6">
						<div className="space-y-6">
							{/* Uploading Files */}
							{uploadingFiles.length > 0 && (
							<div>
								<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
								Uploading ({uploadingFiles.length})
								</h3>
								<div className="space-y-3">
								{uploadingFiles.map((file) => (
									<motion.div
									key={file.id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700"
									>
									<div className="flex items-center justify-between">
										<div className="flex items-center space-x-3">
										<div className="flex-shrink-0">
											{React.createElement(getFileIcon(file.type), {
											className: "h-8 w-8 text-gray-400"
											})}
										</div>
										<div className="flex-1 min-w-0">
											<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
											{file.name}
											</p>
											<p className="text-xs text-gray-500 dark:text-gray-400">
											{formatBytes(file.size)}
											</p>
										</div>
										</div>
										<div className="flex items-center space-x-2">
										{file.status === 'uploading' ? (
											<Button
											variant="ghost"
											size="sm"
											onClick={() => pauseFile(file.id)}
											>
											<Pause className="h-4 w-4" />
											</Button>
										) : file.status === 'paused' ? (
											<Button
											variant="ghost"
											size="sm"
											onClick={() => resumeFile(file.id)}
											>
											<Play className="h-4 w-4" />
											</Button>
										) : null}
										<Button
											variant="ghost"
											size="sm"
											onClick={() => removeFile(file.id)}
										>
											<X className="h-4 w-4" />
										</Button>
										</div>
									</div>
									<div className="mt-3">
										<div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
										<div
											className="bg-primary-600 h-2 rounded-full transition-all duration-300"
											style={{ width: `${file.progress}%` }}
										/>
										</div>
										<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
										{file.status === 'completed' ? 'Upload complete' : 
										file.status === 'paused' ? 'Upload paused' : 
										`${Math.round(file.progress)}% uploaded`}
										</p>
									</div>
									</motion.div>
								))}
								</div>
							</div>
							)}

							{/* Received Files */}
							{receivedFiles.length > 0 && (
							<div>
								<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
								Shared Files ({receivedFiles.length})
								</h3>
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
								{receivedFiles.map((file, index) => (
									<motion.div
									key={file.id}
									initial={{ opacity: 0, scale: 0.9 }}
									animate={{ opacity: 1, scale: 1 }}
									transition={{ delay: index * 0.1 }}
									className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
									>
									<div className="aspect-square mb-3 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center overflow-hidden">
										{file.thumbnail ? (
										<img
											src={file.thumbnail}
											alt={file.name}
											className="w-full h-full object-cover"
										/>
										) : (
										React.createElement(getFileIcon(file.type), {
											className: "h-12 w-12 text-gray-400"
										})
										)}
									</div>
									<div className="space-y-2">
										<h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
										{file.name}
										</h4>
										<p className="text-xs text-gray-500 dark:text-gray-400">
										{formatBytes(file.size)} • {roomUsers.find(u => u.id === file.uploadedBy)?.name || 'Unknown'}
										</p>
										<div className="flex space-x-1">
										<Button
											variant="outline"
											size="sm"
											fullWidth
											onClick={() => handleDownload(file)}
											leftIcon={<Download className="h-4 w-4" />}
										>
											Download
										</Button>
										{file.type.startsWith('image/') && (
											<Button
											variant="ghost"
											size="sm"
											>
											<Eye className="h-4 w-4" />
											</Button>
										)}
										</div>
									</div>
									</motion.div>
								))}
								</div>
							</div>
							)}

							{uploadingFiles.length === 0 && receivedFiles.length === 0 && (
							<div className="text-center py-12">
								<FileIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
								<p className="text-gray-500 dark:text-gray-400">
								No files shared yet. Upload files to get started!
								</p>
							</div>
							)}
						</div>
						</div>
					</div>
					) : (
					/* Chat Tab */
					<div className="h-full flex flex-col">
						<div className="flex-1 overflow-y-auto p-6">
						<div className="space-y-4">
							{chatMessages.map((message) => (
							<motion.div
								key={message.id}
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								className={`flex ${message.userId === user.id ? 'justify-end' : 'justify-start'}`}
							>
								<div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
								message.type === 'system' 
									? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-center text-sm'
									: message.userId === user.id
									? 'bg-primary-600 text-white'
									: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
								}`}>
								{message.type !== 'system' && message.userId !== user.id && (
									<p className="text-xs font-medium mb-1 opacity-75">{message.userName}</p>
								)}
								<p className="text-sm">{message.message}</p>
								<p className="text-xs opacity-75 mt-1">
									{new Date(message.timestamp).toLocaleTimeString()}
								</p>
								</div>
							</motion.div>
							))}
						</div>
						</div>
						
						<div className="border-t border-gray-200 dark:border-gray-700 p-4">
						<div className="flex space-x-2">
							<Input
							value={newMessage}
							onChange={(e) => setNewMessage(e.target.value)}
							placeholder="Type a message..."
							onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
							fullWidth
							/>
							<Button
							onClick={handleSendMessage}
							disabled={!newMessage.trim()}
							leftIcon={<Send className="h-4 w-4" />}
							>
							Send
							</Button>
						</div>
						</div>
					</div>
					)}
				</div>
				</div>

				{/* Sidebar - Users */}
				<div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
				<div className="p-6">
					<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
					Room Users ({roomUsers.length})
					</h3>
					<div className="space-y-3">
					{roomUsers.map((roomUser) => (
						<div key={roomUser.id} className="flex items-center space-x-3">
						<div className="relative">
							<div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary-500 to-secondary-500 flex items-center justify-center text-white text-sm font-medium">
							{roomUser.name.charAt(0).toUpperCase()}
							</div>
							<div className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white dark:border-gray-800 ${
							roomUser.isOnline ? 'bg-success-500' : 'bg-gray-400'
							}`} />
						</div>
						<div className="flex-1 min-w-0">
							<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
							{roomUser.name}
							{roomUser.id === user.id && ' (You)'}
							</p>
							<p className="text-xs text-gray-500 dark:text-gray-400">
							Joined {new Date(roomUser.joinedAt).toLocaleTimeString()}
							</p>
						</div>
						</div>
					))}
					</div>
				</div>
				</div>
			</div>
		</div>
	);
};