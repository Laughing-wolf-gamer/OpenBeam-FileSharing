import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share, Alert, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Copy, QrCode, Share2, Eye, Users, Download } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import QRCodeSVG from 'react-native-qrcode-svg';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../contexts/AuthContext';
import { fetchShareFile, setShareFile } from '../../store-slice/upload-slice';
import { formatDate } from '../../config';

const { width } = Dimensions.get('window');

export default function ShareLinkScreen() {
    const { id } = useLocalSearchParams();
    const {user} = useAuth();
    const [share, setShare] = useState(null);
	const [copied, setCopied] = useState(false);
	const [expirationText, setExpirationText] = useState('');
    const dispatch = useDispatch();
    const {isLoading, shareFile,error,message } = useSelector(state => state.upload);
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
    // Demo data
    const shareLink = `http://localhost:3002/d/${id}`;
    useEffect(() => {
        if (shareFile?.isLocked && shareFile?.unlockTime) {
            const unlockDate = new Date(shareFile.unlockTime);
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
    }, [shareFile]);

    useEffect(() => {
        if (!shareFile?.expiresAt) return;

        const updateCountdown = () => {
            const now = new Date();
            const expiry = new Date(shareFile.expiresAt);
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

            let text = "";
            if (days > 0) text += `${days} d${days > 1 ? '' : ''} `;
            if (hours > 0 || days > 0) text += `${hours} h${hours !== 1 ? '' : ''} `;
            if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} m${minutes !== 1 ? '' : ''} `;
            text += `${seconds} s${seconds !== 1 ? '' : ''}`;

            setExpirationText(text.trim());
        };

        updateCountdown(); // Run immediately on mount
        const interval = setInterval(updateCountdown, 1000);

        return () => clearInterval(interval);
    }, [shareFile?.expiresAt]);

    const copyToClipboard = async () => {
        try {
            await Share.share({ message: shareLink });
            setCopied(true);
            let userId = '';
			if(user){
				userId = user._id
			}
            dispatch(setShareFile({id:shareFile?.fileId,userId}))
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            Alert.alert('Error', 'Failed to copy link');
        }
    };

    const shareLink2 = async () => {
        try {
            await Share.share({
                message: `Check out this file I shared with you: ${shareLink}`,
                url: shareLink,
            });
            dispatch(fetchShareFile(id));
        } catch (error) {
            Alert.alert('Error', 'Failed to share link');
            dispatch(fetchShareFile(id));
        }
    };
    const goToDownloadPage = () => {
        // router.replace(`/download/${shareFile.fileId}`);
        // Example using React Navigation
        router.navigate(`/download/${shareFile?.fileId}`); 
    };
    const fetchShareData = async () => {
        if (!id) {
            router.push('upload');
            return;
        }

        setShare(shareFile);

        if (!shareFile) {
            // Share not found or expired
            setTimeout(() => {
                router.push('upload');
            }, 3000);
            return;
        }

        // Calculate expiration text
        const now = new Date();
        const expiry = new Date(shareFile.expiresAt);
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
    useEffect(() => {
        if(shareFile){
            fetchShareData();
        }
    }, [shareFile]);
    useEffect(()=>{
        if(id){
            dispatch(fetchShareFile(id));
        }
    },[id])
    const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };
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
                <Text style={styles.headerTitle}>Share Link</Text>
                <View style={styles.placeholder} />
            </Animated.View>
            <ScrollView showsVerticalScrollIndicator={false} style = {{
                width: width,
                paddingHorizontal: 20,
                paddingVertical: 20,
                backgroundColor: '#FFFFFF',
            }}>

                {/* File Info */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.fileInfoSection}>
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.fileInfoGradient}
                    >
                        <Text style={styles.fileName}>{shareFile?.filename}</Text>
                        <Text style={styles.fileSize}>{shareFile?.size}</Text>
                        <View style={styles.fileStatusBadge}>
                            <Text style={styles.fileStatusText}>✓ Ready to Share</Text>
                        </View>
                    </LinearGradient>
                </Animated.View>

                {/* QR Code */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.qrSection}>
                    <Text style={styles.sectionTitle}>QR Code</Text>
                        <View style={styles.qrContainer}>
                        <QRCodeSVG
                            value={shareLink}
                            size={200}
                            backgroundColor="#FFFFFF"
                            color="#1F2937"
                        />
                    </View>
                    <Text style={styles.qrDescription}>
                        Scan this QR code to access the file
                    </Text>
                </Animated.View>

                {/* Share Link */}
                <Animated.View entering={FadeInUp.delay(800)} style={styles.linkSection}>
                    <Text style={styles.sectionTitle}>Share Link</Text>
                    <View style={styles.linkContainer}>
                        <Text style={styles.linkText} numberOfLines={1}>
                            {shareLink}
                        </Text>
                        <TouchableOpacity 
                            style={[styles.copyButton, copied && styles.copyButtonSuccess]}
                            onPress={copyToClipboard}
                        >
                            <Copy color={copied ? "#10B981" : "#6B7280"} size={16} />
                            <Text style={[styles.copyButtonText, copied && styles.copyButtonTextSuccess]}>
                                {copied ? 'Copied!' : 'Copy'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* Stats */}
                <Animated.View entering={FadeInUp.delay(1000)} style={styles.statsSection}>
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Download color="#8B5CF6" size={24} />
                            <Text style={styles.statNumber}>{shareFile?.downloadCount}</Text>
                            <Text style={styles.statLabel}>Downloads</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Eye color="#8B5CF6" size={24} />
                            <Text style={styles.statNumber}>{shareFile?.shareCount}</Text>
                            <Text style={styles.statLabel}>Shared With</Text>
                        </View>
                    </View>
                </Animated.View>

                {/* File Details */}
                <Animated.View entering={FadeInUp.delay(1200)} style={styles.detailsSection}>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Expires In</Text>
                        <Text style={styles.detailValue}>{expirationText}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Encryption</Text>
                        <Text style={styles.detailValue}>✓ Enabled</Text>
                    </View>
                </Animated.View>

                {/* Action Buttons */}
                <Animated.View entering={FadeInDown.delay(1400)} style={styles.actionSection}>
                    <TouchableOpacity style={styles.shareButton} onPress={shareLink2}>
                        <LinearGradient
                            colors={['#8B5CF6', '#3B82F6']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.shareGradient}
                        >
                            <Share2 color="#FFFFFF" size={20} />
                            <Text style={styles.shareButtonText}>Share Link</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.downloadButton}
                        disabled={(unlockTime && unlockCountdown !== 'Unlocked!')} 
                        onPress={goToDownloadPage}>
                        <LinearGradient
                            colors={['#10B981', '#059669']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.downloadGradient}
                        >
                            <Download color="#FFFFFF" size={20} />
                            <Text style={styles.downloadButtonText}>Download Now</Text>
                        </LinearGradient>
                    </TouchableOpacity>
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
    fileInfoSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    fileInfoGradient: {
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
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
        marginBottom: 16,
    },
    fileStatusBadge: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    fileStatusText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#FFFFFF',
    },
    qrSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    sectionTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginBottom: 20,
    },
    qrContainer: {
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
        marginBottom: 16,
    },
    qrDescription: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
    linkSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    linkContainer: {
        flexDirection: 'row',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
    },
    linkText: {
        flex: 1,
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#1F2937',
        marginRight: 12,
    },
    copyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 4,
    },
    copyButtonSuccess: {
        backgroundColor: '#F0FDF4',
    },
    copyButtonText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    copyButtonTextSuccess: {
        color: '#10B981',
    },
    statsSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
    },
    statNumber: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#1F2937',
        marginTop: 8,
        marginBottom: 4,
    },
    statLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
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
    actionSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    shareButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    shareGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 8,
    },
    shareButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    downloadButton: {
        marginTop: 12,
        borderRadius: 8,
        overflow: 'hidden',
    },

    downloadGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
    },

    downloadButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },

});