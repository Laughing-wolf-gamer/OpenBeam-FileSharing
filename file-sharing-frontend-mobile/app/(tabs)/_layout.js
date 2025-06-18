import { Stack, Tabs } from 'expo-router';
import { View,StyleSheet } from 'react-native';
import { Home, Upload, History, User, Zap } from 'lucide-react-native';
export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarActiveTintColor: '#8B5CF6',
                tabBarInactiveTintColor: '#6B7280',
                tabBarLabelStyle: styles.tabBarLabel,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon:({color,size})=>(
                        <Home color={color} size={size} strokeWidth={2} />
                    )
                }}
            />
            <Tabs.Screen
                name='upload'
                options={{
                    title: 'Upload',
                    tabBarIcon: ({color, size})=>(
                        <Upload color={color} size={size} strokeWidth={2} />
                    )
                }}
            />
            <Tabs.Screen
                name="live"
                options={{
                title: 'Live Share',
                tabBarIcon: ({ color, size }) => (
                    <Zap color={color} size={size} strokeWidth={2} />
                ),
            }}
        />
            <Tabs.Screen
                name='history'
                options={{
                    title: 'History',
                    tabBarIcon: ({color, size})=>(
                        <History color={color} size={size} strokeWidth={2} />
                    )
                }}
            
            />
            <Tabs.Screen
                name='profile'
                options={{
                    title: 'Profile',
                    tabBarIcon: ({color, size})=>(
                        <User color={color} size={size} strokeWidth={2} />
                    )
                }}
            
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        paddingTop: 8,
        paddingBottom: 8,
        height: 65,
    },
    tabBarLabel: {
        fontFamily: 'Inter-Medium',
        fontSize: 12,
        marginTop: 4,
    },
});