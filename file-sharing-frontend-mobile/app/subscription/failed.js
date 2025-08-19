import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XCircle, RefreshCw, ArrowLeft, CreditCard, HelpCircle, Mail } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown, BounceIn } from 'react-native-reanimated';

export default function SubscriptionFailedScreen() {
    const handleRetry = () => {
        router.back();
    };

    const handleGoBack = () => {
        router.push('/(tabs)');
    };

    const handleContactSupport = () => {
        // In a real app, this would open email client or support chat
        console.log('Contact support');
    };

    const commonIssues = [
        {
            icon: <CreditCard color="#EF4444" size={20} />,
            title: 'Payment Method',
            description: 'Check if your card details are correct and has sufficient funds',
            action: 'Update Payment',
        },
        {
            icon: <RefreshCw color="#F59E0B" size={20} />,
            title: 'Network Issue',
            description: 'Poor connection might have interrupted the payment process',
            action: 'Try Again',
        },
        {
            icon: <HelpCircle color="#8B5CF6" size={20} />,
            title: 'Bank Declined',
            description: 'Your bank might have declined the transaction for security',
            action: 'Contact Bank',
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {/* Error Animation */}
                <Animated.View entering={BounceIn.delay(300)} style={styles.errorIcon}>
                    <LinearGradient
                        colors={['#EF4444', '#DC2626']}
                        style={styles.errorGradient}
                    >
                        <XCircle color="#FFFFFF" size={64} />
                    </LinearGradient>
                </Animated.View>

                {/* Error Message */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.messageSection}>
                    <Text style={styles.errorTitle}>Payment Failed</Text>
                    <Text style={styles.errorSubtitle}>
                        We couldn't process your payment. Don't worry, no charges were made to your account.
                    </Text>
                </Animated.View>

                {/* Common Issues */}
                <Animated.View entering={FadeInUp.delay(800)} style={styles.issuesSection}>
                    <Text style={styles.issuesTitle}>Common Issues & Solutions</Text>
                    {commonIssues.map((issue, index) => (
                        <Animated.View 
                        key={index}
                        entering={FadeInUp.delay(1000 + index * 100)}
                        style={styles.issueItem}
                        >
                        <View style={styles.issueIcon}>
                            {issue.icon}
                        </View>
                        <View style={styles.issueContent}>
                            <Text style={styles.issueTitle}>{issue.title}</Text>
                            <Text style={styles.issueDescription}>{issue.description}</Text>
                        </View>
                        <TouchableOpacity style={styles.issueAction}>
                            <Text style={styles.issueActionText}>{issue.action}</Text>
                        </TouchableOpacity>
                        </Animated.View>
                    ))}
                </Animated.View>

                {/* Error Details */}
                <Animated.View entering={FadeInUp.delay(1400)} style={styles.detailsSection}>
                    <View style={styles.detailsCard}>
                        <Text style={styles.detailsTitle}>Error Details</Text>
                        <View style={styles.detailsRow}>
                            <Text style={styles.detailsLabel}>Error Code:</Text>
                            <Text style={styles.detailsValue}>PAYMENT_DECLINED_001</Text>
                        </View>
                        <View style={styles.detailsRow}>
                            <Text style={styles.detailsLabel}>Time:</Text>
                            <Text style={styles.detailsValue}>
                                {new Date().toLocaleString()}
                            </Text>
                        </View>
                        <View style={styles.detailsRow}>
                            <Text style={styles.detailsLabel}>Amount:</Text>
                            <Text style={styles.detailsValue}>₹99.99</Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Action Buttons */}
                <Animated.View entering={FadeInDown.delay(1600)} style={styles.actionsSection}>
                    <TouchableOpacity style={styles.primaryButton} onPress={handleRetry}>
                        <LinearGradient
                            colors={['#8B5CF6', '#7C3AED']}
                            style={styles.primaryGradient}
                        >
                            <RefreshCw color="#FFFFFF" size={20} />
                            <Text style={styles.primaryButtonText}>Try Again</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.secondaryButton} onPress={handleContactSupport}>
                        <Mail color="#6B7280" size={20} />
                        <Text style={styles.secondaryButtonText}>Contact Support</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.tertiaryButton} onPress={handleGoBack}>
                        <ArrowLeft color="#9CA3AF" size={16} />
                        <Text style={styles.tertiaryButtonText}>Back to Home</Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* Footer */}
                <Animated.View entering={FadeInUp.delay(1800)} style={styles.footer}>
                    <Text style={styles.footerText}>
                        Need help? Our support team is available 24/7
                    </Text>
                    <Text style={styles.footerSubtext}>
                        support@OpenBeam.com • +1 (555) 123-4567
                    </Text>
                </Animated.View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorIcon: {
    marginBottom: 32,
  },
  errorGradient: {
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
  errorTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 28,
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  issuesSection: {
    width: '100%',
    marginBottom: 32,
  },
  issuesTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  issueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  issueIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  issueContent: {
    flex: 1,
  },
  issueTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 4,
  },
  issueDescription: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  issueAction: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  issueActionText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: '#FFFFFF',
  },
  detailsSection: {
    width: '100%',
    marginBottom: 32,
  },
  detailsCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detailsTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailsLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  detailsValue: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#1F2937',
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
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#6B7280',
  },
  tertiaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  tertiaryButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#9CA3AF',
  },
  footer: {
    alignItems: 'center',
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
    lineHeight: 18,
  },
});