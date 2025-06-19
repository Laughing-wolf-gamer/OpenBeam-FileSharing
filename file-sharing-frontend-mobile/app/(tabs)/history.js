import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, File, Download, Share2, Trash2, Eye, RefreshCcw, DownloadIcon, Check, LockIcon } from 'lucide-react-native';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { formatDate, formatFileSize } from '../../config';
import { useAuth } from '../../contexts/AuthContext';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUploads, fetchAllUploads, tryDownloadFile } from '../../store-slice/upload-slice';
import { router } from 'expo-router';
import ConfirmationMessage from '../components/ConfirmationMessage';
import { useToast } from '../../contexts/ToastContext';


export default function HistoryScreen() {
    const{isLoading,user} = useAuth();
    const{isLoading:filesLoading,files} = useSelector(state=> state.upload);
    const dispatch = useDispatch();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('');
    const[deletingFileId, setDeletingFileId] = useState(null);
    const rotation = useSharedValue(0);
    const{toast} = useToast();
    const getStatusColor = (status) => {
        switch (status) {
            case 'active': return '#10B981';
            case 'expired': return '#EF4444';
            case 'downloaded': return '#6B7280';
            default: return '#6B7280';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'active': return 'Active';
            case 'expired': return 'Expired';
            case 'downloaded': return 'Downloaded';
            default: return status;
        }
    };
    const removeFile = async (fileId) => {
        await dispatch(deleteUploads(fileId));
        dispatch(fetchAllUploads());
    };
    const fetchDownloadingUrlData = async(id)=>{
        dispatch(tryDownloadFile(id))
    }

    useEffect(()=>{
        if(!user && !isLoading){
			router.push('/login');
		}else{
            dispatch(fetchAllUploads(`?keyword=${searchQuery}&filter=${filterType}`));
        }
    },[searchQuery,filterType])
    

    useEffect(() => {
        if (filesLoading) {
            rotation.value = withRepeat(
                withTiming(360, {
                    duration: 1000,
                    easing: Easing.linear,
                }),
                -1 // infinite
            );
        } else {
            rotation.value = 0;
        }
    }, [filesLoading]);
    useEffect(()=>{
        if(!filesLoading){
            if(files.length===0){
                toast('info','No files found','No files available in your history.');
            }
        }
    },[files])
    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [
                {
                    rotate: `${rotation.value}deg`,
                },
            ],
        };
    });
    
    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Upload History</Text>
                <TouchableOpacity onPress={() => dispatch(fetchAllUploads())}>
                    {
                        filesLoading ? (
                            <Animated.View style={animatedStyle}>
                                <RefreshCcw color="#6B7280" size={22} />
                            </Animated.View>
                        ) : (
                            <RefreshCcw color="#6B7280" size={22} />
                        )
                    }
                </TouchableOpacity>
            </View>


            {/* Search and Filter */}
            <View style={styles.searchSection}>
                <View style={styles.searchBar}>
                    <Search color="#6B7280" size={20} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search transfers..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>

                <View style={styles.filterButtons}>
                    {['all', 'sent', 'received'].map((filter) => (
                        <TouchableOpacity
                            key={filter}
                            onPress={() => setFilterType(filter)}
                            style={[
                                styles.filterButton,
                                filterType === filter && styles.filterButtonActive
                            ]}
                        >
                            <Text style={[
                                styles.filterButtonText,
                                filterType === filter && styles.filterButtonTextActive
                            ]}>
                                {filter.charAt(0).toUpperCase() + filter.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Transfer List */}
            {/* <ScrollView style={styles.transferList} showsVerticalScrollIndicator={false}>
                {files && files.length > 0 && files.map((transfer, index) => (
                    <FileCard
                        key={transfer._id}
                        index = {index}
                        getStatusColor={getStatusColor}
                        getStatusText={getStatusText}
                        transfer={transfer}
                        OnDelete={(id)=> setDeletingFileId(id)}
                        OnDownload = {()=> fetchDownloadingUrlData(transfer._id)}

                    />
                ))}

                {files.length === 0 && (
                    <Animated.View entering={FadeInUp} style={styles.emptyState}>
                        <File color="#D1D5DB" size={48} />
                        <Text style={styles.emptyStateTitle}>No transfers found</Text>
                        <Text style={styles.emptyStateDescription}>
                            {searchQuery ? 'Try adjusting your search terms' : 'Start sharing files to see your history here'}
                        </Text>
                    </Animated.View>
                )}
            </ScrollView> */}
            <FlatList
                data={files}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.transferList}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <Animated.View entering={FadeInUp} style={styles.emptyState}>
                        <File color="#D1D5DB" size={48} />
                        <Text style={styles.emptyStateTitle}>No transfers found</Text>
                        <Text style={styles.emptyStateDescription}>
                            {searchQuery
                            ? 'Try adjusting your search terms'
                            : 'Start sharing files to see your history here'}
                        </Text>
                    </Animated.View>
                }
                renderItem={({ item, index }) => (
                    <FileCard
                        key={item._id}
                        index={index}
                        getStatusColor={getStatusColor}
                        getStatusText={getStatusText}
                        transfer={item}
                        OnDelete={() => setDeletingFileId(item._id)}
                        OnDownload={() => fetchDownloadingUrlData(item._id)}
                    />
                )}
            />
            {
                deletingFileId && (
                    <ConfirmationMessage
                        visible={deletingFileId !== null}
                        message="Are you sure you want to delete this file?"
                        type="error"
                        onDismiss={() => setDeletingFileId(null)}
                        onConfirm={() => {
                            // your confirm logic
                            removeFile(deletingFileId),setDeletingFileId(null)
                        }}
                        onReject={() => setDeletingFileId(null)}
                        confirmText="Yes"
                        rejectText="No"
                    />
                )
            }
            
        </SafeAreaView>
    );
}

