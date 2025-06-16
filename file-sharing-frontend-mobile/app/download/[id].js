import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Download, Eye, Lock, Clock, Shield, File } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useDispatch, useSelector } from 'react-redux';
import { tryDownloadFile } from '../../store-slice/upload-slice';
import { BASE_URL, formatDate, headerConfig } from '../../config';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';

export default function DownloadScreen() {
    const { id } = useLocalSearchParams();
    const [share, setShare] = useState(null);
	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [expirationText, setExpirationText] = useState('');
	const [estimatedTime, setEstimatedTime] = useState(null);
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const {isLoading, downloadingFile,error,message } = useSelector(state => state.upload);
    const dispatch = useDispatch();

    const handlePasswordSubmit = async () => {
        if (password.trim() === '') {
            Alert.alert('Error', 'Please enter the password');
            return;
        }
        if (!share || !share.encrypted) return;
        await dispatch(tryDecryptFile({id,password}))
        dispatch(tryDownloadFile(id));
    };

    const CHUNK_SIZE = 1024 * 1024; // 1MB

    const fetchChunk = async (chunkIndex) => {
        // const header = await headerConfig();
        // console.log("header: ", header)
        const chunkUrl = `${BASE_URL}/upload/download-chunk/${downloadingFile.fileId}/${chunkIndex}`;
        
        console.log(`Fetching chunk ${chunkIndex}...`, chunkUrl);

        try {
            const response = await fetch(chunkUrl);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const arrayBuffer = await response.arrayBuffer();
            return Buffer.from(arrayBuffer);
        } catch (err) {
            console.error(`❌ Failed to fetch chunk ${chunkIndex}:`, err);
            return null;
        }
    };

    const handleDownload = async () => {
        try {
            const fileSize = downloadingFile?.size;

            if (!fileSize || isNaN(fileSize)) {
                Alert.alert("Error", "Invalid file size.");
                return;
            }

            const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
            const fileUri = FileSystem.documentDirectory + downloadingFile.filename;

            // Clean up if file already exists
            await FileSystem.deleteAsync(fileUri, { idempotent: true });

            let fileContent = [];

            for (let i = 0; i < totalChunks; i++) {
                const chunk = await fetchChunk(i);
                if (!chunk) {
                    Alert.alert("Error", `Download failed at chunk ${i + 1}`);
                    return;
                }
                fileContent.push(chunk);
                setDownloadProgress(((i + 1) / totalChunks) * 100);
            }

            const completeBuffer = Buffer.concat(fileContent);

            // Write to file as base64
            await FileSystem.writeAsStringAsync(fileUri, completeBuffer.toString('base64'), {
                encoding: FileSystem.EncodingType.Base64,
            });

            // ✅ File written successfully
            Alert.alert("Download Complete", "File has been downloaded and saved.");
        } catch (error) {
            console.error('❌ Download failed:', error);
            Alert.alert("Download Failed", error.message || "An unexpected error occurred.");
        }
    };

    const checkExpirationTime = async () => {
        setShare(downloadingFile);

        if (!downloadingFile) return;

        if (!downloadingFile.encrypted) {
            setIsUnlocked(true);
        }

        const now = new Date();
        const expiry = new Date(downloadingFile.expiresAt);
        const diffTime = Math.abs(expiry.getTime() - now.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 1) {
            setExpirationText(`Expires in ${diffDays} days`);
        } else {
            const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
            if (diffHours > 1) {
                setExpirationText(`Expires in ${diffHours} hours`);
            } else {
                const diffMinutes = Math.ceil(diffTime / (1000 * 60));
                setExpirationText(`Expires in ${diffMinutes} minutes`);
            }
        }
        
    }
    useEffect(()=>{
        if(downloadingFile){
            checkExpirationTime();
        }
    },[downloadingFile])
    useEffect(() => {
        if(id){
            dispatch(tryDownloadFile(id));
        }else{
            router.replace('(tabs)');
        }
    }, [id]);
    useEffect(() => {
        if(downloadingFile){
            setIsUnlocked(!downloadingFile?.encrypted);
        }
    },[downloadingFile])
    useEffect(()=>{
        if(error){
            setPasswordError(error);
        }
    },[error])
    useEffect(() => {
        if (downloadingFile?.isLocked && downloadingFile?.unlockTime) {
            console.log("Unlock Time: ", downloadingFile.unlockTime);
            const unlockDate = new Date(downloadingFile.unlockTime);
            setUnlockTime(unlockDate);
            let intervalId;
            const updateCountdown = () => {
                const now = new Date();
                const diff = unlockDate.getTime() - now.getTime();

                // If unlock time is in the future, file is locked
                if (diff > 0) {
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                    setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
                    setIsUnlocked(false); // File is still locked
                } else {
                    setUnlockCountdown('Unlocked!');
                    setIsUnlocked(true); // File is now unlocked
                    clearInterval(intervalId);
                }
            };

            updateCountdown(); // Initial call
            intervalId = setInterval(updateCountdown, 1000);

            return () => clearInterval(intervalId);
        }
    }, [downloadingFile]);

    if (!isUnlocked && downloadingFile?.encrypted) {
        return (
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <TouchableOpacity 
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <ArrowLeft color="#1F2937" size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Enter Password</Text>
                    <View style={styles.placeholder} />
                </Animated.View>

                {/* Password Form */}
                <View style={styles.passwordSection}>
                    <Animated.View entering={FadeInUp.delay(400)} style={styles.lockIcon}>
                        <Lock color="#8B5CF6" size={64} />
                    </Animated.View>
                    
                    <Animated.View entering={FadeInUp.delay(600)} style={styles.passwordForm}>
                        <Text style={styles.passwordTitle}>Password Required</Text>
                        <Text style={styles.passwordSubtitle}>
                        This file is password protected. Enter the password to access it.
                        </Text>

                        <View style={styles.inputContainer}>
                            <Lock color="#6B7280" size={20} />
                            <TextInput
                                style={styles.passwordInput}
                                placeholder="Enter password"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                autoCapitalize="none"
                            />
                        </View>

                        <TouchableOpacity style={styles.unlockButton} onPress={handlePasswordSubmit}>
                            <LinearGradient
                                colors={['#8B5CF6', '#3B82F6']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.unlockGradient}
                            >
                                <Text style={styles.unlockButtonText}>Unlock File</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <TouchableOpacity 
                        style={styles.backButton}
                        onPress={() => router.replace('(tabs)')}
                    >
                        <ArrowLeft color="#1F2937" size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Download File</Text>
                    <View style={styles.placeholder} />
                </Animated.View>

                {/* File Info */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.fileInfoSection}>
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.fileInfoGradient}
                    >
                        <View style={styles.fileIconLarge}>
                            <File color="#FFFFFF" size={48} />
                        </View>
                        <Text style={styles.fileName}>{downloadingFile?.filename}</Text>
                        <Text style={styles.fileSize}>{downloadingFile?.size} • {downloadingFile?.type}</Text>
                        <Text style={styles.fileSender}>Shared by {downloadingFile?.userId?.name}</Text>
                    </LinearGradient>
                </Animated.View>

                    {/* Security Info */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.securitySection}>
                    <View style={styles.securityBadges}>
                        {downloadingFile?.encrypted && (
                            <View style={styles.securityBadge}>
                                <Shield color="#10B981" size={16} />
                                <Text style={styles.securityText}>Encrypted</Text>
                            </View>
                        )}
                        <View style={styles.securityBadge}>
                            <Clock color="#F59E0B" size={16} />
                            <Text style={styles.securityText}>Expires in {formatDate(downloadingFile?.expiresAt)}</Text>
                        </View>
                    </View>
                </Animated.View>
                {/* Download Stats */}
                <Animated.View entering={FadeInUp.delay(1000)} style={styles.statsSection}>
                    <View style={styles.statItem}>
                        <Text style={styles.statLabel}>Downloads</Text>
                        <Text style={styles.statValue}>
                        {downloadingFile?.downloadCount} / {downloadingFile?.maxDownloads}
                        </Text>
                    </View>
                    <View style={styles.progressBar}>
                        <View 
                            style={[
                                styles.progressFill, 
                                { width: `${(downloadingFile?.downloadCount / downloadingFile?.maxDownloads) * 100}%` }
                            ]} 
                        />
                    </View>
                </Animated.View>

                {/* Download Button */}
                <Animated.View entering={FadeInDown.delay(1200)} style={styles.actionSection}>
                    <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
                        <LinearGradient
                            colors={['#10B981', '#059669']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.downloadGradient}
                        >
                            <View style={{ alignItems: 'center', width: '100%' }}>
                                <Download color="#FFFFFF" size={20} />
                                <Text style={styles.downloadButtonText}>Download File</Text>

                                {/* Progress bar shown only if download started */}
                                {downloadProgress > 0 && (
                                    <View style={styles.progressBarContainer}>
                                        <View
                                            style={[
                                                styles.progressBarFill,
                                                { width: `${downloadProgress}%` }
                                            ]}
                                        />
                                    </View>
                                )}
                            </View>
                        </LinearGradient>
                    </TouchableOpacity>


                    <Text style={styles.downloadNote}>
                        By downloading, you agree to use these files responsibly and in accordance with applicable laws.
                    </Text>
                </Animated.View>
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
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
    },
    placeholder: {
        width: 40,
    },
    passwordSection: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    lockIcon: {
        marginBottom: 32,
    },
    passwordForm: {
        width: '100%',
        alignItems: 'center',
    },
    passwordTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#1F2937',
        marginBottom: 12,
        textAlign: 'center',
    },
    passwordSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 24,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        marginBottom: 24,
        width: '100%',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    passwordInput: {
        flex: 1,
        marginLeft: 12,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
    },
    unlockButton: {
        borderRadius: 12,
        overflow: 'hidden',
        width: '100%',
    },
    unlockGradient: {
        paddingVertical: 18,
        alignItems: 'center',
    },
    unlockButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    fileInfoSection: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    fileInfoGradient: {
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
    },
    fileIconLarge: {
        width: 80,
        height: 80,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    fileName: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#FFFFFF',
        marginBottom: 8,
        textAlign: 'center',
    },
    fileSize: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 8,
    },
    fileSender: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
    },
    securitySection: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    securityBadges: {
        flexDirection: 'row',
        gap: 12,
        flexWrap: 'wrap',
    },
    securityBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 6,
    },
    securityText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#1F2937',
    },
    contentsSection: {
        marginHorizontal: 20,
        marginBottom: 24,
    },
    sectionTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginBottom: 16,
    },
    fileList: {
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 16,
    },
    fileItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    fileItemInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    fileItemIcon: {
        width: 32,
        height: 32,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    fileItemDetails: {
        flex: 1,
    },
    fileItemName: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
        marginBottom: 2,
    },
    fileItemSize: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
    },
    previewButton: {
        padding: 8,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
    },
    statsSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    statItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    statLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
    },
    statValue: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
    },
    progressBar: {
        height: 8,
        backgroundColor: '#E5E7EB',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#8B5CF6',
        borderRadius: 4,
    },
    actionSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    downloadButton: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
    },
    downloadGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 8,
    },
    downloadButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    downloadNote: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
        lineHeight: 18,
    },
    progressBarContainer: {
        width: '100%',
        height: 10,
        backgroundColor: '#E5E7EB',
        borderRadius: 5,
        marginTop: 12,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#10B981',
        borderRadius: 5,
    },
    downloadButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        marginTop: 4,
    },

    progressBarContainer: {
        height: 6,
        width: '100%',
        backgroundColor: '#D1D5DB',
        borderRadius: 3,
        marginTop: 8,
        overflow: 'hidden',
    },

    progressBarFill: {
        height: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 3,
    },


});