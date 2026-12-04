import React, { useState, useEffect } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { MAX_TEXT_FIELD } from '../utils/validators';

const ProfileSettingsScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const user = useStore((s) => s.user);
  const updateUserName = useStore((s) => s.updateUserName);
  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);

  useEffect(() => {
    subscribeProfile();
    return () => unsubscribeProfile();
  }, []);

  const [name, setName] = useState((user && user.name) || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const email = (user && user.email) || '';
  const avatarUri = (user && user.picture) || null;

  const handleSave = async () => {
    if (saving) return;
    setStatusMsg('');
    setErrorMsg('');
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Ingresa un nombre.');
      return;
    }
    setSaving(true);
    try {
      const result = await updateUserName(trimmed);
      if (!result.ok) {
        setErrorMsg(result.error || 'No se pudo guardar.');
      } else {
        setStatusMsg('Nombre actualizado.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Mi perfil</Text>
        <View style={styles.iconBtnPlaceholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatarBlock}>
            <View style={styles.avatarRing}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatar}
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel={`Foto de perfil de ${(user && user.name) || 'usuario'}`}
                  alt={`Foto de perfil de ${(user && user.name) || 'usuario'}`}
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.surfaceDim || '#eee' }]} />
              )}
            </View>
            <TouchableOpacity
              style={styles.avatarEdit}
              activeOpacity={0.85}
              onPress={() => setStatusMsg('Foto: próximamente.')}
            >
              <Ionicons name="camera-outline" size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.fieldLabel}>Nombre completo</Text>
          <View style={styles.field}>
            <Ionicons
              name="person-outline"
              size={18}
              color={colors.textMuted}
            />
            <TextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (errorMsg) setErrorMsg('');
                if (statusMsg) setStatusMsg('');
              }}
              placeholder="Tu nombre"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={MAX_TEXT_FIELD}
              editable={!saving}
            />
          </View>

          <Text style={styles.fieldLabel}>Correo electrónico</Text>
          <View style={[styles.field, styles.fieldDisabled]}>
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
            <Text style={styles.disabledText} numberOfLines={1}>
              {email}
            </Text>
            <Ionicons
              name="lock-closed-outline"
              size={14}
              color={colors.textMuted}
            />
          </View>
          <Text style={styles.hint}>
            Tu correo es tu identificador. Para cambiarlo ve a Seguridad.
          </Text>

          {errorMsg ? (
            <View style={[styles.statusBox, styles.statusError]}>
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={colors.danger}
              />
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

          <TouchableOpacity
            style={[styles.primaryBtn, saving && styles.primaryBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryLabel}>Guardar cambios</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBtnPlaceholder: { width: 40, height: 40 },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  avatarBlock: {
    alignSelf: 'center',
    marginVertical: spacing.lg,
    width: 110,
    height: 110,
  },
  avatarRing: {
    width: 110,
    height: 110,
    borderRadius: 55,
    padding: 4,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  avatar: { flex: 1, borderRadius: 51 },
  avatarEdit: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  fieldLabel: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  fieldDisabled: { backgroundColor: '#FAFAFA' },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  disabledText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 14,
    paddingVertical: 12,
  },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  statusError: {
    backgroundColor: '#FFF1F1',
    borderWidth: 1,
    borderColor: '#FFD7D7',
  },
  statusOk: {
    backgroundColor: '#EAF8F1',
    borderWidth: 1,
    borderColor: '#C8EBD8',
  },
  statusText: { fontSize: 13, flex: 1, fontWeight: '600' },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: spacing.lg,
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
});

export default ProfileSettingsScreen;
