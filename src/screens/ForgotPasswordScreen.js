import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { MAX_EMAIL } from '../utils/validators';

const ForgotPasswordScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const sendPasswordReset = useStore((s) => s.sendPasswordReset);

  useEffect(() => {
    return () => {
      setEmail('');
    };
  }, []);

  const handleReset = async () => {
    if (submitting) return;
    setError('');
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Ingresa tu correo electrónico.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendPasswordReset(trimmed);
      if (result.ok) {
        setSuccess(true);
      } else {
        setError(result.error || 'No se pudo enviar el correo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={19} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {success ? (
            <View style={styles.successBox}>
              <View style={styles.successIcon}>
                <Ionicons name="mail-outline" size={36} color={colors.primary} />
              </View>
              <Text style={styles.successTitle}>Solicitud recibida</Text>
              <Text style={styles.successDesc}>
                Si{' '}
                <Text style={{ fontWeight: '700', color: colors.text }}>{email.trim()}</Text>
                {' '}está registrado, recibirás un enlace de recuperación válido por{' '}
                <Text style={{ fontWeight: '700', color: colors.text }}>15 minutos</Text>.
              </Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.85}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.primaryBtnLabel}>Volver a Iniciar Sesión</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.iconWrap}>
                <Ionicons name="lock-closed-outline" size={32} color={colors.primary} />
              </View>
              <Text style={styles.title}>¿Olvidaste tu contraseña?</Text>
              <Text style={styles.subtitle}>
                Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
              </Text>

              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (error) setError('');
                  }}
                  placeholder="tu@email.com"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={MAX_EMAIL}
                  editable={!submitting}
                />
              </View>

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={15} color={colors.dangerStrong} />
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
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnLabel}>Enviar enlace</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.ghostBtn}
                activeOpacity={0.85}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.ghostBtnLabel}>Volver al inicio de sesión</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 20,
    paddingVertical: spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: spacing.xxl,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: spacing.xl,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.dangerStrong, fontSize: 12, fontWeight: '600', flex: 1 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  primaryBtnLabel: { color: '#fff', fontWeight: '700', fontSize: 15 },
  ghostBtn: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  ghostBtnLabel: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  successBox: { alignItems: 'center', paddingTop: spacing.xl },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  successTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  successDesc: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: spacing.xl,
  },
});

export default ForgotPasswordScreen;