const FileCard = ({ transfer,index,getStatusText,getStatusColor,OnDelete,OnDownload}) => {
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [expirationText, setExpirationText] = useState('');
    const [estimatedTime, setEstimatedTime] = useState(null);
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
    useEffect(() => {
        if (transfer?.isLocked && transfer?.unlockTime) {
            console.log("Unlock Time: ", transfer.unlockTime);
            const unlockDate = new Date(transfer.unlockTime);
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
    }, [transfer]);

    useEffect(() => {
        if (!transfer?.expiresAt) return;

        const updateCountdown = () => {
            const now = new Date();
            const expiry = new Date(transfer.expiresAt);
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
    }, [transfer?.expiresAt]);
    
    const moveToFileSharePage = () => {
        router.replace(`/share/${transfer.fileId}`);
    }
    const moveToDownloadPage = () => {
        const fileId = transfer.fileId;
        router.replace(`/download/${fileId}`);
    }
    return (
        <Animated.View 
            entering={FadeInUp.delay(index * 100)}
            style={styles.transferItem}
        >
            <View style={styles.transferHeader}>
                <View style={styles.transferInfo}>
                    <View style={styles.fileIcon}>
                        <File color="#8B5CF6" size={20} />
                    </View>
                    <View style={styles.transferDetails}>
                        <Text style={styles.transferName} numberOfLines={1}>
                            {transfer.filename}
                        </Text>
                        {/* UNLOCK TIMER */}
                        {transfer.isLocked && !isUnlocked && (
                            <Text style={styles.lockedText}>
                                🔒 Unlocks in {unlockCountdown}
                            </Text>
                        )}
                        {isUnlocked && (
                            <Text style={styles.unlockedText}>
                                ✅ File Unlocked
                            </Text>
                        )}

                        {/* EXPIRATION TIMER */}
                        {expirationText !== '' && (
                            <Text style={styles.expirationText}>
                                ⏰ {expirationText}
                            </Text>
                        )}
                        <View style={styles.transferMeta}>
                            <Text style={styles.transferSize}>
                                {formatFileSize(transfer.size)}
                            </Text>
                            <Text style={styles.transferDot}>•</Text>
                            <Text style={styles.transferDate}>
                                {formatDate(transfer.createdAt)}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.transferStatus}>
                    <View style={[
                    styles.statusBadge,
                        { backgroundColor: "#6B728020" }
                    ]}>
                        <Text style={[
                            styles.statusText,
                        ]}>
                            {
                                !isUnlocked && transfer?.encrypted ? <LockIcon color="#8B5CF6" size={14} /> : <Check color="#8B5CF6" size={14} />
                            }
                        </Text>
                    </View>
                    <Text style={styles.transferType}>
                        {!isUnlocked && transfer?.encrypted ? 'Locked' : 'Unlocked'}
                    </Text>
                </View>
            </View>

            {/* Transfer Stats */}
            {transfer.type === 'sent' && (
                <View style={styles.transferStats}>
                    <View style={styles.statItem}>
                        <Download color="#6B7280" size={16} />
                        <Text style={styles.statText}>
                            {transfer.downloads}
                            {/* {transfer.maxDownloads && ` / ${transfer.maxDownloads}`} downloads */}
                        </Text>
                    </View>
                </View>
            )}

            {/* Actions */}
            <View style={styles.transferActions}>
                <TouchableOpacity
                    onPress={moveToFileSharePage} 
                    style={styles.actionButton}>
                    <Eye color="#6B7280" size={16} />
                    <Text style={styles.actionButtonText}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={moveToDownloadPage} 
                    style={styles.actionButton}>
                    <DownloadIcon color="#6B7280" size={16} />
                    <Text style={styles.actionButtonText}>Download</Text>
                </TouchableOpacity>
                
                {transfer.status === 'active' && (
                    <TouchableOpacity style={styles.actionButton}>
                        <Share2 color="#6B7280" size={16} />
                        <Text style={styles.actionButtonText}>Share</Text>
                    </TouchableOpacity>
                )}
                
                <TouchableOpacity
                    onPress={()=> OnDelete(transfer._id)} 
                    style={[styles.actionButton, styles.actionButtonDanger]}>
                    <Trash2 color="#EF4444" size={16} />
                    <Text style={[styles.actionButtonText, styles.actionButtonTextDanger]}>
                        Delete
                    </Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    )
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
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        backgroundColor: '#FFFFFF'
    },

    headerTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 28,
        color: '#1F2937',
    },
    searchSection: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        marginLeft: 12,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
    },
    filterButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    filterButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
    },
    filterButtonActive: {
        backgroundColor: '#8B5CF6',
    },
    filterButtonText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    filterButtonTextActive: {
        color: '#FFFFFF',
    },
    transferList: {
        paddingBottom: 20,
        paddingHorizontal: 16,
    },
    transferItem: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    transferHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    transferInfo: {
        flexDirection: 'row',
        flex: 1,
        marginRight: 12,
    },
    fileIcon: {
        width: 40,
        height: 40,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    transferDetails: {
        flex: 1,
    },
    transferName: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 4,
    },
    transferMeta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    transferSize: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    transferDot: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        marginHorizontal: 8,
    },
    transferDate: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    transferStatus: {
        alignItems: 'flex-end',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginBottom: 4,
    },
    statusText: {
        fontFamily: 'Inter-Medium',
        fontSize: 12,
    },
    transferType: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
    },
    transferStats: {
        marginBottom: 16,
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    transferActions: {
        flexDirection: 'row',
        gap: 12,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
    },
    actionButtonDanger: {
        backgroundColor: '#FEF2F2',
    },
    actionButtonText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    actionButtonTextDanger: {
        color: '#EF4444',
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
        lineHeight: 20,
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

});