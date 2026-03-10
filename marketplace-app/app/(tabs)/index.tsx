import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../utils/supabase';
import { Colors } from '../../utils/theme';
import { Skeleton } from '../../components/ui/SkeletonLoader';

import CustomerHome from '../components/home/CustomerHome';
import ProviderDashboard from '../components/home/ProviderDashboard';
import ProviderOnboarding from '../components/home/ProviderOnboarding';

export default function HomeScreen() {
    const { user, profile } = useAuth();
    const [company, setCompany] = useState<any>(null);
    const [isLoadingCompany, setIsLoadingCompany] = useState(true);

    const checkCompany = async () => {
        if (!user) return;
        try {
            const { data, error } = await supabase
                .from('companies')
                .select('*')
                .eq('owner_id', user.id)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error('Error fetching company:', error);
            }
            setCompany(data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoadingCompany(false);
        }
    };

    useEffect(() => {
        if (profile?.role === 'provider') {
            checkCompany();
        } else {
            setIsLoadingCompany(false);
        }
    }, [profile]);

    if (!profile || isLoadingCompany) {
        return (
            <View style={styles.loadingContainer}>
                <View style={{ padding: 24, gap: 16, width: '100%' }}>
                    <Skeleton width="60%" height={32} />
                    <Skeleton width="100%" height={60} borderRadius={32} />
                    <View style={{ marginTop: 16 }}>
                        <Skeleton width="40%" height={22} />
                        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                            <Skeleton width={160} height={180} borderRadius={20} />
                            <Skeleton width={160} height={180} borderRadius={20} />
                        </View>
                    </View>
                    <View style={{ marginTop: 16 }}>
                        <Skeleton width="50%" height={22} />
                        <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
                            <Skeleton width={80} height={80} borderRadius={20} />
                            <Skeleton width={80} height={80} borderRadius={20} />
                            <Skeleton width={80} height={80} borderRadius={20} />
                        </View>
                    </View>
                </View>
            </View>
        );
    }

    if (profile.role === 'provider' && !company) {
        return <ProviderOnboarding userId={user!.id} onComplete={checkCompany} />;
    }

    if (profile.role === 'provider' && company) {
        return <ProviderDashboard profile={profile} company={company} />;
    }

    return <CustomerHome profile={profile} />;
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'flex-start',
        paddingTop: 80,
        backgroundColor: Colors.white,
    },
});
