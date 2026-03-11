import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';
import { registerForPushNotificationsAsync, setupNotificationListeners, unregisterPushToken } from '../utils/pushNotifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Profile } from '../types';
import { logger } from '../utils/logger';

export type { Profile };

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
                    logger.error('Error fetching profile:', error);
                    return null;
                }

                // Espera 1 segundo caso o trigger ainda esteja criando o profile
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            return null;
        } catch (error) {
            logger.error('Error in fetchProfile:', error);
            return null;
        }
    };

    const refreshProfile = async () => {
        if (user) {
            const data = await fetchProfile(user.id);
            if (data) {
                setProfile(data as Profile);
                AsyncStorage.setItem('@user_profile_cache', JSON.stringify(data));
            } else {
                setProfile(null);
            }
        }
    };

    useEffect(() => {
        let mounted = true;
        let authStateFetched = false;

        async function getInitialSession() {
            try {
                // Load cached profile to avoid layout shift
                const cachedProfileStr = await AsyncStorage.getItem('@user_profile_cache');
                if (cachedProfileStr && mounted) {
                    try {
                        const cached = JSON.parse(cachedProfileStr);
                        setProfile(cached);
                        // We still want to verify with Supabase, so we keep isLoading true 
                        // unless we want instant UI (risky if session is actually gone)
                    } catch (e) {}
                }

                logger.log('AuthContext: Buscando sessão inicial...');
                const { data: { session: initialSession }, error } = await supabase.auth.getSession();

                if (error) throw error;

                if (mounted) {
                    authStateFetched = true;
                    setSession(initialSession);
                    setUser(initialSession?.user ?? null);

                    if (initialSession?.user) {
                        logger.log('AuthContext: Sessão encontrada para', initialSession.user.id);
                        const profileData = await fetchProfile(initialSession.user.id);
                        if (mounted && profileData) {
                            setProfile(profileData as Profile);
                            AsyncStorage.setItem('@user_profile_cache', JSON.stringify(profileData));
                            registerForPushNotificationsAsync(initialSession.user.id);
                        }
                    } else {
                        logger.log('AuthContext: Nenhuma sessão inicial encontrada.');
                        // Só limpamos o cache se o Supabase confirmou que não tem nada
                        AsyncStorage.removeItem('@user_profile_cache');
                        setProfile(null);
                    }
                }
            } catch (error) {
                logger.warn('AuthContext: Erro na sessão inicial:', error);
            } finally {
                // Timeout de segurança: se após 3 segundos ainda estiver carregando, liberamos 
                // para evitar tela branca infinita se o Supabase demorar a responder.
                setTimeout(() => {
                    if (mounted) setIsLoading(false);
                }, 1500);
            }
        }

        getInitialSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, currentSession) => {
                if (!mounted) return;

                logger.log(`AuthContext: Evento Auth - ${event}`);
                
                // Se for o check inicial e o getInitialSession já estiver cuidando, podemos ignorar 
                // se o session for null para evitar flickering/limpeza precoce
                if (event === 'INITIAL_SESSION' && !currentSession && !authStateFetched) {
                    setIsLoading(false);
                    return;
                }

                if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                    setIsLoading(false);
                }

                const prevUser = user;
                setSession(currentSession);
                setUser(currentSession?.user ?? null);

                if (currentSession?.user) {
                    const profileData = await fetchProfile(currentSession.user.id);
                    if (mounted) {
                        setProfile(profileData as Profile);
                        AsyncStorage.setItem('@user_profile_cache', JSON.stringify(profileData));
                        
                        if (event === 'SIGNED_IN' || !prevUser) {
                            registerForPushNotificationsAsync(currentSession.user.id);
                        }
                    }
                } else if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !currentSession)) {
                    // Limpeza definitiva
                    if (mounted) {
                        if (prevUser) unregisterPushToken(prevUser.id);
                        setProfile(null);
                        AsyncStorage.removeItem('@user_profile_cache');
                    }
                }
            }
        );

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
