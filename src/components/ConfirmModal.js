import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useTheme } from "../theme/ThemeProvider";

const ConfirmModal = ({ visible, title, message, options, onClose }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.buttonContainer}>
            {options.map((opt, i) => {
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.button,
                    opt.style === 'cancel' && styles.buttonCancel,
                    opt.style === 'primary' && styles.buttonPrimary,
                    opt.style === 'destructive' && styles.buttonDestructive,
                  ]}
                  onPress={opt.onPress}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      opt.style === 'cancel' && styles.buttonTextCancel,
                      opt.style === 'primary' && styles.buttonTextPrimary,
                      opt.style === 'destructive' && styles.buttonTextDestructive,
                    ]}
                  >
                    {opt.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = colors => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  buttonContainer: {
    gap: 10,
  },
  button: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonTextPrimary: {
    color: '#fff',
  },
  buttonCancel: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  buttonTextCancel: {
    color: colors.textMuted,
  },
  buttonDestructive: {
    borderColor: '#ff4d4f',
  },
  buttonTextDestructive: {
    color: '#ff4d4f',
  },
});

export default ConfirmModal;
