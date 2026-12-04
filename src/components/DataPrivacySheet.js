import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';

const DataPrivacySheet = ({ visible, onClose, onOpenPolicy }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  if (!visible) return null;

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
          
          <View style={styles.mascotContainer}>
            <View style={styles.mascotCircle}>
              <Ionicons name="shield-checkmark" size={54} color={colors.primary} />
            </View>
          </View>
          
          <Text style={styles.title}>Control total de tus datos</Text>
          
          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.text} />
              <Text style={styles.infoText}>
                No vendemos tu información personal y solo pedimos los datos estrictamente necesarios para tus entregas.
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={20} color={colors.text} />
              <Text style={styles.infoText}>
                Retención definida: 15 min (recuperación), 90 días máx. (personalización) y 10 años en facturas fiscales (anonimizables).
              </Text>
            </View>
            <View style={[styles.infoRow, { marginBottom: 0 }]}>
              <Ionicons name="trash-outline" size={20} color={colors.text} />
              <Text style={styles.infoText}>
                Puedes descargar una copia en JSON o eliminar permanentemente tu cuenta y tus datos desde Configuración.
              </Text>
            </View>
          </View>

          {typeof onOpenPolicy === 'function' && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                onClose();
                onOpenPolicy();
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryText}>Ver Política de Privacidad completa</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Entendido</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = colors => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingTop: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 24,
  },
  mascotContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  mascotCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mascotIcon: {
    marginTop: -5,
  },
  eye: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  mouth: {
    position: 'absolute',
    top: 55,
    width: 12,
    height: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  infoBox: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
  button: {
    backgroundColor: colors.primary,
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    marginBottom: 10,
  },
  secondaryText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default DataPrivacySheet;
