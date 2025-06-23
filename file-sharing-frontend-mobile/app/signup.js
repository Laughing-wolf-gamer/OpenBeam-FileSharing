import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Lock, User, Eye, EyeOff, ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function SignupScreen() {
    const [email, setEmail] = useState('');
    const{toast} = useToast();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const { register,user, isLoading:loading,error, message } = useAuth();
	const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };
    const handleSignup = () => {
        if (!displayName || !email || !password || !confirmPassword) {
            toast('warning','Fields Empty!', 'Please fill in all fields');
            return;
        }

        if (password !== confirmPassword) {
            toast('error','Invalid Password', 'Passwords do not match');
            return;
        }

        if (password.length < 6) {
            error('warning','Password To Short', 'Password must be at least 6 characters');
            return;
        }		
        register({email, password, name:displayName});
        // Simulate signup
        // router.back();
    };
    useEffect(()=>{
        if(error){
            toast('error','failed',error)
        }
        if(message){
            toast('success','success',message)
        }
    },[error,message])
    useEffect(()=>{
        if(user) router.navigate('(tabs)');
    },[user])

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
                <Text style={styles.headerTitle}>Sign Up</Text>
                <View style={styles.placeholder} />
            </Animated.View>

            {/* Hero Section */}
            <Animated.View entering={FadeInUp.delay(400)} style={styles.heroSection}>
                <Text style={styles.title}>Create Account</Text>
                <Text style={styles.subtitle}>
                    Join BeamDrop and start sharing files securely
                </Text>
            </Animated.View>

            {/* Form */}
            <Animated.View entering={FadeInUp.delay(600)} style={styles.form}>
                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Full Name</Text>
                    <View style={styles.inputContainer}>
                        <User color="#6B7280" size={20} />
                        <TextInput
                            style={styles.textInput}
                            placeholder="Enter your full name"
                            value={displayName}
                            onChangeText={setDisplayName}
                            autoCapitalize="words"
                        />
                    </View>
                </View>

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
                            placeholder="Create a password"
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

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Confirm Password</Text>
                    <View style={styles.inputContainer}>
                        <Lock color="#6B7280" size={20} />
                        <TextInput
                        style={styles.textInput}
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        />
                    </View>
                </View>

                <TouchableOpacity 
                    style={[styles.signupButton, loading && styles.signupButtonDisabled]}
                    onPress={handleSignup}
                    disabled={loading}
                >
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.signupGradient}
                    >
                        <Text style={styles.signupButtonText}>
                        {loading ? 'Creating Account...' : 'Create Account'}
                        </Text>
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={styles.termsText}>
                By creating an account, you agree to our{' '}
                <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
                </Text>
            </Animated.View>

            {/* Social Login */}
            <Animated.View entering={FadeInUp.delay(800)} style={styles.socialSection}>
                <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or sign up with</Text>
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

            {/* Login Link */}
            <Animated.View entering={FadeInDown.delay(1000)} style={styles.loginSection}>
                <Text style={styles.loginText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => router.push('/login')}>
                    <Text style={styles.loginLink}>Sign In</Text>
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
        paddingVertical: 24,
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
        marginBottom: 24,
    },
    inputGroup: {
        marginBottom: 20,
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
    signupButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
        marginBottom: 16,
    },
    signupButtonDisabled: {
        opacity: 0.7,
    },
    signupGradient: {
        paddingVertical: 18,
        alignItems: 'center',
    },
    signupButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    termsText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 18,
    },
    termsLink: {
        color: '#8B5CF6',
    },
    socialSection: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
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
    loginSection: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    loginText: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    loginLink: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#8B5CF6',
    },
});