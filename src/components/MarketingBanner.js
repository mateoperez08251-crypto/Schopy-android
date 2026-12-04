import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";

const MarketingBanner = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.text} />
      </View>
      <Text style={styles.text}>
        Suscríbete a los mensajes de marketing para ser el primero en recibir las ofertas limitadas.
      </Text>
      <TouchableOpacity style={styles.okBtn} activeOpacity={0.8}>
        <Text style={styles.okText}>OK</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
        <Ionicons name="close" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  iconContainer: {
    marginRight: 12,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
    fontWeight: '500',
  },
  okBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 10,
  },
  okText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  closeBtn: {
    marginLeft: 8,
    padding: 4,
  },
});

export default MarketingBanner;
