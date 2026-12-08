import 'react-native-gesture-handler';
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
import { MAX_EMAIL, MAX_PASSWORD } from '../utils/validators';

// Google Sign-In nativo cargado bajo demanda para no bloquear el inicio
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

const LoginScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const login = useStore((s) => s.login);
  const loginWithGoogle = useStore((s) => s.loginWithGoogle);
  const recordLoginFailure = useStore((s) => s.recordLoginFailure);

  useEffect(() => {
    return () => {
      setPassword('');
    };
  }, []);

  const handleGooglePress = async () => {
    if (googleSubmitting) return;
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
        const loginResult = await loginWithGoogle({ idToken });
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
        const result = await loginWithGoogle({ idToken, accessToken });
        if (!result.ok) setFormError(result.error || 'Error con Google.');
      }
    } catch (error) {
      if (Platform.OS !== 'web' && error.code === activeStatusCodes.SIGN_IN_CANCELLED) {
        // Usuario canceló
      } else if (Platform.OS !== 'web' && error.code === activeStatusCodes.IN_PROGRESS) {
        setFormError('Inicio de sesión en progreso.');
      } else if (Platform.OS !== 'web' && error.code === activeStatusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setFormError('Google Play Services no disponible.');
      } else {
        setFormError('No se pudo iniciar sesión con Google.');
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleLogin = async () => {
    if (submitting) return;
    setEmailError('');
    setPasswordError('');
    setFormError('');
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (!result.ok) {
        recordLoginFailure();
        setFormError(result.error || 'No se pudo iniciar sesión.');
        return;
      }
      setPassword('');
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
          <View style={styles.header}>
            <Text style={styles.brand}>Schopy</Text>
            <View style={styles.headerTextGroup}>
              <Text style={styles.title}>Inicia sesión en tu cuenta</Text>
              <Text style={styles.subtitle}>
                Sigue tus pedidos, guarda favoritos y aprovecha ofertas en RD.
              </Text>
            </View>
          </View>

          <View style={styles.sheet}>
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Correo electrónico o teléfono</Text>
                <View style={[styles.field, emailError ? styles.fieldError : null]}>
                  <Ionicons name="mail-outline" size={20} color={colors.textMuted} />
                  <TextInput
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      if (emailError) setEmailError('');
                      if (formError) setFormError('');
                    }}
                    placeholder="tu@correo.com"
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
                {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>Contraseña</Text>
                  <TouchableOpacity
                    style={styles.forgot}
                    hitSlop={8}
                    onPress={() => navigation.navigate('ForgotPassword')}
                  >
                    <Text style={styles.forgotLabel}>¿Olvidaste tu contraseña?</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.field, passwordError ? styles.fieldError : null]}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />
                  <TextInput
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      if (passwordError) setPasswordError('');
                      if (formError) setFormError('');
                    }}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    secureTextEntry={!showPwd}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    autoComplete="password"
                    maxLength={MAX_PASSWORD}
                    editable={!submitting}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPwd((v) => !v)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    <Ionicons
                      name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
                {passwordError ? (
                  <Text style={styles.errorText}>{passwordError}</Text>
                ) : null}
              </View>

              {formError ? (
                <View style={styles.formErrorBox}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                  <Text style={styles.formErrorText}>{formError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.loginBtn, submitting && styles.loginBtnDisabled]}
                activeOpacity={0.85}
                onPress={handleLogin}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.loginLabel}>Iniciar sesión</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>o continúa con</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.socialRow}>
              <TouchableOpacity
                style={[
                  styles.socialBtn,
                  (googleSubmitting || submitting) && styles.socialBtnDisabled,
                ]}
                activeOpacity={0.85}
                onPress={handleGooglePress}
                disabled={googleSubmitting || submitting}
              >
                {googleSubmitting ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <>
                    <FontAwesome name="google" size={18} color="#4285F4" />
                    <Text style={styles.socialLabel}>Google</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.socialBtn, submitting && styles.socialBtnDisabled]}
                activeOpacity={0.85}
                onPress={() =>
                  setFormError('El inicio de sesión con Facebook estará disponible próximamente.')
                }
                disabled={submitting}
              >
                <View style={styles.fbCircle}>
                  <FontAwesome name="facebook" size={12} color="#FFFFFF" />
                </View>
                <Text style={styles.socialLabel}>Facebook</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                ¿Aún no tienes cuenta?{' '}
                <Text
                  style={styles.footerLink}
                  onPress={() => navigation.navigate('Register')}
                >
                  Regístrate gratis
                </Text>
              </Text>
              <View style={styles.trustRow}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.textMuted} />
                <Text style={styles.trustLabel}>Compra protegida en RD</Text>
              </View>
              <View style={styles.legalLinksRow}>
                <Text style={styles.legalLinkMini} onPress={() => navigation.navigate('Terms')}>
                  Términos
                </Text>
                <Text style={styles.legalDot}>·</Text>
                <Text style={styles.legalLinkMini} onPress={() => navigation.navigate('PrivacyPolicy')}>
                  Privacidad
                </Text>
                <Text style={styles.legalDot}>·</Text>
                <Text style={styles.legalLinkMini} onPress={() => navigation.navigate('GuaranteePolicy')}>
                  Reembolsos
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 16,
  },
  header: {
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 8,
    gap: 16,
  },
  brand: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerTextGroup: {
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 24,
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  form: { gap: 16 },
  fieldGroup: { gap: 4 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  fieldError: { borderColor: colors.danger },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 2,
    marginLeft: 4,
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft || '#FDF2F2',
    borderWidth: 1,
    borderColor: colors.dangerEdge || '#FFD7D7',
  },
  formErrorText: { color: colors.danger, fontSize: 13, flex: 1, fontWeight: '600' },
  loginBtnDisabled: { opacity: 0.6 },
  input: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20, paddingVertical: 6 },
  eyeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  forgot: {},
  forgotLabel: { color: colors.primary, fontWeight: '600', fontSize: 12, lineHeight: 16 },
  loginBtn: {
    backgroundColor: colors.primary,
    borderRadius: 50,
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  loginLabel: { color: '#FFFFFF', fontWeight: '600', fontSize: 14, lineHeight: 20 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderLight },
  dividerLabel: { color: colors.textMuted, fontSize: 12, lineHeight: 16 },
  socialRow: {
    flexDirection: 'row',
    gap: 8,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 50,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  socialBtnDisabled: { opacity: 0.6 },
  socialLabel: { color: colors.text, fontWeight: '600', fontSize: 12, lineHeight: 16 },
  fbCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1877F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { alignItems: 'center', gap: 12, paddingTop: 4 },
  footerText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  footerLink: { color: colors.primary, fontWeight: '600' },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  trustLabel: { color: colors.textMuted, fontSize: 12, lineHeight: 16 },
  legalLinksRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  legalLinkMini: { color: colors.primary, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  legalDot: { color: colors.textMuted, fontSize: 12 },
});

export default LoginScreen;