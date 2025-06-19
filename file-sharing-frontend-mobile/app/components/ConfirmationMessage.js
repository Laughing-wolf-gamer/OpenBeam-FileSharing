import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle, AlertTriangle, Info } from 'lucide-react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ConfirmationMessage({
    visible,
    message,
    title = 'Confirmation',
    type = 'success',
    onDismiss,
    onConfirm,
    onReject,
    confirmText = 'Confirm',
    rejectText = 'Reject',
}) {
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(-20);

    useEffect(() => {
        if (visible) {
            opacity.value = withTiming(1, { duration: 300 });
            translateY.value = withTiming(0, { duration: 300 });

            const timer = setTimeout(() => {
                opacity.value = withTiming(0, { duration: 300 });
                translateY.value = withTiming(-20, { duration: 300 });
                onDismiss?.();
            }, 5000); // longer duration to allow user interaction

            return () => clearTimeout(timer);
        }
    }, [visible]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ translateY: translateY.value }],
    }));

    const getIcon = () => {
        switch (type) {
        case 'success':
            return <CheckCircle color="#10B981" size={20} />;
        case 'error':
            return <AlertTriangle color="#EF4444" size={20} />;
        case 'info':
            return <Info color="#3B82F6" size={20} />;
        default:
            return null;
        }
    };

    if (!visible) return null;

    return (
        <View style={styles.overlay}>
            <Animated.View style={[styles.container, animatedStyle]}>
                <View style={styles.icon}>{getIcon()}</View>
                <View style={styles.content}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.message}>{message}</Text>
                    <View style={styles.buttonsRow}>
                        <TouchableOpacity style={[styles.button, styles.rejectButton]} onPress={onReject}>
                            <Text style={styles.rejectText}>{rejectText}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.button, styles.confirmButton]} onPress={onConfirm}>
                            <Text style={styles.confirmText}>{confirmText}</Text>
                        </TouchableOpacity>
                    </View>
                </View>


                <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
                    <Text style={styles.dismiss}>×</Text>
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    title: {
        color: '#111827',
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.3)', // semi-transparent black
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999, // very high to be on top
        elevation: 10,
    },
    container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 8,
        elevation: 5,
        width: SCREEN_WIDTH * 0.85,
    },
    icon: {
        marginRight: 10,
        alignSelf: 'center',
    },
    content: {
        flex: 1,
    },
    message: {
        color: '#1F2937',
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 8,
    },
    buttonsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    button: {
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 6,
        marginLeft: 10,
        minWidth: 80,
        alignItems: 'center',
    },
    confirmButton: {
        backgroundColor: '#10B981', // green
    },
    confirmText: {
        color: 'white',
        fontWeight: '600',
    },
    rejectButton: {
        backgroundColor: '#EF4444', // red
    },
    rejectText: {
        color: 'white',
        fontWeight: '600',
    },
    dismiss: {
        fontSize: 18,
        color: '#9CA3AF',
    },
    closeButton: {
        marginLeft: 10,
        alignSelf: 'flex-start',
    },
});
