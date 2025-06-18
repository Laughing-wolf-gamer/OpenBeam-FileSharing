import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle, Crown, ArrowRight, Home, Download } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';

export default function SubscriptionSuccessScreen() {
    const handleGoHome = () => {
        router.push('/(tabs)');
    };

    const handleViewFeatures = () => {
        router.push('/profile');
    };

    const benefits = [
        {
            icon: <Crown color="#F59E0B" size={20} />,
            title: 'Premium Features Unlocked',
            description: 'Access to all Pro features and advanced tools',
        },
        {
            icon: <Download color="#10B981" size={20} />,
            title: '100 GB Storage',
            description: 'Massive storage space for all your files',
        },
        {
            icon: <CheckCircle color="#8B5CF6" size={20} />,
            title: 'Priority Support',
            description: '24/7 dedicated support from our team',
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.content}>
                    {/* Success Animation */}
                    <Animated.View entering={BounceIn.delay(300)} style={styles.successIcon}>
                        <LinearGradient
                            colors={['#10B981', '#059669']}
                            style={styles.successGradient}
                        >
                            <CheckCircle color="#FFFFFF" size={64} fill="#FFFFFF" />
                        </LinearGradient>
                    </Animated.View>

                    {/* Success Message */}
                    <Animated.View entering={FadeInUp.delay(600)} style={styles.messageSection}>
                        <Text style={styles.successTitle}>Welcome to Pro!</Text>
                        <Text style={styles.successSubtitle}>
                            Your subscription has been activated successfully. You now have access to all premium features.
                        </Text>
                    </Animated.View>

                    {/* Benefits */}
                    <Animated.View entering={FadeInUp.delay(800)} style={styles.benefitsSection}>
                        <Text style={styles.benefitsTitle}>What's New for You</Text>
                        {benefits.map((benefit, index) => (
                            <Animated.View 
                                key={index}
                                entering={FadeInUp.delay(1000 + index * 100)}
                                style={styles.benefitItem}
                            >
                                <View style={styles.benefitIcon}>
                                    {benefit.icon}
                                </View>
                                <View style={styles.benefitContent}>
                                    <Text style={styles.benefitTitle}>{benefit.title}</Text>
                                    <Text style={styles.benefitDescription}>{benefit.description}</Text>
                                </View>
                            </Animated.View>
                        ))}
                    </Animated.View>

                    {/* Subscription Details */}
                    <Animated.View entering={FadeInUp.delay(1400)} style={styles.detailsSection}>
                        <LinearGradient
                            colors={['#F59E0B', '#D97706']}
                            style={styles.detailsGradient}
                        >
                            <View style={styles.detailsContent}>
                                <Crown color="#FFFFFF" size={24} />
                                <View style={styles.detailsText}>
                                    <Text style={styles.detailsTitle}>BeamDrop Pro</Text>
                                    <Text style={styles.detailsSubtitle}>Annual Subscription</Text>
                                </View>
                                <Text style={styles.detailsPrice}>$99.99/year</Text>
                            </View>
                            <View style={styles.detailsFooter}>
                                <Text style={styles.detailsFooterText}>
                                    Next billing: January 15, 2026
                                </Text>
                            </View>
                        </LinearGradient>
                    </Animated.View>

                    {/* Action Buttons */}
                    <Animated.View entering={FadeInDown.delay(1600)} style={styles.actionsSection}>
                        <TouchableOpacity style={styles.primaryButton} onPress={handleGoHome}>
                            <LinearGradient
                            colors={['#8B5CF6', '#7C3AED']}
                            style={styles.primaryGradient}
                        >
                            <Home color="#FFFFFF" size={20} />
                            <Text style={styles.primaryButtonText}>Go to Home</Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.secondaryButton} onPress={handleViewFeatures}>
                            <Text style={styles.secondaryButtonText}>View Profile</Text>
                            <ArrowRight color="#8B5CF6" size={16} />
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Footer */}
                    <Animated.View entering={FadeInUp.delay(1800)} style={styles.footer}>
                        <Text style={styles.footerText}>
                            Thank you for choosing BeamDrop Pro! 🎉
                        </Text>
                        <Text style={styles.footerSubtext}>
                            You can manage your subscription anytime in your profile settings
                        </Text>
                    </Animated.View>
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
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 40, // add space at the bottom
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    successIcon: {
        marginBottom: 32,
    },
    successGradient: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    messageSection: {
        alignItems: 'center',
        marginBottom: 40,
    },
    successTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 28,
        color: '#1F2937',
        marginBottom: 12,
        textAlign: 'center',
    },
    successSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: 20,
    },
    benefitsSection: {
        width: '100%',
        marginBottom: 32,
    },
    benefitsTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
        marginBottom: 20,
        textAlign: 'center',
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        marginBottom: 12,
    },
    benefitIcon: {
        width: 40,
        height: 40,
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    benefitContent: {
        flex: 1,
    },
    benefitTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 4,
    },
    benefitDescription: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    detailsSection: {
        width: '100%',
        marginBottom: 32,
    },
    detailsGradient: {
        borderRadius: 20,
        padding: 24,
    },
    detailsContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    detailsText: {
        flex: 1,
        marginLeft: 16,
    },
    detailsTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 18,
        color: '#FFFFFF',
        marginBottom: 4,
    },
    detailsSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    detailsPrice: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#FFFFFF',
    },
    detailsFooter: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.2)',
        paddingTop: 16,
    },
    detailsFooterText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
    },
    actionsSection: {
        width: '100%',
        gap: 12,
        marginBottom: 32,
    },
    primaryButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    primaryGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 8,
    },
    primaryButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    secondaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        paddingVertical: 18,
        gap: 8,
    },
    secondaryButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#8B5CF6',
    },
    footer: {
        alignItems: 'center',
    },
    footerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
        textAlign: 'center',
        marginBottom: 8,
    },
    footerSubtext: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
        lineHeight: 18,
    },
});