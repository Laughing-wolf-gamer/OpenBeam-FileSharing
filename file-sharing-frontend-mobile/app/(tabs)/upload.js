import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Share, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Upload, File, Settings, Lock, Clock, QrCode, Share2, X, UploadCloud } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import Animated, { FadeInUp, SlideInDown } from 'react-native-reanimated';
import { useToast } from '../../contexts/ToastContext';
import { fileExpires, generateId, getExpiresTime } from '../../config';
import { useUploading } from '../../contexts/UploadingContext';
import { router } from 'expo-router';
export default function UploadScreen() {
    const{toast} = useToast();
    const [files, setFiles] = useState([]);
    const[isLocked,setIsLocked] = useState(false);
    const[unlockTime,setUnlockTime] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    const [note, setNote] = useState('');
    const [expiration, setExpiration] = useState('60m'); // days
    const [isLoading, setIsLoading] = useState(false);
    const[sendingEmail,setSendingEmail] = useState('')
    const {
        // uploadFile,
        // uploadChunks,
        uploadMultipleFilesChunk,
        uploadMultipleFilesChunked,
        handleMerge,
        uploadProgress,
        mergeProgress,
        uploading
    } = useUploading();
    const pickFiles = async () => {
        try {
        const result = await DocumentPicker.getDocumentAsync({
            multiple: true,
            copyToCacheDirectory: true,
        });

        if (!result.canceled) {
            const newFiles = result.assets.map(asset => ({
                id: generateId(),
                name: asset.name,
                size: asset.size || 0,
                type: asset.mimeType || 'unknown',
                uri: asset.uri,
                progress: 0,          // New
                status: 'pending',    // New
                shareUrl:'',
            }));
            setFiles(prev => [...prev, ...newFiles]);
        }
        } catch (error) {
            Alert.alert('Error', 'Failed to pick files');
        }
    };

    const removeFile = (index) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (files.length === 0) return;

        setIsLoading(true);

        try {
            if (isLocked && unlockTime) {
                const unlockDate = new Date(unlockTime);
                const expiresAt = getExpiresTime(expiration);
                if (expiresAt.getTime() <= unlockDate.getTime()) {
                    toast("error", 'Failed', "Expiration time must be later than the unlock time.");
                    return;
                }
            }

            const shareId = generateId();
            const expiresAt = getExpiresTime(expiration);

            const shareDetails = {
                id: shareId,
                // file: files,
                sendingEmail,
                note: note.trim() || '',
                createdAt: Date.now(),
                expiresAt: expiresAt.getTime(),
                downloadCount: 0,
                encrypted: isEncrypted,
                password: isEncrypted ? password : '',
                isLocked: isLocked,
                unlockTime: isLocked ? unlockTime : null,
            };

            const updatedFiles = [...files];
            await uploadMultipleFilesChunked(files, shareDetails, (fileIndex, chunkIndex, totalChunks, percent) => {
                console.log("File: ",files);
                console.log(`Uploaded File ${fileIndex + 1}, Chunk ${chunkIndex + 1}/${totalChunks} progress: ${percent}%`);
                updatedFiles[fileIndex].progress = percent;
                updatedFiles[fileIndex].status = percent >= 100 ? 'complete' : 'uploading';
                setFiles([...updatedFiles]);
            });

        } catch (error) {
            console.error('Error processing files:', error);
            toast('error', 'Upload Failed', error.message);
        } finally {
            setIsLoading(false);
        }
    };
    const moveToSharePage = (shareId) => {
        router.push(`/share/${shareId}`);
    }
    const isUploading = files.some(file => file.status === 'uploading');

    /* const handleSubmit = async (e) => {
        e.preventDefault();
        if (files.length === 0) return;
        
        setIsLoading(true);
        
        try {
            if (isLocked && unlockTime) {
                const unlockDate = new Date(unlockTime);
                const expiresAt = getExpiresTime(expiration);

                if (expiresAt.getTime() <= unlockDate.getTime()) {
                    toast("error",'Failed', "Expiration time must be later than the unlock time.");
                    return;
                }
            }
            let mergedFile = files;
            console.log("Merged file: ",mergedFile);
            // Create a random ID for the share
            const shareId = generateId();
            
            // Calculate expiration date
            const expiresAt = getExpiresTime(expiration);
            
            // Create share object
            const shareDetails = {
                id: shareId,
                file:mergedFile,
                sendingEmail,
                note: note.trim() || '',
                createdAt: Date.now(),
                expiresAt: expiresAt.getTime(),
                downloadCount: 0,
                encrypted: isEncrypted,
                password: isEncrypted ? password : '',
                isLocked: isLocked,
                unlockTime: isLocked ? unlockTime : null,
            };            
            const response = await uploadMultipleFilesChunked(files, shareDetails, (fileIndex, chunkIndex, totalChunks, percent) => {
                console.log(`Uploaded File ${fileIndex + 1}, Chunk ${chunkIndex + 1}/${totalChunks} progress: ${percent}%`);
            })
        } catch (error) {
            console.error('Error processing files:', error);
            toast('error','failed',error.message)
            // Handle error
        } finally {
            setIsLoading(false);
        }
    }; */
    
    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Upload Files</Text>
                    <TouchableOpacity 
                        onPress={() => setShowSettings(!showSettings)}
                        style={styles.settingsButton}
                    >
                        <Settings color="#6B7280" size={24} />
                    </TouchableOpacity>
                </View>

                {/* Settings Panel */}
                {showSettings && (
                    <Animated.View entering={SlideInDown} style={styles.settingsPanel}>
                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Lock color="#8B5CF6" size={20} />
                                <Text style={styles.settingLabel}>Client-side Encryption</Text>
                            </View>
                            <TouchableOpacity 
                                onPress={() => setIsEncrypted(!isEncrypted)}
                                style={[styles.toggle, isEncrypted && styles.toggleActive]}
                            >
                                <View style={[styles.toggleButton, isEncrypted && styles.toggleButtonActive]} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Clock color="#8B5CF6" size={20} />
                                <Text style={styles.settingLabel}>Expiry</Text>
                            </View>
                            <View style={styles.expiryOptions}>
                                {fileExpires.map((option) => (
                                    <TouchableOpacity
                                        key={option.value}
                                        onPress={() => setExpiration(option.value)}
                                        style={[
                                            styles.expiryOption,
                                            expiration === option.value && styles.expiryOptionActive
                                        ]}
                                    >
                                        <Text style={[
                                            styles.expiryOptionText,
                                            expiration === option.value && styles.expiryOptionTextActive
                                        ]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View style={styles.settingRow}>
                        <TextInput
                            style={styles.passwordInput}
                            placeholder="Optional password"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                        </View>
                    </Animated.View>
                )}

                {/* Upload Area */}
                <Animated.View entering={FadeInUp.delay(200)}>
                    <TouchableOpacity style={styles.uploadArea} onPress={pickFiles}>
                        <LinearGradient
                        colors={['#F3F4F6', '#FFFFFF']}
                        style={styles.uploadGradient}
                        >
                        <Upload color="#8B5CF6" size={48} strokeWidth={1.5} />
                            <Text style={styles.uploadTitle}>Tap to select files</Text>
                            <Text style={styles.uploadSubtitle}>
                                Or drag and drop files here
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>

                {/* File List */}
                {files.map((file, index) => (
                    <View key={index} style={styles.fileItem}>
                        <View style={styles.fileIcon}>
                            <File color="#8B5CF6" size={24} />
                        </View>

                        <View style={styles.fileInfo}>
                            <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                            <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>

                            <View style={styles.progressBarContainer}>
                                <View style={[styles.progressBar, { width: `${file.progress || 0}%` }]} />
                                <Text style={styles.fileProgressText}>{file.progress || 0}%</Text>
                            </View>

                            <Text style={styles.fileStatusText}>
                                {file.status === 'complete' ? '✅ Complete' : file.status === 'uploading' ? '⬆️ Uploading...' : '🕓 Pending'}
                            </Text>

                            {file.status === 'complete' && (
                                <TouchableOpacity
                                    onPress={() => moveToSharePage(file.id)}
                                    style={styles.shareButton}
                                >
                                    <Share2 color="#8B5CF6" size={16} />
                                    <Text style={styles.shareButtonText}>Share</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        {
                            file.status === 'uploading' && (
                                <ActivityIndicator size="small" color="#8B5CF6" />
                            )
                        }
                        <TouchableOpacity onPress={() => removeFile(index)} style={styles.removeButton}>
                            <X color="#EF4444" size={20} />
                        </TouchableOpacity>
                    </View>

                ))}


                {/* Message Input */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.messageSection}>
                    <Text style={styles.messageLabel}>Add a message (optional)</Text>
                    <TextInput
                        style={styles.messageInput}
                        placeholder="Add a note for the recipient..."
                        value={note}
                        onChangeText={setNote}
                        multiline
                        numberOfLines={3}
                    />
                </Animated.View>

                {/* Generate Link Button */}
                <Animated.View entering={FadeInUp.delay(800)} style={styles.actionSection}>
                    <TouchableOpacity 
                        style={[
                            styles.generateButton, 
                            (files.length === 0 || isUploading) && styles.generateButtonDisabled
                        ]}
                        onPress={handleSubmit}
                        disabled={files.length === 0 || isUploading}
                    >
                        <LinearGradient
                            colors={['#8B5CF6', '#3B82F6']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.generateGradient}
                        >
                            <UploadCloud color="#8B5CF6" size={20} />
                            <Text style={styles.generateButtonText}>
                                {isUploading ? 'Uploading...' : 'Upload'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>

                </Animated.View>

                {/* Features */}
                <View style={styles.features}>
                    <View style={styles.featureItem}>
                        <QrCode color="#10B981" size={16} />
                        <Text style={styles.featureText}>QR Code Sharing</Text>
                    </View>
                    <View style={styles.featureItem}>
                        <Lock color="#10B981" size={16} />
                        <Text style={styles.featureText}>End-to-End Encrypted</Text>
                    </View>
                    <View style={styles.featureItem}>
                        <Clock color="#10B981" size={16} />
                        <Text style={styles.featureText}>Auto Expiry</Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 28,
        color: '#1F2937',
    },
    settingsButton: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: '#F9FAFB',
    },
    settingsPanel: {
        backgroundColor: '#F9FAFB',
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
    },
    settingRow: {
        marginBottom: 20,
    },
    settingInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 12,
    },
    settingLabel: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
    },
    toggle: {
        width: 50,
        height: 30,
        backgroundColor: '#E5E7EB',
        borderRadius: 15,
        padding: 2,
    },
    toggleActive: {
        backgroundColor: '#8B5CF6',
    },
    toggleButton: {
        width: 26,
        height: 26,
        backgroundColor: '#FFFFFF',
        borderRadius: 13,
    },
    toggleButtonActive: {
        transform: [{ translateX: 20 }],
    },
    expiryOptions: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    expiryOption: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    expiryOptionActive: {
        backgroundColor: '#8B5CF6',
        borderColor: '#8B5CF6',
    },
    expiryOptionText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    expiryOptionTextActive: {
        color: '#FFFFFF',
    },
    passwordInput: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    uploadArea: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    uploadGradient: {
        borderRadius: 16,
        padding: 40,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#E5E7EB',
        borderStyle: 'dashed',
    },
    uploadTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginTop: 16,
        marginBottom: 8,
    },
    uploadSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    fileList: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    fileListTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 16,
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
    fileSize: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    removeButton: {
        padding: 4,
    },
    messageSection: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    messageLabel: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 12,
    },
    messageInput: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        textAlignVertical: 'top',
        minHeight: 80,
    },
    actionSection: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    generateButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    generateButtonDisabled: {
        opacity: 0.5,
    },
    generateGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 8,
    },
    generateButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    features: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginHorizontal: 20,
        marginBottom: 40,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    featureText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#10B981',
    },
    progressBarContainer: {
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 4,
        marginTop: 4,
        marginBottom: 2,
        width: '100%',
    },
    progressBar: {
        height: '100%',
        backgroundColor: '#8B5CF6',
        borderRadius: 4,
    },
    fileProgressText:{
        fontSize: 12,
        color: '#6B7280',
    },
    fileStatusText: {
        fontSize: 12,
        color: '#6B7280',
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 8,
    },

    shareButtonText: {
        color: '#3B82F6',
        fontSize: 14,
        marginLeft: 4,
        fontWeight: '500',
    },


});