import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../../utils/supabase';
import { Colors, Spacing, BorderRadius, Shadows, Typography } from '../../../utils/theme';
import { isValidDocument, formatCPFCNPJ } from '../../../utils/validators';
import FadeInView from '../../../components/ui/FadeInView';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

type ProviderOnboardingProps = {
    userId: string;
    onComplete: () => void;
};

export default function ProviderOnboarding({ userId, onComplete }: ProviderOnboardingProps) {
    const [businessName, setBusinessName] = useState('');
    const [documentId, setDocumentId] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleDocumentChange = (text: string) => {
        const cleaned = text.replace(/\D/g, '');
        if (cleaned.length <= 14) {
            setDocumentId(formatCPFCNPJ(cleaned));
        }
        if (errorMsg) setErrorMsg('');
    };

    const handleCreateCompany = async () => {
        if (!businessName.trim()) {
            setErrorMsg('Nome do Negócio é obrigatório.');
            return;
        }

        const cleanedDoc = documentId.replace(/\D/g, '');
        if (!cleanedDoc) {
            setErrorMsg('CPF ou CNPJ é obrigatório.');
            return;
        }

        if (!isValidDocument(cleanedDoc)) {
            setErrorMsg('CPF ou CNPJ inválido. Verifique o número digitado.');
            return;
        }

        setLoading(true);
        setErrorMsg('');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        try {
            const { error } = await supabase.from('companies').insert({
                owner_id: userId,
                business_name: businessName.trim(),
                document_id: cleanedDoc,
                description: description.trim() || null,
            });

            if (error) {
                console.error('Error creating company:', error);
                setErrorMsg('Erro ao cadastrar a empresa. Verifique sua conexão e tente novamente.');
            } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                onComplete();
            }
        } catch (err: any) {
            setErrorMsg(err.message || 'Ocorreu um erro inesperado.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <FadeInView delay={100} translateY={30}>
                        <View style={styles.header}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="briefcase" size={32} color={Colors.primary} />
                            </View>
                            <Text style={styles.title}>Comece seu Negócio</Text>
                            <Text style={styles.subtitle}>
                                Para oferecer serviços na <Text style={{ fontWeight: '900', color: Colors.text }}>CONTRATTO</Text>, precisamos configurar seu perfil profissional.
                            </Text>
                        </View>
                    </FadeInView>

                    <FadeInView delay={300} translateY={20}>
                        <View style={styles.formCard}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nome Fantasia ou Seu Nome Profissional</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="business-outline" size={20} color={Colors.textTertiary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={businessName}
                                        onChangeText={(text) => {
                                            setBusinessName(text);
                                            if (errorMsg) setErrorMsg('');
                                        }}
                                        placeholder="Ex: Pedro Reformas"
                                        placeholderTextColor={Colors.textTertiary}
                                    />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Documento (CPF ou CNPJ)</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="card-outline" size={20} color={Colors.textTertiary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={documentId}
                                        onChangeText={handleDocumentChange}
                                        placeholder="000.000.000-00"
                                        keyboardType="numeric"
                                        placeholderTextColor={Colors.textTertiary}
                                        maxLength={18}
                                    />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Uma breve descrição (Bio)</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    value={description}
                                    onChangeText={setDescription}
                                    placeholder="Conte aos clientes por que escolher você..."
                                    placeholderTextColor={Colors.textTertiary}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>

                            {errorMsg ? (
                                <View style={styles.errorBox}>
                                    <Ionicons name="alert-circle" size={16} color={Colors.error} />
                                    <Text style={styles.errorText}>{errorMsg}</Text>
                                </View>
                            ) : null}
                        </View>
                    </FadeInView>

                    <FadeInView delay={500} translateY={10}>
                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            disabled={loading}
                            onPress={handleCreateCompany}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <ActivityIndicator color={Colors.white} />
                            ) : (
                                <>
                                    <Text style={styles.buttonText}>Finalizar Cadastro</Text>
                                    <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                                </>
                            )}
                        </TouchableOpacity>

                        <Text style={styles.termsText}>
                            Ao continuar, você concorda com nossos termos de uso profissional.
                        </Text>
                    </FadeInView>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.surface },
    container: { flex: 1 },
    scrollContent: { padding: Spacing.lg, paddingBottom: 60 },

    header: { alignItems: 'center', marginBottom: Spacing.xl, marginTop: 20 },
    iconCircle: { width: 80, height: 80, borderRadius: 32, backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center', ...Shadows.md, marginBottom: 20 },
    title: { ...Typography.h2, color: Colors.text, textAlign: 'center', marginBottom: 8, fontWeight: '900' },
    subtitle: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },

    formCard: { backgroundColor: Colors.white, borderRadius: 28, padding: 24, paddingVertical: 32, ...Shadows.md, borderWidth: 1, borderColor: Colors.borderLight },
    inputGroup: { marginBottom: 24 },
    label: { ...Typography.caption, color: Colors.text, fontWeight: '800', marginBottom: 10, paddingLeft: 4 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: 16 },
    inputIcon: { marginRight: 12 },
    input: { flex: 1, height: 56, fontSize: 16, fontWeight: '600', color: Colors.text },
    textArea: { height: 120, paddingTop: 16, paddingHorizontal: 16, backgroundColor: Colors.surface, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.borderLight },

    button: {
        backgroundColor: Colors.primary, height: 64,
        borderRadius: BorderRadius.lg, justifyContent: 'center',
        alignItems: 'center', marginTop: 24, ...Shadows.lg,
        flexDirection: 'row', gap: 10
    },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { color: Colors.white, fontSize: 16, fontWeight: '900' },

    errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF5F5', padding: 12, borderRadius: 12, marginBottom: 16 },
    errorText: { color: Colors.error, fontSize: 13, fontWeight: '700', flex: 1 },

    termsText: { ...Typography.caption, color: Colors.textTertiary, textAlign: 'center', marginTop: 20, fontWeight: '600' }
});
