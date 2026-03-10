import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import { registerForPushNotificationsAsync, setupNotificationListeners, unregisterPushToken } from '../utils/pushNotifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Profile = {
    id: string;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    avatar_url: string | null;
    role: 'customer' | 'provider' | null;
};

type AuthContextType = {
    session: Session | null;
    user: User | null;
    profile: Profile | null;
    isLoading: boolean;
    refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
    session: null,
    user: null,
    profile: null,
    isLoading: true,
    refreshProfile: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchProfile = async (userId: string, retries = 3) => {
        try {
            for (let i = 0; i < retries; i++) {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('id, first_name, last_name, phone, avatar_url, role')
                    .eq('id', userId)
                    .single();

                if (data) return data;

                if (error && error.code !== 'PGRST116') {
                    console.error('Error fetching profile:', error);
                    return null;
                }

                // Espera 1 segundo caso o trigger ainda esteja criando o profile
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            return null;
        } catch (error) {
            console.error('Error in fetchProfile:', error);
            return null;
        }
    };

    const refreshProfile = async () => {
        if (user) {
            const data = await fetchProfile(user.id);
            if (data) {
                setProfile(data as Profile);
                AsyncStorage.setItem('@user_profile_cache', JSON.stringify(data));
            }
        }
    };

    useEffect(() => {
        let mounted = true;

        async function getInitialSession() {
            try {
                // Load cached profile to avoid layout shift / loader flicker
                const cachedProfileStr = await AsyncStorage.getItem('@user_profile_cache');
                if (cachedProfileStr && mounted) {
                    setProfile(JSON.parse(cachedProfileStr));
                    setIsLoading(false);
                }

                const { data: { session } } = await supabase.auth.getSession();

                if (mounted) {
                    setSession(session);
                    setUser(session?.user ?? null);

                    if (session?.user) {
                        const profileData = await fetchProfile(session.user.id);
                        if (mounted && profileData) {
                            setProfile(profileData as Profile);
                            AsyncStorage.setItem('@user_profile_cache', JSON.stringify(profileData));
                            // Register for Push
                            registerForPushNotificationsAsync(session.user.id);
                        }
                    } else if (mounted) {
                        AsyncStorage.removeItem('@user_profile_cache');
                        setProfile(null);
                    }
                }
            } catch (error) {
                console.warn('Erro ao carregar sessão inicial:', error);
            } finally {
                if (mounted) setIsLoading(false);
            }
        }

        getInitialSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event: any, currentSession: Session | null) => {
                if (!mounted) return;

                const prevUser = user;
                setSession(currentSession);
                setUser(currentSession?.user ?? null);

                if (currentSession?.user) {
                    const profileData = await fetchProfile(currentSession.user.id);
                    if (mounted) {
                        setProfile(profileData as Profile);
                        AsyncStorage.setItem('@user_profile_cache', JSON.stringify(profileData));
                        // Register for Push if newly logged in
                        if (event === 'SIGNED_IN' || !prevUser) {
                            registerForPushNotificationsAsync(currentSession.user.id);
                        }
                    }
                } else {
                    if (mounted) {
                        if (prevUser) unregisterPushToken(prevUser.id);
                        setProfile(null);
                        AsyncStorage.removeItem('@user_profile_cache');
                    }
                }
            }
        );

        // Setup notification listeners
        const cleanupNotifications = setupNotificationListeners();

        return () => {
            mounted = false;
            subscription.unsubscribe();
            cleanupNotifications();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ session, user, profile, isLoading, refreshProfile }}>
            {children}
        </AuthContext.Provider>
    );
};
