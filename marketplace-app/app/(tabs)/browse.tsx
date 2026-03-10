import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../utils/supabase';
import { Colors, Spacing, BorderRadius, Shadows, Typography } from '../../utils/theme';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SkeletonCard } from '../../components/ui/SkeletonLoader';
import FadeInView from '../../components/ui/FadeInView';
import EmptyState from '../../components/ui/EmptyState';
import { searchCompanies, getRecentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches, type SearchResult } from '../../utils/search';

const { width } = Dimensions.get('window');

type Category = {
    id: string;
    name: string;
};

export default function BrowseScreen() {
    const [companies, setCompanies] = useState<SearchResult[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [showRecent, setShowRecent] = useState(false);
    const router = useRouter();

    const fetchCategories = useCallback(async () => {
        const { data } = await supabase.from('categories').select('*').order('name');
        if (data) setCategories(data);
    }, []);

    const fetchCompanies = useCallback(async (categoryId: string | null, search: string) => {
        setIsLoading(true);
        setError(false);
        try {
            if (search.trim()) {
                // Usa busca FTS otimizada
                const results = await searchCompanies(search, {
                    categoryId,
                    limit: 30,
                });
                setCompanies(results);
            } else {
                // Sem busca textual, usa query direta
                let query = supabase.from('companies').select(`
                    id, business_name, bio, logo_url, cover_url, address_city, address_state,
                    services(category_id)
                `);

                if (categoryId) {
                    query = query.eq('services.category_id', categoryId);
                }

                const { data, error } = await query.limit(30);
                if (error) throw error;

                const unique = data ? (data as any[]).filter((c, i, a) => a.findIndex(x => x.id === c.id) === i) : [];
                setCompanies(unique);
            }
        } catch (e) {
            console.error(e);
            setError(true);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Carrega buscas recentes
    useEffect(() => {
        fetchCategories();
        getRecentSearches().then(setRecentSearches);
    }, [fetchCategories]);

    // Debounce da busca
    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchCompanies(selectedCategory, searchQuery);
        }, 400);
        return () => clearTimeout(timeout);
    }, [selectedCategory, searchQuery, fetchCompanies]);

    const handleCategoryPress = (catId: string | null) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setSelectedCategory(catId);
    };

    const handleSearchSubmit = async () => {
        if (searchQuery.trim()) {
            await addRecentSearch(searchQuery.trim());
            const updated = await getRecentSearches();
            setRecentSearches(updated);
            setShowRecent(false);
        }
    };

    const handleRecentPress = (term: string) => {
        setSearchQuery(term);
        setShowRecent(false);
    };

    const handleRemoveRecent = async (term: string) => {
        await removeRecentSearch(term);
        const updated = await getRecentSearches();
        setRecentSearches(updated);
    };

    const handleClearRecent = async () => {
        await clearRecentSearches();
        setRecentSearches([]);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.title}>Explorar</Text>
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={20} color={Colors.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Buscar serviços, empresas..."
                        value={searchQuery}
                        onChangeText={(text) => {
                            setSearchQuery(text);
                            setShowRecent(text.length === 0);
                        }}
                        onFocus={() => setShowRecent(searchQuery.length === 0 && recentSearches.length > 0)}
                        onSubmitEditing={handleSearchSubmit}
                        returnKeyType="search"
                        placeholderTextColor={Colors.textTertiary}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => { setSearchQuery(''); setShowRecent(false); }}>
                            <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Buscas recentes */}
            {showRecent && recentSearches.length > 0 && (
                <View style={styles.recentContainer}>
                    <View style={styles.recentHeader}>
                        <Text style={styles.recentTitle}>Buscas Recentes</Text>
                        <TouchableOpacity onPress={handleClearRecent}>
                            <Text style={styles.recentClear}>Limpar</Text>
                        </TouchableOpacity>
                    </View>
                    {recentSearches.map((term, idx) => (
                        <TouchableOpacity key={idx} style={styles.recentItem} onPress={() => handleRecentPress(term)}>
                            <Ionicons name="time-outline" size={16} color={Colors.textTertiary} />
                            <Text style={styles.recentText}>{term}</Text>
                            <TouchableOpacity onPress={() => handleRemoveRecent(term)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="close" size={16} color={Colors.textTertiary} />
                            </TouchableOpacity>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* Filtros por categoria */}
            <View style={styles.filterBar}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterList}>
                    <TouchableOpacity
                        style={[styles.chip, !selectedCategory && styles.chipActive]}
                        onPress={() => handleCategoryPress(null)}
                    >
                        <Text style={[styles.chipText, !selectedCategory && styles.chipTextActive]}>Todos</Text>
                    </TouchableOpacity>
                    {categories.map(cat => (
                        <TouchableOpacity
                            key={cat.id}
                            style={[styles.chip, selectedCategory === cat.id && styles.chipActive]}
                            onPress={() => handleCategoryPress(cat.id)}
                        >
                            <Text style={[styles.chipText, selectedCategory === cat.id && styles.chipTextActive]}>{cat.name}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {isLoading ? (
                <View style={styles.loadingList}>
                    {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
                </View>
            ) : error ? (
                <EmptyState
                    icon="cloud-offline-outline"
                    title="Erro de Conexão"
                    subtitle="Não foi possível carregar os dados. Verifique a sua conexão com a internet."
                    actionLabel="Tentar Novamente"
                    onAction={() => fetchCompanies(selectedCategory, searchQuery)}
                />
            ) : companies.length === 0 ? (
                <EmptyState
                    icon="search-outline"
                    title="Ops! Nenhum resultado"
                    subtitle="Tente buscar por outros termos ou categorias."
                />
            ) : (
                <FlatList
                    data={companies}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item, index }) => (
                        <FadeInView delay={index * 100}>
                            <TouchableOpacity
                                style={styles.card}
                                activeOpacity={0.9}
                                onPress={() => router.push(`/company/${item.id}`)}
                            >
                                <Image
                                    source={{ uri: item.cover_url || 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800' }}
                                    style={styles.cardCover}
                                />
                                <View style={styles.cardOverlay} />
                                <View style={styles.cardContent}>
                                    <View style={styles.logoCircle}>
                                        <Image source={{ uri: item.logo_url || 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=400' }} style={styles.logoImg} />
                                    </View>
                                    <View style={styles.info}>
                                        <Text style={styles.companyName}>{item.business_name}</Text>
                                        <View style={styles.row}>
                                            <Ionicons name="star" size={12} color={Colors.warning} />
                                            <Text style={styles.ratingText}>4.9</Text>
                                            <Text style={styles.locationText}>• {item.address_city}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.arrowCircle}>
                                        <Ionicons name="chevron-forward" size={16} color={Colors.white} />
                                    </View>
                                </View>
                            </TouchableOpacity>
                        </FadeInView>
                    )}
                    ListFooterComponent={<View style={{ height: 100 }} />}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.white },
    header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 12 },
    title: { ...Typography.h2, color: Colors.text, marginBottom: 16, fontWeight: '900' },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        paddingHorizontal: 16,
        height: 52,
        borderRadius: 26,
        gap: 12,
        borderWidth: 1,
        borderColor: Colors.borderLight
    },
    searchInput: { flex: 1, ...Typography.bodySmall, color: Colors.text, fontWeight: '600' },

    // Buscas recentes
    recentContainer: { paddingHorizontal: 24, paddingBottom: 12, backgroundColor: Colors.white },
    recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    recentTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
    recentClear: { fontSize: 13, fontWeight: '600', color: Colors.primary },
    recentItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
    recentText: { flex: 1, fontSize: 15, fontWeight: '500', color: Colors.text },

    filterBar: { marginBottom: 16 },
    filterList: { paddingHorizontal: 24, gap: 10 },
    chip: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borderLight },
    chipActive: { backgroundColor: Colors.text, borderColor: Colors.text },
    chipText: { ...Typography.caption, fontWeight: '800', color: Colors.textSecondary },
    chipTextActive: { color: Colors.white },

    loadingList: { padding: 24, gap: 20 },
    list: { padding: 24, gap: 20 },

    card: { width: '100%', height: 180, borderRadius: 28, overflow: 'hidden', ...Shadows.md },
    cardCover: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
    cardOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.15)' },
    cardContent: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.92)',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24
    },
    logoCircle: { width: 44, height: 44, borderRadius: 16, backgroundColor: Colors.white, ...Shadows.sm, marginRight: 12, padding: 3 },
    logoImg: { width: '100%', height: '100%', borderRadius: 13 },
    info: { flex: 1 },
    companyName: { ...Typography.label, color: Colors.text, fontWeight: '900', marginBottom: 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    ratingText: { fontSize: 11, fontWeight: '900', color: Colors.text },
    locationText: { fontSize: 11, fontWeight: '600', color: Colors.textTertiary },
    arrowCircle: { width: 32, height: 32, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' }
});
