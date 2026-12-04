import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, Animated, StyleSheet, Easing } from 'react-native';

const NeumorphicToggle = ({ value, onValueChange }) => {
  const [active, setActive] = useState(false);
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  const pressAnim = useRef(new Animated.Value(0)).current; // 0 = suelto, 1 = presionado

  const handlePress = () => {
    const newValue = !value;
    if (onValueChange) onValueChange(newValue);
    
    // Transición suave al cambiar de estado simulando cubic-bezier(0.23, 1, 0.32, 1)
    Animated.timing(anim, {
      toValue: newValue ? 1 : 0,
      duration: 350,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
      useNativeDriver: false,
    }).start();
  };

  const onPressIn = () => {
    setActive(true);
    Animated.spring(pressAnim, {
      toValue: 1,
      bounciness: 0,
      speed: 20,
      useNativeDriver: false,
    }).start();
  };

  const onPressOut = () => {
    setActive(false);
    Animated.spring(pressAnim, {
      toValue: 0,
      bounciness: 12,
      speed: 20,
      useNativeDriver: false,
    }).start();
  };

  // Interpolations to simulate the shadow/blur/color effects
  const labelColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,0,0,0.9)', 'rgba(255,200,0,0.9)'] // Gold en modo oscuro
  });
  
  const bgColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#eaeaea', '#1e1e1e'] // Gris claro a oscuro
  });
  
  const borderColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#f0f0f0', '#333333']
  });
  
  const labelScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.95]
  });

  // El tamaño del botón disminuye cuando lo presionas (simulando que se hunde)
  const buttonScale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.94]
  });

  // La elevación (sombra) se reduce al presionar
  const buttonElevation = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [value ? 6 : 8, 2] // En Android
  });

  return (
    <TouchableOpacity 
      activeOpacity={1}
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.container}
    >
      <View style={styles.glow} />
      <Animated.View style={[
        styles.button,
        { 
          backgroundColor: bgColor, 
          borderColor: borderColor,
          transform: [{ scale: buttonScale }],
          elevation: buttonElevation,
          shadowOffset: { width: 0, height: active ? 2 : (value ? 4 : 6) },
          shadowOpacity: active ? 0.2 : (value ? 0.25 : 0.35),
          shadowRadius: active ? 3 : (value ? 6 : 8),
        }
      ]}>
        {/* We use Animated.Text for the label */}
        <Animated.Text style={[styles.label, { color: labelColor, transform: [{ scale: labelScale }] }]}>
          {value ? '☾' : '☼'}
        </Animated.Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const SIZE = 56;
const INNER_SIZE = SIZE * 0.688; // from CSS ratio

const styles = StyleSheet.create({
  container: {
    width: SIZE,
    height: SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginRight: 8,
  },
  glow: {
    position: 'absolute',
    width: SIZE * 0.72,
    height: SIZE * 0.72,
    borderRadius: (SIZE * 0.72) / 2,
    backgroundColor: '#fff',
    opacity: 0.2,
  },
  button: {
    width: INNER_SIZE,
    height: INNER_SIZE,
    borderRadius: INNER_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    // Approximation of complex shadows in RN:
    // Las sombras base se manejarán desde los estilos inline dinámicos
    borderWidth: 1,
  },
  label: {
    fontWeight: '700',
    fontSize: SIZE * 0.28,
  }
});

export default NeumorphicToggle;
