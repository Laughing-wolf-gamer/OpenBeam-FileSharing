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
import { formatBytes, generatePdfThumbnail, generateVideoThumbnail } from '../utils/fileUtils';
import { useSocket } from '../contexts/SocketContext';
import { useToast } from '../contexts/ToastingContext';
import { generateRandomRoomId, maxFileUploadSize } from '../config';
import logger from '../utils/logger.utils';

const chunkSize = 64 * 1024;
export const LiveRoomPage = () => {
    const { roomId } = useParams();
    const { socket } = useSocket();
    const location = useLocation();
    const navigate = useNavigate();
    const {isLoading, user } = useAuth();
    const { toast } = useToast();

    const room = location.state?.room;
    const [users, setUsers] = useState([]);
    const [receivedFiles, setReceivedFiles] = useState([]);
    const receivedFilesRef = useRef([]);
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const incomingChunksMap = useRef(new Map());
    const incomingFilesMeta = useRef(new Map());
    const pausedFileIds = useRef(new Set());
    const canceledFileIds = useRef(new Set());
    const fileUploadRefs = useRef(new Map()); // key = fileId, value = { resume: () => void }

    const [chatMessages, setChatMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState('files');
    const [sharingLockedMsg, setSharingLockedMsg] = useState('');

    useEffect(() => {
        if (!socket?.connected || !room) return;

        socket.emit('join-room', room);

        socket.on('room-users', setUsers);
        socket.on('chat-message', ({ message }) => setChatMessages(prev => [...prev, message]));

        socket.on('file-meta', ({ fileId,platform = 'web', ...meta }) => {
            incomingFilesMeta.current.set(fileId, {...meta,platform});
            incomingChunksMap.current.set(fileId, []);
        });

        socket.on('file-blocked', ({ fileId, reason }) => {
            setSharingLockedMsg(reason);
            toast('error', reason);
        });

    socket.on('file-chunk', ({ fileId, chunk, isBase64 }, ack) => {
            const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if (!meta || !chunks) {
                if (ack) ack({ error: 'Missing metadata or chunk map' });
                return;
            }

            try {
                let binaryChunk;

                // If chunk is a base64 string (Expo) OR platform flagged expo
                if (isBase64 || (meta.platform === 'expo' && typeof chunk === 'string') || (typeof chunk === 'string' && /^[A-Za-z0-9+/=]+={0,2}$/.test(chunk))) {
                    // Browser-safe base64 decode (avoid Buffer)
                    const bstr = atob(chunk);
                    const len = bstr.length;
                    const u8 = new Uint8Array(len);
                    for (let i = 0; i < len; i++) u8[i] = bstr.charCodeAt(i);
                    binaryChunk = u8;
                } else if (chunk && chunk.data && Array.isArray(chunk.data)) {
                    // Socket.io may have serialized a Buffer into { type:'Buffer', data:[..] }
                    binaryChunk = new Uint8Array(chunk.data);
                } else if (chunk instanceof ArrayBuffer) {
                    binaryChunk = new Uint8Array(chunk);
                } else if (Array.isArray(chunk)) {
                    binaryChunk = new Uint8Array(chunk);
                } else if (chunk instanceof Uint8Array) {
                    binaryChunk = chunk;
                } else {
                    throw new Error('Unsupported chunk format');
                }

                chunks.push(binaryChunk);

                // Acknowledge with protocol the sender expects
                if (ack) ack({ status: 'next' });
            } catch (err) {
                logger.error('Chunk processing error:', err);
                if (ack) ack({ error: 'Processing error' });
            }
        });

    socket.on('file-end', ({ fileId }) => {
            /* const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if (!meta || !chunks) return;

            const blob = new Blob(chunks);
            const url = URL.createObjectURL(blob);

            const newFile = {
                fileId,
                name: meta.name,
                type: meta.type,
                size: blob.size,
                url,
                thumbnail: meta.thumbnail,
            };

            if (!receivedFilesRef.current.some(f => f.fileId === fileId)) {
                receivedFilesRef.current.push(newFile);
                setReceivedFiles([...receivedFilesRef.current]);
            }

            incomingFilesMeta.current.delete(fileId);
            incomingChunksMap.current.delete(fileId); */
            
            const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if (!meta || !chunks) return;

            const blob = new Blob(chunks, { type: meta.type });
            const assembledSize = chunks.reduce((acc, c) => acc + c.byteLength, 0);
            if (meta.size && assembledSize !== meta.size) {
                logger.warn(`[LiveRoom] Size mismatch for ${meta.name}: expected ${meta.size}, got ${assembledSize}`);
            }
            const url = URL.createObjectURL(blob);

            const newFile = {
                fileId,
                name: meta.name,
                type: meta.type,
                size: blob.size, // use blob.size (assembled)
                url,
                thumbnail: meta.thumbnail,
                platform: meta.platform || 'Not Sent', // helpful for debugging or UI
            };

            if (!receivedFilesRef.current.some(f => f.fileId === fileId)) {
                receivedFilesRef.current.push(newFile);
                setReceivedFiles([...receivedFilesRef.current]);
            }

            incomingFilesMeta.current.delete(fileId);
            incomingChunksMap.current.delete(fileId);
        });

        socket.on('leave-room', ({ roomId: leftRoomId }) => {
            if (leftRoomId === room?.roomId) {
                setUsers([]);
                setReceivedFiles([]);
                navigate('/live-share');
            }
        });

        return () => {
            socket.off('room-users');
            socket.off('chat-message');
            socket.off('file-meta');
            socket.off('file-blocked');
            socket.off('file-chunk');
            socket.off('file-end');
            socket.off('leave-room');
        };
    }, [socket, room]);

    useEffect(()=>{
        if(!user && !isLoading){
            navigate('/login');
        }
    },[user]);

    /* const uploadFile = (file) => {
        return new Promise((resolve, reject) => {
            if (!socket?.connected || !room?.roomId) return reject('No socket connection');

            const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;
            let offset = 0;
            const thumbnail = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

            setUploadingFiles(prev => [...prev, {
                id: fileId, name: file.name, size: file.size, progress: 0, status: 'uploading'
            }]);

            socket.emit('file-meta', {
                roomId: room.roomId,
                fileId,
                uploadedBy: user?._id,
                uploadedAt: new Date().toISOString(),
                name: file.name,
                size: file.size,
                type: file.type,
                thumbnail,
                platform: 'web' // or 'expo'
            });

            const reader = new FileReader();
            reader.onload = () => {
            if (pausedFileIds.current.has(fileId)) return;
                const chunk = reader.result;
                socket.emit('file-chunk', { roomId: room.roomId, fileId, chunk }, () => {
                    offset += chunkSize;
                    const percent = Math.min((offset / file.size) * 100, 100);

                    setUploadingFiles(prev => prev.map(f => f.id === fileId ? { ...f, progress: percent } : f));

                    if (offset < file.size) {
                        setTimeout(() => readNextChunk(), 5);
                    } else {
                        socket.emit('file-end', { roomId: room.roomId,platform:'web', fileId });
                        setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
                        if (thumbnail) URL.revokeObjectURL(thumbnail);
                        resolve();
                    }
                });
            };
            reader.onerror = reject;

            const readNextChunk = () => {
            if (pausedFileIds.current.has(fileId)) return;
                const slice = file.slice(offset, offset + chunkSize);
                reader.readAsArrayBuffer(slice);
            };

            readNextChunk();
        });
    }; */
    
    /* const uploadFile = (file) => {
        return new Promise((resolve, reject) => {
            if (!socket?.connected || !room?.roomId) return reject('No socket connection');

            const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;
            let offset = 0;
            const thumbnail = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

            setUploadingFiles(prev => [...prev, {
                id: fileId, name: file.name, size: file.size, progress: 0, status: 'uploading'
            }]);

            const sendNextChunk = () => {
                if (pausedFileIds.current.has(fileId)) return;

                const slice = file.slice(offset, offset + chunkSize);
                const reader = new FileReader();

                reader.onload = () => {
                    const chunk = reader.result;

                    // Emit chunk and wait for server ack before continuing
                    const isBase64 = false; // currently sending ArrayBuffer
                    socket.emit('file-chunk', { roomId: room.roomId, fileId, chunk, isBase64 }, (res) => {
                        const{status} = res;
                        // toast('info', `Sending chunk ${offset + 1}/${file.size} Status: ${status} `);
                        if (res?.error) {
                            toast('error', 'Failed to send chunk');
                            return reject(res.error);
                        }
                        if(status !== 'next'){
                            toast('error', 'Failed to send chunk');
                            return reject('Invalid status from server');
                        }

                        offset += chunkSize;
                        const percent = Math.min((offset / file.size) * 100, 100);
                        setUploadingFiles(prev =>
                            prev.map(f => f.id === fileId ? { ...f, progress: percent } : f)
                        );

                        if (offset < file.size) {
                            setTimeout(sendNextChunk, 5); // throttle if needed
                        } else {
                            socket.emit('file-end', { roomId: room.roomId, platform: 'web', fileId });
                            setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
                            if (thumbnail) URL.revokeObjectURL(thumbnail);
                            resolve();
                        }
                    });
                };

                reader.onerror = reject;
                reader.readAsArrayBuffer(slice);
            };

            // Emit meta before first chunk
            socket.emit('file-meta', {
                roomId: room.roomId,
                fileId,
                uploadedBy: user?._id,
                uploadedAt: new Date().toISOString(),
                name: file.name,
                size: file.size,
                type: file.type,
                thumbnail,
                platform: 'web',
            });

            sendNextChunk();
        });
    }; */
    
    const generateThumbnail = async (file) => {
        if (!file || typeof file !== 'object' || !file.type) {
            toast('warning', 'Invalid file object:');
            logger.warn('[Thumbnail] Invalid file object:', file);
            return undefined;
        }

        try {
            if (file.type.startsWith('image/')) {
                return URL.createObjectURL(file); // handles JPEG, PNG, etc.
            }

            if (file.type === 'application/pdf') {
                return await generatePdfThumbnail(file);
            }

            if (file.type.startsWith('video/')) {
                return await generateVideoThumbnail(file);
            }
        } catch (err) {
            toast('error', 'Failed to generate thumbnail');
            logger.warn('[Thumbnail] Error generating thumbnail:', err);
        }

        return undefined; // fallback for unknown types
    };

    const uploadFile = async (file) => {
        if (!socket?.connected || !room?.roomId) throw new Error('No socket connection');

        const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;
        let offset = 0;
        // generate thumbnail once (non-blocking: ignore errors)
        let thumbnail = '';
        try { thumbnail = await generateThumbnail(file); } catch (e) { /* ignore */ }
        return new Promise((resolve, reject) => {
            const sendNextChunk = () => {
                if (pausedFileIds.current.has(fileId)) return;
                if (canceledFileIds.current.has(fileId)) {
                    cleanup();
                    return reject('Upload canceled');
                }

                const slice = file.slice(offset, offset + chunkSize);
                const reader = new FileReader();

                reader.onload = () => {
                    const chunk = reader.result;

                    socket.emit('file-chunk', { roomId: room.roomId, fileId, chunk }, (res) => {
                        const { status, error } = res || {};

                        if (error || status !== 'next') {
                            cleanup();
                            return reject(error || 'Unexpected status');
                        }

                        offset += chunkSize;
                        const percent = Math.min((offset / file.size) * 100, 100);

                        setUploadingFiles(prev =>
                            prev.map(f => f.id === fileId ? { ...f, progress: percent } : f)
                        );

                        if (offset < file.size) {
                            setTimeout(sendNextChunk, 5);
                        } else {
                            socket.emit('file-end', { roomId: room.roomId, platform: 'web', fileId });
                            setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
                            // locally add to received list so sender also sees shared file
                            const localUrl = URL.createObjectURL(file);
                            const newFile = {
                                fileId,
                                name: file.name,
                                type: file.type,
                                size: file.size,
                                url: localUrl,
                                thumbnail,
                                platform: 'web',
                                self: true,
                            };
                            if (!receivedFilesRef.current.some(f => f.fileId === fileId)) {
                                receivedFilesRef.current.push(newFile);
                                setReceivedFiles([...receivedFilesRef.current]);
                            }
                            cleanup();
                            resolve();
                        }
                    });
                };

                reader.onerror = reject;
                reader.readAsArrayBuffer(slice);
            };

            const cleanup = () => {
                pausedFileIds.current.delete(fileId);
                canceledFileIds.current.delete(fileId);
                fileUploadRefs.current.delete(fileId);
                if (thumbnail && typeof thumbnail === 'string' && thumbnail.startsWith('blob:')) {
                    URL.revokeObjectURL(thumbnail);
                }
            };

            // Register resume function
            fileUploadRefs.current.set(fileId, { resume: sendNextChunk });

            setUploadingFiles(prev => [...prev, {
                id: fileId,
                name: file.name,
                size: file.size,
                thumbnail,
                progress: 0,
                status: 'uploading'
            }]);

            // Emit metadata, then start uploading
            socket.emit('file-meta', {
                roomId: room.roomId,
                fileId,
                status:'uploading',
                senderName:user.name,
                uploadedBy: user?._id,
                uploadedAt: new Date().toISOString(),
                name: file.name,
                size: file.size,
                type: file.type,
                thumbnail,
                platform: 'web',
            });

            sendNextChunk();
        });
    };


    const onDrop = useCallback((acceptedFiles) => {

        (async () => {
            for (const file of acceptedFiles) {
                try {
                    await uploadFile(file);
                } catch (err) {
                    logger.warn('Error uploading', file.name);
                }
            }
        })();
    }, [socket, room, user]);


    const { getRootProps, getInputProps, fileRejections, isDragActive } = useDropzone({
        onDrop,
        maxSize: maxFileUploadSize,
        disabled: !!sharingLockedMsg,
    });

    useEffect(() => {
        if (fileRejections.length > 0) {
            fileRejections.forEach(({ file }) => {
                toast('error', `Upload Error: ${file.name}`);
            });
        }
    }, [fileRejections]);

    const getFileIcon = (type) => {
        if (!type) return FileIcon;
        if (type.startsWith('image/')) return Image;
        if (type.startsWith('video/')) return Video;
        if (type.startsWith('audio/')) return Music;
        if (type === 'application/pdf') return FileText;
        return FileIcon;
    };

    const handleSendMessage = () => {
        if (!newMessage.trim()) return;
        const message = {
            id: `msg_${Date.now()}`,
            userId: user?.id,
            userName: user?.name || user?.email,
            message: newMessage,
            timestamp: new Date().toISOString(),
            type: 'message',
        };
        setChatMessages(prev => [...prev, message]);
        setNewMessage('');
        socket.emit('chat-message', { roomId, message });
    };

    const copyRoomCode = async () => {
        await navigator.clipboard.writeText(room.roomId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const leaveRoom = () => {
        if (!socket || !socket.connected) return;
        
        socket.emit('leave-room', { roomId });
    };

    const pauseUpload = (fileId) => {
        pausedFileIds.current.add(fileId);
        setUploadingFiles(prev =>
            prev.map(f => f.id === fileId ? { ...f, status: 'paused' } : f)
        );
    };

    const resumeUpload = (fileId) => {
        pausedFileIds.current.delete(fileId);
        setUploadingFiles(prev =>
            prev.map(f => f.id === fileId ? { ...f, status: 'uploading' } : f)
        );

        const ref = fileUploadRefs.current.get(fileId);
        if (ref?.resume) {
            ref.resume(); // continues from previous offset
        }
    };

    const cancelUpload = (fileId) => {
        canceledFileIds.current.add(fileId);
        setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
    };

    const handleDownload = (file) => {
        const link = document.createElement('a');
        link.href = file?.url || '#';
        link.download = file?.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
  };
	if (!room || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
            </div>
		);
	}

	return (
        <div className='bg-gray-50 dark:bg-gray-900'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col bg-gray-50 dark:bg-gray-900">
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
                                                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${sharingLockedMsg ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${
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
                                                        {sharingLockedMsg ? (
                                                            <p className="text-red-600 dark:text-red-400 font-medium">{sharingLockedMsg}</p>
                                                        ) : (
                                                            <p className="text-gray-900 dark:text-white font-medium">Drop files here or click to upload</p>
                                                        )}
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
                                                                                    onClick={() => pauseUpload(file.id)}
                                                                                >
                                                                                    <Pause className="h-4 w-4" />
                                                                                </Button>
                                                                            ) : file.status === 'paused' ? (
                                                                                <Button
                                                                                    variant="ghost"
                                                                                    size="sm"
                                                                                    onClick={() => resumeUpload(file.id)}
                                                                                >
                                                                                    <Play className="h-4 w-4" />
                                                                                </Button>
                                                                            ) : null}
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                onClick={() => cancelUpload(file.id)}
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
            </div>
        </div>
	);
};