import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Download, Lock, Clock, Shield, File } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../../store-slice/upload-slice';
import { formatFileSize } from '../../config';
import { useToast } from '../../contexts/ToastContext';
import { startDownloadInChunks } from '../../config/fileUtils';
export default function DownloadScreen() {
    const { id } = useLocalSearchParams();
    const [share, setShare] = useState(null);
	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [expirationText, setExpirationText] = useState('');
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const {downloadingFile,error } = useSelector(state => state.upload);

    const dispatch = useDispatch();
    const {toast} = useToast();

    const handlePasswordSubmit = async () => {
        if (password.trim() === '') {
            toast('error','Error', 'Please enter the password');
            return;
        }
        if (!share || !share.encrypted) return;
        if(password !== share.password){
            setIsUnlocked(true);
            setPasswordError('');
        }else{
            toast('error','Error', 'Incorrect password');
            setPasswordError('Incorrect password');
            setIsUnlocked(false);
        }
        // await dispatch(tryDecryptFile({id,password}))
        // dispatch(tryDownloadFile(id));
    };
    
    const handleDownload = async () => {
        await startDownloadInChunks(downloadingFile,setDownloadProgress,(type,title,message) => {
            // Alert.alert(title, message);
            toast(type, title, message);
        });
    };

    const checkExpirationTime = async () => {
        setShare(downloadingFile);

        if (!downloadingFile) return;

        // setIsUnlocked(downloadingFile.encrypted);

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
        if (!downloadingFile?.expiresAt) return;

        const updateCountdown = () => {
            const now = new Date();
            const expiry = new Date(downloadingFile.expiresAt);
            const diffMs = expiry - now;

            if (diffMs <= 0) {
                setExpirationText("");
                return;
            }

            const totalSeconds = Math.floor(diffMs / 1000);
            const days = Math.floor(totalSeconds / (60 * 60 * 24));
            const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
            const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
            const seconds = totalSeconds % 60;

            let text = "Expires in ";
            if (days > 0) text += `${days} d${days > 1 ? 's' : ''} `;
            if (hours > 0 || days > 0) text += `${hours} h${hours !== 1 ? 's' : ''} `;
            if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} m${minutes !== 1 ? 's' : ''} `;
            text += `${seconds} s${seconds !== 1 ? 's' : ''}`;

            setExpirationText(text.trim());
        };

        updateCountdown(); // Run immediately on mount
        const interval = setInterval(updateCountdown, 1000);

        return () => clearInterval(interval);
    }, [downloadingFile?.expiresAt]);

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

    const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };
    if (!isUnlocked) {
        return (
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <TouchableOpacity 
                        style={styles.backButton}
                        onPress={handleGoBack}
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
                        <Animated.View entering={FadeInUp.delay(700)} style={styles.expirationTimerContainer}>
                            <Clock color="#F59E0B" size={16} />
                            <Text style={styles.expirationText}>{expirationText}</Text>
                        </Animated.View>

                        <TouchableOpacity style={styles.unlockButton} 
                            disabled={(unlockTime && unlockCountdown !== 'Unlocked!') || downloadProgress > 0 && downloadProgress < 100 }
                            onPress={handlePasswordSubmit}>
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
                    {/* {
                        passwordError && <Text style={styles.errorText}>{passwordError}</Text>
                    } */}
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
                        <ArrowLeft color="#1F2937" size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Download File</Text>
                    <View style={styles.placeholder} />
                </Animated.View>

                {/* File Card */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.fileCard}>
                    <LinearGradient colors={['#8B5CF6', '#3B82F6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fileGradient}>
                        <View style={styles.fileTopRow}>
                            <View style={styles.fileIconContainer}>
                                <File color="#FFFFFF" size={36} />
                            </View>
                            <View style={styles.fileMeta}>
                                <Text style={styles.fileName} numberOfLines={1}>{downloadingFile?.filename}</Text>
                                <Text style={styles.fileSize}>{formatFileSize(downloadingFile?.size)} • {downloadingFile?.type}</Text>
                                <Text style={styles.fileSender}>By {downloadingFile?.userId ? downloadingFile?.userId?.name : "UNKNOWN"}</Text>
                            </View>
                        </View>

                        {downloadingFile?.isLocked && !isUnlocked && (
                            <Text style={styles.lockedText}>🔒 Unlocks in {unlockCountdown}</Text>
                        )}
                        {isUnlocked && (
                            <Text style={styles.unlockedText}>✅ File Unlocked</Text>
                        )}
                    </LinearGradient>
                </Animated.View>

                {/* Security Badges */}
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
                            <Text style={styles.securityText}>{expirationText}</Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Download Stats */}
                <Animated.View entering={FadeInUp.delay(1000)} style={styles.statsSection}>
                    <View style={styles.statRow}>
                        <Text style={styles.statLabel}>Total Downloads</Text>
                        <Text style={styles.statValue}>{downloadingFile?.downloadCount}</Text>
                    </View>

                    {downloadProgress > 0 && (
                        <View style={styles.progressWrapper}>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressIndicator, { width: `${downloadProgress}%` }]} />
                        </View>
                        <Text style={styles.progressText}>{Math.round(downloadProgress)}%</Text>
                        </View>
                    )}

                    <View style={styles.statRow}>
                        <Text style={styles.statLabel}>Expires in</Text>
                        <Text style={styles.statValue}>{expirationText}</Text>
                    </View>
                </Animated.View>

                {/* Action Button */}
                <Animated.View entering={FadeInDown.delay(1200)} style={styles.actionSection}>
                    <TouchableOpacity
                        disabled={(unlockTime && unlockCountdown !== 'Unlocked!') || (downloadProgress > 0 && downloadProgress < 100)}
                        style={[
                            styles.downloadButton,
                            ((unlockTime && unlockCountdown !== 'Unlocked!') || (downloadProgress > 0 && downloadProgress < 100)) && styles.downloadButtonDisabled
                        ]}
                        onPress={handleDownload}
                    >
                        <LinearGradient
                            colors={['#10B981', '#059669']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.downloadGradient}
                        >
                            <View style={styles.downloadContent}>
                                <Download color="#FFFFFF" size={20} />
                                <Text style={styles.downloadButtonText}>Download File</Text>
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
    detailsSection: {
        marginHorizontal: 20,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        marginBottom: 32,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    detailLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
    },
    detailValue: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
    },
    lockedText: {
        fontSize: 12,
        color: '#DC2626', // red
        fontWeight: '500',
        marginTop: 4,
    },

    unlockedText: {
        fontSize: 12,
        color: '#16A34A', // green
        fontWeight: '500',
        marginTop: 4,
    },

    expirationText: {
        fontSize: 12,
        color: '#6B7280', // gray
        fontWeight: '500',
        marginTop: 4,
    },
    expirationTimerContainer:{
        gap: 8,
        flexDirection: 'row',
        textAlign: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 16,
        marginTop: 8,
    },
    fileCard: {
        marginHorizontal: 20,
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 20,
    },

    fileGradient: {
        padding: 16,
    },

    fileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    },

    fileIconContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 10,
    borderRadius: 8,
    marginRight: 12,
    },

    fileMeta: {
    flex: 1,
    },

    fileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    },

    fileSize: {
    fontSize: 13,
    color: '#E5E7EB',
    },

    fileSender: {
        fontSize: 12,
        color: '#D1D5DB',
        marginTop: 4,
    },

    lockedText: {
    marginTop: 8,
    fontSize: 13,
    color: '#FDE68A',
    },

    unlockedText: {
    marginTop: 8,
    fontSize: 13,
    color: '#34D399',
    },

    progressWrapper: {
    marginTop: 12,
    width: '80%',
    alignSelf: 'center',
    alignItems: 'center',
    },

    progressTrack: {
    height: 8,
    width: '100%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    },

    progressIndicator: {
    height: 8,
    backgroundColor: '#10B981',
    borderRadius: 4,
    },

    progressText: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    },

    downloadContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    },

    downloadButtonDisabled: {
    opacity: 0.6,
    },

    statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginVertical: 6,
    },

    statLabel: {
    fontSize: 14,
    color: '#6B7280',
    },

    statValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
    },

});