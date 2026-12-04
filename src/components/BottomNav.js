import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from "../theme/ThemeProvider";
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';

const ICONS = {
  Home: { on: 'home', off: 'home-outline', label: 'Inicio' },
  Shopping: { on: 'compass', off: 'compass-outline', label: 'Explorar' },
  Cart: { on: 'bag-handle', off: 'bag-handle-outline', label: 'Carrito' },
  Orders: { on: 'cube', off: 'cube-outline', label: 'Pedidos' },
  Account: { on: 'person', off: 'person-outline', label: 'Perfil' },
};

const NavItem = ({ name, focused, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const set = ICONS[name] || ICONS.Home;

  return (
    <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconGlow, focused && styles.iconGlowActive]}>
        <Ionicons
          name={focused ? set.on : set.off}
          size={21}
          color={focused ? colors.primary : colors.textLight}
        />
      </View>
      <Text
        style={[styles.label, focused ? styles.labelActive : styles.labelInactive]}
        numberOfLines={1}
      >
        {set.label}
      </Text>
    </TouchableOpacity>
  );
};

const BottomNav = ({ state, navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const insets = useSafeAreaInsets();
  const cartCount = useStore((s) => s.getCartCount());

  const bottomGap = Math.max(insets.bottom, 14) + 8;

  const navigateTo = (name) => {
    navigation.navigate(name);
  };

  return (
    <View style={[styles.outer, { bottom: bottomGap }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const name = route.name;

          if (name === 'Cart') {
            return (
              <View key={route.key} style={styles.centerSlot}>
                <TouchableOpacity
                  style={[styles.center, isFocused && styles.centerActive]}
                  activeOpacity={0.85}
                  onPress={() => navigateTo(name)}
                >
                  <Ionicons 
                    name={isFocused ? "bag-handle" : "bag-handle-outline"} 
                    size={24} 
                    color="#fff" 
                  />
                  {cartCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{cartCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
                <Text style={[styles.label, isFocused ? styles.labelActive : styles.labelInactive]}>
                  Carrito
                </Text>
              </View>
            );
          }

          return (
            <NavItem 
              key={route.key}
              name={name} 
              focused={isFocused} 
              onPress={() => navigateTo(name)} 
            />
          );
        })}
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: 'transparent',
  },
  bar: {
    backgroundColor: colors.surfaceGlass,
    borderRadius: radius.glass,
    height: 76,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: colors.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 25,
    shadowOffset: { width: 0, height: 10 },
    elevation: 20,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconGlow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlowActive: {
    backgroundColor: colors.primarySoft,
  },
  label: { fontSize: 11, fontWeight: '600', marginTop: 1, letterSpacing: 0.1 },
  labelActive: { color: colors.primary, fontWeight: '700' },
  labelInactive: { color: colors.textLight },
  centerSlot: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -32,
    borderWidth: 4,
    borderColor: colors.background,
    shadowColor: colors.primary,
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  centerActive: {
    backgroundColor: colors.primaryDark,
    transform: [{ scale: 1.05 }],
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },
});

export default BottomNav;
