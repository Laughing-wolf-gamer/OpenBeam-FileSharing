import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Crown, Zap, Shield, Users, Check, Star, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';

const { width } = Dimensions.get('window');


export default function SubscriptionScreen() {
    const [selectedPlan, setSelectedPlan] = useState('pro');
    const [billingPeriod, setBillingPeriod] = useState('yearly');

    const plans = [
        {
            id: 'free',
            name: 'Free',
            price: 0,
            period: 'forever',
            icon: <Zap color="#6B7280" size={24} />,
            gradient: ['#F9FAFB', '#F3F4F6'],
            features: [
                'Basic file sharing',
                'QR code generation',
                'Standard encryption',
                'Email support',
            ],
            limits: {
                storage: '1 GB',
                fileSize: '100 MB',
                transfers: '10/day',
                retention: '7 days',
            },
        },
        {
            id: 'pro',
            name: 'Pro',
            price: billingPeriod === 'monthly' ? 9.99 : 99.99,
            period: billingPeriod === 'monthly' ? '/month' : '/year',
            originalPrice: billingPeriod === 'yearly' ? 119.88 : undefined,
            popular: true,
            icon: <Crown color="#F59E0B" size={24} />,
            gradient: ['#F59E0B', '#D97706'],
            features: [
                'Everything in Free',
                'Advanced encryption',
                'Password protection',
                'Custom expiry dates',
                'Download tracking',
                'Priority support',
                'No watermarks',
                'Bulk uploads',
            ],
            limits: {
                storage: '100 GB',
                fileSize: '5 GB',
                transfers: 'Unlimited',
                retention: '90 days',
            },
        },
        {
            id: 'team',
            name: 'Team',
            price: billingPeriod === 'monthly' ? 29.99 : 299.99,
            period: billingPeriod === 'monthly' ? '/month' : '/year',
            originalPrice: billingPeriod === 'yearly' ? 359.88 : undefined,
            icon: <Users color="#8B5CF6" size={24} />,
            gradient: ['#8B5CF6', '#7C3AED'],
            features: [
                'Everything in Pro',
                'Team collaboration',
                'Admin dashboard',
                'User management',
                'Audit logs',
                'API access',
                'Custom branding',
                'SSO integration',
                'Dedicated support',
            ],
            limits: {
                storage: '1 TB',
                fileSize: '50 GB',
                transfers: 'Unlimited',
                retention: '1 year',
            },
        },
    ];

    const handlePurchase = (planId) => {
        if (planId === 'free') {
            router.back();
            return;
        }

        // Simulate purchase process
        const success = Math.random() > 0.3; // 70% success rate for demo
        
        if (success) {
            router.push('/subscription/success');
        } else {
            router.push('/subscription/failed');
        }
    };

    const renderPlanCard = (plan, index) => {
        const isSelected = selectedPlan === plan.id;
        const isFree = plan.id === 'free';

        return (
            <Animated.View 
                key={plan.id}
                entering={SlideInRight.delay(index * 150)}
                style={[
                    styles.planCard,
                    isSelected && styles.planCardSelected,
                    plan.popular && styles.planCardPopular,
                ]}
            >
                {plan.popular && (
                    <View style={styles.popularBadge}>
                        <Star color="#F59E0B" size={12} fill="#F59E0B" />
                        <Text style={styles.popularText}>Most Popular</Text>
                    </View>
                )}

                <TouchableOpacity
                    style={styles.planContent}
                    onPress={() => setSelectedPlan(plan.id)}
                    activeOpacity={0.8}
                >
                    {/* Plan Header */}
                    <View style={styles.planHeader}>
                        <LinearGradient
                            colors={plan.gradient}
                            style={styles.planIconContainer}
                        >
                            {plan.icon}
                        </LinearGradient>
                        <View style={styles.planTitleContainer}>
                            <Text style={styles.planName}>{plan.name}</Text>
                            <View style={styles.planPricing}>
                                <Text style={styles.planPrice}>
                                    ₹{plan.price}
                                    <Text style={styles.planPeriod}>{plan.period}</Text>
                                </Text>
                                {plan.originalPrice && (
                                    <Text style={styles.originalPrice}>
                                        ₹{plan.originalPrice}/year
                                    </Text>
                                )}
                            </View>
                        </View>
                    </View>

                    {/* Plan Limits */}
                    <View style={styles.planLimits}>
                        <View style={styles.limitItem}>
                            <Text style={styles.limitLabel}>Storage</Text>
                            <Text style={styles.limitValue}>{plan.limits.storage}</Text>
                        </View>
                        <View style={styles.limitItem}>
                            <Text style={styles.limitLabel}>Max File Size</Text>
                            <Text style={styles.limitValue}>{plan.limits.fileSize}</Text>
                        </View>
                        <View style={styles.limitItem}>
                            <Text style={styles.limitLabel}>Daily Transfers</Text>
                            <Text style={styles.limitValue}>{plan.limits.transfers}</Text>
                        </View>
                        <View style={styles.limitItem}>
                            <Text style={styles.limitLabel}>Retention</Text>
                            <Text style={styles.limitValue}>{plan.limits.retention}</Text>
                        </View>
                    </View>

                    {/* Plan Features */}
                    <View style={styles.planFeatures}>
                        {plan.features.map((feature, featureIndex) => (
                        <View key={featureIndex} style={styles.featureItem}>
                            <Check color="#10B981" size={16} strokeWidth={2} />
                            <Text style={styles.featureText}>{feature}</Text>
                        </View>
                        ))}
                    </View>

                    {/* Purchase Button */}
                    <TouchableOpacity
                        style={[
                            styles.purchaseButton,
                            isFree && styles.purchaseButtonFree,
                        ]}
                        onPress={() => handlePurchase(plan.id)}
                    >
                        <LinearGradient
                            colors={isFree ? ['#F9FAFB', '#F3F4F6'] : plan.gradient}
                            style={styles.purchaseGradient}
                        >
                            <Text style={[
                                styles.purchaseButtonText,
                                isFree && styles.purchaseButtonTextFree,
                            ]}>
                                {isFree ? 'Current Plan' : 'Start Free Trial'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </TouchableOpacity>
            </Animated.View>
        );
    };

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
                    <Text style={styles.headerTitle}>Choose Your Plan</Text>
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
                        <Sparkles color="#FFFFFF" size={32} />
                        <Text style={styles.heroTitle}>Unlock Premium Features</Text>
                        <Text style={styles.heroSubtitle}>
                            Get more storage, advanced security, and powerful collaboration tools
                        </Text>
                    </LinearGradient>
                </Animated.View>

                {/* Billing Toggle */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.billingSection}>
                    <View style={styles.billingToggle}>
                        <TouchableOpacity
                            style={[
                                styles.billingOption,
                                billingPeriod === 'monthly' && styles.billingOptionActive,
                            ]}
                            onPress={() => setBillingPeriod('monthly')}
                        >
                            <Text style={[
                                styles.billingOptionText,
                                billingPeriod === 'monthly' && styles.billingOptionTextActive,
                            ]}>
                                Monthly
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.billingOption,
                                billingPeriod === 'yearly' && styles.billingOptionActive,
                            ]}
                            onPress={() => setBillingPeriod('yearly')}
                        >
                            <Text style={[
                                styles.billingOptionText,
                                billingPeriod === 'yearly' && styles.billingOptionTextActive,
                            ]}>
                                Yearly
                            </Text>
                            <View style={styles.saveBadge}>
                                <Text style={styles.saveText}>Save 17%</Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* Plans */}
                <View style={styles.plansSection}>
                    {plans.map((plan, index) => renderPlanCard(plan, index))}
                </View>

                {/* Features Comparison */}
                <Animated.View entering={FadeInUp.delay(1200)} style={styles.comparisonSection}>
                    <Text style={styles.comparisonTitle}>Why Upgrade?</Text>
                    <View style={styles.comparisonGrid}>
                        <View style={styles.comparisonItem}>
                            <Shield color="#10B981" size={24} />
                            <Text style={styles.comparisonItemTitle}>Advanced Security</Text>
                            <Text style={styles.comparisonItemText}>
                                End-to-end encryption with password protection
                            </Text>
                        </View>
                        <View style={styles.comparisonItem}>
                            <Zap color="#F59E0B" size={24} />
                            <Text style={styles.comparisonItemTitle}>Faster Transfers</Text>
                            <Text style={styles.comparisonItemText}>
                                Priority servers for lightning-fast uploads
                            </Text>
                        </View>
                        <View style={styles.comparisonItem}>
                            <Users color="#8B5CF6" size={24} />
                            <Text style={styles.comparisonItemTitle}>Team Collaboration</Text>
                            <Text style={styles.comparisonItemText}>
                                Share with teams and manage permissions
                            </Text>
                        </View>
                        <View style={styles.comparisonItem}>
                            <Crown color="#EC4899" size={24} />
                            <Text style={styles.comparisonItemTitle}>Premium Support</Text>
                            <Text style={styles.comparisonItemText}>
                                24/7 priority support from our experts
                            </Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Footer */}
                <Animated.View entering={FadeInDown.delay(1400)} style={styles.footer}>
                    <Text style={styles.footerText}>
                        All plans include a 14-day free trial. Cancel anytime.
                    </Text>
                    <Text style={styles.footerSubtext}>
                        Secure payments powered by industry-leading encryption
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
    heroSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    heroGradient: {
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
    },
    heroTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#FFFFFF',
        marginTop: 16,
        marginBottom: 8,
        textAlign: 'center',
    },
    heroSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        lineHeight: 24,
    },
    billingSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    billingToggle: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        padding: 4,
    },
    billingOption: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    billingOptionActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    billingOptionText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    billingOptionTextActive: {
        color: '#1F2937',
    },
    saveBadge: {
        backgroundColor: '#10B981',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    saveText: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        color: '#FFFFFF',
    },
    plansSection: {
        paddingHorizontal: 20,
        gap: 16,
        marginBottom: 40,
    },
    planCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#F3F4F6',
        overflow: 'hidden',
        position: 'relative',
    },
    planCardSelected: {
        borderColor: '#8B5CF6',
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 8,
    },
    planCardPopular: {
        borderColor: '#F59E0B',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 8,
    },
    popularBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: '#F59E0B',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderBottomLeftRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        zIndex: 1,
    },
    popularText: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        color: '#FFFFFF',
    },
    planContent: {
        padding: 24,
    },
    planHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    planIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    planTitleContainer: {
        flex: 1,
    },
    planName: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        marginBottom: 4,
    },
    planPricing: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
    },
    planPrice: {
        fontFamily: 'Inter-Bold',
        fontSize: 24,
        color: '#1F2937',
    },
    planPeriod: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    originalPrice: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
        textDecorationLine: 'line-through',
    },
    planLimits: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    limitItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    limitLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    limitValue: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
    },
    planFeatures: {
        marginBottom: 24,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 12,
    },
    featureText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#1F2937',
        flex: 1,
    },
    purchaseButton: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    purchaseButtonFree: {
        opacity: 0.7,
    },
    purchaseGradient: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    purchaseButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    purchaseButtonTextFree: {
        color: '#6B7280',
    },
    comparisonSection: {
        marginHorizontal: 20,
        marginBottom: 40,
    },
    comparisonTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        textAlign: 'center',
        marginBottom: 24,
    },
    comparisonGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    comparisonItem: {
        width: (width - 56) / 2,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
    },
    comparisonItemTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
        marginTop: 12,
        marginBottom: 8,
        textAlign: 'center',
    },
    comparisonItemText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 18,
    },
    footer: {
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    footerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 8,
    },
    footerSubtext: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
    },
});