import React, { useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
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

const NavItem = React.memo(({ name, focused, onTabPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const set = ICONS[name] || ICONS.Home;
  const activeColor = colors.primaryAccent || colors.primary;
  const handlePress = useCallback(() => onTabPress(name), [onTabPress, name]);

  return (
    <TouchableOpacity style={styles.item} onPress={handlePress} activeOpacity={0.7} delayPressIn={0}>
      <View style={styles.iconSlot}>
        {focused ? (
          <Svg
            width={36}
            height={36}
            viewBox="0 0 36 36"
            style={styles.iconCircleBg}
            pointerEvents="none"
          >
            <Circle cx={18} cy={18} r={18} fill={colors.primarySoft} />
          </Svg>
        ) : null}
        <Ionicons
          key={focused ? 'on' : 'off'}
          name={focused ? set.on : set.off}
          size={21}
          color={focused ? activeColor : colors.textMuted}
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
});

const BottomNav = ({ state, navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = useMemo(() => getStyles(colors), [colors]);

  const insets = useSafeAreaInsets();
  const cartCount = useStore((s) => s.cart.reduce((n, c) => n + c.quantity, 0));

  const bottomGap = Math.max(insets.bottom, 14) + 8;

  const navigateTo = useCallback(
    (name) => {
      navigation.navigate(name);
    },
    [navigation]
  );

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
                  delayPressIn={0}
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
              onTabPress={navigateTo} 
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
    backgroundColor: colors.surface,
    borderRadius: radius.glass,
    height: 76,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconSlot: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleBg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  label: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  labelActive: { color: colors.primaryAccent || colors.primary, fontWeight: '700' },
  labelInactive: { color: colors.textMuted },
  centerSlot: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    borderWidth: 4,
    borderColor: colors.background,
    shadowColor: colors.primary,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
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

export default React.memo(BottomNav);
