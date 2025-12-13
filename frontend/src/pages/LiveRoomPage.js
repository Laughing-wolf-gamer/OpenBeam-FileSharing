import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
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
	LogOut,
	Pause,
	Play,
	Send,
	PanelLeftClose
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { formatBytes, getOrCreateThumbnail } from '../utils/fileUtils';
import { useSocket } from '../contexts/SocketContext';
import { useToast } from '../contexts/ToastingContext';
import { CLIENT_URL, generateRandomRoomId } from '../config';
import logger from '../utils/logger.utils';
import { useSettings } from '../contexts/SettingContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';
import streamSaver from 'streamsaver';
import { useData } from '../contexts/DataContext';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
const EFFECTIVE_CHUNK_SIZE = 64 * 1024;

export const LiveRoomPage = () => {
	const{
		seoSettings
	} = useData();
    const { roomId } = useParams();
    const { socket } = useSocket();
    const location = useLocation();
    const navigate = useNavigate();
    const {isLoading, user } = useAuth();
	const { Setting } = useSettings();
    const { toast } = useToast();

	const [showMobileSidebar, setShowMobileSidebar] = useState(false);
    const [showMobileUploadBox, setShowMobileUploadBox] = useState(false);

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
    // E2E Encryption state
    const [e2eStatus, setE2eStatus] = useState({ enabled:false, salt:null, version:null });
    const [passphrase, setPassphrase] = useState('');
    const [hasDerivedKey, setHasDerivedKey] = useState(false);
    const cryptoKeyRef = useRef(null);
    const [e2eError, setE2eError] = useState('');

    const pendingEncryptedChunks = useRef(new Map());
	const[maxUploadingSize,setMaxUploadingSize] = useState(100);
    useEffect(() => {
		setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
	}, [Setting, user]);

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

    	socket.on('file-chunk', async ({ fileId, chunk, isBase64, encrypted }, ack) => {
            const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if (!meta || !chunks) {
                if (ack) ack({ status:'next' });
                return;
            }

            try {
                let binaryChunk;

                // Base64 decode path (encrypted chunks we send are base64)
                if (isBase64 && typeof chunk === 'string') {
                    const binStr = atob(chunk);
                    const len = binStr.length;
                    const bytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
                    binaryChunk = bytes.buffer;
                } else if (chunk instanceof ArrayBuffer) {
                    binaryChunk = chunk;
                } else if (chunk?.data) { // Fallback for typed array like objects
                    binaryChunk = (new Uint8Array(chunk.data)).buffer;
                }

                if (encrypted) {
                    if (!cryptoKeyRef.current) {
                        // Buffer until key is derived to avoid size loss
                        const list = pendingEncryptedChunks.current.get(fileId) || [];
                        list.push({ data: binaryChunk });
                        pendingEncryptedChunks.current.set(fileId, list);
                        if (ack) ack({ status: 'next' });
                        return;
                    }
                    const decrypted = await decryptChunk(binaryChunk, cryptoKeyRef.current);
                    chunks.push(new Uint8Array(decrypted));
                } else {
                    chunks.push(new Uint8Array(binaryChunk));
                }

                if (ack) ack({ status: 'next' });
            } catch (err) {
                logger.error('Chunk processing error (rx):', err);
                if (ack) ack({ error: 'Processing error' });
            }
        });

    socket.on('file-end', ({ fileId }) => {
            const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if (!meta || !chunks) return;

            // If we still have encrypted buffered chunks (no key yet), mark ended and wait for flush
            if (pendingEncryptedChunks.current.has(fileId) && !cryptoKeyRef.current) {
                meta.__ended = true; // defer finalization
                return;
            }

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

        // E2E status events
        socket.on('e2e-status', (status) => {
            if(status?.enabled){
                setE2eStatus({ enabled:true, salt: status.salt, version: status.version });
                // Auto-derive key if user already entered passphrase but hasn't unlocked yet
                if(passphrase && !cryptoKeyRef.current){
                    deriveKey(passphrase, status.salt).then(key=>{
						cryptoKeyRef.current = key;
						setHasDerivedKey(true);
						toast('success','E2E key derived');
						socket.emit('e2e-ready', { roomId: room.roomId, peerId: socket.id });
						flushPendingEncrypted();
					}).catch(()=> setE2eError('Failed to derive key'));
                }
            }
        });
        socket.on('e2e-peer-ready', ({ peerId }) => {
            // Could display that a peer is ready. For now log.
            logger.info('Peer ready for E2E '+peerId);
        });

        // Query current E2E status
        socket.emit('e2e-status', { roomId: room.roomId }, (resp) => {
            if(resp?.e2e?.enabled){
                setE2eStatus(resp.e2e);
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
            socket.off('e2e-status');
            socket.off('e2e-peer-ready');
        };
    }, [socket, room]);
	const {open} = useAuthOverlay();
    useEffect(()=>{
        if(!user && !isLoading){
            open('login');
        }
    },[user]);
	
    // Thumbnail now provided by registry/cached getter in fileUtils
    const generateThumbnail = async (file) => {
        const t = await getOrCreateThumbnail(file);
        return t || '';
    };
	
    const uploadFile = async (file) => {
        // If encryption required but key missing, try auto-derive if we have passphrase & salt
        if (e2eStatus.enabled && !cryptoKeyRef.current) {
            if (passphrase && e2eStatus.salt) {
                try {
                    const key = await deriveKey(passphrase, e2eStatus.salt);
                    cryptoKeyRef.current = key;
                    setHasDerivedKey(true);
                    toast('success','Derived key');
                } catch {
                    toast('error','Unlock E2E with correct passphrase');
                    throw new Error('E2E key not derived');
                }
            } else {
                toast('error', 'Unlock E2E with passphrase before uploading');
                throw new Error('E2E key not derived');
            }
        }

        const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;
        let offset = 0;
        // generate thumbnail once (non-blocking: ignore errors)
        let thumbnail = '';
        try { thumbnail = await generateThumbnail(file); } catch (e) {
 			logger.error('[Upload] Thumbnail generation failed:', e);
 			toast('error',e.message)
 		}
		
        return new Promise((resolve, reject) => {
            let lastChunkPlain = null;
            let resendAttempt = false;
            let consecutiveFailures = 0;

            const sendNextChunk = () => {
                if (pausedFileIds.current.has(fileId)) return;
                if (canceledFileIds.current.has(fileId)) {
                    cleanup();
                    return reject('Upload canceled');
                }

                if (offset >= file.size) return; // safety

                const slice = file.slice(offset, offset + EFFECTIVE_CHUNK_SIZE);
                const reader = new FileReader();

                reader.onload = () => {
                    const plainChunk = reader.result;
                    lastChunkPlain = plainChunk;

                    const transmit = async () => {
                        try {
                            if (e2eStatus.enabled && cryptoKeyRef.current) {
                                const encryptedBuf = await encryptChunk(plainChunk, cryptoKeyRef.current);
                                const bytes = new Uint8Array(encryptedBuf);
                                if (bytes.byteLength > 900 * 1024) {
                                    logger.warn('Encrypted chunk unexpectedly large', bytes.byteLength);
                                }
                                // Base64 encode
                                let binary = '';
                                for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
                                const b64 = btoa(binary);
                                socket.emit('file-chunk',
                                    { roomId: room.roomId, fileId, chunk: b64, encrypted: true, isBase64: true },
                                    handleAck
                                );
                            } else {
                                socket.emit('file-chunk',
                                    { roomId: room.roomId, fileId, chunk: plainChunk, encrypted: false, isBase64: false },
                                    handleAck
                                );
                            }
                        } catch (encErr) {
                            logger.error('Encrypt/transmit failed', encErr);
                            cleanup();
                            reject(encErr.message || 'Encrypt error');
                        }
                    };

                    const handleAck = (res) => {
                        const { status, error } = res || {};
                        if (error || status !== 'next') {
                            consecutiveFailures++;
                            logger.warn('Chunk ack issue', { fileId, offset, error, status, consecutiveFailures });

                            if (error === 'unencrypted' && !resendAttempt && e2eStatus.enabled && cryptoKeyRef.current && lastChunkPlain) {
                                resendAttempt = true;
                                return transmit(); // retry encrypted
                            }

                            if (consecutiveFailures <= 3) {
                                return setTimeout(() => transmit(), 250 * consecutiveFailures); // backoff retry
                            }

                            cleanup();
                            return reject(error || 'Chunk rejected');
                        }

                        resendAttempt = false;
                        consecutiveFailures = 0;

                        offset += EFFECTIVE_CHUNK_SIZE;
                        const percent = Math.min((offset / file.size) * 100, 100);
                        setUploadingFiles(prev =>
                            prev.map(f => f.id === fileId ? { ...f, progress: percent } : f)
                        );

                        if (offset < file.size) {
                            // Immediate next to keep pipeline efficient
                            sendNextChunk();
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
                    };

                    transmit();
                };

                reader.onerror = (e) => {
                    logger.error('FileReader error', e);
                    cleanup();
                    reject('Read error');
                };
                reader.readAsArrayBuffer(slice);
            };

            const cleanup = () => {
                pausedFileIds.current.delete(fileId);
                canceledFileIds.current.delete(fileId);
                fileUploadRefs.current.delete(fileId);
            };

            fileUploadRefs.current.set(fileId, { resume: sendNextChunk });

            setUploadingFiles(prev => [...prev, {
                id: fileId,
                name: file.name,
                size: file.size,
                thumbnail,
                progress: 0,
                status: 'uploading'
            }]);

            socket.emit('file-meta', {
                roomId: room.roomId,
                fileId,
                status: 'uploading',
                senderName: user.name,
                uploadedBy: user?._id,
                uploadedAt: new Date().toISOString(),
                name: file.name,
                size: file.size,
                type: file.type,
                thumbnail,
                platform: 'web',
                e2e: e2eStatus.enabled ? { enabled: true, version: e2eStatus.version } : undefined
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
    }, [socket, room, user,e2eStatus, cryptoKeyRef]);


    const { getRootProps, getInputProps, fileRejections, isDragActive } = useDropzone({
        onDrop,
        maxSize: maxUploadingSize * 1024 * 1024 * 1024,
        disabled: !!sharingLockedMsg || (e2eStatus.enabled && !cryptoKeyRef.current),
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

    // === E2E Encryption Helpers ===
    const deriveKey = async (pass, saltB64) => {
        const enc = new TextEncoder();
        const passKey = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
        const salt = Uint8Array.from(atob(saltB64), c=>c.charCodeAt(0));
        return crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations:100000, hash:'SHA-256' }, passKey, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
    };
    const encryptChunk = async (arrayBuffer, key) => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, arrayBuffer);
        const out = new Uint8Array(iv.byteLength + cipher.byteLength);
        out.set(iv,0); out.set(new Uint8Array(cipher), iv.byteLength);
        return out.buffer;
    };
    const decryptChunk = async (arrayBuffer, key) => {
        const data = new Uint8Array(arrayBuffer);
        const iv = data.slice(0,12);
        const cipher = data.slice(12);
        return crypto.subtle.decrypt({ name:'AES-GCM', iv }, key, cipher);
    };

	const flushPendingEncrypted = useCallback(async () => {
        if(!cryptoKeyRef.current) return;
        for (const [fileId, arr] of pendingEncryptedChunks.current.entries()) {
            const meta = incomingFilesMeta.current.get(fileId);
            const chunks = incomingChunksMap.current.get(fileId);
            if(!meta || !chunks) continue;
            for (const entry of arr) {
                try {
                    const decrypted = await decryptChunk(entry.data, cryptoKeyRef.current);
                    chunks.push(new Uint8Array(decrypted));
                } catch(e){
                    logger.error('Deferred decrypt failed', e);
                    setE2eError('Decrypt failed for buffered chunk');
                    return; // abort further to avoid corrupt order
                }
            }
            // If file had already ended before unlock, finalize now
            if (meta.__ended) {
                const blob = new Blob(chunks, { type: meta.type });
                const assembledSize = chunks.reduce((acc, c) => acc + c.byteLength, 0);
                if (meta.size && assembledSize !== meta.size) {
                    logger.warn(`[LiveRoom] (post-unlock) Size mismatch for ${meta.name}: expected ${meta.size}, got ${assembledSize}`);
                }
                const url = URL.createObjectURL(blob);
                const newFile = { fileId, name: meta.name, type: meta.type, size: blob.size, url, thumbnail: meta.thumbnail, platform: meta.platform || 'web' };
                if (!receivedFilesRef.current.some(f => f.fileId === fileId)) {
                    receivedFilesRef.current.push(newFile);
                    setReceivedFiles([...receivedFilesRef.current]);
                }
                incomingFilesMeta.current.delete(fileId);
                incomingChunksMap.current.delete(fileId);
            }
            pendingEncryptedChunks.current.delete(fileId);
        }
    }, [decryptChunk]);

    const enableE2E = async () => {
        try {
            if(!passphrase){ setE2eError('Passphrase required'); toast('error','Passphrase required'); return; }
            // Unlock path (already enabled but not unlocked locally)
            if(e2eStatus.enabled){
                if(!e2eStatus.salt){ setE2eError('Missing salt from host'); return; }
                if(cryptoKeyRef.current){ toast('info','Already unlocked'); return; }
                try {
                    const key = await deriveKey(passphrase, e2eStatus.salt);
                    cryptoKeyRef.current = key;
                    setHasDerivedKey(true);
                    toast('success','Key unlocked');
                    socket.emit('e2e-ready', { roomId: room.roomId, peerId: socket.id });
                    // Auto-resume any paused uploads waiting for encryption
                    uploadingFiles.filter(f=>f.status==='paused').forEach(f=>{
                        pausedFileIds.current.delete(f.id);
                        const ref = fileUploadRefs.current.get(f.id);
                        if(ref?.resume){ ref.resume(); }
                        setUploadingFiles(prev => prev.map(x => x.id === f.id ? { ...x, status:'uploading' } : x));
                    });
                    flushPendingEncrypted();
                } catch(err){
                    setE2eError('Unlock failed');
                    toast('error','Invalid passphrase');
                }
                return;
            }
            // Creator path
            const saltBytes = crypto.getRandomValues(new Uint8Array(16));
            const saltB64 = btoa(String.fromCharCode(...saltBytes));
            socket.emit('e2e-init', { roomId: room.roomId, salt: saltB64, version:'v1' }, async (ack)=>{
                if(ack?.error){ setE2eError('Enable failed'); toast('error','Enable failed'); return; }
                const effectiveSalt = ack?.e2e?.salt || saltB64;
                if(ack?.status === 'enabled' || ack?.status === 'already-enabled'){
                    setE2eStatus({ enabled:true, salt: effectiveSalt, version: ack?.e2e?.version || 'v1' });
                    try {
                        const key = await deriveKey(passphrase, effectiveSalt);
                        cryptoKeyRef.current = key;
                        setHasDerivedKey(true);
                        toast('success','E2E enabled');
                        socket.emit('e2e-ready', { roomId: room.roomId, peerId: socket.id });
                        flushPendingEncrypted();
                    } catch(err){
                        setE2eError('Key derive failed');
                        toast('error','Key derive failed');
                    }
                }
            });
        } catch(e){
            setE2eError('E2E error');
            logger.error('E2E enable error '+e.message);
        }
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
		if (file.size >= 1e9 && file.url.startsWith('blob:')) { // 1GB threshold
			fetch(file.url)
				.then(response => {
					const fileStream = streamSaver.createWriteStream(file.name);
					const writer = fileStream.getWriter();
					const reader = response.body.getReader();
					function pump() {
						return reader.read().then(({ done, value }) => {
							if (done) {
								writer.close();
								return;
							}
							writer.write(value);
							return pump();
						});
					}
					pump();
				})
				.catch(() => {
					// fallback to normal download if streaming fails
					const link = document.createElement('a');
					link.href = file.url;
					link.download = file.name;
					document.body.appendChild(link);
					link.click();
					document.body.removeChild(link);
				});
		} else {
			const link = document.createElement('a');
			link.href = file?.url || '#';
			link.download = file?.name;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
		}
	};
	useEffect(() => {
		return () => {
			try {
				receivedFilesRef.current.forEach(f => {
					if (f.thumbnail && typeof f.thumbnail === 'string' && f.thumbnail.startsWith('blob:')) {
						URL.revokeObjectURL(f.thumbnail);
					}
					if (f.url && typeof f.url === 'string' && f.url.startsWith('blob:')) {
						URL.revokeObjectURL(f.url);
					}
				});
			} catch(_) {}
		};
	}, []);
	return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen flex flex-col">
            <SEOManager

                title={
					seoSettings?.LiveRoomPageSeo?.title ||
					"Live Room - Openbeam"
				}
                description={
                    seoSettings?.LiveRoomPageSeo?.description ||
                    "Join the live room on Openbeam. Collaborate with others in real-time and manage your files seamlessly."
                }
                keywords={
                    seoSettings?.LiveRoomPageSeo?.keywords ||
                    "live room, collaboration, real-time, Openbeam, file management, secure file sharing, video conferencing, online collaboration, "
                }
                canonical={
					seoSettings?.LiveRoomPageSeo?.canonical ||
					`${CLIENT_URL}/live-room`
				}
            />
            <div className="flex-1 flex flex-col md:h-screen">
                {/* Header */}
                <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-3 sm:py-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                            {/* Mobile menu toggle */}
                            <button
                                type="button"
                                onClick={() => setShowMobileSidebar(true)}
                                className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-md border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                                aria-label="Open participants"
                            >
                                <Users className="h-5 w-5" />
                            </button>
                            <div className="min-w-0">
                                <h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate">{room.name}</h1>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-gray-600 dark:text-gray-400">
                                    <span className="truncate">Code: {room.roomId}</span>
                                    <button
                                        onClick={copyRoomCode}
                                        className="inline-flex items-center px-2 py-0.5 rounded border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                                    >
                                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                    </button>
                                    <span className="flex items-center gap-1">
                                        <span className={`h-2 w-2 rounded-full ${socket ? 'bg-success-500' : 'bg-error-500'}`} />
                                        {socket ? 'Online' : 'Reconnecting'}
                                    </span>
                                    <span className="hidden xs:inline-flex items-center gap-1">
                                        <Users className="h-3.5 w-3.5" /> {users.length}
                                    </span>
                                    {e2eStatus.enabled && (
                                        <span className="px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 font-medium">E2E</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right actions (wrap) */}
                        <div className="flex items-center flex-wrap justify-end gap-2">
                            {/* Compact passphrase on mobile */}
                            <div className="flex items-center gap-2 border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1">
                                <input
                                    type="password"
                                    value={passphrase}
                                    onChange={e=>setPassphrase(e.target.value)}
                                    placeholder={e2eStatus.enabled ? 'Unlock' : 'Passphrase'}
                                    className="w-24 sm:w-32 bg-transparent text-xs focus:outline-none text-gray-700 dark:text-gray-200"
                                />
                                <Button size="xs" variant="outline" onClick={enableE2E}>
                                    <span className="hidden sm:inline">
                                        {e2eStatus.enabled ? (hasDerivedKey ? 'Ready' : 'Unlock') : 'Enable'}
                                    </span>
                                    <span className="sm:hidden">
                                        {e2eStatus.enabled ? (hasDerivedKey ? 'Rdy' : 'Go') : 'E2E'}
                                    </span>
                                </Button>
                            </div>
                            <Button
                                variant="outline"
                                size="xs"
                                onClick={leaveRoom}
                                leftIcon={<LogOut className="h-4 w-4" />}
                                className="whitespace-nowrap"
                            >
                                Leave
                            </Button>
                        </div>
                    </div>

                    {/* Mobile secondary bar: Tabs + Upload toggle */}
                    <div className="mt-3 md:hidden flex items-center justify-between">
                        <div className="flex flex-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                            <button
                                onClick={() => setActiveTab('files')}
                                className={`flex-1 text-xs py-1 rounded-md font-medium ${activeTab==='files' ? 'bg-white dark:bg-gray-800 shadow text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-300'}`}
                            >Files</button>
                            <button
                                onClick={() => setActiveTab('chat')}
                                className={`flex-1 text-xs py-1 rounded-md font-medium ${activeTab==='chat' ? 'bg-white dark:bg-gray-800 shadow text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-300'}`}
                            >Chat</button>
                        </div>
                        {activeTab === 'files' && (
                            <button
                                onClick={()=> setShowMobileUploadBox(v=>!v)}
                                className="ml-2 inline-flex items-center justify-center h-9 w-9 rounded-md border border-primary-500 text-primary-600 dark:text-primary-400"
                                aria-label="Toggle upload box"
                            >
                                <Upload className="h-5 w-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Layout container */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Main Content */}
                    <div className="flex-1 flex flex-col overflow-hidden">
                        {/* Desktop Tabs */}
                        <div className="hidden md:block bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6">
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
                                    {/* Upload Area (desktop or mobile expanded) */}
                                    {(showMobileUploadBox || window.innerWidth >= 768) && (
                                        <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
                                            {e2eError && <p className="text-xs text-red-500 mb-2">{e2eError}</p>}
                                            <div
                                                {...getRootProps()}
                                                className={`border-2 border-dashed rounded-lg p-4 sm:p-6 text-center transition-colors ${sharingLockedMsg ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${
                                                    isDragActive
                                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                                        : 'border-gray-300 dark:border-gray-700 hover:border-primary-500'
                                                }`}
                                            >
                                                <input {...getInputProps()} />
                                                <Upload className="h-7 w-7 sm:h-8 sm:w-8 text-primary-500 mx-auto mb-2" />
                                                {isDragActive ? (
                                                    <p className="text-gray-900 dark:text-white text-sm sm:text-base">Drop files here...</p>
                                                ) : (
                                                    <div className="space-y-1">
                                                        {sharingLockedMsg ? (
                                                            <p className="text-red-600 dark:text-red-400 font-medium text-sm sm:text-base">{sharingLockedMsg}</p>
                                                        ) : e2eStatus.enabled && !cryptoKeyRef.current ? (
                                                            <p className="text-yellow-600 dark:text-yellow-400 font-medium text-sm sm:text-base">Unlock to start encrypted sharing</p>
                                                        ) : (
                                                            <p className="text-gray-900 dark:text-white font-medium text-sm sm:text-base">
                                                                Tap or drop files to share
                                                            </p>
                                                        )}
                                                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                                                            Max {formatBytes(maxUploadingSize * 1024 * 1024 * 1024)} per file
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Files List */}
                                    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                                        <div className="space-y-6">
                                            {/* Uploading Files */}
                                            {uploadingFiles.length > 0 && (
                                                <div>
                                                    <h3 className="text-sm sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">
                                                        Uploading ({uploadingFiles.length})
                                                    </h3>
                                                    <div className="space-y-3">
                                                        {uploadingFiles.map((file) => (
                                                            <motion.div
                                                                key={file.id}
                                                                initial={{ opacity: 0, y: 12 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                className="bg-white dark:bg-gray-800 rounded-lg p-3 sm:p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                                                            >
                                                                <div className="flex items-center justify-between gap-3">
                                                                    <div className="flex items-center gap-3 min-w-0">
                                                                        <div className="flex-shrink-0">
                                                                            {React.createElement(getFileIcon(file.type), {
                                                                                className: "h-7 w-7 sm:h-8 sm:w-8 text-gray-400"
                                                                            })}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">
                                                                                {file.name}
                                                                            </p>
                                                                            <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                                                                                {formatBytes(file.size)}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-center gap-1 sm:gap-2">
                                                                        {file.status === 'uploading' ? (
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="xs"
                                                                                onClick={() => pauseUpload(file.id)}
                                                                            >
                                                                                <Pause className="h-4 w-4" />
                                                                            </Button>
                                                                        ) : file.status === 'paused' ? (
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="xs"
                                                                                onClick={() => resumeUpload(file.id)}
                                                                            >
                                                                                <Play className="h-4 w-4" />
                                                                            </Button>
                                                                        ) : null}
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="xs"
                                                                            onClick={() => cancelUpload(file.id)}
                                                                        >
                                                                            <X className="h-4 w-4" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                                <div className="mt-2 sm:mt-3">
                                                                    <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 sm:h-2">
                                                                        <div
                                                                            className="bg-primary-600 h-full rounded-full transition-all duration-300"
                                                                            style={{ width: `${file.progress}%` }}
                                                                        />
                                                                    </div>
                                                                    <p className="mt-1 text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                                                                        {`${Math.round(file.progress)}%`}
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
                                                    <h3 className="text-sm sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">
                                                        Shared Files ({receivedFiles.length})
                                                    </h3>
                                                    <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                                                        {receivedFiles.map((file, index) => (
                                                            <motion.div
                                                                key={file.fileId}
                                                                initial={{ opacity: 0, scale: 0.95 }}
                                                                animate={{ opacity: 1, scale: 1 }}
                                                                transition={{ delay: index * 0.04 }}
                                                                className="bg-white dark:bg-gray-800 rounded-md sm:rounded-lg p-2 sm:p-3 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
                                                            >
                                                                <div className="h-24 sm:h-32 mb-2 sm:mb-3 bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                                                                    {file.thumbnail ? (
                                                                        <LazyLoadImage
                                                                            src={file.thumbnail}
                                                                            alt={file.name}
                                                                            className="w-full h-full object-cover"
                                                                            effect='blur'
                                                                        />
                                                                    ) : (
                                                                        React.createElement(getFileIcon(file.type), {
                                                                            className: "h-10 w-10 text-gray-400"
                                                                        })
                                                                    )}
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">
                                                                        {file.name}
                                                                    </h4>
                                                                    <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                                                                        {formatBytes(file.size)}
                                                                    </p>
                                                                    <div className="flex">
                                                                        <Button
                                                                            variant="outline"
                                                                            size="xs"
                                                                            fullWidth
                                                                            onClick={() => handleDownload(file)}
                                                                            leftIcon={<Download className="h-3.5 w-3.5" />}
                                                                        >
                                                                            DL
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {uploadingFiles.length === 0 && receivedFiles.length === 0 && (
                                                <div className="text-center py-16 sm:py-20">
                                                    <FileIcon className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-4" />
                                                    <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
                                                        No files shared yet.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* Chat Tab */
                                <div className="h-full flex flex-col">
                                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                                        {chatMessages.map((message) => (
                                            <motion.div
                                                key={message.id}
                                                initial={{ opacity: 0, y: 16 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className={`flex ${message.userId === user.id ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div className={`max-w-[78%] sm:max-w-md px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm ${
                                                    message.type === 'system'
                                                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-center'
                                                        : message.userId === user.id
                                                            ? 'bg-primary-600 text-white'
                                                            : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
                                                }`}>
                                                    {message.type !== 'system' && message.userId !== user.id && (
                                                        <p className="text-[10px] font-medium mb-1 opacity-75">{message.userName}</p>
                                                    )}
                                                    <p>{message.message}</p>
                                                    <p className="text-[9px] sm:text-[10px] opacity-70 mt-1">
                                                        {new Date(message.timestamp).toLocaleTimeString()}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>

                                    <div className="border-t border-gray-200 dark:border-gray-700 p-3 sm:p-4">
                                        <div className="flex gap-2">
                                            <Input
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                                placeholder="Type a message..."
                                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                                fullWidth
                                                className="text-sm"
                                            />
                                            <Button
                                                onClick={handleSendMessage}
                                                disabled={!newMessage.trim()}
                                                leftIcon={<Send className="h-4 w-4" />}
                                                size="sm"
                                            >
                                                Send
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar (Desktop) */}
                    <div className="hidden md:block w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
                        <div className="p-6">
                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                                Room Users ({users.length})
                            </h3>
                            <div className="space-y-3">
                                {/* existing or future user list */}
                            </div>
                        </div>
                    </div>

                    {/* Mobile Sidebar Drawer */}
                    {showMobileSidebar && (
                        <div className="md:hidden fixed inset-0 z-50 flex">
                            <div
                                className="flex-1 bg-black/40"
                                onClick={() => setShowMobileSidebar(false)}
                            />
                            <div className="w-72 max-w-[80%] h-full bg-white dark:bg-gray-800 shadow-xl flex flex-col">
                                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                        Users ({users.length})
                                    </h3>
                                    <button
                                        onClick={()=> setShowMobileSidebar(false)}
                                        className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                                    >
                                        <PanelLeftClose className="h-4 w-4" />
                                    </button>
                                </div>
                                <div className="overflow-y-auto p-4 space-y-3">
                                    {/* user list content placeholder */}
                                    {/* {users.map(...)} */}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
	);
};

