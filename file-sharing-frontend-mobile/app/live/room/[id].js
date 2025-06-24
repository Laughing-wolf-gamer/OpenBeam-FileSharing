import { useState, useEffect, useRef, memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Dimensions, Platform, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Users, Download, File, Copy, Share2, Wifi, WifiOff, Plus, Eye, Clock,Pause, Play, XCircle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Buffer } from 'buffer';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useSocket } from '../../../contexts/SocketContext';
import { useToast } from '../../../contexts/ToastContext';
import { formatFileSize } from '../../../config';
import { useAuth } from '../../../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
const CHUNK_SIZE = 64 * 1024;

export default function LiveRoomScreen() {
    const {user} = useAuth();
    const { id, mode } = useLocalSearchParams();
    const[room, setRoom] = useState(null);
    const { socket } = useSocket();
    const [message, setMessage] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [showParticipants, setShowParticipants] = useState(false)
    const [roomId,setRoomId] = useState('');
    const {toast} = useToast();
    useEffect(() => {
        AsyncStorage.getItem('liveShareRoom').then(data => {
            setRoom(JSON.parse(data)); 
        });
    }, []);
    const isHost = mode === 'host';

    const [users, setUsers] = useState([]);
    const [receivedFiles, setReceivedFiles] = useState([]); // Track received files
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const incomingChunksMap = useRef(new Map());
    const incomingFilesMeta = useRef(new Map());

    useEffect(() => {
        if (socket) {
            socket.on('room-users', (data)=>{
                setUsers(data)
            });
			
            /* socket.on('file-meta', ({ fileId, ...meta }) => {
                if (!fileId || !meta?.name) return;
                incomingFilesMeta.current.set(fileId, meta);
                incomingChunksMap.current.set(fileId, []);
            });

            socket.on('file-chunk', ({ fileId, chunk }) => {
                const chunks = incomingChunksMap.current.get(fileId);
                if (chunks) {
                    chunks.push(new Uint8Array(chunk));
                }
            });

            socket.on('file-end', async ({ fileId }) => {
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);

                if (!meta || !chunks) return;

                const totalBytes = chunks.reduce((sum, c) => sum + c.byteLength, 0);
                if (totalBytes !== meta.size) {
                    console.warn(`Mismatch: Expected ${meta.size}, received ${totalBytes}`);
                }

                // Merge chunks
                const blobData = new Uint8Array(totalBytes);
                let offset = 0;
                for (const chunk of chunks) {
                    blobData.set(chunk, offset);
                    offset += chunk.byteLength;
                }

                // Save to local filesystem (only on mobile)
                let fileUri = '';
                if (Platform.OS !== 'web') {
                    const filePath = FileSystem.documentDirectory + meta.name;
                    await FileSystem.writeAsStringAsync(filePath, Buffer.from(blobData).toString('base64'), {
                        encoding: FileSystem.EncodingType.Base64,
                    });
                    fileUri = filePath;
                }

                setReceivedFiles(prev => {
					// Check if the incoming file already exists by name
					const exists = prev.some(file => file.fileId === meta.fileId);
					if (exists) {
						// If file already exists, return the previous state unchanged
						return prev;
					}
					// Otherwise, add the new file
					return [
						...prev,
						{
							name: meta.name,
							type: meta.type,
							size: meta.size,
							uri: fileUri || '',
							senderName: meta.senderName || 'Unknown',
						}
					];
				});


                incomingFilesMeta.current.delete(fileId);
                incomingChunksMap.current.delete(fileId);
            }); */
            socket.on('file-meta', ({ fileId, platform = 'expo', ...meta }) => {
                if (!fileId || !meta?.name) return;
                incomingFilesMeta.current.set(fileId, { ...meta, platform });
                incomingChunksMap.current.set(fileId, []);
            });

            socket.on('file-chunk', ({ fileId, chunk },ack) => {
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);
                if (!meta || !chunks) return;

                let binaryChunk;

                if (meta.platform === 'expo' && typeof chunk === 'string') {
                    // Decode base64 from Expo sender
                    binaryChunk = Buffer.from(chunk, 'base64');
                } else {
                    // Assume Uint8Array from Web
                    binaryChunk = new Uint8Array(chunk);
                }

                chunks.push(binaryChunk);
            });

            socket.on('file-end', async ({ fileId }) => {
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);
                if (!meta || !chunks) return;

                // Calculate total size
                const totalBytes = chunks.reduce((sum, c) => sum + c.byteLength, 0);
                if (totalBytes !== meta.size) {
                    console.warn(`Size mismatch for ${meta.name}: expected ${meta.size}, got ${totalBytes}`);
                }

                // Merge all chunks into a single Uint8Array
                const blobData = new Uint8Array(totalBytes);
                let offset = 0;
                for (const chunk of chunks) {
                    blobData.set(chunk, offset);
                    offset += chunk.byteLength;
                }

                let fileUri = '';
                if (Platform.OS !== 'web') {
                    const filePath = FileSystem.documentDirectory + meta.name;
                    try {
                        await writeLargeFileInChunks(filePath, chunks);
                        // fileUri = await writeBase64File(filePath, chunks);
                        fileUri = filePath;
                    } catch (err) {
                        console.error('❌ Failed to save file:', err);
                    }
                }

                setReceivedFiles(prev => {
                    const exists = prev.some(file => file.fileId === fileId);
                    if (exists) return prev;

                    return [
                        ...prev,
                        {
                            fileId,
                            name: meta.name,
                            type: meta.type,
                            size: meta.size,
                            uri: fileUri,
                            senderName: meta.senderName || 'Unknown',
                            platform: meta?.platform || 'not sent',
                        }
                    ];
                });

                incomingFilesMeta.current.delete(fileId);
                incomingChunksMap.current.delete(fileId);
            });

            socket.on('leave-room', () => {
                AsyncStorage.removeItem('liveShareRoom').then(()=>{
                    setUsers([]);
                    setReceivedFiles([]);
                    handleGoBack();
                })
            });

            return () => {
                socket.off('room-users');
                socket.off('file-meta');
                socket.off('file-chunk');
                socket.off('file-end');
                socket.off('leave-room');
            };
        }else{
			handleGoBack();
		}
    }, [socket,roomId,id]);
    async function writeLargeFileInChunks(filePath, chunks) {
        try {
            // Delete existing file if it exists
            const fileInfo = await FileSystem.getInfoAsync(filePath);
            if (fileInfo.exists) {
                await FileSystem.deleteAsync(filePath, { idempotent: true });
            }

            for (const chunk of chunks) {
                const base64Chunk = Buffer.from(chunk).toString('base64');
                await FileSystem.writeAsStringAsync(filePath, base64Chunk, {
                    encoding: FileSystem.EncodingType.Base64,
                    append: true, // ⬅️ This allows chunked writing
                });
            }

            return filePath;
        } catch (error) {
            console.error('❌ Error writing file in chunks:', error);
            throw error;
        }
    }
    const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };
    useEffect(()=>{
        if(id && socket && room){
            const ro = Array.isArray(id) ? id[0] : id;
            setRoomId(ro)
        }
    },[id,socket,room])
    useEffect(()=>{
        joinRoom();
    },[roomId,socket,room])
    const joinRoom = () => {
        if(!room) return;
        if (!room.roomId.trim()){
            toast('error', 'Failed', 'Invalid room ID');
            return;
        }
        if(!socket) {
            toast('error', 'Failed', 'Socket not connected');
            return;
        }
        socket.emit('join-room', room);
    };
    const handleLeaveRoom = () => {
        if(!socket) return;
        Alert.alert(
            'Leave Room',
            'Are you sure you want to leave this room?',
            [
                { text: 'Cancel', style: 'cancel' },
                { 
                    text: 'Leave', 
                    style: 'destructive',
                    onPress: () => {
                        socket?.emit('leave-room', { roomId });
                    }
                },
            ]
        );
    };

    const handleShareFiles = async () => {
        try {
            if (!socket) {
                toast('error', 'Failed', 'Socket not connected');
                return;
            }

            setIsUploading(true);

            const result = await DocumentPicker.getDocumentAsync({
                multiple: true,
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets?.length > 0) {
                for (const asset of result.assets) {
                    await uploadSingleFile(asset); // 🔁 Upload one file at a time
                }
                setMessage('');
            }
        } catch (err) {
            console.error('File upload error:', err);
            toast('error', 'Failed', `Failed to share files: ${err.message}`);
        } finally {
            setIsUploading(false);
        }
    };

    const uploadSingleFile = async (file) => {
        return new Promise(async (resolve, reject) => {
            try {
                const fileId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

                setUploadingFiles(prev => [
                    ...prev,
                    { 
                        name: file.name, 
                        size: file.size,
                        status: 'uploading', // uploading | paused | cancelled | completed, 
                        progress: 0 
                    }
                ]);

                // Send file metadata
                socket.emit('file-meta', {
                    roomId,
                    fileId,
                    senderName: user?.name || 'Unknown',
                    name: file.name,
                    size: file.size,
                    uri: file.uri,
                    type: file.mimeType || 'application/octet-stream',
                    platform: 'expo'
                });
                uploadChunksContinuously(fileId);
                /* const fileUri = file.uri;
                let offset = 0;

                const sendChunk = async () => {
                    if (offset >= file.size) {
                        socket.emit('file-end', { roomId, platform: 'expo', fileId });

                        // Remove from uploading list
                        setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
                        return resolve(true);
                    }

                    const length = Math.min(CHUNK_SIZE, file.size - offset);
                    const chunkStr = await FileSystem.readAsStringAsync(fileUri, {
                        encoding: FileSystem.EncodingType.Base64,
                        position: offset,
                        length,
                    });

                    const binaryChunk = Buffer.from(chunkStr, 'base64');

                    socket.emit('file-chunk', {
                        roomId,
                        fileId,
                        platform: 'expo',
                        chunk: binaryChunk,
                    }, (res) => {
                        const { status, error } = res || {};

                        if (error || status !== 'next') {
                            console.error('❌ Chunk rejected:', res);
                            toast('error', 'Chunk Upload Failed', error || 'Unexpected status');
                            return reject(error || 'Unexpected server response');
                        }

                        offset += CHUNK_SIZE;

                        const percent = Math.min((offset / file.size) * 100, 100);
                        setUploadingFiles(prev =>
                            prev.map(f => f.id === fileId ? { ...f, progress: percent } : f)
                        );

                        // Continue sending next chunk
                        sendChunk();
                    });
                };

                sendChunk(); */
            } catch (err) {
                console.error('❌ Upload error:', err);
                toast('error', 'Upload Failed', `File: ${file.name}`);
                reject(err);
            }
        });
    };
    async function writeBase64File(filePath, base64Chunks) {
        try {
            const fileInfo = await FileSystem.getInfoAsync(filePath);
            if (fileInfo.exists) {
            await FileSystem.deleteAsync(filePath, { idempotent: true });
            }

            for (const chunk of base64Chunks) {
                await FileSystem.writeAsStringAsync(filePath, chunk, {
                    encoding: FileSystem.EncodingType.Base64,
                    append: true,
                });
            }

            return filePath;
        } catch (error) {
            console.error('❌ Error writing base64 file:', error);
            throw error;
        }
    }

    const uploadChunksContinuously = async (fileId) => {
        const fileEntry = uploadingFiles.find(f => f.id === fileId);
        if (!fileEntry || fileEntry.status === 'cancelled') return;

        let { offset, fileUri, size } = fileEntry;

        while (offset < size) {
            const currentState = uploadingFiles.find(f => f.id === fileId);
            if (!currentState || currentState.status === 'paused' || currentState.status === 'cancelled') return;

            const length = Math.min(CHUNK_SIZE, size - offset);
            const chunkStr = await FileSystem.readAsStringAsync(fileUri, {
                encoding: FileSystem.EncodingType.Base64,
                position: offset,
                length,
            });

            const binaryChunk = Buffer.from(chunkStr, 'base64');

            await new Promise((resolveChunk, rejectChunk) => {
                socket.emit('file-chunk', {
                    roomId,
                    fileId,
                    platform: 'expo',
                    chunk: binaryChunk,
                }, (res) => {
                    const { status, error } = res || {};
                    if (error || status !== 'next') {
                        toast('error', 'Chunk Upload Failed', error || 'Unexpected status');
                        return rejectChunk(error);
                    }

                    offset += CHUNK_SIZE;
                    const percent = Math.min((offset / size) * 100, 100);

                    setUploadingFiles(prev =>
                        prev.map(f => f.id === fileId ? { ...f, progress: percent, offset } : f)
                    );

                    resolveChunk();
                });
            });
        }

        // Completed
        socket.emit('file-end', { roomId, platform: 'expo', fileId });

        setUploadingFiles(prev => prev.map(f =>
            f.id === fileId ? { ...f, status: 'completed', progress: 100 } : f
        ));
    };



    const handleDownloadFile = async (file) => {
        console.log("file To download:", file);
		try {
			const info = await FileSystem.getInfoAsync(file.uri);
            if (!info.exists) {
                throw new Error('File not found');
            }

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(file.uri);
            } else {
                toast('success', 'Download Complete', `File saved to: ${file.uri}`);
            }
		} catch (error) {
			console.error('Saving failed', error);
			toast('error','Save Failed', error.message || 'Could not save the file.');
		}
    };
    const pauseUpload = (fileId) => {
        setUploadingFiles(prev => prev.map(f => 
            f.id === fileId ? { ...f, status: 'paused' } : f
        ));
    };

    const resumeUpload = (fileId) => {
        const file = uploadingFiles.find(f => f.id === fileId);
        if (file && file.status === 'paused') {
            setUploadingFiles(prev => prev.map(f =>
                f.id === fileId ? { ...f, status: 'uploading' } : f
            ));
            uploadChunksContinuously(fileId); // resume logic
        }
    };

    const cancelUpload = (fileId) => {
        setUploadingFiles(prev => prev.map(f =>
            f.id === fileId ? { ...f, status: 'cancelled' } : f
        ));
    };


    const handleCopyRoomCode = () => {
        // In a real app, this would copy to clipboard
        // Clipboard.setString(roomId);
        toast('success', 'Room Code Copied', `Room code ${roomId} copied to clipboard`);
    };
    const RenderFileItem = memo(({ item, index }) => (
        <Animated.View
            entering={FadeInUp.delay(600 + index * 100)}
            style={styles.fileItem}
        >
            <View style={styles.fileIcon}>
                <File color="#8B5CF6" size={20} />
            </View>
            <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                <View style={styles.fileMetadata}>
                    <Text style={styles.fileSender}>by {item?.senderName || 'unknown'}</Text>
                    <Text style={styles.fileDot}>•</Text>
                    <Text style={styles.fileSize}>{formatFileSize(item?.size)}</Text>
                    <Text style={styles.fileDot}>•</Text>
                    <Text style={styles.fileTime}>{item?.type}</Text>
                </View>
            </View>
            <View style={styles.fileActions}>
                <TouchableOpacity 
                    style={styles.fileActionButton}
                    onPress={() => handleDownloadFile(item)}>
                    <Download size={16} color="#8B5CF6" />
                </TouchableOpacity>
            </View>
            
        </Animated.View>
    ));
    const RenderFileUploadItem = memo(({ item, index }) => (
        <Animated.View
            entering={FadeInUp.delay(600 + index * 100)}
            style={styles.fileItem}
        >
            <View style={styles.fileIcon}>
                <File color="#8B5CF6" size={20} />
            </View>
            <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                <View style={styles.fileMetadata}>
                    <Text style={styles.fileSender}>by {item?.senderName || 'unknown'}</Text>
                    <Text style={styles.fileDot}>•</Text>
                    <Text style={styles.fileSize}>{formatFileSize(item?.size)}</Text>
                    <Text style={styles.fileDot}>•</Text>
                    <Text style={styles.fileTime}>{item?.type}</Text>
                </View>
                    <View style={styles.progressBarContainer}>
                    <View style={[styles.progressBar, { width: `${item.progress}%` }]} />
                </View>
            </View>
            <View style={styles.fileActions}>
                {item?.status === 'uploading' && (
                    <TouchableOpacity
                        style={styles.fileActionButton}
                        onPress={() => pauseUpload(item.id)}
                    >
                        <Pause color="#F59E0B" size={16} />
                    </TouchableOpacity>
                )}
                {item?.status === 'paused' && (
                    <TouchableOpacity
                        style={styles.fileActionButton}
                        onPress={() => resumeUpload(item.id)}
                    >
                        <Play color="#10B981" size={16} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={styles.fileActionButton}
                    onPress={() => cancelUpload(item.id)}
                >
                    <XCircle color="#EF4444" size={16} />
                </TouchableOpacity>
            </View>
        </Animated.View>
    ));

    if (!roomId) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Animated.View entering={FadeInUp} style={styles.loadingContent}>
                        <LinearGradient
                            colors={['#8B5CF6', '#3B82F6']}
                            style={styles.loadingGradient}
                        >
                            <Wifi color="#FFFFFF" size={48} />
                        </LinearGradient>
                        <Text style={styles.loadingTitle}>
                            {isHost ? 'Creating Room...' : 'Joining Room...'}
                        </Text>
                        <Text style={styles.loadingSubtitle}>
                            {socket ? 'Setting up your live sharing session' : 'Connecting to server...'}
                        </Text>
                    </Animated.View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleLeaveRoom}>
                    <ArrowLeft color="#1F2937" size={24} />
                </TouchableOpacity>

                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Room {roomId}</Text>
                    <View style={styles.connectionStatus}>
                        {socket ? (
                            <Wifi color="#10B981" size={16} />
                        ) : (
                            <WifiOff color="#EF4444" size={16} />
                        )}
                        <Text style={[styles.connectionText, { color: socket ? '#10B981' : '#EF4444' }]}> 
                            {socket ? 'Connected' : 'Disconnected'}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.participantsButton} onPress={() => setShowParticipants(!showParticipants)}>
                    <Users color="#6B7280" size={24} />
                    <Text style={styles.participantCount}>{users?.length}</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Room Info */}
            <Animated.View entering={FadeInUp.delay(400)} style={styles.roomInfo}>
                <LinearGradient colors={['#F3F4F6', '#FFFFFF']} style={styles.roomInfoGradient}>
                    <View style={styles.roomInfoContent}>
                        <Text style={styles.roomCodeLabel}>Room Code</Text>
                        <View style={styles.roomCodeContainer}>
                            <Text style={styles.roomCode}>{roomId}</Text>
                            <TouchableOpacity onPress={handleCopyRoomCode} style={styles.copyButton}>
                                <Copy color="#8B5CF6" size={16} />
                            </TouchableOpacity>
                        </View>
                    </View>
                    <TouchableOpacity style={styles.shareRoomButton}>
                        <Share2 color="#8B5CF6" size={16} />
                        <Text style={styles.shareRoomText}>Share Room</Text>
                    </TouchableOpacity>
                </LinearGradient>
            </Animated.View>

            {/* Files Section */}
            <View style={styles.filesSection}>
                <Text style={styles.filesSectionTitle}>Uploading Files {uploadingFiles.length}</Text>
                <FlatList
                    data={uploadingFiles}
                    extraData={receivedFiles} // tells FlatList to update
                    keyExtractor={(item, index) => `${item.name}-${index}`}
                    contentContainerStyle={styles.filesList}
                    ListEmptyComponent={() => (
                        <Animated.View entering={FadeInUp.delay(600)} style={styles.emptyState}>
                            <Text style={styles.emptyStateTitle}>No uploads in progress</Text>
                            <Text style={styles.emptyStateDescription}>Upload files to share with the room</Text>
                        </Animated.View>
                    )}
                    renderItem={({ item, index }) => (
                        <RenderFileUploadItem item={item} index={index} />
                    )}
                    showsVerticalScrollIndicator={false}
                    // <RenderFileItem item={item} index={index} />
                />


                <Text style={[styles.filesSectionTitle, { marginTop: 16 }]}>Shared Files {receivedFiles.length}</Text>
                <FlatList
                    data={receivedFiles}
                    extraData={receivedFiles} // tells FlatList to update
                    keyExtractor={(item, index) => `${item.name}-${index}`}
                    contentContainerStyle={styles.filesList}
                    ListEmptyComponent={() => (
                        <Animated.View entering={FadeInUp.delay(600)} style={styles.emptyState}>
                            <Text style={styles.emptyStateTitle}>No files shared yet</Text>
                            <Text style={styles.emptyStateDescription}>Share files to see them listed here</Text>
                        </Animated.View>
                    )}
                    renderItem={({ item, index }) => (
                        <RenderFileItem item={item} index={index} />
                    )}
                    showsVerticalScrollIndicator={false}
                />
            </View>

            {/* Share Section */}
            <Animated.View entering={FadeInDown.delay(800)} style={styles.shareSection}>
                <View style={styles.messageInputContainer}>
                    <TextInput
                        style={styles.messageInput}
                        placeholder="Add a message (optional)..."
                        value={message}
                        onChangeText={setMessage}
                        multiline
                        numberOfLines={2}
                    />
                </View>

                <TouchableOpacity 
                    style={[styles.shareButton, isUploading && styles.shareButtonDisabled]}
                    onPress={handleShareFiles}
                    disabled={isUploading}
                >
                    <LinearGradient
                        colors={isUploading ? ['#E5E7EB', '#E5E7EB'] : ['#8B5CF6', '#7C3AED']}
                        style={styles.shareGradient}
                    >
                        {isUploading ? (
                            <Clock color="#9CA3AF" size={20} />
                        ) : (
                            <Plus color="#FFFFFF" size={20} />
                        )}
                        <Text style={[styles.shareButtonText, isUploading && styles.shareButtonTextDisabled]}>
                            {isUploading ? 'Sharing...' : 'Share Files'}
                        </Text>
                    </LinearGradient>
                </TouchableOpacity>
            </Animated.View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 16,
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        marginTop: 20,
    },
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    loadingContent: {
        alignItems: 'center',
    },
    loadingGradient: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    loadingTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        marginBottom: 8,
        textAlign: 'center',
    },
    loadingSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backButton: {
        padding: 8,
    },
    headerCenter: {
        flex: 1,
        alignItems: 'center',
    },
    headerTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginBottom: 4,
    },
    connectionStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    connectionText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
    },
    participantsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 4,
    },
    participantCount: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
    },
    roomInfo: {
        marginHorizontal: 20,
        marginVertical: 16,
    },
    roomInfoGradient: {
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    roomInfoContent: {
        flex: 1,
    },
    roomCodeLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        marginBottom: 4,
    },
    roomCodeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    roomCode: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        letterSpacing: 2,
    },
    copyButton: {
        padding: 4,
    },
    shareRoomButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 4,
    },
    shareRoomText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#8B5CF6',
    },
    participantsPanel: {
        backgroundColor: '#F9FAFB',
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
    },
    participantsPanelTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 12,
    },
    participantItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        gap: 12,
    },
    participantStatus: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    participantName: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#1F2937',
        flex: 1,
    },
    hostBadge: {
        backgroundColor: '#F59E0B',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    hostBadgeText: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        color: '#FFFFFF',
    },
    filesSection: {
        flex: 1,
        paddingHorizontal: 20,
    },
    filesSectionTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 16,
    },
    filesList: {
        paddingBottom: 20,
        paddingHorizontal: 16,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginTop: 16,
        marginBottom: 8,
    },
    emptyStateDescription: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
    fileItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
    },
    fileIcon: {
        width: 40,
        height: 40,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    fileInfo: {
        flex: 1,
    },
    fileName: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 4,
    },
    fileMetadata: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    fileSender: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#8B5CF6',
    },
    fileDot: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#D1D5DB',
        marginHorizontal: 6,
    },
    fileSize: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
    },
    fileTime: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
    },
    fileActions: {
        flexDirection: 'row',
        gap: 8,
    },
    fileActionButton: {
        width: 32,
        height: 32,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    shareSection: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: 12,
    },
    messageInputContainer: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    messageInput: {
        padding: 16,
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#1F2937',
        textAlignVertical: 'top',
        minHeight: 60,
    },
    shareButton: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    shareButtonDisabled: {
        opacity: 0.7,
    },
    shareGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
    },
    shareButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    shareButtonTextDisabled: {
        color: '#9CA3AF',
    },
    progressBarContainer: {
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBar: {
        height: 6,
        backgroundColor: '#8B5CF6',
        borderRadius: 4,
    },
    fileProgressText: {
        fontSize: 12,
        color: '#6B7280', // Tailwind's gray-500
        marginTop: 4,
        textAlign: 'right',
    },
});