import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import {
  MAX_EMAIL,
  MAX_PASSWORD,
  MAX_TEXT_FIELD,
  MIN_PASSWORD,
} from '../utils/validators';
import { LEGAL_POLICY_VERSION } from '../config/legalPolicies';

const loadNativeGoogleSignin = () => {
  const gsi = require('@react-native-google-signin/google-signin');
  const extra =
    (Constants.expoConfig && Constants.expoConfig.extra) ||
    (Constants.manifest && Constants.manifest.extra) ||
    {};
  if (extra.googleWebClientId) {
    gsi.GoogleSignin.configure({
      webClientId: extra.googleWebClientId,
      offlineAccess: true,
    });
  }
  return gsi;
};

const RegisterScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const register = useStore((s) => s.register);
  const loginWithGoogle = useStore((s) => s.loginWithGoogle);

  useEffect(() => {
    return () => {
      setPassword('');
      setConfirm('');
    };
  }, []);

  const handleGooglePress = async () => {
    if (googleSubmitting || submitting) return;
    if (!acceptedLegal) {
      setFormError(
        'Debes confirmar mayoría de edad (18+) y aceptar los Términos, la Política de Privacidad y la Política de Reembolso.'
      );
      return;
    }
    setFormError('');
    setGoogleSubmitting(true);
    let activeStatusCodes = {};
    try {
      if (Platform.OS === 'web') {
        const { auth } = require('../config/firebaseConfig');
        const { signInWithPopup, GoogleAuthProvider } = require('firebase/auth');
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const idToken = await result.user.getIdToken();
        if (!idToken) {
          setFormError('Google: no se obtuvo idToken.');
          return;
        }
        const loginResult = await loginWithGoogle({
          idToken,
          acceptedLegal: true,
          marketingOptIn,
          policyVersion: LEGAL_POLICY_VERSION,
        });
        if (!loginResult.ok) setFormError(loginResult.error || 'Error con Google.');
      } else {
        const gsi = loadNativeGoogleSignin();
        activeStatusCodes = gsi.statusCodes || {};
        await gsi.GoogleSignin.hasPlayServices();
        const userInfo = await gsi.GoogleSignin.signIn();
        const idToken =
          (userInfo && userInfo.idToken) ||
          (userInfo && userInfo.data && userInfo.data.idToken);
        if (!idToken) {
          setFormError('Google: no se obtuvo idToken.');
          return;
        }
        let accessToken;
        try {
          const tokens = await gsi.GoogleSignin.getTokens();
          accessToken = tokens && tokens.accessToken;
        } catch {
          // accessToken opcional
        }
        const result = await loginWithGoogle({
          idToken,
          accessToken,
          acceptedLegal: true,
          marketingOptIn,
          policyVersion: LEGAL_POLICY_VERSION,
        });
        if (!result.ok) setFormError(result.error || 'Error con Google.');
      }
    } catch (error) {
      if (Platform.OS !== 'web' && error.code === activeStatusCodes.SIGN_IN_CANCELLED) {
        // cancelado
      } else if (Platform.OS !== 'web' && error.code === activeStatusCodes.IN_PROGRESS) {
        setFormError('Inicio de sesión en progreso.');
      } else if (Platform.OS !== 'web' && error.code === activeStatusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setFormError('Google Play Services no disponible.');
      } else {
        setFormError('No se pudo registrar con Google.');
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (submitting) return;
    setFormError('');
    if (!acceptedLegal) {
      setFormError(
        'Debes confirmar mayoría de edad (18+) y aceptar los Términos, la Política de Privacidad y la Política de Reembolso.'
      );
      return;
    }
    if (password !== confirm) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await register(email, password, name, {
        acceptedLegal: true,
        marketingOptIn,
        policyVersion: LEGAL_POLICY_VERSION,
      });
      if (!result.ok) {
        setFormError(result.error || 'No se pudo crear la cuenta.');
      } else {
        setPassword('');
        setConfirm('');
      }
      // On success, AppNavigator swaps to protected stack automatically.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/icon.png')}
                style={styles.logo}
                accessible={true}
                accessibilityRole="image"
                accessibilityLabel="Logotipo de Schopy"
                alt="Logotipo de Schopy"
              />
            </View>
            <Text style={styles.brand}>Schopy</Text>
            <Text style={styles.title}>Crea tu cuenta</Text>
            <Text style={styles.subtitle}>
              Regístrate para comprar y recibir en La Vega
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (formError) setFormError('');
                }}
                placeholder="Nombre completo (opcional)"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="words"
                autoCorrect={false}
                textContentType="name"
                autoComplete="name"
                maxLength={MAX_TEXT_FIELD}
                editable={!submitting}
              />
            </View>

            <View style={styles.field}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  if (formError) setFormError('');
                }}
                placeholder="Correo Electrónico"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                maxLength={MAX_EMAIL}
                editable={!submitting}
              />
            </View>

            <View style={styles.field}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (formError) setFormError('');
                }}
                placeholder={`Contraseña (mín. ${MIN_PASSWORD}, mayús, minús y número)`}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                secureTextEntry={!showPwd}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                autoComplete="password-new"
                maxLength={MAX_PASSWORD}
                editable={!submitting}
              />
              <TouchableOpacity
                onPress={() => setShowPwd((v) => !v)}
                hitSlop={8}
              >
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                value={confirm}
                onChangeText={(v) => {
                  setConfirm(v);
                  if (formError) setFormError('');
                }}
                placeholder="Confirmar contraseña"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                secureTextEntry={!showPwd}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                autoComplete="password-new"
                maxLength={MAX_PASSWORD}
                editable={!submitting}
              />
            </View>

            <View style={styles.legalSection}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => {
                  setAcceptedLegal((v) => !v);
                  if (formError) setFormError('');
                }}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedLegal }}
                accessibilityLabel="Confirmo mayoría de edad y acepto Términos, Política de Privacidad y Política de Reembolso"
              >
                <View style={[styles.checkboxBox, acceptedLegal && styles.checkboxBoxChecked]}>
                  {acceptedLegal && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
                <Text style={styles.checkboxText}>
                  Confirmo que soy mayor de 18 años y acepto los{' '}
                  <Text
                    style={styles.legalLink}
                    onPress={() => navigation.navigate('Terms')}
                  >
                    Términos y Condiciones
                  </Text>
                  , la{' '}
                  <Text
                    style={styles.legalLink}
                    onPress={() => navigation.navigate('PrivacyPolicy')}
                  >
                    Política de Privacidad
                  </Text>
                  {' '}y la{' '}
                  <Text
                    style={styles.legalLink}
                    onPress={() => navigation.navigate('GuaranteePolicy')}
                  >
                    Política de Reembolso
                  </Text>
                  .
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setMarketingOptIn((v) => !v)}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: marketingOptIn }}
                accessibilityLabel="Deseo recibir promociones y descuentos por correo electrónico de forma opcional"
              >
                <View style={[styles.checkboxBox, marketingOptIn && styles.checkboxBoxChecked]}>
                  {marketingOptIn && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
                <Text style={styles.checkboxText}>
                  Deseo recibir promociones por correo electrónico (opcional, puedes darte de baja en cualquier momento).
                </Text>
              </TouchableOpacity>
            </View>

            {formError ? (
              <View style={styles.formErrorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={16}
                  color={colors.danger}
                />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.primaryBtnDisabled]}
              activeOpacity={0.85}
              onPress={handleRegister}
              disabled={submitting || googleSubmitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryLabel}>Crear cuenta</Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>o regístrate con</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={[
                styles.googleBtn,
                (googleSubmitting || submitting) && styles.googleBtnDisabled,
              ]}
              activeOpacity={0.85}
              onPress={handleGooglePress}
              disabled={googleSubmitting || submitting}
            >
              {googleSubmitting ? (
                <ActivityIndicator color={colors.text} />
              ) : (
                <>
                  <View style={styles.googleIconWrap}>
                    <FontAwesome name="google" size={16} color="#4285F4" />
                  </View>
                  <Text style={styles.googleLabel}>Continuar con Google</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              ¿Ya tienes cuenta?{' '}
              <Text
                style={styles.footerLink}
                onPress={() => navigation.goBack()}
              >
                Inicia sesión
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoWrap: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  logo: { width: 56, height: 56, borderRadius: 14 },
  brand: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  form: { gap: spacing.md },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: '#FFF1F1',
    borderWidth: 1,
    borderColor: '#FFD7D7',
  },
  formErrorText: {
    color: colors.danger,
    fontSize: 13,
    flex: 1,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: spacing.sm,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerLabel: { color: colors.textMuted, fontSize: 12 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  googleBtnDisabled: { opacity: 0.6 },
  googleIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLabel: { color: colors.text, fontWeight: '700', fontSize: 14 },
  footer: {
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
  },
  footerText: { color: colors.textMuted, fontSize: 13 },
  footerLink: { color: colors.primary, fontWeight: '800' },
  legalSection: { gap: 10, marginTop: 4 },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 4,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  legalLink: {
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

export default RegisterScreen;
