import { useState, useEffect, useRef, memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Dimensions, Platform, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Users, Download, File, Copy, Share2, Wifi, WifiOff, Plus, Eye, Clock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { Buffer } from 'buffer';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useSocket } from '../../../contexts/SocketContext';
import { useToast } from '../../../contexts/ToastContext';
import { formatFileSize } from '../../../config';
import { useAuth } from '../../../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
// const { width } = Dimensions.get('window');

const CHUNK_SIZE_BASE64 = 64 * 1024; // ~64KB base64 chunk size, adjust as needed

export default function LiveRoomScreen() {
	const {user} = useAuth();
    const { id, mode } = useLocalSearchParams();
    const[room, setRoom] = useState(null);
    const { socket } = useSocket();
    const [message, setMessage] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [showParticipants, setShowParticipants] = useState(false)
    const [roomId,setRoomId] = useState('');
    const [showUploading, setShowUploading] = useState(true);
    const [showShared, setShowShared] = useState(true);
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
        if (socket && roomId) {
            socket.on('room-users', (data)=>{
                setUsers(data)
            });
            socket.on('file-all', async ({ filesArray }) => {
                console.log('receivedFiles:', filesArray?.length);

                const settingFiles = await Promise.all(
                    filesArray.map(async (file) => {
                        const { fileId, name, type, size, chunks, senderName } = file;

                        // Ensure all chunks are Uint8Array
                        const normalizedChunks = chunks.map(chunk => {
                            if (chunk instanceof Uint8Array) return chunk;
                            if (chunk && chunk.type === 'Buffer' && Array.isArray(chunk.data)) {
                                return new Uint8Array(chunk.data);
                            }
                            console.warn('Unknown chunk format, skipping', chunk);
                            return new Uint8Array(); // fallback
                        });

                        const totalSize = normalizedChunks.reduce((acc, curr) => acc + curr.byteLength, 0);
                        const diff = Math.abs(totalSize - size);
                        if (diff > 5) {
                            console.warn(`⚠️ Size Mismatch: Expected ${size}, got ${totalSize} (diff: ${diff})`);
                        }

                        let uri = '';
                        if (Platform.OS === 'web') {
                            const blob = new Blob(normalizedChunks, { type: type || 'application/octet-stream' });
                            uri = URL.createObjectURL(blob);
                        } else {
                            const combined = new Uint8Array(totalSize);
                            let offset = 0;
                            for (const chunk of normalizedChunks) {
                                combined.set(chunk, offset);
                                offset += chunk.byteLength;
                            }
                            const base64 = Buffer.from(combined).toString('base64');
                            const filePath = FileSystem.documentDirectory + name;
                            await FileSystem.writeAsStringAsync(filePath, base64, { encoding: FileSystem.EncodingType.Base64 });
                            uri = filePath;
                        }

                        return {
                            fileId,
                            name,
                            type,
                            size: totalSize,
                            uri,
                            senderName: senderName || 'Unknown',
                        };
                    })
                );

                setReceivedFiles(settingFiles);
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
            socket.on('file-meta', ({ fileId, ...meta }) => {
                if (!fileId || !meta?.name) return;
                incomingFilesMeta.current.set(fileId, meta);
                incomingChunksMap.current.set(fileId, []);
            });

            socket.on('file-chunk', ({ fileId, chunk }) => {
                const chunks = incomingChunksMap.current.get(fileId);
                if (!chunks) return;

                if (typeof chunk === 'string') {
                    // chunk is base64 string (native)
                    chunks.push(chunk);
                } else if (chunk instanceof ArrayBuffer || chunk instanceof Uint8Array) {
                    // chunk is binary data (web)
                    chunks.push(new Uint8Array(chunk));
                } else {
                    console.warn('Unknown chunk type received:', typeof chunk);
                }
            });


            socket.on('file-end', async ({ fileId }) => {
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);

                if (!meta || !chunks) return;

                let fileUri = '';

                if (Platform.OS !== 'web') {
                    // Native: chunks might be base64 strings or Uint8Arrays
                    let base64Data = '';

                    if (typeof chunks[0] === 'string') {
                    // chunks are base64 strings, just join
                    base64Data = chunks.join('');
                    } else {
                    // chunks are Uint8Array, convert each to base64 and join
                    base64Data = chunks.map(chunk => Buffer.from(chunk).toString('base64')).join('');
                    }

                    const totalBytes = (base64Data.length * 3) / 4;
                    if (totalBytes !== meta.size) {
                    console.warn(`Mismatch: Expected ${meta.size}, received approx ${totalBytes}`);
                    }

                    const filePath = FileSystem.documentDirectory + meta.name;
                    await FileSystem.writeAsStringAsync(filePath, base64Data, {
                    encoding: FileSystem.EncodingType.Base64,
                    });
                    fileUri = filePath;

                } else {
                    // Web: chunks expected to be Uint8Array or ArrayBuffer
                    // Normalize chunks to Uint8Array
                    const typedChunks = chunks.map(chunk =>
                    chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk)
                    );

                    const totalBytes = typedChunks.reduce((sum, c) => sum + c.byteLength, 0);
                    if (totalBytes !== meta.size) {
                    console.warn(`Mismatch: Expected ${meta.size}, received ${totalBytes}`);
                    }

                    // Merge all chunks into one Uint8Array
                    const merged = new Uint8Array(totalBytes);
                    let offset = 0;
                    for (const chunk of typedChunks) {
                    merged.set(chunk, offset);
                    offset += chunk.byteLength;
                    }

                    const blob = new Blob([merged], { type: meta.type || 'application/octet-stream' });
                    fileUri = URL.createObjectURL(blob);
                }

                setReceivedFiles(prev => {
                    if (prev.some(f => f.fileId === fileId)) return prev;
                    return [
                    ...prev,
                    {
                        fileId,
                        name: meta.name,
                        type: meta.type,
                        size: meta.size,
                        uri: fileUri,
                        senderName: meta.senderName || 'Unknown',
                    },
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
                socket.off('file-all');
            };
        }
    }, [socket,roomId,id]);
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
                base64: true, // get base64 directly if possible
            });

            if (!result.canceled) {
                for (const asset of result.assets) {
                    const file = asset;
                    const fileId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

                    setUploadingFiles(prev => [
                    ...prev,
                    { name: file.name, size: file.size, progress: 0 },
                    ]);

                    // Send file meta
                    socket.emit('file-meta', {
                    roomId,
                    fileId,
                    senderName: user?.name || 'Unknown',
                    name: file.name,
                    size: file.size,
                    type: file.mimeType || 'application/octet-stream',
                    });

                    // If DocumentPicker provides base64 directly, use it; else read manually
                    let base64File = file.base64;
                    if (!base64File) {
                        base64File = await FileSystem.readAsStringAsync(file.uri, {
                            encoding: FileSystem.EncodingType.Base64,
                        });
                    }

                    let offset = 0;
                    while (offset < base64File.length) {
                    const chunkBase64 = base64File.slice(offset, offset + CHUNK_SIZE_BASE64);

                    socket.emit('file-chunk', {
                        roomId,
                        fileId,
                        chunk: chunkBase64, // send as base64 string
                    });

                    offset += CHUNK_SIZE_BASE64;

                    // Update progress
                    const percent = Math.min((offset / base64File.length) * 100, 100);
                        setUploadingFiles(prev =>
                            prev.map(f => (f.name === file.name ? { ...f, progress: percent } : f))
                        );
                    }

                    socket.emit('file-end', { roomId, fileId });

                    setUploadingFiles(prev => prev.filter(f => f.name !== file.name));
                }
            }
        } catch (err) {
            console.error('File upload error:', err);
            toast('error', 'Failed', `Failed to share files: ${err.message}`);
        } finally {
            setIsUploading(false);
        }
    };
    console.log("receivedFiles:", receivedFiles.length, receivedFiles);
    /* const handleShareFiles = async () => {
        try {
            if(!socket){
                toast('error', 'Failed', 'Socket not connected');
                return;
            }
            setIsUploading(true);

            const result = await DocumentPicker.getDocumentAsync({
                multiple: true,
                copyToCacheDirectory: true,
            });

            if (!result.canceled) {
                for (const asset of result.assets) {
                    const file = asset;
                    const fileId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

                    // Track progress
                    setUploadingFiles(prev => [
                        ...prev,
                        { name: file.name, size: file.size, progress: 0 }
                    ]);

                    // Send file meta
                    socket.emit('file-meta', {
                        roomId,
                        fileId,
						senderName:user?.name || 'Unknown',
                        name: file.name,
                        size: file.size,
                        uri: file.uri,
                        type: file.mimeType || 'application/octet-stream',
                    });

                    // Read file in chunks from file.uri
                    const fileUri = file.uri;
                    let offset = 0;

                    while (offset < file.size) {
                        const length = Math.min(CHUNK_SIZE, file.size - offset);
                        const chunk = await FileSystem.readAsStringAsync(fileUri, {
                            encoding: FileSystem.EncodingType.Base64,
                            position: offset,
                            length,
                        });

                        const binaryChunk = Buffer.from(chunk, 'base64'); // Convert base64 to Uint8Array
                        socket.emit('file-chunk', {
                            roomId,
                            fileId,
                            chunk: binaryChunk,
                        });

                        offset += CHUNK_SIZE;

                        // Update progress
                        const percent = Math.min((offset / file.size) * 100, 100);
                        setUploadingFiles(prev =>
                            prev.map(f => f.name === file.name ? { ...f, progress: percent } : f)
                        );
                    }

                    socket.emit('file-end', { roomId, fileId });

                    setUploadingFiles(prev => prev.filter(f => f.name !== file.name));
                }

                setMessage('');
            }
        } catch (err) {
            console.error('File upload error:', err);
            // Alert.alert('Error', 'Failed to share files');
            toast('error', 'Failed', `Failed to share files: ${err.message}`);
        } finally {
            setIsUploading(false);
        }
    }; */
    const handleDownloadFile = async (file) => {
        console.log("file To download:", file);
		/* try {
			const { status } = await MediaLibrary.requestPermissionsAsync();
			if (status !== 'granted') {
				toast('warning', 'Permission Needed', 'Media library permission is required.');
				return;
			}

			const sourceUri = file.uri;
			const originalFilename = file.name || sourceUri.split('/').pop();
			const destUri = FileSystem.documentDirectory + Date.now() + '_' + originalFilename;
			console.log("Destination URI:", destUri,sourceUri,originalFilename);
			if (sourceUri !== destUri) {
				await FileSystem.copyAsync({ from: sourceUri, to: destUri });
			}
			
			await FileSystem.copyAsync({ from: sourceUri, to: destUri });
			const info = await FileSystem.getInfoAsync(destUri);
			console.log('Copied file info:', info);
			if (!info.exists) throw new Error('File copy failed');

			// Now create the asset (moves file to shared storage)
			const asset = await MediaLibrary.createAssetAsync(destUri);
			await MediaLibrary.createAlbumAsync('BeamDrop Downloads', asset, false);

			toast('success', 'File Saved', 'Saved to media library!');
		} catch (error) {
			console.error('Saving failed', error);
			toast('error', 'Save Failed', error.message || 'Could not save the file.');
		} */
		/* try {
			if (await Sharing.isAvailableAsync()) {
				await Sharing.shareAsync(file.uri);
			} else {
				toast('success', 'Download Complete', `File saved to: ${file.uri}`);
			}
		} catch (error) {
			console.error('Saving failed', error);
			toast('error','Save Failed', error.message || 'Could not save the file.');
		} */
        try {
            if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
                await Sharing.shareAsync(file.uri);
            } else if (Platform.OS === 'web') {
                // On web, trigger download via anchor element
                const link = document.createElement('a');
                link.href = file.uri;
                link.download = file.name;
                document.body.appendChild(link);
                link.click();
                link.remove();
            } else {
                toast('success', 'Download Complete', `File saved to: ${file.uri}`);
            }
        } catch (error) {
            console.error('Saving failed', error);
            toast('error', 'Save Failed', error.message || 'Could not save the file.');
        }
    };


    const handleCopyRoomCode = () => {
        // In a real app, this would copy to clipboard
        Clipboard.setString(roomId);
        toast('success', 'Room Code Copied', `Room code ${roomId} copied to clipboard`);
    };
	console.log("Receving Items: ",receivedFiles.length)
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
                    onPress={() => handleDownloadFile(item)}
                >
                    <Download color="#10B981" size={16} />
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
                        <RenderFileItem item={item} index={index} />
                    )}
                    showsVerticalScrollIndicator={false}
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