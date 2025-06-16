import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Download, Eye, Lock, Clock, Shield, File } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';

export default function DownloadScreen() {
  const { id } = useLocalSearchParams();
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  
  // Demo data
  const fileData = {
    name: 'Project_Documents.zip',
    size: '15.7 MB',
    type: 'Archive',
    sender: 'John Doe',
    expiresIn: '5 days, 14 hours',
    isPasswordProtected: true,
    isEncrypted: true,
    downloadCount: 3,
    maxDownloads: 10,
    files: [
      { name: 'presentation.pdf', size: '2.1 MB' },
      { name: 'images.zip', size: '8.4 MB' },
      { name: 'documents.docx', size: '5.2 MB' },
    ]
  };

  const handlePasswordSubmit = () => {
    if (password.trim() === '') {
      Alert.alert('Error', 'Please enter the password');
      return;
    }
    
    // Simulate password verification
    if (password === 'demo123') {
      setUnlocked(true);
    } else {
      Alert.alert('Error', 'Incorrect password');
    }
  };

  const handleDownload = () => {
    Alert.alert(
      'Download Started',
      'Your file download has begun. You can monitor the progress in your downloads.',
      [{ text: 'OK' }]
    );
  };

  const handlePreview = (fileName: string) => {
    Alert.alert('Preview', `Opening preview for ${fileName}`);
  };

  if (!unlocked && fileData.isPasswordProtected) {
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
            onPress={() => router.back()}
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
            <Text style={styles.fileName}>{fileData.name}</Text>
            <Text style={styles.fileSize}>{fileData.size} • {fileData.type}</Text>
            <Text style={styles.fileSender}>Shared by {fileData.sender}</Text>
          </LinearGradient>
        </Animated.View>

        {/* Security Info */}
        <Animated.View entering={FadeInUp.delay(600)} style={styles.securitySection}>
          <View style={styles.securityBadges}>
            {fileData.isEncrypted && (
              <View style={styles.securityBadge}>
                <Shield color="#10B981" size={16} />
                <Text style={styles.securityText}>Encrypted</Text>
              </View>
            )}
            <View style={styles.securityBadge}>
              <Clock color="#F59E0B" size={16} />
              <Text style={styles.securityText}>Expires in {fileData.expiresIn}</Text>
            </View>
          </View>
        </Animated.View>

        {/* File Contents */}
        <Animated.View entering={FadeInUp.delay(800)} style={styles.contentsSection}>
          <Text style={styles.sectionTitle}>File Contents ({fileData.files.length} items)</Text>
          <View style={styles.fileList}>
            {fileData.files.map((file, index) => (
              <View key={index} style={styles.fileItem}>
                <View style={styles.fileItemInfo}>
                  <View style={styles.fileItemIcon}>
                    <File color="#8B5CF6" size={20} />
                  </View>
                  <View style={styles.fileItemDetails}>
                    <Text style={styles.fileItemName}>{file.name}</Text>
                    <Text style={styles.fileItemSize}>{file.size}</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.previewButton}
                  onPress={() => handlePreview(file.name)}
                >
                  <Eye color="#6B7280" size={16} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Download Stats */}
        <Animated.View entering={FadeInUp.delay(1000)} style={styles.statsSection}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Downloads</Text>
            <Text style={styles.statValue}>
              {fileData.downloadCount} / {fileData.maxDownloads}
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(fileData.downloadCount / fileData.maxDownloads) * 100}%` }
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
              <Download color="#FFFFFF" size={20} />
              <Text style={styles.downloadButtonText}>Download All Files</Text>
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
});