import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { useAuth } from '../contexts/AuthContext';
import { formatBytes } from '../utils/fileUtils';
import { useSocket } from '../contexts/SocketContext';
import { useToast } from '../contexts/ToastingContext';
import { UploadManager } from '../common/uploadManager';
import { generateRandomRoomId } from '../config';
const maxFileUploadSize = 10 * 1024 * 1024 * 1024;
const chunkSize = 64 * 1024;  
export const LiveRoomPage =() => {
	const { roomId } = useParams();
    const{socket} = useSocket();
	const location = useLocation();
    const navigate = useNavigate();
	const { user } = useAuth();
	
	const room = location.state?.room;
	const [users, setUsers] = useState([]);
	const [receivedFiles, setReceivedFiles] = useState([]); // Track received files
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const incomingChunksMap = useRef(new Map());
    const incomingFilesMeta = useRef(new Map());

	const [chatMessages, setChatMessages] = useState([]);
	const [newMessage, setNewMessage] = useState('');
	const [activeTab, setActiveTab] = useState('files');
	const [copied, setCopied] = useState(false);
	const{createCheckToast} = useToast();

    useEffect(() => {
        if (socket?.connected && room) {
            socket.on('room-users', setUsers);
			socket.on('all-chat',(data)=>{
				setChatMessages(data);
			})
			socket.on('chat-message',({roomId,message})=>{
				setChatMessages(prev=>[...prev,{roomId,message}]);
			})
            socket.on('file-meta', ({ fileId, ...meta }) => {
                if (!fileId || !meta?.name) return;
                incomingFilesMeta.current.set(fileId, meta);
                incomingChunksMap.current.set(fileId, []);
            });

            socket.on('file-chunk', ({ fileId, chunk }) => {
                let data = chunk;

                // Convert if chunk is base64 string (React Native likely sends base64)
                if (typeof chunk === 'string') {
                    // Decode base64 string to Uint8Array
                    const binaryString = atob(chunk);
                    const len = binaryString.length;
                    const bytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                    }
                    data = bytes;
                } else if (chunk && !(chunk instanceof Uint8Array)) {
                    // Convert Buffer-like object to Uint8Array
                    if (chunk.type === 'Buffer' && Array.isArray(chunk.data)) {
                    data = new Uint8Array(chunk.data);
                    }
                }

                const chunks = incomingChunksMap.current.get(fileId);
                if (chunks) {
                    chunks.push(data);
                }
            });


            socket.on('file-end', (data) => {
                const { fileId } = data;
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);

                if (!meta || !chunks || chunks.length === 0) return;

                const blob = new Blob(chunks, { type: meta.type || 'application/octet-stream' });
                const url = URL.createObjectURL(blob);

                setReceivedFiles(prev => [
                    ...prev,
                    {
                        fileId,
                        name: meta.name,
                        type: meta.type,
                        size: blob.size,
                        url,
                    }
                ]);

                incomingFilesMeta.current.delete(fileId);
                incomingChunksMap.current.delete(fileId);
            });
            socket.on('file-all', ({ filesArray }) => {
                const processed = filesArray.map(file => {
                    const { fileId, name, type, chunks } = file;

                    // Decode chunks if they are base64 strings and merge into Uint8Array[]
                    let blobUrl = '';
                    if (chunks && chunks.length > 0) {
                    // Check if chunks are base64 strings or Uint8Arrays
                    let binaryChunks = [];
                    if (typeof chunks[0] === 'string') {
                        // Decode each base64 chunk to Uint8Array
                        binaryChunks = chunks.map(base64Chunk => {
                        const binaryString = atob(base64Chunk);
                        const len = binaryString.length;
                        const bytes = new Uint8Array(len);
                        for (let i = 0; i < len; i++) {
                            bytes[i] = binaryString.charCodeAt(i);
                        }
                        return bytes;
                        });
                    } else {
                        binaryChunks = chunks;
                    }

                    const blob = new Blob(binaryChunks, { type: type || 'application/octet-stream' });
                        blobUrl = URL.createObjectURL(blob);
                    }

                    return {
                        fileId,
                        name,
                        type,
                        size: file.size || 0,
                        url: blobUrl,
                        senderName: file.senderName || 'Unknown',
                    };
                });

                setReceivedFiles(processed);
            });

            socket.on('leave-room', ({ roomId }) => {
                if(roomId !== room.roomId){
                    return;
                }
                setUsers([]);
                setReceivedFiles([]);
                navigate('/live-share');
            });

            return () => {
                socket.off('room-users');
                socket.off('file-meta');
                socket.off('file-chunk');
                socket.off('file-end');
                socket.off('file-all');
                socket.off('all-chat');
                socket.off('chat-message');
                socket.off('leave-room');
            };
        }
    }, [socket,room]);
    useEffect(()=>{
        joinTheRoom();
    },[socket,roomId])
    const joinTheRoom = ()=>{
        if(socket?.connected && room){
            socket.emit('join-room',room);
        }
    }
	/* const onDrop = useCallback((acceptedFiles) => {
        acceptedFiles.forEach((file) => {
            const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;

            // Track upload progress
            setUploadingFiles(prev => [
                ...prev,
                { name: file.name, size: file.size, progress: 0 }
            ]);

            socket.emit('file-meta', {
                roomId:room.roomId,
                fileId,
                uploadedBy: user?._id,
			    uploadedAt: new Date().toISOString(),
                name: file.name,
                size: file.size,
                type: file.type,
                thumbnail: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
            });

            const reader = new FileReader();
            let offset = 0;

            const readNextChunk = () => {
                const slice = file.slice(offset, offset + chunkSize);
                reader.readAsArrayBuffer(slice);
            };

            reader.onload = () => {
                const chunk = reader.result;

                // ✅ Attach fileId to every chunk
                socket.emit('file-chunk', { roomId:room.roomId, fileId, chunk });

                offset += chunkSize;

                // Update progress
                const percent = Math.min((offset / file.size) * 100, 100);
                setUploadingFiles(prev =>
                    prev.map(f => f.name === file.name ? { ...f, progress: percent } : f)
                );

                if (offset < file.size) {
                    readNextChunk();
                } else {
                    // ✅ Attach fileId to file-end
                    socket.emit('file-end', { roomId:room.roomId, fileId });

                    setUploadingFiles(prev => prev.filter(f => f.name !== file.name));
                }
            };

            readNextChunk();
        });

	}, [socket,user]); */

	const onDrop = useCallback((acceptedFiles) => {
		acceptedFiles.forEach(async (file) => {
			const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;

			setUploadingFiles(prev => [
				...prev,
				{ name: file.name, size: file.size, progress: 0 }
			]);

			socket.emit('file-meta', {
				roomId: room.roomId,
				fileId,
				uploadedBy: user?._id,
				uploadedAt: new Date().toISOString(),
				name: file.name,
				size: file.size,
				type: file.type,
				thumbnail: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
			});

			let offset = 0;

			while (offset < file.size) {
				const slice = file.slice(offset, offset + chunkSize);
				const chunk = await slice.arrayBuffer();

				socket.emit('file-chunk', { roomId: room.roomId, fileId, chunk });

				offset += chunkSize;

				const percent = Math.min((offset / file.size) * 100, 100);
				setUploadingFiles(prev =>
					prev.map(f => f.name === file.name ? { ...f, progress: percent } : f)
				);

				// Throttle a bit to prevent UI freeze
				await new Promise(res => setTimeout(res, 10)); // tweak delay as needed
			}

			socket.emit('file-end', { roomId: room.roomId, fileId });

			setUploadingFiles(prev => prev.filter(f => f.name !== file.name));

			// Revoke Object URL if needed
			if (file.type.startsWith('image/')) {
				const objectUrl = URL.createObjectURL(file);
				URL.revokeObjectURL(objectUrl);
			}
		});
	}, [socket, user, room]);
	const { getRootProps, getInputProps, isDragActive,fileRejections } = useDropzone({
		onDrop,
		maxSize: maxFileUploadSize, // 10GB
	});
	useEffect(() => {
		if (fileRejections.length > 0) {
			fileRejections.forEach(({ file, errors }) => {
				errors.forEach(e => {
					createCheckToast('error', `Upload Error: ${file.name}`);
				});
			});
		}
	}, [fileRejections]);

	const getFileIcon = (type) => {
        if(!type) return FileIcon;
		if (type.startsWith('image/')) return Image;
		if (type.startsWith('video/')) return Video;
		if (type.startsWith('audio/')) return Music;
		if (type === 'application/pdf') return FileText;
		return FileIcon;
	};
	

	const handleDownload = (file) => {
        console.log("Download file:", file);
		const link = document.createElement('a');
		link.href = file?.url || '#';
		link.download = file?.name;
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

	const copyRoomCode = async() => {
		await navigator.clipboard.writeText(room.roomId);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const leaveRoom = () => {
        if(!socket) return;
        if(!socket.connected) return;
        socket.emit('leave-room', { roomId });
    }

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
    console.log("LiveRoomPage rendered with room:", receivedFiles);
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
                                <span>Room Code: {room.roomId}</span>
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
                            <div className={`h-2 w-2 rounded-full ${socket ? 'bg-success-500' : 'bg-error-500'}`} />
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                {socket ? 'Connected' : 'Reconnecting...'}
                            </span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                            <Users className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                {users.length} users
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
												Max {formatBytes(maxFileUploadSize)} per file for live sharing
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
													{uploadingFiles.map((file,index) => (
														<motion.div
															key={index}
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
																		// onClick={() => removeFile(file.id)}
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
																	{`${Math.round(file.progress)}% uploaded`}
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
                                                <div className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
													{receivedFiles.map((file, index) => (
														<motion.div
															key={index}
															initial={{ opacity: 0, scale: 0.9 }}
															animate={{ opacity: 1, scale: 1 }}
															transition={{ delay: index * 0.1 }}
															className="bg-white dark:bg-gray-800 rounded-lg p-3 md:p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
														>
															<div className="h-32 md:h-40 lg:h-48 mb-3 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center overflow-hidden">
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
																	{formatBytes(file.size)} • {/* {users.find(u => u.id === file.uploadedBy)?.name || 'Unknown'} */}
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
                        Room Users ({users.length})
                        </h3>
                        <div className="space-y-3">
                        {/* {users.map((roomUser) => (
                            <div key={roomUser.id} className="flex items-center space-x-3">
                            <div className="relative">
                                <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary-500 to-secondary-500 flex items-center justify-center text-white text-sm font-medium">
                                {roomUser?.name?.charAt(0).toUpperCase()}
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
                        ))} */}
                        </div>
                    </div>
				</div>
			</div>
		</div>
	);
};