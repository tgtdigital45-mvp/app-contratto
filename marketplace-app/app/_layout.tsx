import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { View, ActivityIndicator, Text, Animated, StyleSheet, Platform } from 'react-native';
import { StripeProvider } from '@stripe/stripe-react-native';
import { STRIPE_PUBLISHABLE_KEY } from '../utils/stripe';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../utils/theme';
import { AppState, AppStateStatus } from 'react-native';
import * as Notifications from 'expo-notifications';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { logger } from '../utils/logger';
import { initSentry } from '../utils/sentry';

// Initialize Sentry early
initSentry();

function SplashScreenAnimation({ onFinish }: { onFinish: () => void }) {
    const [fadeAnim] = useState(new Animated.Value(1));

    useEffect(() => {
        setTimeout(() => {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }).start(() => onFinish());
        }, 2000);
    }, [fadeAnim, onFinish]);

    return (
        <Animated.View style={[styles.splashContainer, { opacity: fadeAnim }]}>
            <View style={styles.logoPlaceholder}>
                <Text style={styles.logoText}>CONTRATTO</Text>
            </View>
            <ActivityIndicator size="small" color={Colors.white} style={{ marginTop: 20 }} />
        </Animated.View>
    );
}

function RootLayoutNav() {
    const { session, profile, isLoading } = useAuth();
    const segments = useSegments();
    const router = useRouter();

    const [splashFinished, setSplashFinished] = useState(false);
    const [hasSeenIntro, setHasSeenIntro] = useState<boolean | null>(null);

    useEffect(() => {
        async function checkIntro() {
            const val = await AsyncStorage.getItem('HAS_SEEN_INTRO');
            setHasSeenIntro(val === 'true');
        }
        checkIntro();
    }, []);

    useEffect(() => {
        if (isLoading || !splashFinished || hasSeenIntro === null) return;

        const inAuthGroup = segments[0] === '(auth)';
        const inOnboarding = segments.includes('onboarding');
        const inIntro = segments.includes('intro');
        const isBrowse = segments.includes('browse');
        const isCompanyDetails = segments[0] === 'company';
        const isTabs = segments[0] === '(tabs)';

        if (!session) {
            // Permitir acesso a browse e detalhes da empresa sem login
            if (isBrowse || isCompanyDetails) return;

            if (!hasSeenIntro && !inIntro) {
                router.replace('/(auth)/intro');
            } else if (hasSeenIntro && !inAuthGroup) {
                // Se já viu a intro mas não está logado, redireciona para login
                // apenas se tentar acessar áreas protegidas (ex: favoritos, notificações, pedidos)
                // Se estiver no modo visitante, permite Tabs e Browse, mas protege Orders/Admin/Profile-Settings
                const segList = segments as string[];
                const isTabs = segList[0] === '(tabs)';
                const isBrowse = isTabs && segList.length > 1 && (segList[1] === 'index' || segList[1] === 'browse');

                if (!isBrowse) {
                    router.replace('/(auth)/login');
                }
            }
        } else if (session) {
            if (!profile) return;

            if (!profile.role) {
                if (!inOnboarding) {
                    router.replace('/(auth)/onboarding');
                }
            } else if (profile.role) {
                if (inAuthGroup || inOnboarding || inIntro) {
                    router.replace('/(tabs)');
                }
            }
        }
    }, [session, profile, isLoading, segments, splashFinished, hasSeenIntro]);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                Notifications.setBadgeCountAsync(0);
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    useEffect(() => {
        if (Platform.OS === 'ios') {
            requestTrackingPermissionsAsync().catch(err =>
                logger.warn('Failed to request tracking permissions', err)
            );
        }
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <Stack>
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="company/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="company/service/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="company/book/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="company/checkout/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="orders/chat" options={{ headerShown: false }} />
                <Stack.Screen name="orders/schedule/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="company/form/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="company/manage-services" options={{ headerShown: false }} />
                <Stack.Screen name="company/finance" options={{ headerShown: false }} />
                <Stack.Screen name="orders/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="orders/review" options={{ headerShown: false }} />
            </Stack>

            {(!splashFinished || isLoading) && (
                <View style={[StyleSheet.absoluteFill, { zIndex: 9999 }]}>
                    <SplashScreenAnimation onFinish={() => setSplashFinished(true)} />
                </View>
            )}
        </View>
    );
}

export default function RootLayout() {
    return (
        <ErrorBoundary>
            <StripeProvider
                publishableKey={STRIPE_PUBLISHABLE_KEY}
                merchantIdentifier="merchant.com.contratto"
            >
                <AuthProvider>
                    <RootLayoutNav />
                </AuthProvider>
            </StripeProvider>
        </ErrorBoundary>
    );
}

const styles = StyleSheet.create({
    splashContainer: {
        flex: 1,
        backgroundColor: Colors.brand,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        color: Colors.white,
        fontWeight: '900',
        fontSize: 36,
        letterSpacing: -1,
    },
});
