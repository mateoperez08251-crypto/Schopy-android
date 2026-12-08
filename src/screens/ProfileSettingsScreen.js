import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';
import { MAX_TEXT_FIELD } from '../utils/validators';

const ProfileSettingsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const user = useStore((s) => s.user);
  const userProfile = useStore((s) => s.userProfile);
  const updateUserName = useStore((s) => s.updateUserName);
  const updateUserProfile = useStore((s) => s.updateUserProfile);
  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);

  useEffect(() => {
    subscribeProfile();
    return () => unsubscribeProfile();
  }, [subscribeProfile, unsubscribeProfile]);

  const [username, setUsername] = useState(userProfile?.username || '');
  const [name, setName] = useState(user?.name || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user?.name && !name) setName(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (userProfile?.username != null && !username) setUsername(userProfile.username);
    if (userProfile?.phone != null && !phone) setPhone(userProfile.phone);
  }, [userProfile?.username, userProfile?.phone]);

  const email = user?.email || '';
  const avatarUri = user?.photoURL || user?.picture || null;

  const handleSave = useCallback(async () => {
    if (saving) return;
    setStatusMsg('');
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedUsername = username.trim().slice(0, 40);
    const trimmedPhone = phone.trim().slice(0, 20);

    if (!trimmedName) {
      setErrorMsg('Ingresa tu nombre completo.');
      return;
    }

    setSaving(true);
    try {
      const result = await updateUserName(trimmedName);
      if (result && result.ok === false) {
        setErrorMsg(result.error || 'No se pudo guardar.');
        return;
      }
      await updateUserProfile({
        username: trimmedUsername,
        phone: trimmedPhone,
      });
      setStatusMsg('Datos personales guardados.');
      showToast('Datos personales guardados', 'success');
    } catch {
      setErrorMsg('No se pudieron actualizar tus datos personales.');
    } finally {
      setSaving(false);
    }
  }, [saving, name, username, phone, updateUserName, updateUserProfile, showToast]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
          accessibilityLabel="Cerrar y volver a Configuración"
        >
          <Ionicons name="close" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle}>Datos personales</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            Actualiza tu información de cuenta
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 20 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Summary Card */}
          <View style={styles.summaryCard}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.avatar48}
                alt={`Foto de perfil de ${name.trim() || 'usuario'}`}
                accessibilityLabel={`Foto de perfil de ${name.trim() || 'usuario'}`}
              />
            ) : (
              <View style={styles.avatarCircle}>
                <Ionicons name="person-outline" size={24} color={colors.primary} />
              </View>
            )}
            <View style={styles.summaryTextCol}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {name.trim() || 'Tu perfil'}
              </Text>
              <Text style={styles.summarySub} numberOfLines={1}>
                Completa tus datos personales
              </Text>
            </View>
          </View>

          {/* Editable Personal Fields Card */}
          <View style={styles.formCard}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nombre de usuario</Text>
              <TextInput
                value={username}
                onChangeText={(v) => {
                  setUsername(v);
                  if (errorMsg) setErrorMsg('');
                  if (statusMsg) setStatusMsg('');
                }}
                placeholder="Escribe tu usuario aquí"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={40}
                editable={!saving}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nombre completo</Text>
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (errorMsg) setErrorMsg('');
                  if (statusMsg) setStatusMsg('');
                }}
                placeholder="Escribe tu nombre aquí"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={MAX_TEXT_FIELD}
                editable={!saving}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Correo electrónico</Text>
              <View style={styles.readOnlyInput}>
                <Text style={styles.readOnlyText} numberOfLines={1}>
                  {email || 'Escribe tu correo aquí'}
                </Text>
                <Ionicons name="lock-closed-outline" size={15} color={colors.textMuted} />
              </View>
              <Text style={styles.hint}>
                Tu correo es tu identificador. Para cambiarlo ve a Seguridad.
              </Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Teléfono (República Dominicana)</Text>
              <TextInput
                value={phone}
                onChangeText={(v) => {
                  setPhone(v);
                  if (errorMsg) setErrorMsg('');
                  if (statusMsg) setStatusMsg('');
                }}
                placeholder="Escribe tu teléfono aquí"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                keyboardType="phone-pad"
                maxLength={20}
                editable={!saving}
              />
            </View>

            {errorMsg ? (
              <View style={[styles.statusBox, styles.statusError]}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={[styles.statusText, { color: colors.danger }]}>
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {statusMsg ? (
              <View style={[styles.statusBox, styles.statusOk]}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={16}
                  color={colors.success}
                />
                <Text style={[styles.statusText, { color: colors.success }]}>
                  {statusMsg}
                </Text>
              </View>
            ) : null}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => navigation.goBack()}
                activeOpacity={0.8}
                disabled={saving}
              >
                <Text style={styles.cancelLabel}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                onPress={handleSave}
                activeOpacity={0.85}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveLabel}>Guardar cambios</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      backgroundColor: colors.surface,
    },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      gap: 14,
    },
    summaryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    avatar48: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.surfaceDim,
    },
    avatarCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    summaryTextCol: {
      flex: 1,
      gap: 2,
    },
    summaryTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    summarySub: {
      color: colors.textMuted,
      fontSize: 12,
    },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 14,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    fieldGroup: {
      gap: 6,
    },
    fieldLabel: {
      color: colors.textSecondary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    input: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 14,
      minHeight: 46,
      color: colors.text,
      fontSize: 14,
    },
    readOnlyInput: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDim,
      paddingHorizontal: 14,
      minHeight: 46,
    },
    readOnlyText: {
      flex: 1,
      color: colors.textMuted,
      fontSize: 14,
    },
    hint: {
      color: colors.textMuted,
      fontSize: 11.5,
      marginTop: 2,
    },
    statusBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 12,
    },
    statusError: {
      backgroundColor: colors.dangerSoft,
    },
    statusOk: {
      backgroundColor: colors.successSoft,
    },
    statusText: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: '600',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      paddingTop: 4,
    },
    cancelBtn: {
      flex: 1,
      minHeight: 46,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelLabel: {
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
    },
    saveBtn: {
      flex: 1,
      minHeight: 46,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnDisabled: {
      opacity: 0.6,
    },
    saveLabel: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default ProfileSettingsScreen;
