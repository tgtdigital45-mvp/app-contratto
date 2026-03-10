import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Platform, Linking, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../utils/supabase';
import { useAuth } from '../../contexts/AuthContext';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography, Shadows } from '../../utils/theme';
import { Skeleton } from '../../components/ui/SkeletonLoader';
import FadeInView from '../../components/ui/FadeInView';

type PortfolioItem = {
    id: string;
    type: 'image' | 'video';
    url: string;
    title?: string;
};

type Company = {
    id: string;
    business_name: string;
    bio: string;
    address_city: string;
    address_state: string;
    rating?: number;
    cover_url?: string;
    logo_url?: string;
    portfolio?: PortfolioItem[];
    address_street?: string;
    address_number?: string;
    address_neighborhood?: string;
    address_zip?: string;
    instagram_url?: string;
    linkedin_url?: string;
    facebook_url?: string;
};

type Service = {
    id: string;
    title: string;
    description: string;
    price: number;
    price_type: 'fixed' | 'budget';
    location_type: 'at_home' | 'at_provider' | 'remote';
    estimated_duration?: number;
    duration_unit?: 'minutes' | 'hours' | 'days';
};

type Review = {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    profiles: { first_name: string | null; last_name: string | null } | null;
};

const { width } = Dimensions.get('window');

