import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Users, Send, Download, File, Copy, Share2, Wifi, WifiOff, Plus, X, Eye, Clock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import Animated, { FadeInUp, FadeInDown, SlideInRight, SlideOutRight } from 'react-native-reanimated';
// import { io, Socket } from 'socket.io-client';

const { width } = Dimensions.get('window');


export default function LiveRoomScreen() {
    const { id, mode, name } = useLocalSearchParams();
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [roomData, setRoomData] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [message, setMessage] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [showParticipants, setShowParticipants] = useState(false);
    const socketRef = useRef(null);

    const roomId = Array.isArray(id) ? id[0] : id;
    const isHost = mode === 'host';
    const userName = Array.isArray(name) ? name[0] : name || 'Anonymous';

    useEffect(() => {
        // Initialize Socket.IO connection
        const newSocket = io('ws://localhost:3001', {
            transports: ['websocket'],
            timeout: 5000,
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        // Connection events
        newSocket.on('connect', () => {
        setIsConnected(true);
        
        // Join room
        if (isHost) {
            newSocket.emit('create-room', { roomId, userName });
        } else {
            newSocket.emit('join-room', { roomId, userName });
        }
        });

        newSocket.on('disconnect', () => {
        setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            setIsConnected(false);
            Alert.alert('Connection Error', 'Unable to connect to the server. Please try again.');
        });

        // Room events
        newSocket.on('room-created', (data) => {
        setRoomData(data);
        const user = data.participants.find(p => p.name === userName);
        setCurrentUser(user || null);
        });

        newSocket.on('room-joined', (data) => {
        setRoomData(data);
        const user = data.participants.find(p => p.name === userName);
        setCurrentUser(user || null);
        });

        newSocket.on('room-updated', (data) => {
        setRoomData(data);
        });

        newSocket.on('participant-joined', (participant) => {
        setRoomData(prev => prev ? {
            ...prev,
            participants: [...prev.participants, participant]
        } : null);
        });

        newSocket.on('participant-left', (participantId) => {
        setRoomData(prev => prev ? {
            ...prev,
            participants: prev.participants.filter(p => p.id !== participantId)
        } : null);
        });

        newSocket.on('file-shared', (file) => {
        setRoomData(prev => prev ? {
            ...prev,
            files: [...prev.files, file]
        } : null);
        });

        newSocket.on('room-not-found', () => {
        Alert.alert('Room Not Found', 'The room you\'re trying to join doesn\'t exist.');
        router.back();
        });

        newSocket.on('room-full', () => {
        Alert.alert('Room Full', 'This room has reached its maximum capacity.');
        router.back();
        });

        return () => {
            newSocket.disconnect();
        };
    }, [roomId, isHost, userName]);

    const handleLeaveRoom = () => {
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
                    router.back();
                }
                },
            ]
        );
    };

    const handleShareFiles = async () => {
        try {
        setIsUploading(true);
        const result = await DocumentPicker.getDocumentAsync({
            multiple: true,
            copyToCacheDirectory: true,
        });

        if (!result.canceled && currentUser) {
            for (const asset of result.assets) {
            const fileData = {
                id: Math.random().toString(36).substring(2, 15),
                name: asset.name,
                size: asset.size || 0,
                type: asset.mimeType || 'unknown',
                senderId: currentUser.id,
                senderName: currentUser.name,
                timestamp: new Date().toISOString(),
                isUploading: true,
            };

            // Emit file to room
            socket?.emit('share-file', {
                roomId,
                file: fileData,
                message: message.trim() || undefined,
            });
            }
            
            setMessage('');
        }
        } catch (error) {
        Alert.alert('Error', 'Failed to share files');
        } finally {
        setIsUploading(false);
        }
    };

    const handleDownloadFile = (file) => {
        Alert.alert(
        'Download File',
        `Download ${file.name}?`,
        [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Download', onPress: () => {
            // In a real app, this would trigger the actual download
            Alert.alert('Download Started', `${file.name} is being downloaded.`);
            }},
        ]
        );
    };

    const handleCopyRoomCode = () => {
        // In a real app, this would copy to clipboard
        Alert.alert('Room Code Copied', `Room code ${roomId} copied to clipboard`);
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    };

    if (!roomData) {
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
                            {isConnected ? 'Setting up your live sharing session' : 'Connecting to server...'}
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
                    {isConnected ? (
                    <Wifi color="#10B981" size={16} />
                    ) : (
                    <WifiOff color="#EF4444" size={16} />
                    )}
                    <Text style={[
                    styles.connectionText,
                    { color: isConnected ? '#10B981' : '#EF4444' }
                    ]}>
                    {isConnected ? 'Connected' : 'Disconnected'}
                    </Text>
                </View>
                </View>

                <TouchableOpacity 
                style={styles.participantsButton}
                onPress={() => setShowParticipants(!showParticipants)}
                >
                <Users color="#6B7280" size={24} />
                <Text style={styles.participantCount}>{roomData.participants.length}</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Room Info */}
            <Animated.View entering={FadeInUp.delay(400)} style={styles.roomInfo}>
                <LinearGradient
                colors={['#F3F4F6', '#FFFFFF']}
                style={styles.roomInfoGradient}
                >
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

            {/* Participants Panel */}
            {showParticipants && (
                <Animated.View 
                entering={SlideInRight} 
                exiting={SlideOutRight}
                style={styles.participantsPanel}
                >
                <Text style={styles.participantsPanelTitle}>Participants</Text>
                {roomData.participants.map((participant, index) => (
                    <View key={participant.id} style={styles.participantItem}>
                    <View style={[
                        styles.participantStatus,
                        { backgroundColor: participant.isOnline ? '#10B981' : '#EF4444' }
                    ]} />
                    <Text style={styles.participantName}>{participant.name}</Text>
                    {participant.isHost && (
                        <View style={styles.hostBadge}>
                        <Text style={styles.hostBadgeText}>Host</Text>
                        </View>
                    )}
                    </View>
                ))}
                </Animated.View>
            )}

            {/* Files Section */}
            <View style={styles.filesSection}>
                <Text style={styles.filesSectionTitle}>
                Shared Files ({roomData.files.length})
                </Text>
                
                <ScrollView style={styles.filesList} showsVerticalScrollIndicator={false}>
                {roomData.files.length === 0 ? (
                    <Animated.View entering={FadeInUp.delay(600)} style={styles.emptyState}>
                    <File color="#D1D5DB" size={48} />
                    <Text style={styles.emptyStateTitle}>No files shared yet</Text>
                    <Text style={styles.emptyStateDescription}>
                        Share files with the room to get started
                    </Text>
                    </Animated.View>
                ) : (
                    roomData.files.map((file, index) => (
                    <Animated.View 
                        key={file.id}
                        entering={FadeInUp.delay(600 + index * 100)}
                        style={styles.fileItem}
                    >
                        <View style={styles.fileIcon}>
                        <File color="#8B5CF6" size={20} />
                        </View>
                        
                        <View style={styles.fileInfo}>
                        <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                        <View style={styles.fileMetadata}>
                            <Text style={styles.fileSender}>by {file.senderName}</Text>
                            <Text style={styles.fileDot}>•</Text>
                            <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                            <Text style={styles.fileDot}>•</Text>
                            <Text style={styles.fileTime}>{formatTime(file.timestamp)}</Text>
                        </View>
                        </View>

                        <View style={styles.fileActions}>
                        <TouchableOpacity 
                            style={styles.fileActionButton}
                            onPress={() => handleDownloadFile(file)}
                        >
                            <Download color="#10B981" size={16} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.fileActionButton}>
                            <Eye color="#6B7280" size={16} />
                        </TouchableOpacity>
                        </View>
                    </Animated.View>
                    ))
                )}
                </ScrollView>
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
                    <Text style={[
                    styles.shareButtonText,
                    isUploading && styles.shareButtonTextDisabled
                    ]}>
                    {isUploading ? 'Sharing...' : 'Share Files'}
                    </Text>
                </LinearGradient>
                </TouchableOpacity>
            </Animated.View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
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
        flex: 1,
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
});