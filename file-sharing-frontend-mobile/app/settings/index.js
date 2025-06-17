import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Shield, Clock, Download, Upload, Trash2, Database, Wifi, Globe, Lock, Eye, Bell, Smartphone, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';


export default function AdvancedSettingsScreen() {
  const [settings, setSettings] = useState({
    autoEncryption: true,
    defaultExpiry: '7d',
    autoDelete: false,
    compressionLevel: 'medium',
    maxFileSize: '100mb',
    allowPublicLinks: true,
    requirePassword: false,
    trackDownloads: true,
    offlineMode: false,
    autoSync: true,
    dataUsage: 'wifi-only',
    notifications: true,
    soundEffects: true,
    hapticFeedback: true,
    darkMode: false,
    language: 'en',
  });

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Settings',
      'This will reset all settings to their default values. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: () => {
            // Reset to defaults
            setSettings({
              autoEncryption: true,
              defaultExpiry: '7d',
              autoDelete: false,
              compressionLevel: 'medium',
              maxFileSize: '100mb',
              allowPublicLinks: true,
              requirePassword: false,
              trackDownloads: true,
              offlineMode: false,
              autoSync: true,
              dataUsage: 'wifi-only',
              notifications: true,
              soundEffects: true,
              hapticFeedback: true,
              darkMode: false,
              language: 'en',
            });
          }
        },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will clear all cached files and temporary data. This may improve performance but will require re-downloading some content.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => {} },
      ]
    );
  };

  const settingSections = [
    {
      title: 'Security & Privacy',
      items: [
        {
          icon: <Shield color="#10B981" size={20} />,
          title: 'Auto Encryption',
          subtitle: 'Automatically encrypt all uploads',
          type: 'toggle',
          value: settings.autoEncryption,
          onToggle: (value) => updateSetting('autoEncryption', value),
        },
        {
          icon: <Lock color="#10B981" size={20} />,
          title: 'Require Password',
          subtitle: 'Always require password for downloads',
          type: 'toggle',
          value: settings.requirePassword,
          onToggle: (value) => updateSetting('requirePassword', value),
        },
        {
          icon: <Eye color="#10B981" size={20} />,
          title: 'Track Downloads',
          subtitle: 'Monitor download statistics',
          type: 'toggle',
          value: settings.trackDownloads,
          onToggle: (value) => updateSetting('trackDownloads', value),
        },
        {
          icon: <Globe color="#10B981" size={20} />,
          title: 'Allow Public Links',
          subtitle: 'Enable sharing without login',
          type: 'toggle',
          value: settings.allowPublicLinks,
          onToggle: (value) => updateSetting('allowPublicLinks', value),
        },
      ],
    },
    {
      title: 'File Management',
      items: [
        {
          icon: <Clock color="#8B5CF6" size={20} />,
          title: 'Default Expiry',
          subtitle: 'Auto-expire files after this time',
          type: 'select',
          value: settings.defaultExpiry,
          options: ['1h', '24h', '7d', '30d', 'never'],
        },
        {
          icon: <Trash2 color="#8B5CF6" size={20} />,
          title: 'Auto Delete',
          subtitle: 'Delete expired files automatically',
          type: 'toggle',
          value: settings.autoDelete,
          onToggle: (value) => updateSetting('autoDelete', value),
        },
        {
          icon: <Download color="#8B5CF6" size={20} />,
          title: 'Compression Level',
          subtitle: 'Balance between size and quality',
          type: 'select',
          value: settings.compressionLevel,
          options: ['low', 'medium', 'high', 'maximum'],
        },
        {
          icon: <Upload color="#8B5CF6" size={20} />,
          title: 'Max File Size',
          subtitle: 'Maximum size per file upload',
          type: 'select',
          value: settings.maxFileSize,
          options: ['10mb', '50mb', '100mb', '500mb', '1gb'],
        },
      ],
    },
    {
      title: 'Sync & Storage',
      items: [
        {
          icon: <Database color="#F59E0B" size={20} />,
          title: 'Offline Mode',
          subtitle: 'Cache files for offline access',
          type: 'toggle',
          value: settings.offlineMode,
          onToggle: (value) => updateSetting('offlineMode', value),
        },
        {
          icon: <Wifi color="#F59E0B" size={20} />,
          title: 'Auto Sync',
          subtitle: 'Sync files across devices',
          type: 'toggle',
          value: settings.autoSync,
          onToggle: (value) => updateSetting('autoSync', value),
        },
        {
          icon: <Smartphone color="#F59E0B" size={20} />,
          title: 'Data Usage',
          subtitle: 'Control when to use mobile data',
          type: 'select',
          value: settings.dataUsage,
          options: ['wifi-only', 'always', 'ask'],
        },
      ],
    },
    {
      title: 'Interface & Experience',
      items: [
        {
          icon: <Bell color="#3B82F6" size={20} />,
          title: 'Notifications',
          subtitle: 'Push notifications for transfers',
          type: 'toggle',
          value: settings.notifications,
          onToggle: (value) => updateSetting('notifications', value),
        },
      ],
    },
    {
      title: 'Maintenance',
      items: [
        {
          icon: <Trash2 color="#EF4444" size={20} />,
          title: 'Clear Cache',
          subtitle: 'Free up storage space',
          type: 'action',
          onPress: handleClearCache,
        },
        {
          icon: <Database color="#EF4444" size={20} />,
          title: 'Reset Settings',
          subtitle: 'Restore all settings to defaults',
          type: 'action',
          onPress: handleReset,
          destructive: true,
        },
      ],
    },
  ];