export default function CompanyProfileScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { user, profile } = useAuth();

    const [company, setCompany] = useState<Company | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [isFavorite, setIsFavorite] = useState(false);
    const [loading, setLoading] = useState(true);

    const fetchCompanyData = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const [{ data: compData, error: compErr }, { data: srvData }, { data: revData }] = await Promise.all([
                supabase.from('companies').select('*').eq('id', id).single(),
                supabase.from('services').select('*').eq('company_id', id).eq('is_active', true),
                supabase.from('reviews').select('id, rating, comment, created_at, profiles:reviewer_id(first_name, last_name)').eq('company_id', id).order('created_at', { ascending: false }).limit(5)
            ]);

            if (compErr) throw compErr;
            setCompany(compData);
            setServices(srvData || []);
            setReviews((revData as unknown as Review[]) || []);

            if (user?.id) {
                const { data: favData } = await supabase
                    .from('favorite_companies')
                    .select('id')
                    .eq('client_id', user.id)
                    .eq('company_id', id)
                    .maybeSingle();
                if (favData) setIsFavorite(true);
            }
        } catch (error) {
            console.error('Error fetching company details:', error);
        } finally {
            setLoading(false);
        }
    }, [id, user]);

    useEffect(() => {
        fetchCompanyData();
    }, [fetchCompanyData]);

    const toggleFavorite = async () => {
        if (!user?.id || !id) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            if (isFavorite) {
                await supabase.from('favorite_companies').delete().eq('client_id', user.id).eq('company_id', id);
                setIsFavorite(false);
            } else {
                await supabase.from('favorite_companies').insert({ client_id: user.id, company_id: id });
                setIsFavorite(true);
            }
        } catch (error) {
            console.error('Favorite error:', error);
        }
    };

    const openSocial = (url: string) => {
        if (!url) return;
        Haptics.selectionAsync();
        const formattedUrl = url.startsWith('http') ? url : `https://${url.replace('@', 'instagram.com/')}`;
        Linking.openURL(formattedUrl);
    };

    if (loading) {
        return (
            <View style={styles.container} aria-label="Carregando">
                <Skeleton width="100%" height={280} borderRadius={0} />
                <View style={[styles.infoSheet, { marginTop: -32 }]}>
                    <View style={styles.logoWrapper}>
                        <Skeleton width={92} height={92} borderRadius={46} />
                    </View>
                    <Skeleton width={200} height={24} style={{ marginTop: 16 }} />
                    <Skeleton width={150} height={16} style={{ marginTop: 12 }} />
                    <Skeleton width="90%" height={60} style={{ marginTop: 24 }} />
                </View>
            </View>
        );
    }

    if (!company) return null;

    const isOwnProfile = profile?.role === 'provider' && id === company.id;

    return (
        <View style={styles.container} aria-label="Perfil da Empresa">
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

                <View style={styles.headerContainer}>
                    <Image
                        source={{ uri: company.cover_url || 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200' }}
                        style={styles.coverImage}
                    />
                    <View style={styles.coverOverlay} />

                    <SafeAreaView edges={['top']} style={styles.navBar}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.navBtn}>
                            <Ionicons name="arrow-back" size={22} color={Colors.text} />
                        </TouchableOpacity>
                        {!isOwnProfile && (
                            <TouchableOpacity onPress={toggleFavorite} style={styles.navBtn}>
                                <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={22} color={isFavorite ? Colors.error : Colors.text} />
                            </TouchableOpacity>
                        )}
                        {isOwnProfile && (
                            <TouchableOpacity onPress={() => router.push('/company/storefront')} style={styles.navBtn}>
                                <Ionicons name="create-outline" size={22} color={Colors.primary} />
                            </TouchableOpacity>
                        )}
                    </SafeAreaView>
                </View>

                <View style={styles.infoSheet}>
                    <View style={styles.logoWrapper}>
                        {company.logo_url ? (
                            <Image source={{ uri: company.logo_url }} style={styles.logoImg} />
                        ) : (
                            <View style={[styles.logoImg, styles.logoPlaceholder]}>
                                <Text style={styles.logoPlaceholderText}>{company.business_name?.[0]}</Text>
                            </View>
                        )}
                    </View>

                    <Text style={styles.businessName}>{company.business_name}</Text>

                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Ionicons name="star" size={14} color={Colors.warning} />
                            <Text style={styles.statText}>{company.rating || 'New'}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Ionicons name="location" size={14} color={Colors.primary} />
                            <Text style={styles.statText}>{company.address_city}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
                            <Text style={styles.statText}>Verificado</Text>
                        </View>
                    </View>

                    <Text style={styles.bioText}>{company.bio || 'Bem-vindo ao nosso perfil profissional.'}</Text>

                    {(company.instagram_url || company.linkedin_url) && (
                        <View style={styles.socialRow}>
                            {company.instagram_url && (
                                <TouchableOpacity onPress={() => openSocial(company.instagram_url!)} style={styles.socialBtn}>
                                    <Ionicons name="logo-instagram" size={20} color={Colors.text} />
                                </TouchableOpacity>
                            )}
                            {company.linkedin_url && (
                                <TouchableOpacity onPress={() => openSocial(company.linkedin_url!)} style={styles.socialBtn}>
                                    <Ionicons name="logo-linkedin" size={20} color={Colors.text} />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Serviços Oferecidos</Text>
                    {services.map((service, index) => (
                        <FadeInView key={service.id} delay={index * 100}>
                            <TouchableOpacity
                                style={styles.serviceCard}
                                activeOpacity={0.7}
                                onPress={() => router.push(`/company/service/${service.id}`)}
                            >
                                <View style={styles.serviceLeft}>
                                    <Text style={styles.serviceName}>{service.title}</Text>
                                    <Text style={styles.serviceDesc} numberOfLines={2}>{service.description}</Text>
                                    <View style={styles.serviceBadgeRow}>
                                        <View style={styles.serviceBadge}>
                                            <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                                            <Text style={styles.serviceBadgeText}>
                                                {service.estimated_duration} {service.duration_unit === 'hours' ? 'h' : 'min'}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                                <View style={styles.serviceRight}>
                                    <Text style={styles.priceLabel}>{service.price_type === 'fixed' ? 'Fixo' : 'Orçamento'}</Text>
                                    {service.price_type === 'fixed' && (
                                        <Text style={styles.priceValue}>
                                            {service.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </Text>
                                    )}
                                    <Ionicons name="chevron-forward" size={16} color={Colors.border} style={{ marginTop: 8 }} />
                                </View>
                            </TouchableOpacity>
                        </FadeInView>
                    ))}
                </View>

                {company.portfolio && company.portfolio.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Portfólio</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.portfolioList}>
                            {company.portfolio.map((item, idx) => (
                                <TouchableOpacity key={idx} style={styles.portfolioItem} activeOpacity={0.9}>
                                    <Image source={{ uri: item.url }} style={styles.portfolioImg} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                )}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Avaliações Recentes</Text>
                    {reviews.length === 0 ? (
                        <View style={styles.emptyReviews}>
                            <Text style={styles.emptyReviewsText}>Nenhuma avaliação recebida ainda.</Text>
                        </View>
                    ) : (
                        reviews.map((rev, idx) => (
                            <View key={idx} style={styles.reviewCard}>
                                <View style={styles.reviewHeader}>
                                    <View style={styles.reviewUser}>
                                        <Text style={styles.reviewUserName}>{rev.profiles?.first_name}</Text>
                                        <View style={styles.stars}>
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <Ionicons key={s} name="star" size={12} color={s <= rev.rating ? Colors.warning : Colors.borderLight} />
                                            ))}
                                        </View>
                                    </View>
                                    <Text style={styles.reviewDate}>{new Date(rev.created_at).toLocaleDateString()}</Text>
                                </View>
                                <Text style={styles.reviewComment}>{rev.comment}</Text>
                            </View>
                        ))
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    headerContainer: { width: '100%', height: 260, position: 'relative' },
    coverImage: { width: '100%', height: '100%', resizeMode: 'cover' },
    coverOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.15)' },
    navBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
    navBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center', ...Shadows.md },

    infoSheet: { backgroundColor: Colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -32, alignItems: 'center', paddingHorizontal: 24, paddingBottom: 24, ...Shadows.lg },
    logoWrapper: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.white, marginTop: -50, padding: 4, ...Shadows.lg, marginBottom: 16 },
    logoImg: { width: '100%', height: '100%', borderRadius: 46 },
    logoPlaceholder: { backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
    logoPlaceholderText: { color: Colors.white, fontSize: 36, fontWeight: '900' },

    businessName: { ...Typography.h2, color: Colors.text, marginBottom: 8, textAlign: 'center' },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
    statItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statText: { ...Typography.caption, fontWeight: '800', color: Colors.text },
    statDivider: { width: 1, height: 12, backgroundColor: Colors.borderLight },

    bioText: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
    socialRow: { flexDirection: 'row', gap: 12 },
    socialBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.borderLight },

    section: { paddingHorizontal: 24, marginTop: 32 },
    sectionTitle: { ...Typography.h4, color: Colors.text, marginBottom: 16 },

    serviceCard: { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 24, padding: 20, marginBottom: 12, ...Shadows.md, borderWidth: 1, borderColor: Colors.borderLight },
    serviceLeft: { flex: 1 },
    serviceName: { ...Typography.label, color: Colors.text, marginBottom: 4 },
    serviceDesc: { ...Typography.caption, color: Colors.textSecondary, lineHeight: 18, marginBottom: 12 },
    serviceBadgeRow: { flexDirection: 'row' },
    serviceBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.surface, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    serviceBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary },

    serviceRight: { alignItems: 'flex-end', justifyContent: 'center', paddingLeft: 12 },
    priceLabel: { fontSize: 10, fontWeight: '800', color: Colors.textTertiary, marginBottom: 2, textTransform: 'uppercase' },
    priceValue: { ...Typography.label, color: Colors.primary, fontWeight: '900' },

    portfolioList: { gap: 12 },
    portfolioItem: { width: 200, height: 150, borderRadius: 20, overflow: 'hidden', ...Shadows.sm },
    portfolioImg: { width: '100%', height: '100%', resizeMode: 'cover' },

    reviewCard: { backgroundColor: Colors.white, borderRadius: 20, padding: 20, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: Colors.primary, ...Shadows.sm },
    reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    reviewUser: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    reviewUserName: { ...Typography.caption, fontWeight: '800', color: Colors.text },
    stars: { flexDirection: 'row', gap: 2 },
    reviewDate: { fontSize: 10, color: Colors.textTertiary, fontWeight: '600' },
    reviewComment: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },
    emptyReviews: { padding: 40, alignItems: 'center', backgroundColor: Colors.white, borderRadius: 20, borderWidth: 1, borderColor: Colors.borderLight, borderStyle: 'dotted' },
    emptyReviewsText: { ...Typography.caption, color: Colors.textTertiary, fontWeight: '600' }
});
