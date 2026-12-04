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
            <Text style={styles.title}>¡Hola de nuevo!</Text>
            <Text style={styles.subtitle}>
              Inicia sesión para tus entregas rápidas en La Vega
            </Text>
          </View>

          <View style={styles.form}>
            <View style={[styles.field, emailError ? styles.fieldError : null]}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  if (emailError) setEmailError('');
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
            {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

            <View style={[styles.field, passwordError ? styles.fieldError : null]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (passwordError) setPasswordError('');
                  if (formError) setFormError('');
                }}
                placeholder="Contraseña"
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
              <TouchableOpacity onPress={() => setShowPwd((v) => !v)} hitSlop={8}>
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
            {passwordError ? (
              <Text style={styles.errorText}>{passwordError}</Text>
            ) : null}

            {formError ? (
              <View style={styles.formErrorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={styles.forgot} hitSlop={8} onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.forgotLabel}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginBtn, submitting && styles.loginBtnDisabled]}
              activeOpacity={0.85}
              onPress={handleLogin}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginLabel}>Iniciar Sesión</Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>o inicia sesión con</Text>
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
              ¿No tienes cuenta?{' '}
              <Text
                style={styles.footerLink}
                onPress={() => navigation.navigate('Register')}
              >
                Regístrate aquí
              </Text>
            </Text>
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logoWrap: {
    width: 84,
    height: 84,
    borderRadius: 24,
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
  logo: { width: 64, height: 64, borderRadius: 16 },
  brand: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: spacing.lg,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: 6 },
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
  fieldError: { borderColor: colors.danger },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: -spacing.sm,
    marginLeft: spacing.md,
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
  formErrorText: { color: colors.danger, fontSize: 13, flex: 1, fontWeight: '600' },
  loginBtnDisabled: { opacity: 0.6 },
  input: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 12 },
  forgot: { alignSelf: 'flex-end', marginTop: -spacing.xs },
  forgotLabel: { color: colors.primary, fontWeight: '700', fontSize: 12.5 },
  loginBtn: {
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
  loginLabel: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 0.3 },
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
  googleIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnDisabled: { opacity: 0.6 },
  googleLabel: { color: colors.text, fontWeight: '700', fontSize: 14 },
  footer: { alignItems: 'center', marginTop: spacing.xl, paddingTop: spacing.lg, gap: 10 },
  footerText: { color: colors.textMuted, fontSize: 13 },
  footerLink: { color: colors.primary, fontWeight: '800' },
  legalLinksRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  legalLinkMini: { color: colors.primary, fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' },
  legalDot: { color: colors.textMuted, fontSize: 12 },
});

export default LoginScreen;