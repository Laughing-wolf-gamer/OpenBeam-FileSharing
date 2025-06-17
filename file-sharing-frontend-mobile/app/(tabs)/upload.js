import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Share, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Upload, File, Settings, Lock, Clock, QrCode, Share2, X, UploadCloud, Shield, UploadIcon, Eye } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import Animated, { FadeInUp, SlideInDown } from 'react-native-reanimated';
import { useToast } from '../../contexts/ToastContext';
import { fileExpires, formatFileSize, generateId, getExpiresTime } from '../../config';
import { useUploading } from '../../contexts/UploadingContext';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { generateRandomPassword } from '../../config/fileUtils';
import { Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';


export default function UploadScreen() {
    const{user} = useAuth();
    const{toast} = useToast();
    const [files, setFiles] = useState([]);
    const[isLocked,setIsLocked] = useState(false);
    const[unlockingDate,setUnlockingDate] = useState(new Date());
    const [mode, setMode] = useState('date'); // 'date' or 'time'

    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    const [note, setNote] = useState('');
    const [expiration, setExpiration] = useState('60m'); // days
    const [isLoading, setIsLoading] = useState(false);
    const[sendingEmail,setSendingEmail] = useState('')
    const[showPicker, setShowPicker] = useState(false);
    const [allCompleted, setAllCompleted] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    
    const {
        uploadMultipleFilesChunked,
        cancelFileUpload,
        resetAllCanceledFiles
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
            toast('error','Error', 'Failed to pick files');
        }
    };

    

    /* const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }; */
    const handleSubmit = async (e) => {
        e.preventDefault();
        resetAllCanceledFiles();
        const updateFilesFromCancelledFiles = files.map(file => file.status === 'cancelled'? {...file, status: 'pending',id:generateId() } : file);
        console.log("files after cancelling ",updateFilesFromCancelledFiles);
        if (updateFilesFromCancelledFiles.length === 0){
            toast('error', 'Failed', "No files to upload.");
            return;
        }
        const notUploadedFiles = updateFilesFromCancelledFiles.filter(file => file.status === 'pending');
        if(notUploadedFiles.length <= 0){
            toast('error', 'Failed', "No files to upload.");
            return;
        }
        setFiles(updateFilesFromCancelledFiles);
        setIsLoading(true);

        try {

            if (isLocked && unlockingDate) {
                const unlockDate = new Date(unlockingDate);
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
                sendingEmail,
                note: note.trim() || '',
                createdAt: Date.now(),
                expiresAt: expiresAt.getTime(),
                downloadCount: 0,
                encrypted: isEncrypted,
                password: isEncrypted ? password : '',
                isLocked: isLocked,
                unlockTime: isLocked ? unlockingDate : null,
            };

            const updatedFiles = [...notUploadedFiles];
            await uploadMultipleFilesChunked(notUploadedFiles, shareDetails, (fileIndex, chunkIndex, totalChunks, percent,cancelledFileIds) => {
                console.log("cancelledFileIds ",cancelledFileIds);
                if (cancelledFileIds.includes(updatedFiles[fileIndex].id)) {
                    updatedFiles[fileIndex].status = 'cancelled';
                    updatedFiles[fileIndex].progress = 0;
                    setFiles([...updatedFiles]);
                    return;
                }

                updatedFiles[fileIndex].progress = percent;
                updatedFiles[fileIndex].status = percent >= 100 ? 'complete' : 'uploading';
                setFiles([...updatedFiles]);
                /* if(updatedFiles){
                    setAllCompleted(updatedFiles.every(f => f.status === 'complete' || f.status === 'cancelled'));
                    setIsUploading(updatedFiles.some(f => f.status === 'uploading' && f.status !== 'cancelled'));
                } */
            });

        } catch (error) {
            console.error('Error processing files:', error);
            toast('error', 'Upload Failed', error.message);
        } finally {
            setIsLoading(false);
        }
    };
    const removeFile = async (file) => {
        await cancelFileUpload(file);
    };
    const removeFromUploading = (index) => {
        setFiles(prev => prev.filter((_,i) => i !== index));
    }
    const toggleEncryption = () => {
        if(!user){
            toast('success',"You must be logged in to encrypt files");
            setIsEncrypted(false);
            return;
        }
        setIsEncrypted(!isEncrypted);
        if (!isEncrypted && !password) {
            setPassword(generateRandomPassword());
        }
    };
    const showDateTimePicker = () => {
        setShowPicker(true);
    };
    const handleDateChange = (event, selectedDate) => {
        if (Platform.OS === 'android') {
            setShowPicker(false); // Hide manually
        }

        
        if (event?.type === 'set' && selectedDate) {
            switch (mode) {
                case 'date':
                    setUnlockingDate(selectedDate);
                    break;

                case 'time':
                    if (unlockingDate) {
                        const updatedDate = new Date(unlockingDate);
                        updatedDate.setHours(selectedDate.getHours());
                        updatedDate.setMinutes(selectedDate.getMinutes());
                        updatedDate.setSeconds(0);
                        updatedDate.setMilliseconds(0);
                        setUnlockingDate(updatedDate);
                    } else {
                        // fallback if no date selected yet
                        const now = new Date();
                        selectedDate.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
                        setUnlockingDate(selectedDate);
                    }
                    break;

                default:
                    console.error('Invalid mode');
            }
        } else if (event?.type === 'dismissed') {
            setShowPicker(false);
        }
    };
    useEffect(()=>{
        setFiles([]);
    },[])
    console.log("files ",files);
    useEffect(()=>{
        if(files.length > 0){
            const allPending = files.filter(f => f.status === 'pending' || f.status === 'cancelled');
            if(allPending && allPending.length === 0){
                resetAllCanceledFiles()
            }
        }
    },[files]);
    useEffect(()=>{
        if(files.length > 0){
            setAllCompleted(files.every(f => f.status === 'complete' || f.status === 'cancelled'));
            setIsUploading(files.some(f => f.status === 'uploading' && f.status!== 'cancelled'));
        }
    },[files])

    useEffect(()=>{
        if(allCompleted){
            setIsUploading(false);
            setIsLoading(false);
            // setFiles([]);
            toast('success', 'Success', "All files uploaded successfully.");
            // router.push(`/upload`);
        }
    },[allCompleted])

    const moveToSharePage = (shareId) => {
        router.push(`/share/${shareId}`);
    }
    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Upload Files</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle = {{marginTop:12}}>
                {/* Upload Area */}
                <Animated.View entering={FadeInUp.delay(200)}>
                    <TouchableOpacity style={styles.uploadArea} onPress={pickFiles}>
                        <LinearGradient colors={['#F3F4F6', '#FFFFFF']} style={styles.uploadGradient}>
                            <Upload color="#8B5CF6" size={48} strokeWidth={1.5} />
                            <Text style={styles.uploadTitle}>Tap to select files</Text>
                            <Text style={styles.uploadSubtitle}>Or drag and drop files here</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>

                {/* File List */}
                {files.map((file, index) => (
                    <View key={index} style={styles.fileItem}>
                        <View style={styles.fileIcon}><File color="#8B5CF6" size={24} /></View>
                        <View style={styles.fileInfo}>
                            <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                            <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                        <View style={styles.progressBarContainer}>
                            <View style={[styles.progressBar, { width: `${file.progress || 0}%` }]} />
                            <Text style={styles.fileProgressText}>{file.progress || 0}%</Text>
                        </View>
                        <Text style={styles.fileStatusText}>
                            {file?.status?.charAt(0).toUpperCase() + file?.status?.slice(1)}
                        </Text>
                            {file.status === 'complete' && (
                                <TouchableOpacity onPress={moveToSharePage} style={styles.shareButton}>
                                    <Eye color="#8B5CF6" size={16} />
                                    <Text style={styles.shareButtonText}>View</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        {file.status === 'uploading' && <ActivityIndicator size="small" color="#8B5CF6" />}
                        {
                            file.status === 'uploading' || file.status === 'completed' ? (
                                <TouchableOpacity style={styles.removeButton} onPress={() => removeFile(file)}>
                                    <Text style={styles.removeButtonText}>Cancel</Text>
                                </TouchableOpacity>
                            ): (
                                <TouchableOpacity onPress={() => removeFromUploading(index)} style={styles.removeButton}>
                                    <X color="#EF4444" size={20} />
                                </TouchableOpacity>
                            )
                        }
                        
                    </View>
                ))}

                {/* Optional Message */}
                <View style={styles.messageSection}>
                    <Text style={styles.messageLabel}>Add a message (optional)</Text>
                    <TextInput
                        style={styles.messageInput}
                        placeholder="Add a note for the recipient..."
                        value={note}
                        onChangeText={setNote}
                        multiline
                        numberOfLines={3}
                    />
                </View>
                <View style={styles.messageSection}>
                    <Text style={styles.messageLabel}>Add a Sending Email (optional)</Text>
                    <TextInput
                        style={styles.emailInput}
                        keyboardType='email-address'
                        placeholder="Add Email of the recipient..."
                        value={sendingEmail}
                        onChangeText={setSendingEmail}
                    />
                </View>
                {/* Settings Panel Fixed at Bottom */}
                <View style={styles.settingsPanel}>
                    <View style={{...styles.settingRow,flexDirection:'row',gap:10}}>
                        <View style={styles.settingInfo}>
                            <Shield color="#8B5CF6" size={20} />
                            <Text style={styles.settingLabel}>Password Protect</Text>
                        </View>
                        <TouchableOpacity
                            onPress={toggleEncryption}
                            style={[styles.toggle, isEncrypted && styles.toggleActive]}
                        >
                            <View style={[styles.toggleButton, isEncrypted && styles.toggleButtonActive]} />
                        </TouchableOpacity>
                        {
                            isEncrypted && <TextInput
                                style={styles.passwordInput}
                                placeholder="password"
                                value={password}
                                onChangeText={setPassword}
                            />
                        }
                        
                    </View>
                    <View style={{...styles.settingRow,flexDirection:'row',gap:10}}>
                        <View style={styles.settingInfo}>
                            <Lock color="#8B5CF6" size={20} />
                            <Text style={styles.settingLabel}>Locked Time Encryption</Text>
                        </View>

                        <TouchableOpacity
                            onPress={() => setIsLocked(!isLocked)}
                            style={[styles.toggle, isLocked && styles.toggleActive]}
                        >
                            <View style={[styles.toggleButton, isLocked && styles.toggleButtonActive]} />
                        </TouchableOpacity>

                        {isLocked && (
                            <View style={{ marginTop: 10 }}>
                                <TouchableOpacity
                                    onPress={showDateTimePicker}
                                    style={styles.dateTimePickerButton}
                                >
                                    <Text>{unlockingDate ? unlockingDate.toLocaleString() : 'Set Unlock date'}</Text>
                                </TouchableOpacity>                                
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                                    <TouchableOpacity
                                        onPress={() => setMode('date')}
                                        style={[styles.dateTimeModeChange, mode === 'date' && styles.dateTimeModeChangeActive]}
                                    >
                                        <Text style={{ textAlign: 'center', color: mode === 'date' ? '#fff' : '#111' }}>Date</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={() => setMode('time')}
                                        style={[styles.dateTimeModeChange, mode === 'time' && styles.dateTimeModeChangeActive]}
                                    >
                                        <Text style={{ textAlign: 'center', color: mode === 'time' ? '#fff' : '#111' }}>Time</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* ✅ ANDROID DateTimePicker */}
                                {Platform.OS === 'android' && showPicker && (
                                    <DateTimePicker
                                        value={unlockingDate ?? new Date()}
                                        mode={mode} // ⛔ was "datetime"
                                        display="spinner"
                                        minimumDate={new Date()}
                                        onChange={handleDateChange}
                                    />
                                )}

                                {/* ✅ iOS DateTimePicker in Modal */}
                                {Platform.OS === 'ios' && showPicker && (
                                    <Modal transparent animationType="slide">
                                        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#00000066' }}>
                                            <View style={{ backgroundColor: 'white', margin: 20, borderRadius: 10, padding: 16 }}>
                                                <DateTimePicker
                                                    value={unlockingDate ?? new Date()}
                                                    mode={mode} // ⛔ was "datetime"
                                                    display="spinner"
                                                    minimumDate={new Date()}
                                                    onChange={handleDateChange}
                                                />
                                                    <TouchableOpacity onPress={() => setShowPicker(false)}>
                                                    <Text style={{ textAlign: 'center', padding: 10, color: '#8B5CF6' }}>Done</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    </Modal>
                                )}
                            </View>
                        )}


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
                                    style={[styles.expiryOption, expiration === option.value && styles.expiryOptionActive]}
                                >
                                    <Text style={[styles.expiryOptionText, expiration === option.value && styles.expiryOptionTextActive]}>
                                        {option.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </ScrollView>
            {/* Upload Button */}
            <View style={styles.actionSection}>
                <TouchableOpacity
                    style={[styles.generateButton, (files.length === 0 || isLoading || isUploading || allCompleted) && styles.generateButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={allCompleted || files.length === 0 || isLoading || allCompleted}
                >
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.generateGradient}
                    >
                        
                        <View style={styles.generateButtonText}>
                            {isUploading || isLoading ? (
                                <ActivityIndicator size={40} color="#8B5CF6" />
                            ) : (
                                <View style = {{justifyContent:"center",alignItems:"center",flexDirection:'row', gap:8}}>
                                    <UploadIcon color="#fff" size={20} />
                                    <Text style={styles.generateButtonText}>Upload All</Text>
                                </View>
                            )}
                        </View>

                    </LinearGradient>
                </TouchableOpacity>
            </View>                
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    dateTimePickerButton: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',

        // iOS shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,

        // Android elevation
        elevation: 2,
    },
    dateTimeModeChange:{
        padding: 10,
        backgroundColor: '#E5E7EB',
        borderRadius: 6,
        flex: 1,
        marginLeft: 5,
    },
    dateTimeModeChangeActive:{
        padding: 10,
        backgroundColor: '#8B5CF6',
        borderRadius: 6,
        flex: 1,
        marginLeft: 5,
    },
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
        marginTop: 12,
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
    removeButtonText:{
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#8B5CF6',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 4,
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
    emailInput: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        marginBottom: 12,
    },
    actionSection: {
        marginHorizontal: 13,
        backgroundColor:'#F9FAFB',
        padding: 10,
        borderRadius: 16,
    },
    generateButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    generateButtonDisabled: {
        opacity: 0.7,
        color: '#E5E7EB',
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
    dateInput: {
        padding: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        marginTop: 10,
    },
    dateText: {
        color: '#333',
    }


});