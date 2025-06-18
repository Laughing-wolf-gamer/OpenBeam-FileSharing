import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,TextArea, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Camera, User, Mail, Phone, MapPin, Calendar, Globe, Save, X, Pen } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../contexts/AuthContext';


export default function EditProfileScreen() {
    const [profile, setProfile] = useState(null);
    const { user, UpdateUser, UpdatePassword } = useAuth();

    const [hasChanges, setHasChanges] = useState(false);
    const [saving, setSaving] = useState(false);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        if (user) setProfile({ ...user });
    }, [user]);

    const updateProfile = (field, value) => {
        setProfile((prev) => ({ ...prev, [field]: value }));
        setHasChanges(true);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
        await UpdateUser(profile);
        setHasChanges(false);
        } catch (e) {
        Alert.alert('Error', 'Failed to update profile.');
        } finally {
        setSaving(false);
        }
    };

    const handleCancel = () => {
        if (hasChanges) {
            Alert.alert('Discard Changes', 'You have unsaved changes. Discard them?', [
                { text: 'Keep Editing', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => router.back() },
            ]);
        } else {
            handleGoBack();
        }
    };
    const handleGoBack = () => {
        try {
            router.go(); // Try to go back
        } catch {
            router.replace('(tabs)'); // Fallback if nothing to go back to
        }
    };

    const handlePasswordChange = async () => {
        if (!currentPassword || !newPassword) {
            Alert.alert('Error', 'Both fields are required.');
            return;
        }

        try {
            setChangingPassword(true);
            await UpdatePassword({ currentPassword, newPassword });
            Alert.alert('Success', 'Password changed successfully.');
            setCurrentPassword('');
            setNewPassword('');
        } catch (error) {
            Alert.alert('Error', error?.response?.data?.message || 'Failed to change password.');
        } finally {
            setChangingPassword(false);
        }
    };

    const handleAvatarChange = () => {
        Alert.alert('Change Avatar', 'Avatar update feature coming soon!');
    };

    const inputSections = [
        {
        title: 'Basic Information',
        fields: [
            {
                key: 'name',
                label: 'Full Name',
                icon: <User color="#8B5CF6" size={20} />,
                placeholder: 'Enter your name',
                multiline: false,
                required: true,
            },
            {
                key: 'email',
                label: 'Email Address',
                icon: <Mail color="#8B5CF6" size={20} />,
                placeholder: 'Enter your email',
                keyboardType: 'email-address',
                multiline: false,
                required: true,
            },
            {
                key: 'description',
                label: 'Description',
                icon: <Pen color="#8B5CF6" size={20} />,
                placeholder: 'Tell us about yourself',
                keyboardType: 'default',
                multiline: true,
                numberOfLines: 4,
            },
        ],
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <TouchableOpacity style={styles.headerButton} onPress={handleCancel}>
                        <X color="#EF4444" size={24} />
                    </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                    <TouchableOpacity
                        style={[styles.headerButton, (!hasChanges || saving) && styles.headerButtonDisabled]}
                        onPress={handleSave}
                        disabled={!hasChanges || saving}
                    >
                        <Save color={hasChanges && !saving ? "#10B981" : "#9CA3AF"} size={24} />
                    </TouchableOpacity>
                </Animated.View>

                {/* Avatar */}
                <Animated.View entering={FadeInUp.delay(300)} style={styles.avatarSection}>
                <View style={styles.avatarContainer}>
                    <Image
                    source={{ uri: profile?.avatar || 'https://via.placeholder.com/100' }}
                    style={styles.avatar}
                    />
                    <TouchableOpacity style={styles.avatarButton} onPress={handleAvatarChange}>
                    <LinearGradient colors={['#8B5CF6', '#3B82F6']} style={styles.avatarButtonGradient}>
                        <Camera color="#FFFFFF" size={16} />
                    </LinearGradient>
                    </TouchableOpacity>
                </View>
                <Text style={styles.avatarLabel}>Tap to change photo</Text>
                </Animated.View>

                {/* Profile Form */}
                {inputSections.map((section, index) => (
                <Animated.View
                    key={section.title}
                    entering={FadeInUp.delay(600 + index * 200)}
                    style={styles.section}
                >
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                    <View style={styles.sectionContent}>
                    {section.fields.map((field, idx) => (
                        <View
                        key={field.key}
                        style={[
                            styles.inputGroup,
                            idx === section.fields.length - 1 && styles.inputGroupLast,
                        ]}
                        >
                        <Text style={styles.inputLabel}>
                            {field.label}
                            {field.required && <Text style={styles.required}> *</Text>}
                        </Text>
                        <View style={styles.inputContainer}>
                            <View style={styles.inputIcon}>{field.icon}</View>
                            {profile && (
                            <TextInput
                                style={[
                                styles.textInput,
                                field.multiline && styles.textInputMultiline,
                                ]}
                                placeholder={field.placeholder}
                                value={profile[field.key] || ''}
                                onChangeText={(value) => updateProfile(field.key, value)}
                                keyboardType={field.keyboardType || 'default'}
                                multiline={field.multiline}
                                numberOfLines={field.numberOfLines || 1}
                            />
                            )}
                        </View>
                        </View>
                    ))}
                    </View>
                </Animated.View>
                ))}

                {/* Save Button */}
                <Animated.View entering={FadeInDown.delay(1000)} style={styles.saveSection}>
                <TouchableOpacity
                    style={[styles.saveButton, (!hasChanges || saving) && styles.saveButtonDisabled]}
                    onPress={handleSave}
                    disabled={!hasChanges || saving}
                >
                    <LinearGradient
                    colors={hasChanges && !saving ? ['#10B981', '#059669'] : ['#E5E7EB', '#E5E7EB']}
                    style={styles.saveGradient}
                    >
                    <Save color="#FFFFFF" size={20} />
                    <Text style={styles.saveButtonText}>
                        {saving ? 'Saving...' : 'Save Changes'}
                    </Text>
                    </LinearGradient>
                </TouchableOpacity>
                </Animated.View>

                {/* Password Section */}
                <Animated.View entering={FadeInUp.delay(1200)} style={styles.section}>
                <Text style={styles.sectionTitle}>Change Password</Text>
                <View style={styles.sectionContent}>
                    <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Current Password</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Enter current password"
                        secureTextEntry
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                    />
                    </View>
                    <View style={[styles.inputGroup, styles.inputGroupLast]}>
                    <Text style={styles.inputLabel}>New Password</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Enter new password"
                        secureTextEntry
                        value={newPassword}
                        onChangeText={setNewPassword}
                    />
                    </View>
                    <TouchableOpacity
                    style={[styles.saveButton, changingPassword && styles.saveButtonDisabled]}
                    onPress={handlePasswordChange}
                    disabled={changingPassword}
                    >
                    <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.saveGradient}>
                        <Text style={styles.saveButtonText}>
                        {changingPassword ? 'Updating...' : 'Change Password'}
                        </Text>
                    </LinearGradient>
                    </TouchableOpacity>
                </View>
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                <Text style={styles.footerText}>
                    Your profile information is private and secure.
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
    headerButton: {
        padding: 8,
    },
    headerButtonDisabled: {
        opacity: 0.5,
    },
    headerTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 18,
        color: '#1F2937',
    },
    avatarSection: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 12,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F3F4F6',
    },
    avatarButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        borderRadius: 16,
        overflow: 'hidden',
    },
    avatarButtonGradient: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarLabel: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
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
    inputGroup: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    inputGroupLast: {
        borderBottomWidth: 0,
    },
    inputLabel: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
        marginBottom: 8,
    },
    required: {
        color: '#EF4444',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    inputIcon: {
        marginRight: 12,
        marginTop: 2,
    },
    textInput: {
        flex: 1,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
        minHeight: 20,
    },
    textInputMultiline: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    saveSection: {
        marginHorizontal: 20,
        marginBottom: 32,
    },
    saveButton: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    saveGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 8,
    },
    saveButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    footer: {
        alignItems: 'center',
        paddingBottom: 32,
    },
    footerText: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
    },
});