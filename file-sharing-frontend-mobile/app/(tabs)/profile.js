import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Settings, Bell, Shield, Palette, HelpCircle, LogOut, ChevronRight, Crown, Zap, Users, FileUp, FolderOpen, Clock, Edit3, Cog } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllUploads, fetchRecentUploads } from '../../store-slice/upload-slice';
import { formatBytes } from '../../config/fileUtils';

export default function ProfileScreen() {
    const {user,logout} = useAuth();
    const [notifications, setNotifications] = useState(true);
    const [autoExpiry, setAutoExpiry] = useState(false);
    const [darkMode, setDarkMode] = useState(false);
    const {files,RecentUploads} = useSelector(state => state.upload);
    const dispatch = useDispatch();
    const userStats = useMemo(() => {
		return [
			{ label: 'Files Shared', value: files?.length ?? 0, icon: FileUp },
			{ label: 'Storage Used', value: formatBytes(user?.currentUploadedSize || 0), icon: FolderOpen },
			{ label: 'Active Links', value: files?.length ?? 0, icon: Clock },
			{ label: 'Recipients', value: '45', icon: Users }, // Replace with actual logic if available
		];
	}, [files, user]);

    const menuSections = [
        {
            title: 'Account',
            items: [
                {
                    icon: <Edit3 color="#8B5CF6" size={20} />,
                    title: 'Edit Profile',
                    subtitle: 'Update your personal information',
                    onPress: () => router.push('/profile/edit'),
                },
                {
                    icon: <Crown color="#F59E0B" size={20} />,
                    title: 'Upgrade to Pro',
                    subtitle: 'Unlock premium features',
                    onPress: () => router.push('/subscription'),
                    showBadge: true,
                },
            ],
        },
        {
        title: 'Settings',
            items: [
                {
                    icon: <Bell color="#8B5CF6" size={20} />,
                    title: 'Notifications',
                    subtitle: 'Manage notification preferences',
                    hasToggle: true,
                    toggleValue: notifications,
                    onToggle: setNotifications,
                },
                {
                    icon: <Shield color="#8B5CF6" size={20} />,
                    title: 'Auto Expiry',
                    subtitle: 'Automatically expire old files',
                    hasToggle: true,
                    toggleValue: autoExpiry,
                    onToggle: setAutoExpiry,
                },
                {
                    icon: <Palette color="#8B5CF6" size={20} />,
                    title: 'Dark Mode',
                    subtitle: 'Toggle dark theme',
                    hasToggle: true,
                    toggleValue: darkMode,
                    onToggle: setDarkMode,
                },
            ],
        },
        {
        title: 'Support',
            items: [
                {
                    icon: <Cog color="#8B5CF6" size={20} />,
                    title: 'Advanced Settings',
                    subtitle: 'Configure advanced options',
                    onPress: () => router.push('/settings'),
                },
                {
                    icon: <HelpCircle color="#8B5CF6" size={20} />,
                    title: 'Help & Support',
                    subtitle: 'Get help and contact support',
                    onPress: () => {},
                },
            ],
        },
    ];

    const handleLogout = () => {
        logout()
        Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: () => router.push('/login') },
            ]
        );
    };
    useEffect(() => {
        if (!user) {
            router.replace('login');
        } else {
            dispatch(fetchAllUploads());
            dispatch(fetchRecentUploads());
        }
    }, []);
    const getInitials = (name = '') => {
        const words = name.trim().split(' ');
        if (words.length === 1) {
            return words[0][0]?.toUpperCase() || '';
        }
        return (words[0][0] + words[1][0]).toUpperCase();
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profile</Text>
                </View>

                {/* User Info */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.userSection}>
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.userCard}
                    >
                        <View style={styles.userInfo}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{getInitials(user.name ||'')}</Text>
                            </View>
                            <View style={styles.userDetails}>
                                <Text style={styles.userName}>{user.name}</Text>
                                <Text style={styles.userEmail}>{user.email}</Text>
                                <View style={styles.planBadge}>
                                    <Zap color="#F59E0B" size={12} />
                                    <Text style={styles.planText}>Free Plan</Text>
                                </View>
                            </View>
                        </View>
                    </LinearGradient>
                </Animated.View>

                {/* Stats */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.statsSection}>
                    <View style={styles.statsGrid}>
                        {
                            userStats.map((stat, index) => (
                                <View key={index} style={styles.statCard}>
                                    <stat.icon size={24} color="#FFFFFF" />
                                    <Text style={styles.statNumber}>{stat.value}</Text>
                                    <Text style={styles.statLabel}>{stat.label}</Text>
                                </View>
                            ))
                        }
                        {/* <View style={styles.statCard}>
                            <Text style={styles.statNumber}>{userStats.filesShared}</Text>
                            <Text style={styles.statLabel}>Files Shared</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statNumber}>{userStats.totalDownloads}</Text>
                            <Text style={styles.statLabel}>Downloads</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statNumber}>{userStats.storageUsed}</Text>
                            <Text style={styles.statLabel}>Storage Used</Text>
                        </View> */}
                    </View>
                </Animated.View>

                {/* Menu Sections */}
                {menuSections.map((section, sectionIndex) => (
                    <Animated.View 
                        key={section.title}
                        entering={FadeInUp.delay(600 + sectionIndex * 100)}
                        style={styles.menuSection}
                    >
                        <Text style={styles.sectionTitle}>{section.title}</Text>
                        <View style={styles.menuItems}>
                        {section.items.map((item, itemIndex) => (
                            <TouchableOpacity
                            key={itemIndex}
                            style={[
                                styles.menuItem,
                                itemIndex === section.items.length - 1 && styles.menuItemLast
                            ]}
                            onPress={item.onPress}
                            disabled={item.hasToggle}
                            >
                            <View style={styles.menuItemContent}>
                                <View style={styles.menuItemLeft}>
                                    <View style={styles.menuIcon}>
                                        {item.icon}
                                    </View>
                                    <View style={styles.menuItemText}>
                                        <View style={styles.menuItemTitleRow}>
                                            <Text style={styles.menuItemTitle}>{item.title}</Text>
                                            {item.showBadge && (
                                                <View style={styles.proBadge}>
                                                    <Text style={styles.proBadgeText}>PRO</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                                    </View>
                                </View>
                                {item.hasToggle ? (
                                    <Switch
                                        value={item.toggleValue}
                                        onValueChange={item.onToggle}
                                        trackColor={{ false: '#E5E7EB', true: '#8B5CF6' }}
                                        thumbColor="#FFFFFF"
                                    />
                                ) : (
                                    <ChevronRight color="#9CA3AF" size={20} />
                                )}
                            </View>
                            </TouchableOpacity>
                        ))}
                        </View>
                    </Animated.View>
                ))}

                {/* Logout Button */}
                <Animated.View entering={FadeInUp.delay(1000)} style={styles.logoutSection}>
                    <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                        <LogOut color="#EF4444" size={20} />
                        <Text style={styles.logoutButtonText}>Sign Out</Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* Version */}
                <View style={styles.versionSection}>
                    <Text style={styles.versionText}>BeamDrop v1.0.0</Text>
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
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 28,
        color: '#1F2937',
    },
    userSection: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    userCard: {
        borderRadius: 20,
        padding: 24,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 60,
        height: 60,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    avatarText: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#FFFFFF',
    },
    userDetails: {
        flex: 1,
    },
    userName: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#FFFFFF',
        marginBottom: 4,
    },
    userEmail: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 8,
    },
    planBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
        gap: 4,
    },
    planText: {
        fontFamily: 'Inter-Medium',
        fontSize: 12,
        color: '#FFFFFF',
    },
    statsSection: {
        paddingHorizontal: 20,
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
        alignItems: 'center',
        padding: 6,
    },
    statNumber: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        marginBottom: 4,
    },
    statLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 10,
        color: '#6B7280',
        textAlign: 'center',
        
    },
    menuSection: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    menuItems: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    menuItem: {
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    menuItemLast: {
        borderBottomWidth: 0,
    },
    menuItemContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    menuIcon: {
        width: 40,
        height: 40,
        backgroundColor: '#F3F4F6',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    menuItemText: {
        flex: 1,
    },
    menuItemTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    menuItemTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 4,
    },
    proBadge: {
        backgroundColor: '#F59E0B',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    proBadgeText: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        color: '#FFFFFF',
    },
    menuItemSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    logoutSection: {
        paddingHorizontal: 20,
        marginBottom: 32,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FEF2F2',
        padding: 16,
        borderRadius: 12,
        gap: 8,
    },
    logoutButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#EF4444',
    },
    versionSection: {
        alignItems: 'center',
        paddingBottom: 20,
    },
    versionText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
    },
});