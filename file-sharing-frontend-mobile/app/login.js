import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const { login,user, isLoading } = useAuth();
    const{toast} = useToast();
    const handleLogin = async () => {
        console.log('Logging in', email, password);
        if (!email || !password) {
            toast('error','Field Empty!', 'Please fill in all fields');
            return;
        }
        login({email, password});
    };
    useEffect(()=>{
        if(user) router.push('(tabs)');
    },[user])
	const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };

    return (
        <SafeAreaView style={styles.container}>
        {/* Header */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
            <TouchableOpacity 
            style={styles.backButton}
            onPress={handleGoBack}
            >
            <ArrowLeft color="#1F2937" size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Sign In</Text>
            <View style={styles.placeholder} />
        </Animated.View>

        {/* Hero Section */}
        <Animated.View entering={FadeInUp.delay(400)} style={styles.heroSection}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
            Sign in to access your files and transfer history
            </Text>
        </Animated.View>

        {/* Form */}
        <Animated.View entering={FadeInUp.delay(600)} style={styles.form}>
            <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <View style={styles.inputContainer}>
                    <Mail color="#6B7280" size={20} />
                    <TextInput
                        style={styles.textInput}
                        placeholder="Enter your email"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                </View>
            </View>

            <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.inputContainer}>
                    <Lock color="#6B7280" size={20} />
                    <TextInput
                    style={styles.textInput}
                    placeholder="Enter your password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    />
                    <TouchableOpacity 
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                    >
                    {showPassword ? (
                        <EyeOff color="#6B7280" size={20} />
                    ) : (
                        <Eye color="#6B7280" size={20} />
                    )}
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity style={styles.forgotPassword}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                // disabled={isLoading}
            >
                <LinearGradient
                    colors={['#8B5CF6', '#3B82F6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.loginGradient}
                >
                    <Text style={styles.loginButtonText}>
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </Text>
                </LinearGradient>
            </TouchableOpacity>
        </Animated.View>

        {/* Social Login */}
        <Animated.View entering={FadeInUp.delay(800)} style={styles.socialSection}>
            <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
            </View>

            <View style={styles.socialButtons}>
            <TouchableOpacity style={styles.socialButton}>
                <Text style={styles.socialButtonText}>G</Text>
                <Text style={styles.socialButtonLabel}>Google</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton}>
                <Text style={styles.socialButtonText}>A</Text>
                <Text style={styles.socialButtonLabel}>Apple</Text>
            </TouchableOpacity>
            </View>
        </Animated.View>

        {/* Sign Up Link */}
        <Animated.View entering={FadeInDown.delay(1000)} style={styles.signupSection}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/signup')}>
            <Text style={styles.signupLink}>Sign Up</Text>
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
    heroSection: {
        paddingHorizontal: 20,
        paddingVertical: 32,
        alignItems: 'center',
    },
    title: {
        fontFamily: 'Inter-Bold',
        fontSize: 32,
        color: '#1F2937',
        marginBottom: 12,
        textAlign: 'center',
    },
    subtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 24,
    },
    form: {
        paddingHorizontal: 20,
        marginBottom: 32,
    },
    inputGroup: {
        marginBottom: 24,
    },
    inputLabel: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#1F2937',
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    textInput: {
        flex: 1,
        marginLeft: 12,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
    },
    eyeButton: {
        padding: 4,
    },
    forgotPassword: {
        alignSelf: 'flex-end',
        marginBottom: 32,
    },
    forgotPasswordText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#8B5CF6',
    },
    loginButton: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    loginButtonDisabled: {
        opacity: 0.7,
    },
    loginGradient: {
        paddingVertical: 18,
        alignItems: 'center',
    },
    loginButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    socialSection: {
        paddingHorizontal: 20,
        marginBottom: 32,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E5E7EB',
    },
    dividerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#9CA3AF',
        marginHorizontal: 16,
    },
    socialButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    socialButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingVertical: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        gap: 8,
    },
    socialButtonText: {
        fontFamily: 'Inter-Bold',
        fontSize: 16,
        color: '#1F2937',
    },
    socialButtonLabel: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
        color: '#6B7280',
    },
    signupSection: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    signupText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    signupLink: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#8B5CF6',
    },
});