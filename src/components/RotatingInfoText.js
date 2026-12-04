import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

const INTERVAL = 3000;
const FADE = 240;

const RotatingInfoText = ({ sold = 0, stock = null, width = 130 }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);

  const stockCritical = stock != null && stock > 0 && stock < 3;

  const texts = [
    { id: 'sold', label: `${sold.toLocaleString()} vendidos`, color: '#595959' },
    ...(stock != null
      ? [
          {
            id: 'stock',
            label: stock > 0 ? `${stock} disponibles` : 'Agotado',
            color: stockCritical ? '#B91C1C' : '#595959',
          },
        ]
      : []),
  ];

  useEffect(() => {
    const id = setInterval(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -8,
          duration: FADE,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIdx((i) => (i + 1) % texts.length);
        translateY.setValue(8);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: FADE,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: FADE,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, INTERVAL);
    return () => clearInterval(id);
  }, [opacity, translateY]);

  const current = texts[idx];

  return (
    <View style={[styles.wrap, { width }]}>
      <Animated.Text
        numberOfLines={1}
        style={[
          styles.text,
          {
            color: current.color,
            opacity,
            transform: [{ translateY }],
            fontWeight: current.id === 'stock' && stockCritical ? '700' : '500',
          },
        ]}
      >
        {current.label}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { height: 14, overflow: 'hidden', marginTop: 3 },
  text: { fontSize: 10.5, lineHeight: 14 },
});

export default RotatingInfoText;
