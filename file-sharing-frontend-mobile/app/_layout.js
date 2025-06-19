import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '../hooks/useFrameworkReady';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { Provider } from 'react-redux';
import store from '../store-slice/store';
import { AuthProvider } from '../contexts/AuthContext';
import Toast from 'react-native-toast-message';
import { ToastProvider } from '../contexts/ToastContext';
import { UploadingProvider } from '../contexts/UploadingContext';
import { SocketProvider } from '../contexts/SocketContext';
import { ThemeProvider } from '../contexts/ThemeContext';
// Prevent the splash screen from auto-hiding before asset loading is complete
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    useFrameworkReady();

    const [fontsLoaded, fontError] = useFonts({
        'Inter-Regular': Inter_400Regular,
        'Inter-Medium': Inter_500Medium,
        'Inter-SemiBold': Inter_600SemiBold,
        'Inter-Bold': Inter_700Bold,
    });

    useEffect(() => {
        if (fontsLoaded || fontError) {
            SplashScreen.hideAsync();
        }
    }, [fontsLoaded, fontError]);

    if (!fontsLoaded && !fontError) {
        return null;
    }

    return (
        <Provider store={store}>
            <ThemeProvider>
                <ToastProvider>
                    <AuthProvider>
                        <SocketProvider>
                            <UploadingProvider>
                                <Stack screenOptions={{ headerShown: false }}>
                                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                                    <Stack.Screen name="login" options={{ presentation: 'modal' }} />
                                    <Stack.Screen name="signup" options={{ presentation: 'modal' }} />
                                    <Stack.Screen name="share/[id]" options={{ presentation: 'modal' }} />
                                    <Stack.Screen name="download/[id]" options={{ presentation: 'modal' }} />
                                    <Stack.Screen name="+not-found" />
                                </Stack>
                                <StatusBar style="auto" />
                            </UploadingProvider>
                        </SocketProvider>
                    </AuthProvider>
                </ToastProvider>
            </ThemeProvider>
            <Toast />
        </Provider>
    );
}