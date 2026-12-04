import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Switch, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { auth } from '../config/firebaseConfig';
import { recordLegalConsentApi } from '../middleware/apiMiddleware';
import { LEGAL_POLICY_VERSION } from '../config/legalPolicies';

const CookiesPrivacySheet = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  const trackingConsent = useStore((s) => s.trackingConsent);
  const setTrackingConsent = useStore((s) => s.setTrackingConsent);

  const [analytics, setAnalytics] = useState(Boolean(trackingConsent?.analytics));
  const [personalization, setPersonalization] = useState(Boolean(trackingConsent?.personalization));
  const [marketing, setMarketing] = useState(Boolean(trackingConsent?.marketing));

  useEffect(() => {
    if (visible) {
      setAnalytics(Boolean(trackingConsent?.analytics));
      setPersonalization(Boolean(trackingConsent?.personalization));
      setMarketing(Boolean(trackingConsent?.marketing));
    }
  }, [visible, trackingConsent]);

  if (!visible) return null;

  const persistAndClose = async (nextValues) => {
    setTrackingConsent(nextValues);
    onClose();

    try {
      const fbUser = auth?.currentUser;
      if (fbUser) {
        const token = await fbUser.getIdToken().catch(() => null);
        if (token) {
          await recordLegalConsentApi(token, {
            acceptedTerms: true,
            acceptedPrivacy: true,
            policyVersion: LEGAL_POLICY_VERSION,
            trackingConsent: {
              essential: true,
              ...nextValues,
            },
          }).catch(() => {});
        }
      }
    } catch {
      // Non-fatal
    }
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View style={styles.handle} />

          <Text style={styles.title} accessibilityRole="header">
            Cookies y Rastreadores
          </Text>
          <Text style={styles.subtitle}>
            Todos los rastreadores opcionales permanecen desactivados hasta que los autorices.
          </Text>

          <ScrollView style={{ width: '100%', maxHeight: 340 }} showsVerticalScrollIndicator={false}>
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="lock-closed-outline" size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Esenciales (siempre activas)</Text>
                  <Text style={styles.infoText}>
                    Mantienen tu sesión segura, protección CSRF y carrito de compras.
                  </Text>
                </View>
                <Text style={styles.fixedBadge}>Activa</Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="color-wand-outline" size={20} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Personalización y búsquedas</Text>
                  <Text style={styles.infoText}>
                    Guarda tu historial reciente e intereses para recomendarte productos relevantes.
                  </Text>
                </View>
                <Switch
                  value={personalization}
                  onValueChange={setPersonalization}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#fff"
                  accessibilityLabel="Permitir personalización y búsquedas"
                />
              </View>

              <View style={styles.infoRow}>
                <Ionicons name="speedometer-outline" size={20} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Analítica de rendimiento</Text>
                  <Text style={styles.infoText}>
                    Mide latencias y estabilidad técnica sin recopilar datos personales sensibles.
                  </Text>
                </View>
                <Switch
                  value={analytics}
                  onValueChange={setAnalytics}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#fff"
                  accessibilityLabel="Permitir analítica de rendimiento"
                />
              </View>

              <View style={[styles.infoRow, { marginBottom: 0 }]}>
                <Ionicons name="megaphone-outline" size={20} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Marketing y promociones</Text>
                  <Text style={styles.infoText}>
                    Permite medir campañas y mostrar ofertas ajustadas a tus preferencias.
                  </Text>
                </View>
                <Switch
                  value={marketing}
                  onValueChange={setMarketing}
                  trackColor={{ false: colors.borderStrong, true: colors.primary }}
                  thumbColor="#fff"
                  accessibilityLabel="Permitir marketing y promociones"
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.rejectBtn}
              onPress={() => persistAndClose({ analytics: false, personalization: false, marketing: false })}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.rejectText}>Rechazar opcionales</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={() => persistAndClose({ analytics, personalization, marketing })}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Guardar preferencias</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      paddingTop: 12,
      alignItems: 'center',
      elevation: 10,
    },
    handle: {
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.border,
      marginBottom: 16,
    },
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 6,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 12.5,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: 16,
    },
    infoBox: {
      backgroundColor: colors.background,
      borderRadius: 16,
      padding: 14,
      width: '100%',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
      gap: 12,
    },
    rowTitle: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 2,
    },
    infoText: {
      fontSize: 12,
      color: colors.textMuted,
      lineHeight: 17,
    },
    fixedBadge: {
      color: colors.primary,
      fontWeight: '800',
      fontSize: 12,
    },
    btnRow: {
      flexDirection: 'row',
      gap: 10,
      width: '100%',
    },
    rejectBtn: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: 'center',
    },
    rejectText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '700',
    },
    saveBtn: {
      flex: 1,
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: 'center',
    },
    buttonText: {
      color: '#fff',
      fontSize: 13,
      fontWeight: '700',
    },
  });

export default CookiesPrivacySheet;
