import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Copy, QrCode, Share2, Eye, Users, Download } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import QRCodeSVG from 'react-native-qrcode-svg';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

export default function ShareLinkScreen() {
  const { id } = useLocalSearchParams();
  const [copied, setCopied] = useState(false);
  
  // Demo data
  const shareLink = `https://beamdrop.com/d/${id}`;
  const fileInfo = {
    name: 'Project_Documents.zip',
    size: '15.7 MB',
    expiresIn: '6 days',
    downloads: 3,
    maxDownloads: 10,
    viewers: 2,
  };

  const copyToClipboard = async () => {
    try {
      await Share.share({ message: shareLink });
      setCopied(true);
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
    } catch (error) {
      Alert.alert('Error', 'Failed to share link');
    }
  };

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
        <Text style={styles.headerTitle}>Share Link</Text>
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
          <Text style={styles.fileName}>{fileInfo.name}</Text>
          <Text style={styles.fileSize}>{fileInfo.size}</Text>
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
            <Text style={styles.statNumber}>{fileInfo.downloads}</Text>
            <Text style={styles.statLabel}>Downloads</Text>
          </View>
          <View style={styles.statCard}>
            <Eye color="#8B5CF6" size={24} />
            <Text style={styles.statNumber}>{fileInfo.viewers}</Text>
            <Text style={styles.statLabel}>Viewers</Text>
          </View>
          <View style={styles.statCard}>
            <Users color="#8B5CF6" size={24} />
            <Text style={styles.statNumber}>{fileInfo.maxDownloads - fileInfo.downloads}</Text>
            <Text style={styles.statLabel}>Remaining</Text>
          </View>
        </View>
      </Animated.View>

      {/* File Details */}
      <Animated.View entering={FadeInUp.delay(1200)} style={styles.detailsSection}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Expires in</Text>
          <Text style={styles.detailValue}>{fileInfo.expiresIn}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Max downloads</Text>
          <Text style={styles.detailValue}>{fileInfo.maxDownloads}</Text>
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
      </Animated.View>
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
});