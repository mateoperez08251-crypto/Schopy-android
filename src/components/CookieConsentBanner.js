import React, { useState } from 'react';
import { Platform, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { spacing, radius } from '../theme/spacing';
import CookiesPrivacySheet from './CookiesPrivacySheet';

/**
 * Banner de cookies accesible (solo Web cuando el usuario aún no decide).
 * Ofrece 3 acciones de igual peso visual y bloquea rastreadores hasta aceptación explícita.
 */
const CookieConsentBanner = () => {
  const { colors } = useTheme();
  const trackingConsent = useStore((s) => s.trackingConsent);
  const acceptAllCookies = useStore((s) => s.acceptAllCookies);
  const rejectOptionalCookies = useStore((s) => s.rejectOptionalCookies);
  const [prefsOpen, setPrefsOpen] = useState(false);

  if (Platform.OS !== 'web') return null;
  if (trackingConsent?.decided && !prefsOpen) return null;

  const styles = getStyles(colors);

  return (
    <>
      {!trackingConsent?.decided && (
        <View
          style={styles.bannerWrap}
          accessibilityRole="dialog"
          accessibilityLabel="Preferencias de cookies y privacidad"
        >
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
              <Text style={styles.title}>Tu privacidad en Schopy</Text>
            </View>
            <Text style={styles.body}>
              Usamos almacenamiento esencial para sesión y carrito. Los rastreadores de analítica, personalización y marketing permanecen bloqueados hasta que decidas aceptarlos.
            </Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.btnOutline}
                onPress={rejectOptionalCookies}
                accessibilityRole="button"
                accessibilityLabel="Solo esenciales"
              >
                <Text style={styles.btnOutlineText}>Solo esenciales</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnOutline}
                onPress={() => setPrefsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Configurar cookies"
              >
                <Text style={styles.btnOutlineText}>Configurar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={acceptAllCookies}
                accessibilityRole="button"
                accessibilityLabel="Aceptar todas las cookies"
              >
                <Text style={styles.btnPrimaryText}>Aceptar todas</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
      <CookiesPrivacySheet visible={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    bannerWrap: {
      position: 'fixed',
      bottom: 16,
      left: 16,
      right: 16,
      zIndex: 9999,
      alignItems: 'center',
    },
    card: {
      width: '100%',
      maxWidth: 680,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      shadowColor: '#000',
      shadowOpacity: 0.18,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 12,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    title: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    body: {
      fontSize: 12.5,
      lineHeight: 18,
      color: colors.textSecondary,
      marginBottom: 12,
    },
    actionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      justifyContent: 'flex-end',
    },
    btnOutline: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    btnOutlineText: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    btnPrimary: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    btnPrimaryText: {
      color: colors.onPrimary || '#FFFFFF',
      fontSize: 12.5,
      fontWeight: '700',
    },
  });

export default CookieConsentBanner;

