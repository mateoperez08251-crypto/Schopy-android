import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';

const SecuritySettingsScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const security = useStore((s) => s.security);
  const setSecurityPref = useStore((s) => s.setSecurityPref);
  const sendPasswordReset = useStore((s) => s.sendPasswordReset);
  const logout = useStore((s) => s.logout);
  const deleteAccount = useStore((s) => s.deleteAccount);
  const user = useStore((s) => s.user);

  const [resetting, setResetting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      setStatusMsg('');
      setErrorMsg('');
    };
  }, []);

  const handlePasswordReset = async () => {
    if (resetting) return;
    setStatusMsg('');
    setErrorMsg('');
    if (!user || !user.email) {
      setErrorMsg('No hay sesión activa.');
      return;
    }
    setResetting(true);
    try {
      const result = await sendPasswordReset(user.email);
      if (!result.ok) {
        setErrorMsg(result.error || 'No se pudo enviar el correo.');
      } else {
        setStatusMsg(
          `Te enviamos un correo a ${user.email} para cambiar tu contraseña.`
        );
      }
    } finally {
      setResetting(false);
    }
  };

  const handleRevokeSessions = () => {
    Alert.alert(
      'Cerrar sesiones activas',
      'Se cerrará la sesión en este y en todos los demás dispositivos conectados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar todas',
          style: 'destructive',
          onPress: async () => {
            await logout({ revokeAllDevices: true });
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Eliminar cuenta',
      'Esta acción es irreversible y borrará tu cuenta de forma permanente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const res = await deleteAccount();
            if (!res.ok) {
              setErrorMsg(res.error || 'No se pudo eliminar la cuenta.');
            }
          },
        },
      ]
    );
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
        <Text style={styles.title}>Seguridad</Text>
        <View style={styles.iconBtnPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Acceso</Text>
        <View style={styles.list}>
          <TouchableOpacity
            style={[styles.row, styles.rowSep]}
            activeOpacity={0.85}
            onPress={handlePasswordReset}
            disabled={resetting}
          >
            <View style={styles.rowIcon}>
              <Ionicons name="key-outline" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Cambiar contraseña</Text>
              <Text style={styles.rowSub}>
                Recibe un enlace seguro en tu correo
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={() =>
              setSecurityPref('biometric', !security.biometric)
            }
          >
            <View style={styles.rowIcon}>
              <Ionicons name="finger-print-outline" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Autenticación biométrica</Text>
              <Text style={styles.rowSub}>
                Usa huella o rostro para iniciar sesión
              </Text>
            </View>
            <Switch
              value={security.biometric}
              onValueChange={(v) => setSecurityPref('biometric', v)}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor="#fff"
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionLabel}>Protección extra</Text>
        <View style={styles.list}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={() =>
              setSecurityPref('twoFactor', !security.twoFactor)
            }
          >
            <View style={styles.rowIcon}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Verificación en 2 pasos</Text>
              <Text style={styles.rowSub}>
                Pide un código adicional al iniciar sesión
              </Text>
            </View>
            <Switch
              value={security.twoFactor}
              onValueChange={(v) => setSecurityPref('twoFactor', v)}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor="#fff"
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionLabel}>Sesiones</Text>
        <View style={styles.list}>
          <TouchableOpacity
            style={[styles.row, styles.rowSep]}
            activeOpacity={0.85}
            onPress={handleRevokeSessions}
          >
            <View style={styles.rowIcon}>
              <Ionicons name="phone-portrait-outline" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Dispositivos activos</Text>
              <Text style={styles.rowSub}>Cerrar sesión en todos los dispositivos</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={handleDeleteAccount}
          >
            <View style={[styles.rowIcon, styles.rowIconDanger]}>
              <Ionicons
                name="trash-outline"
                size={18}
                color={colors.dangerStrong}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.dangerStrong }]}>
                Eliminar cuenta
              </Text>
              <Text style={styles.rowSub}>Borra tu cuenta de forma permanente</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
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
      </ScrollView>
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
  sectionLabel: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  rowSep: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: { backgroundColor: '#FFE9E9' },
  rowLabel: { color: colors.text, fontWeight: '700', fontSize: 14 },
  rowSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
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
});

export default SecuritySettingsScreen;