const renderSettingItem = (item, index) => {
        return (
        <View key={index} style={[styles.settingItem, index === 0 && styles.settingItemFirst]}>
            <View style={styles.settingContent}>
            <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                    {item.icon}
                </View>
                <View style={styles.settingText}>
                    <Text style={[styles.settingTitle, item.destructive && styles.destructiveText]}>
                        {item.title}
                    </Text>
                    <Text style={styles.settingSubtitle}>{item.subtitle}</Text>
                </View>
            </View>
            
            {item.type === 'toggle' && (
                <Switch
                    value={item.value}
                    onValueChange={item.onToggle}
                    trackColor={{ false: '#E5E7EB', true: '#8B5CF6' }}
                    thumbColor="#FFFFFF"
                />
            )}
            
            {item.type === 'select' && (
                <View style={styles.selectValue}>
                    <Text style={styles.selectValueText}>
                        {item.value === 'never' ? 'Never' : 
                        item.value === '1h' ? '1 Hour' :
                        item.value === '24h' ? '24 Hours' :
                        item.value === '7d' ? '7 Days' :
                        item.value === '30d' ? '30 Days' :
                        item.value === 'low' ? 'Low' :
                        item.value === 'medium' ? 'Medium' :
                        item.value === 'high' ? 'High' :
                        item.value === 'maximum' ? 'Maximum' :
                        item.value === '10mb' ? '10 MB' :
                        item.value === '50mb' ? '50 MB' :
                        item.value === '100mb' ? '100 MB' :
                        item.value === '500mb' ? '500 MB' :
                        item.value === '1gb' ? '1 GB' :
                        item.value === 'wifi-only' ? 'Wi-Fi Only' :
                        item.value === 'always' ? 'Always' :
                        item.value === 'ask' ? 'Ask' :
                        item.value}
                    </Text>
                    <ChevronRight color="#9CA3AF" size={16} />
                </View>
            )}
            
            {item.type === 'action' && (
                <TouchableOpacity onPress={item.onPress}>
                <ChevronRight color="#9CA3AF" size={20} />
                </TouchableOpacity>
            )}
            </View>
        </View>
        );
    };
    const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };
    return (
        <SafeAreaView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
            <TouchableOpacity 
                style={styles.backButton}
                onPress={handleGoBack}
            >
                <ArrowLeft color="#1F2937" size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Advanced Settings</Text>
            <View style={styles.placeholder} />
            </Animated.View>

            {/* Hero Section */}
            <Animated.View entering={FadeInUp.delay(400)} style={styles.heroSection}>
            <LinearGradient
                colors={['#8B5CF6', '#3B82F6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroGradient}
            >
                <Text style={styles.heroTitle}>Fine-tune Your Experience</Text>
                <Text style={styles.heroSubtitle}>
                Customize security, performance, and behavior settings
                </Text>
            </LinearGradient>
            </Animated.View>

            {/* Settings Sections */}
            {settingSections.map((section, sectionIndex) => (
            <Animated.View 
                key={section.title}
                entering={FadeInUp.delay(600 + sectionIndex * 100)}
                style={styles.section}
            >
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <View style={styles.sectionContent}>
                {section.items.map((item, itemIndex) => renderSettingItem(item, itemIndex))}
                </View>
            </Animated.View>
            ))}

            {/* Footer */}
            <View style={styles.footer}>
            <Text style={styles.footerText}>
                Changes are saved automatically
            </Text>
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
    heroSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    heroGradient: {
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
    },
    heroTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#FFFFFF',
        marginBottom: 8,
        textAlign: 'center',
    },
    heroSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        lineHeight: 20,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    sectionContent: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    settingItem: {
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    settingItemFirst: {
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
    },
    settingContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    settingIcon: {
        width: 40,
        height: 40,
        backgroundColor: '#F3F4F6',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    settingText: {
        flex: 1,
    },
    settingTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 4,
    },
    destructiveText: {
        color: '#EF4444',
    },
    settingSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    selectValue: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    selectValueText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#1F2937',
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    footerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
    },
});