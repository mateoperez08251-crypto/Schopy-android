import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Animated,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const LogoutSheet = ({
  visible,
  onCancel,
  onConfirm,
  loading = false,
  title = 'Cerrar sesión',
  message = '¿Seguro que quieres cerrar tu sesión? Tendrás que volver a iniciar para acceder a tus pedidos y favoritos.',
  confirmLabel = 'Confirmar cierre',
  cancelLabel = 'Mantener sesión',
}) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const slideY = useRef(new Animated.Value(400)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          friction: 9,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideY.setValue(400);
      fade.setValue(0);
    }
  }, [visible, slideY, fade]);

  const handleClose = () => {
    if (loading) return;
    Animated.parallel([
      Animated.timing(slideY, {
        toValue: 400,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onCancel && onCancel());
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View style={[styles.fill, { opacity: fade }]}>
        {Platform.OS !== 'web' ? (
          <BlurView intensity={40} tint="dark" style={styles.fill} />
        ) : (
          <View style={[styles.fill, styles.webBackdrop]} />
        )}
        <Pressable style={styles.fill} onPress={handleClose} />
      </Animated.View>

      <Animated.View
        style={[styles.sheetWrap, { transform: [{ translateY: slideY }] }]}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.iconCircle}>
            <Ionicons
              name="log-out-outline"
              size={26}
              color={colors.primary}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={handleClose}
            disabled={loading}
          >
            <Text style={styles.primaryLabel}>{cancelLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ghostBtn, loading && styles.ghostBtnDisabled]}
            activeOpacity={0.7}
            onPress={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.dangerStrong} />
            ) : (
              <Text style={styles.ghostLabel}>{confirmLabel}</Text>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
};

const getStyles = colors => StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject },
  webBackdrop: { backgroundColor: 'rgba(10,10,10,0.55)' },
  sheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 12,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    color: colors.textMuted,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.lg,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    marginBottom: spacing.sm,
  },
  primaryLabel: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  ghostBtn: {
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  ghostBtnDisabled: { opacity: 0.6 },
  ghostLabel: {
    color: colors.dangerStrong,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.2,
  },
});

export default LogoutSheet;
