import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../utils/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Colors, BorderRadius, Shadows } from '../../utils/theme';

export default function SettingsScreen() {
    const router = useRouter();
    const { session } = useAuth();

    const [pushEnabled, setPushEnabled] = useState(true);
    const [emailAlerts, setEmailAlerts] = useState(true);
    const [loading, setLoading] = useState(true);
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        async function loadSettings() {
            if (!session?.user?.id) { setLoading(false); return; }
            try {
                const { data } = await supabase
                    .from('profiles')
                    .select('push_enabled, email_notifications')
                    .eq('id', session.user.id)
                    .single();

                if (data) {
                    setPushEnabled(data.push_enabled !== false);
                    setEmailAlerts(data.email_notifications !== false);
                }
            } catch (e) {
                console.error('Erro ao carregar configurações:', e);
            } finally {
                setLoading(false);
            }
        }
        loadSettings();
    }, [session]);

    const handleTogglePush = async (value: boolean) => {
        setPushEnabled(value);
        if (!session?.user?.id) return;
        try {
            await supabase
                .from('profiles')
                .update({ push_enabled: value })
                .eq('id', session.user.id);

            if (!value) {
                await supabase
                    .from('push_tokens')
                    .update({ is_active: false })
                    .eq('user_id', session.user.id);
            }
        } catch (e) {
            console.error('Erro ao salvar configuração push:', e);
            setPushEnabled(!value);
        }
    };

    const handleToggleEmail = async (value: boolean) => {
        setEmailAlerts(value);
        if (!session?.user?.id) return;
        try {
            await supabase
                .from('profiles')
                .update({ email_notifications: value })
                .eq('id', session.user.id);
        } catch (e) {
            console.error('Erro ao salvar configuração email:', e);
            setEmailAlerts(!value);
        }
    };

    const handleChangePassword = () => {
        Alert.prompt(
            'Alterar Senha',
            'Digite seu e-mail para receber o link de redefinição:',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Enviar',
                    onPress: async (email?: string) => {
                        if (!email?.trim()) return;
                        setChangingPassword(true);
                        try {
                            const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
                            if (error) throw error;
                            Alert.alert('Enviado!', 'Verifique seu e-mail para redefinir a senha.');
                        } catch (e: any) {
                            Alert.alert('Erro', e.message || 'Não foi possível enviar o e-mail.');
                        } finally {
                            setChangingPassword(false);
                        }
                    },
                },
            ],
            'plain-text',
            session?.user?.email || ''
        );
    };

    const handleClearCache = async () => {
        Alert.alert(
            'Limpar Cache',
            'Isso irá limpar dados de busca e configurações locais. Deseja continuar?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Limpar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const keysToKeep = ['supabase-auth-token'];
                            const allKeys = await AsyncStorage.getAllKeys();
                            const keysToRemove = allKeys.filter(k => !keysToKeep.some(keep => k.includes(keep)));
                            await AsyncStorage.multiRemove(keysToRemove);
                            Alert.alert('Sucesso', 'Cache local limpo com sucesso!');
                        } catch (e) {
                            Alert.alert('Erro', 'Não foi possível limpar o cache.');
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']} aria-label="Configurações">
            <View style={styles.navHeader}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Configurações</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                <Text style={styles.sectionTitle}>Notificações</Text>
                <View style={styles.card}>
                    <View style={styles.row}>
                        <View style={styles.rowInfo}>
                            <Ionicons name="notifications-outline" size={20} color={Colors.textSecondary} />
                            <Text style={styles.rowText}>Notificações Push</Text>
                        </View>
                        <Switch
                            value={pushEnabled}
                            onValueChange={handleTogglePush}
                            trackColor={{ false: Colors.border, true: Colors.primary }}
                            disabled={loading}
                        />
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.row}>
                        <View style={styles.rowInfo}>
                            <Ionicons name="mail-outline" size={20} color={Colors.textSecondary} />
                            <Text style={styles.rowText}>Avisos por E-mail</Text>
                        </View>
                        <Switch
                            value={emailAlerts}
                            onValueChange={handleToggleEmail}
                            trackColor={{ false: Colors.border, true: Colors.primary }}
                            disabled={loading}
                        />
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Segurança e Acesso</Text>
                <View style={styles.card}>
                    <TouchableOpacity
                        style={[styles.row, { paddingVertical: 16 }]}
                        onPress={handleChangePassword}
                        disabled={changingPassword}
                    >
                        <View style={styles.rowInfo}>
                            <Ionicons name="key-outline" size={20} color={Colors.textSecondary} />
                            <Text style={styles.rowText}>Alterar Senha</Text>
                        </View>
                        {changingPassword ? (
                            <ActivityIndicator size="small" color={Colors.primary} />
                        ) : (
                            <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                        )}
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>Armazenamento</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={[styles.row, { paddingVertical: 16 }]} onPress={handleClearCache}>
                        <View style={styles.rowInfo}>
                            <Ionicons name="trash-outline" size={20} color={Colors.textSecondary} />
                            <Text style={styles.rowText}>Limpar Cache</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.appVersion}>
                    <Text style={styles.versionText}>CONTRATTO v1.0.0</Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    navHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
    backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },

    scroll: { padding: 20, paddingBottom: 40 },

    sectionTitle: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 16, paddingLeft: 8 },

    card: { backgroundColor: Colors.white, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm },

    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
    rowInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowText: { fontSize: 16, color: Colors.text, fontWeight: '500' },

    divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 48 },

    appVersion: { marginTop: 40, alignItems: 'center' },
    versionText: { color: Colors.textTertiary, fontSize: 13, fontWeight: '500' }
});
