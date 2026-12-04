import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Circle, LinearGradient, Path } from 'react-native-svg';

const { width } = Dimensions.get('window');

export default function AuroraDeleteModal({ visible, onCancel, onConfirm, itemName }) {
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(animValue, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.bezier(0.25, 1, 0.5, 1)),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(animValue, {
        toValue: 0,
        duration: 250,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, {
          transform: [
            { scale: animValue.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
            { translateY: animValue.interpolate({ inputRange: [0, 1], outputRange: [15, 0] }) }
          ],
          opacity: animValue
        }]}>
          
          {/* Fondo estilo Aurora UI */}
          <View style={styles.auroraWrapper} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
              <Defs>
                <RadialGradient id="aurora1" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0" stopColor="#fca5a5" stopOpacity="0.55" />
                  <Stop offset="1" stopColor="#fca5a5" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="aurora2" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0" stopColor="#c084fc" stopOpacity="0.45" />
                  <Stop offset="1" stopColor="#c084fc" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="aurora3" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0" stopColor="#7dd3fc" stopOpacity="0.5" />
                  <Stop offset="1" stopColor="#7dd3fc" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="#ffffff" />
              <Circle cx="10" cy="10" r="75" fill="url(#aurora1)" />
              <Circle cx="90" cy="90" r="80" fill="url(#aurora2)" />
              <Circle cx="10" cy="90" r="65" fill="url(#aurora3)" />
            </Svg>
            {/* Capa de vidrio para suavizar */}
            <View style={styles.glassLayer} />
          </View>

          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <Svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <Path d="M3 6h18" />
                <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <Path d="M10 11v6" />
                <Path d="M14 11v6" />
              </Svg>
            </View>

            <Text style={styles.title}>¿Descartar Dirección?</Text>
            <Text style={styles.message}>
              La dirección <Text style={styles.highlight}>{itemName}</Text> será eliminada permanentemente.
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity style={styles.btnCancel} onPress={onCancel} activeOpacity={0.7}>
                <Text style={styles.btnCancelText}>Conservar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnConfirm} onPress={onConfirm} activeOpacity={0.7}>
                <Text style={styles.btnConfirmText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: width * 0.85,
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 10,
  },
  auroraWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  glassLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.65)', // Blanco semitransparente para simular frost glass
  },
  content: {
    padding: 24,
    alignItems: 'center',
    zIndex: 1,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(254, 226, 226, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.5)',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1f2937',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: '#4b5563',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  highlight: {
    fontWeight: '700',
    color: '#111827',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  btnCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4b5563',
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnConfirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});
