import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Zap, Shield, QrCode, Globe, ArrowRight, Users, UploadIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';

const { width } = Dimensions.get('window');

const HomeScreen = ()=> {
    const{user} = useAuth();
    const features = [
        {
            icon: <Zap color="#8B5CF6" size={24} />,
            title: 'Lightning Fast',
            description: 'Transfer files instantly with WebRTC technology'
        },
        {
            icon: <Shield color="#8B5CF6" size={24} />,
            title: 'Private & Secure',
            description: 'End-to-end encryption keeps your files safe'
        },
        {
            icon: <QrCode color="#8B5CF6" size={24} />,
            title: 'QR Sharing',
            description: 'Share files with a simple QR code scan'
        },
        {
            icon: <Globe color="#8B5CF6" size={24} />,
            title: 'No Limits',
            description: 'Share across any device, anywhere'
        }
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Hero Section */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.heroSection}>
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroGradient}
                    >
                        <View style={styles.heroContent}>
                            <Text style={styles.heroTitle}>BeamDrop</Text>
                            <Text style={styles.heroSubtitle}>
                                Share files instantly, securely, and seamlessly across any device
                            </Text>
                            
                            <TouchableOpacity 
                                style={styles.ctaButton}
                                onPress={() => router.push('/upload')}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.ctaButtonText}>Send a File</Text>
                                <ArrowRight color="#FFFFFF" size={20} strokeWidth={2} />
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>
                </Animated.View>

                {/* Stats Section */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.statsSection}>
                <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>1.2M+</Text>
                        <Text style={styles.statLabel}>Files Shared Today</Text>
                    </View>
                    <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                        <Text style={styles.statNumber}>50TB+</Text>
                        <Text style={styles.statLabel}>Data Transferred</Text>
                    </View>
                    <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                        <Text style={styles.statNumber}>99.9%</Text>
                        <Text style={styles.statLabel}>Uptime</Text>
                    </View>
                </View>
                </Animated.View>

                {/* Features Section */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.featuresSection}>
                    <Text style={styles.sectionTitle}>Why Choose BeamDrop?</Text>
                    <View style={styles.featuresGrid}>
                        {features.map((feature, index) => (
                            <Animated.View 
                                key={index}
                                entering={FadeInUp.delay(800 + index * 100)}
                                style={styles.featureCard}
                            >
                                <View style={styles.featureIcon}>
                                    {feature.icon}
                                </View>
                                <Text style={styles.featureTitle}>{feature.title}</Text>
                                <Text style={styles.featureDescription}>{feature.description}</Text>
                            </Animated.View>
                        ))}
                    </View>
                </Animated.View>

                {/* Quick Actions */}
                <Animated.View entering={FadeInDown.delay(1000)} style={styles.quickActions}>
                    {
                        !user ? <TouchableOpacity 
                            style={styles.quickActionButton}
                            onPress={() => router.push('/login')}
                            activeOpacity={0.7}
                        >
                            <Users color="#8B5CF6" size={20} />
                            <Text style={styles.quickActionText}>Sign In</Text>
                        </TouchableOpacity> :(
                            <TouchableOpacity 
                                style={styles.quickActionButton}
                                onPress={() => router.push('/upload')}
                                activeOpacity={0.7}
                            >
                                <UploadIcon color="#8B5CF6" size={20} />
                                <Text style={styles.quickActionText}>Start Uploads</Text>
                            </TouchableOpacity>
                        )
                    }
                    
                    
                    <TouchableOpacity 
                        style={[styles.quickActionButton, styles.quickActionSecondary]}
                        onPress={() => router.push('/history')}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.quickActionTextSecondary}>View History</Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Secure • Private • Fast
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
    heroSection: {
        marginHorizontal: 20,
        marginTop: 20,
        marginBottom: 30,
    },
    heroGradient: {
        borderRadius: 20,
        padding: 30,
    },
    heroContent: {
        alignItems: 'center',
    },
    heroTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 32,
        color: '#FFFFFF',
        marginBottom: 12,
    },
    heroSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 30,
        opacity: 0.9,
        lineHeight: 24,
    },
    ctaButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    ctaButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    statsSection: {
        marginHorizontal: 20,
        marginBottom: 40,
    },
    statsContainer: {
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statNumber: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        marginBottom: 4,
    },
    statLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
    },
    statDivider: {
        width: 1,
        height: 30,
        backgroundColor: '#E5E7EB',
        marginHorizontal: 10,
    },
    featuresSection: {
        marginHorizontal: 20,
        marginBottom: 40,
    },
    sectionTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#1F2937',
        marginBottom: 24,
        textAlign: 'center',
    },
    featuresGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    featureCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        width: (width - 56) / 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    featureIcon: {
        width: 48,
        height: 48,
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    featureTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 8,
    },
    featureDescription: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    quickActions: {
        marginHorizontal: 20,
        marginBottom: 40,
        gap: 12,
    },
    quickActionButton: {
        backgroundColor: '#F9FAFB',
        padding: 16,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    quickActionSecondary: {
        backgroundColor: '#8B5CF6',
    },
    quickActionText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
    },
    quickActionTextSecondary: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    footer: {
        alignItems: 'center',
        paddingBottom: 20,
    },
    footerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#9CA3AF',
    },
});

export default HomeScreen;