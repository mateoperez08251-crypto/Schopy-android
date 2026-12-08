import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { MAX_EMAIL } from '../utils/validators';

const ForgotPasswordScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  const sendPasswordReset = useStore((s) => s.sendPasswordReset);

  const [channel, setChannel] = useState('email'); // 'email' | 'sms'
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      setEmail('');
    };
  }, []);

  const handleReset = useCallback(async () => {
    if (submitting) return;
    setError('');
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Ingresa tu correo electrónico registrado.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendPasswordReset(trimmed);
      if (result.ok) {
        setSuccess(true);
      } else {
        setError(result.error || 'No se pudo enviar el enlace.');
      }
    } finally {
      setSubmitting(false);
    }
  }, [submitting, email, sendPasswordReset]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={styles.scrollGrow}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header limpio sin logo */}
          <View style={styles.headerBlock}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              accessibilityLabel="Volver a iniciar sesión"
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.titleBlock}>
              <Text style={styles.title}>Recupera tu acceso</Text>
              <Text style={styles.subtitle}>
                Te enviaremos un enlace seguro para restablecer tu contraseña de forma protegida.
              </Text>
            </View>

            {/* 3-Step Progress Indicator */}
            <View style={styles.progressGrid}>
              <View style={[styles.stepBar, styles.stepBarActive]} />
              <View style={[styles.stepBar, success && styles.stepBarActive]} />
              <View style={[styles.stepBar, success && styles.stepBarActive]} />
            </View>
          </View>

          {/* Bottom-Docked Recovery Sheet */}
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 24) + 8 },
            ]}
          >
            {success ? (
              <View style={styles.successBox}>
                <View style={styles.successCircle}>
                  <Ionicons name="checkmark-circle" size={32} color={colors.success} />
                </View>
                <Text style={styles.successTitle}>Enlace de recuperación enviado</Text>
                <Text style={styles.successDesc}>
                  {'Si '}
                  <Text style={styles.boldEmail}>{email.trim()}</Text>
                  {' está registrado, recibirás un enlace de recuperación válido por '}
                  <Text style={styles.boldEmail}>15 minutos</Text>.
                </Text>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  activeOpacity={0.85}
                  onPress={() => navigation.goBack()}
                >
                  <Text style={styles.primaryBtnText}>Ir a iniciar sesión</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryBtn}
                  activeOpacity={0.8}
                  onPress={() => setSuccess(false)}
                >
                  <Text style={styles.secondaryBtnText}>Reenviar enlace</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.formCol}>
                {/* Channel Switch */}
                <View style={styles.channelSwitch}>
                  <TouchableOpacity
                    style={[
                      styles.channelBtn,
                      channel === 'email' && styles.channelBtnActive,
                    ]}
                    onPress={() => setChannel('email')}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.channelText,
                        channel === 'email' && styles.channelTextActive,
                      ]}
                    >
                      Correo
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.channelBtn,
                      channel === 'sms' && styles.channelBtnActive,
                    ]}
                    onPress={() => setChannel('sms')}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.channelText,
                        channel === 'sms' && styles.channelTextActive,
                      ]}
                    >
                      Teléfono RD
                    </Text>
                  </TouchableOpacity>
                </View>

                {channel === 'email' ? (
                  <>
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>
                        Correo electrónico registrado
                      </Text>
                      <View style={styles.inputWrap}>
                        <Ionicons
                          name="mail-outline"
                          size={19}
                          color={colors.textMuted}
                        />
                        <TextInput
                          value={email}
                          onChangeText={(v) => {
                            setEmail(v);
                            if (error) setError('');
                          }}
                          placeholder="Escribe tu correo aquí"
                          placeholderTextColor={colors.textMuted}
                          style={styles.input}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          maxLength={MAX_EMAIL}
                          editable={!submitting}
                        />
                      </View>
                    </View>

                    {error ? (
                      <View style={styles.errorBox}>
                        <Ionicons
                          name="alert-circle-outline"
                          size={16}
                          color={colors.dangerStrong}
                        />
                        <Text style={styles.errorText}>{error}</Text>
                      </View>
                    ) : null}

                    <TouchableOpacity
                      style={[styles.primaryBtn, submitting && { opacity: 0.6 }]}
                      activeOpacity={0.85}
                      onPress={handleReset}
                      disabled={submitting}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryBtnText}>
                          Enviar enlace de verificación
                        </Text>
                      )}
                    </TouchableOpacity>
                  </>
                ) : (
                  <View style={styles.smsNoticeCard}>
                    <Ionicons
                      name="information-circle-outline"
                      size={22}
                      color={colors.primary}
                    />
                    <Text style={styles.smsNoticeText}>
                      Por seguridad, los enlaces de recuperación se envían al correo electrónico verificado asociado a tu cuenta.
                    </Text>
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => setChannel('email')}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.primaryBtnText}>Recuperar por correo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                ¿Recordaste tu contraseña?{' '}
                <Text
                  style={styles.footerLink}
                  onPress={() => navigation.goBack()}
                >
                  Inicia sesión
                </Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    flex1: { flex: 1 },
    scrollGrow: { flexGrow: 1, justifyContent: 'space-between', gap: 16 },
    headerBlock: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleBlock: { gap: 6 },
    title: {
      color: colors.text,
      fontSize: 24,
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    subtitle: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
    progressGrid: { flexDirection: 'row', gap: 6, paddingTop: 4 },
    stepBar: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
    },
    stepBarActive: { backgroundColor: colors.primary },

    sheet: {
      flex: 1,
      backgroundColor: colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingTop: 24,
      justifyContent: 'space-between',
      gap: 24,
    },
    formCol: { gap: 16 },
    channelSwitch: {
      flexDirection: 'row',
      gap: 4,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 4,
    },
    channelBtn: {
      flex: 1,
      minHeight: 36,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    channelBtnActive: { backgroundColor: colors.primary },
    channelText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
    channelTextActive: { color: '#FFFFFF', fontWeight: '700' },

    fieldGroup: { gap: 6 },
    fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
    },
    input: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 10 },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.dangerSoft,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    errorText: { color: colors.dangerStrong, fontSize: 12.5, fontWeight: '600', flex: 1 },

    primaryBtn: {
      width: '100%',
      minHeight: 48,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
    secondaryBtn: {
      width: '100%',
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: { color: colors.text, fontSize: 13.5, fontWeight: '700' },

    smsNoticeCard: {
      backgroundColor: colors.primaryTint,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.card,
      padding: 16,
      alignItems: 'center',
      gap: 12,
    },
    smsNoticeText: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      textAlign: 'center',
    },

    successBox: { alignItems: 'center', gap: 14, paddingVertical: 10 },
    successCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.successSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    successTitle: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    successDesc: {
      color: colors.textSecondary,
      fontSize: 13.5,
      lineHeight: 20,
      textAlign: 'center',
    },
    boldEmail: { color: colors.text, fontWeight: '700' },

    footer: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 14,
      alignItems: 'center',
    },
    footerText: { color: colors.textSecondary, fontSize: 13 },
    footerLink: { color: colors.primary, fontWeight: '700' },
  });

export default ForgotPasswordScreen;
