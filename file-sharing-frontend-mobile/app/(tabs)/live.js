import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Zap, Send, Users, QrCode, Copy, Wifi, Globe, Shield, ArrowRight, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown, SlideInRight } from 'react-native-reanimated';
import { generateRoomRandId } from '../../config';
import { useAuth } from '../../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSocket } from '../../contexts/SocketContext';
import { useToast } from '../../contexts/ToastContext';
export default function LiveShareScreen() {
    const {user} = useAuth();
    const{toast} = useToast();
    const{socket} = useSocket();
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [roomCode, setRoomCode] = useState('');
    const [userName, setUserName] = useState('');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [roomName, setRoomName] = useState('');
    const [roomPassword, setRoomPassword] = useState('');
    const [maxUsers, setMaxUsers] = useState('5');
    const[recentRooms, setRecentRooms] = useState([])

    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [joiningRoom, setJoiningRoom] = useState(null);
    const [enteredPassword, setEnteredPassword] = useState('');
    useEffect(() => {
        if (socket) {
            socket.on('room-list',(data)=>{
                console.log('Room list:', data);
                setRecentRooms(data);
            })
            return ()=>{
                socket.off('room-list');
            }
        }
    }, [socket]);
    const handleCreateRoom = () => {
        setShowCreateModal(true);
    };
    const handleConfirmCreateRoom = async () => {
        if (!roomName.trim()) {
            toast('warning','No Room Name!', 'Please enter a room name');
            return;
        }
        
        try {
            const newRoom = {
                name: roomName,
                roomId: generateRoomRandId(),
                isPasswordProtected: roomPassword? true : false,
                password:roomPassword || null,
                maxUsers:parseInt(maxUsers),
                currentUsers: 1,
                createdAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
                isActive: true,
                createdBy: user?.name || 'anonymous' // safer access
            };

            console.log("roomName:", newRoom);
            
            setShowCreateModal(false);
            const existingRoom = await AsyncStorage.getItem('liveShareRoom');
            console.log('existing room:', existingRoom);
            await AsyncStorage.setItem('liveShareRoom', JSON.stringify(newRoom));

            router.push(`/live/room/${newRoom.roomId}?mode=host`);
        } catch (error) {
            console.error("❌ Error in handleConfirmCreateRoom:", error);
        }

    };
    const handleJoinRecentRoom = async (room) => {
        console.log("handleJoinRecentRoom:", room);
        if (!room.roomId.trim()) {
            toast('error',"Failed", "Invalid room code");
            return;
        }

        if (room.isPasswordProtected) {
            setJoiningRoom(room);
            setShowPasswordModal(true);
        } else {
            await AsyncStorage.setItem('liveShareRoom', JSON.stringify(room));
            router.push(`/live/room/${room.roomId.toUpperCase()}?mode=guest&name=${encodeURIComponent(userName)}`);
        }
    };
    const handleConfirmPassword = async () => {
        if (!joiningRoom) return;
        console.log("handleConfirmPassword:", joiningRoom);
        if (joiningRoom.password === enteredPassword) {
            await AsyncStorage.setItem('liveShareRoom', JSON.stringify(joiningRoom));
            setShowPasswordModal(false);
            router.push(`/live/room/${joiningRoom.roomId.toUpperCase()}?mode=guest&name=${encodeURIComponent(userName)}`);
        } else {
            toast('error',"Incorrect Password", "The password you entered is incorrect.");
        }
    };
    useEffect(()=>{
        if(socket) socket.emit('room-list');
    },[socket])


    const handleJoinRoom = () => {
        if (!roomCode.trim()) {
            // Alert.alert('Error', 'Please enter a room code');
            toast('warning',"No Code Entered", "Please enter a room code");
            return;
        }
        setShowJoinModal(false);
        router.push(`/live/room/${roomCode.toUpperCase()}?mode=guest&name=${encodeURIComponent(userName)}`);
    };

    const features = [
        {
            icon: <Zap color="#F59E0B" size={24} />,
            title: 'Instant Sharing',
            description: 'Share files in real-time with multiple participants',
        },
        {
            icon: <Shield color="#10B981" size={24} />,
            title: 'Secure Rooms',
            description: 'End-to-end encrypted file transfers',
        },
        {
            icon: <Globe color="#3B82F6" size={24} />,
            title: 'Cross Platform',
            description: 'Works on any device with a web browser',
        },
        {
            icon: <Wifi color="#8B5CF6" size={24} />,
            title: 'Real-time Sync',
            description: 'See participants and files instantly',
        },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow:1,padding:8}}>
                {/* Header */}
                <Animated.View entering={FadeInUp.delay(200)} style={styles.header}>
                    <Text style={styles.headerTitle}>Live Share</Text>
                    <Text style={styles.headerSubtitle}>
                        Share files instantly with anyone, anywhere
                    </Text>
                </Animated.View>

                {/* Hero Section */}
                <Animated.View entering={FadeInUp.delay(400)} style={styles.heroSection}>
                    <LinearGradient
                        colors={['#8B5CF6', '#3B82F6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroGradient}
                    >
                        <Zap color="#FFFFFF" size={48} strokeWidth={1.5} />
                        <Text style={styles.heroTitle}>Real-time Collaboration</Text>
                        <Text style={styles.heroSubtitle}>
                            Create or join a room to start sharing files instantly
                        </Text>
                    </LinearGradient>
                </Animated.View>

                {/* Action Buttons */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.actionsSection}>
                    <TouchableOpacity style={styles.primaryAction} onPress={handleCreateRoom}>
                        <LinearGradient
                            colors={['#10B981', '#059669']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.primaryGradient}
                        >
                            <Send color="#FFFFFF" size={24} />
                            <View style={styles.actionTextContainer}>
                                <Text style={styles.primaryActionTitle}>Create Room</Text>
                                <Text style={styles.primaryActionSubtitle}>Start sharing files with others</Text>
                            </View>
                            <ArrowRight color="#FFFFFF" size={20} />
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity 
                    style={styles.secondaryAction} 
                    onPress={() => setShowJoinModal(true)}
                    >
                    <View style={styles.secondaryActionContent}>
                        <Users color="#8B5CF6" size={24} />
                        <View style={styles.actionTextContainer}>
                            <Text style={styles.secondaryActionTitle}>Join Room</Text>
                            <Text style={styles.secondaryActionSubtitle}>Enter a room code to join</Text>
                        </View>
                        <ArrowRight color="#8B5CF6" size={20} />
                    </View>
                    </TouchableOpacity>
                </Animated.View>
                {recentRooms && recentRooms.length > 0 && (
                        <Animated.View entering={FadeInUp.delay(1400)} style={styles.recentRooms}>
                            <Text style={styles.recentRoomsTitle}>Recent Rooms</Text>
                            <View style={styles.recentRoomsGrid}>
                                {
                                    recentRooms.map((room, index) => (
                                        <TouchableOpacity 
                                            key={index}
                                            onPress={()=> handleJoinRecentRoom(room)}
                                            style={styles.recentRoomItem}
                                        >
                                            <Text style={styles.recentRoomTitle}>{room.name}</Text>
                                            <Text style={styles.recentRoomDescription}>Created by {room.createdBy}</Text>
                                            <Text style={styles.recentRoomCode}>Code: {room.roomId}</Text>
                                        </TouchableOpacity>
                                    ))
                                }
                            </View>
                        </Animated.View>
                    )
                }
                {/* Features Grid */}
                <Animated.View entering={FadeInUp.delay(800)} style={styles.featuresSection}>
                    <Text style={styles.featuresTitle}>Why Use Live Share?</Text>
                    <View style={styles.featuresGrid}>
                    {features.map((feature, index) => (
                        <Animated.View 
                        key={index}
                        entering={SlideInRight.delay(1000 + index * 100)}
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

                {/* Stats */}
                <Animated.View entering={FadeInDown.delay(1200)} style={styles.statsSection}>
                    <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>50K+</Text>
                        <Text style={styles.statLabel}>Active Rooms</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>2.5M</Text>
                        <Text style={styles.statLabel}>Files Shared</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statNumber}>99.9%</Text>
                        <Text style={styles.statLabel}>Uptime</Text>
                    </View>
                    </View>
                </Animated.View>
                

                {/* Join Room Modal */}
                <Modal
                    visible={showJoinModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowJoinModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <Animated.View entering={FadeInUp} style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Join Room</Text>
                                <TouchableOpacity 
                                    onPress={() => setShowJoinModal(false)}
                                    style={styles.closeButton}
                                >
                                    <X color="#6B7280" size={24} />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.modalSubtitle}>
                                Enter the room code and your name to join the live sharing session
                            </Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Room Code</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Enter 6-digit room code"
                                    value={roomCode}
                                    onChangeText={setRoomCode}
                                    autoCapitalize="characters"
                                    maxLength={6}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Your Name</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Enter your display name"
                                    value={userName}
                                    onChangeText={setUserName}
                                    autoCapitalize="words"
                                />
                            </View>

                            <TouchableOpacity style={styles.joinButton} onPress={handleJoinRoom}>
                                <LinearGradient
                                    colors={['#8B5CF6', '#7C3AED']}
                                    style={styles.joinGradient}
                                >
                                    <Text style={styles.joinButtonText}>Join Room</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>
                    </View>
                </Modal>
                <Modal
                    visible={showCreateModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowCreateModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <Animated.View entering={FadeInUp} style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Create Room</Text>
                                <TouchableOpacity 
                                    onPress={() => setShowCreateModal(false)}
                                    style={styles.closeButton}
                                >
                                    <X color="#6B7280" size={24} />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.modalSubtitle}>
                                Set up your room details before sharing
                            </Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Room Name</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="e.g., Team Sync"
                                    value={roomName}
                                    onChangeText={setRoomName}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Password (Optional)</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Leave blank for open access"
                                    value={roomPassword}
                                    onChangeText={setRoomPassword}
                                    secureTextEntry
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Max Users</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Default: 5"
                                    keyboardType="numeric"
                                    value={maxUsers}
                                    onChangeText={setMaxUsers}
                                />
                            </View>

                            <TouchableOpacity style={styles.joinButton} onPress={handleConfirmCreateRoom}>
                                <LinearGradient
                                    colors={['#10B981', '#059669']}
                                    style={styles.joinGradient}
                                >
                                    <Text style={styles.joinButtonText}>Create Room</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>
                    </View>
                </Modal>
                <Modal
                    visible={showPasswordModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowPasswordModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <Animated.View entering={FadeInUp} style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Enter Room Password</Text>
                                <TouchableOpacity 
                                    onPress={() => setShowPasswordModal(false)}
                                    style={styles.closeButton}
                                >
                                    <X color="#6B7280" size={24} />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.modalSubtitle}>
                                This room is password protected. Please enter the password to join.
                            </Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Password</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Enter room password"
                                    secureTextEntry
                                    value={enteredPassword}
                                    onChangeText={setEnteredPassword}
                                />
                            </View>

                            <TouchableOpacity style={styles.joinButton} onPress={handleConfirmPassword}>
                                <LinearGradient
                                    colors={['#8B5CF6', '#7C3AED']}
                                    style={styles.joinGradient}
                                >
                                    <Text style={styles.joinButtonText}>Join Room</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>
                    </View>
                </Modal>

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
        paddingVertical: 20,
        alignItems: 'center',
    },
    headerTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 28,
        color: '#1F2937',
        marginBottom: 8,
    },
    headerSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#6B7280',
        textAlign: 'center',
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
    actionsSection: {
        paddingHorizontal: 20,
        marginBottom: 40,
        gap: 16,
    },
    primaryAction: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    primaryGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        gap: 16,
    },
    actionTextContainer: {
        flex: 1,
    },
    primaryActionTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 18,
        color: '#FFFFFF',
        marginBottom: 4,
    },
    primaryActionSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    secondaryAction: {
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#E5E7EB',
    },
    secondaryActionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        gap: 16,
    },
    secondaryActionTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 18,
        color: '#1F2937',
        marginBottom: 4,
    },
    secondaryActionSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
    },
    featuresSection: {
        paddingHorizontal: 20,
        marginBottom: 40,
    },
    featuresTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
        textAlign: 'center',
        marginBottom: 24,
    },
    featuresGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    featureCard: {
        width: '47%',
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
    },
    featureIcon: {
        width: 48,
        height: 48,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    featureTitle: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
        marginBottom: 8,
        textAlign: 'center',
    },
    featureDescription: {
        fontFamily: 'Inter-Regular',
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 18,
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontFamily: 'Inter-Bold',
        fontSize: 20,
        color: '#1F2937',
    },
    closeButton: {
        padding: 4,
    },
    modalSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 24,
        lineHeight: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 14,
        color: '#1F2937',
        marginBottom: 8,
    },
    textInput: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 16,
        fontFamily: 'Inter-Regular',
        fontSize: 16,
        color: '#1F2937',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    joinButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 8,
    },
    joinGradient: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    joinButtonText: {
        fontFamily: 'Inter-SemiBold',
        fontSize: 16,
        color: '#FFFFFF',
    },
    recentRooms: {
        marginTop: 40,
        paddingHorizontal: 20,
    },
    recentRoomsTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#1F2937', // gray-800
        marginBottom: 12,
    },
    recentRoomsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    recentRoomItem: {
        backgroundColor: '#F3F4F6', // gray-100
        padding: 16,
        borderRadius: 16,
        width: '48%',
        marginBottom: 12,
        elevation: 2, // Android shadow
        shadowColor: '#000', // iOS shadow
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    recentRoomTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827', // gray-900
        marginBottom: 4,
    },
    recentRoomDescription: {
        fontSize: 13,
        color: '#6B7280', // gray-500
    },
    recentRoomCode:{
        fontFamily: 'Inter-Regular',
        fontSize: 14,
        color: '#1F2937', // gray-800
        marginTop: 4,
    }
});