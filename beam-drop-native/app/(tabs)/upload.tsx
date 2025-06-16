import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Upload, File, Settings, Lock, Clock, QrCode, Share2, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import Animated, { FadeInUp, SlideInDown } from 'react-native-reanimated';
import { router } from 'expo-router';

interface UploadedFile {
  name: string;
  size: number;
  type: string;
  uri: string;
}

export default function UploadScreen() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [encryption, setEncryption] = useState(true);
  const [expiry, setExpiry] = useState('7d');
  const [password, setPassword] = useState('');

  const pickFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        const newFiles = result.assets.map(asset => ({
          name: asset.name,
          size: asset.size || 0,
          type: asset.mimeType || 'unknown',
          uri: asset.uri,
        }));
        setFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick files');
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const generateLink = () => {
    if (files.length === 0) {
      Alert.alert('No Files', 'Please select files to upload first');
      return;
    }

    // Generate a random ID for demo
    const shareId = Math.random().toString(36).substring(2, 15);
    router.push(`/share/${shareId}`);
  };

  const expiryOptions = [
    { value: '1h', label: '1 Hour' },
    { value: '24h', label: '24 Hours' },
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
  ];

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
                        onPress={() => setEncryption(!encryption)}
                        style={[styles.toggle, encryption && styles.toggleActive]}
                    >
                        <View style={[styles.toggleButton, encryption && styles.toggleButtonActive]} />
                    </TouchableOpacity>
                </View>

                <View style={styles.settingRow}>
                    <View style={styles.settingInfo}>
                        <Clock color="#8B5CF6" size={20} />
                        <Text style={styles.settingLabel}>Expiry</Text>
                    </View>
                    <View style={styles.expiryOptions}>
                        {expiryOptions.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                onPress={() => setExpiry(option.value)}
                                style={[
                                    styles.expiryOption,
                                    expiry === option.value && styles.expiryOptionActive
                                ]}
                            >
                                <Text style={[
                                    styles.expiryOptionText,
                                    expiry === option.value && styles.expiryOptionTextActive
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
        {files.length > 0 && (
          <Animated.View entering={FadeInUp.delay(400)} style={styles.fileList}>
            <Text style={styles.fileListTitle}>Selected Files ({files.length})</Text>
            {files.map((file, index) => (
              <View key={index} style={styles.fileItem}>
                <View style={styles.fileIcon}>
                  <File color="#8B5CF6" size={24} />
                </View>
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                  <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => removeFile(index)}
                  style={styles.removeButton}
                >
                  <X color="#EF4444" size={20} />
                </TouchableOpacity>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Message Input */}
        <Animated.View entering={FadeInUp.delay(600)} style={styles.messageSection}>
          <Text style={styles.messageLabel}>Add a message (optional)</Text>
          <TextInput
            style={styles.messageInput}
            placeholder="Add a note for the recipient..."
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={3}
          />
        </Animated.View>

        {/* Generate Link Button */}
        <Animated.View entering={FadeInUp.delay(800)} style={styles.actionSection}>
          <TouchableOpacity 
            style={[styles.generateButton, files.length === 0 && styles.generateButtonDisabled]}
            onPress={generateLink}
            disabled={files.length === 0}
          >
            <LinearGradient
              colors={files.length > 0 ? ['#8B5CF6', '#3B82F6'] : ['#E5E7EB', '#E5E7EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.generateGradient}
            >
              <Share2 color="#FFFFFF" size={20} />
              <Text style={styles.generateButtonText}>Generate Share Link</Text>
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
});