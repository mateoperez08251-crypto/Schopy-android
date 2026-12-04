import React, { useState } from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';

const NeoButton = ({ onPress, title = "Hover Me", style }) => {
  const [pressed, setPressed] = useState(false);

  return (
    <View style={[styles.container, style]}>
      {/* Sombra negra sólida (simula el box-shadow: 2px 5px 0 0 black) */}
      <View style={styles.shadow} />
      
      {/* Botón principal */}
      <Pressable
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={onPress}
        style={[
          styles.button,
          pressed ? styles.buttonActive : styles.buttonHover
        ]}
      >
        <Text style={styles.text}>{title}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    marginVertical: 8,
  },
  shadow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'black',
    borderRadius: 50,
    top: 5,
    left: 2,
  },
  button: {
    backgroundColor: 'white',
    borderRadius: 50,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderWidth: 1,
    borderColor: 'black',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonHover: {
    transform: [{ translateY: -4 }, { translateX: -2 }],
  },
  buttonActive: {
    transform: [{ translateY: 5 }, { translateX: 2 }],
  },
  text: {
    color: 'black',
    fontSize: 17,
    fontWeight: '600',
  }
});

export default NeoButton;
