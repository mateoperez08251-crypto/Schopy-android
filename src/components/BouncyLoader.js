import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Modal, Easing } from 'react-native';

const BouncyCircle = React.memo(({ delay, color, shadowColor }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Para evitar que la animación dependa del hilo de JS (que se congela al cambiar el tema),
    // creamos una animación lineal larguísima (10 segundos) y usamos "modulo" para repetir el ciclo.
    // Así evitamos los tirones de Animated.sequence o Animated.loop.
    const timeout = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 20, // 20 ciclos 
        duration: 20000, 
        easing: Easing.linear, // ESTO EVITA LA CÁMARA LENTA (por defecto tiene ease-in-out)
        useNativeDriver: true,
      }).start();
    }, delay);

    return () => {
      clearTimeout(timeout);
      anim.stopAnimation();
    };
  }, [anim, delay]);

  // Animated.modulo crea un valor que va de 0 a 1 repetidamente (como un bucle infinito pero nativo)
  const cycle = Animated.modulo(anim, 1);

  const translateY = cycle.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [60, 15, 0, 15, 60] // Curva parabólica (gravedad realista)
  });

  const scaleY = cycle.interpolate({
    inputRange: [0, 0.1, 0.5, 0.9, 1],
    outputRange: [0.25, 1, 1, 1, 0.25] 
  });

  const scaleX = cycle.interpolate({
    inputRange: [0, 0.1, 0.5, 0.9, 1],
    outputRange: [1.7, 1, 1, 1, 1.7] 
  });

  const shadowScaleX = cycle.interpolate({
    inputRange: [0, 0.1, 0.5, 0.9, 1],
    outputRange: [1.5, 1, 0.2, 1, 1.5]
  });

  const shadowOpacity = cycle.interpolate({
    inputRange: [0, 0.1, 0.5, 0.9, 1],
    outputRange: [1, 0.7, 0.4, 0.7, 1]
  });
  return (
    <View style={styles.column}>
      <Animated.View style={[
        styles.circle,
        { backgroundColor: color },
        {
          transform: [
            { translateY: translateY },
            { scaleX: scaleX },
            { scaleY: scaleY }
          ]
        }
      ]} />
      <Animated.View style={[
        styles.shadow,
        { backgroundColor: shadowColor },
        {
          transform: [{ scaleX: shadowScaleX }],
          opacity: shadowOpacity
        }
      ]} />
    </View>
  );
});

const BouncyLoaderInner = React.memo(({ visible, isDarkMode }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (visible) {
      setShowModal(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start(() => {
        setShowModal(false);
      });
    }
  }, [visible, fadeAnim]);
  
  const circleColor = isDarkMode ? '#fff' : '#1e1e1e';
  const overlayBg = isDarkMode ? '#1e1e1e' : '#f5f5f5';
  const shadowColor = isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)';

  return (
    <Modal transparent={true} visible={showModal} animationType="none" statusBarTranslucent>
      <Animated.View 
        style={[
          styles.overlay, 
          { backgroundColor: overlayBg, opacity: fadeAnim }
        ]}
      >
        <View style={styles.wrapper}>
          <BouncyCircle delay={0} color={circleColor} shadowColor={shadowColor} />
          <BouncyCircle delay={200} color={circleColor} shadowColor={shadowColor} />
          <BouncyCircle delay={300} color={circleColor} shadowColor={shadowColor} />
        </View>
      </Animated.View>
    </Modal>
  );
});

const BouncyLoader = (props) => <BouncyLoaderInner {...props} />;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wrapper: {
    width: 200,
    height: 80,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  column: {
    width: 40,
    height: 80,
    alignItems: 'center',
    position: 'relative',
  },
  circle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    position: 'absolute',
    top: 0,
  },
  shadow: {
    width: 20,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    top: 66,
  }
});

export default BouncyLoader;
