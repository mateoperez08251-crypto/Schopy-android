import React, { useRef, useCallback, useState, useEffect, useMemo } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Text, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { radius, spacing } from '../theme/spacing';
import { useStore } from '../store/useStore';

const DEBOUNCE_MS = 300;
const EMPTY_ARR = [];
const EMPTY_OBJ = {};

const SearchBar = React.memo(({
  value,
  onChangeText,
  placeholder = 'Buscar tenis, perfumes, hogar...',
  onFilterPress,
  activeFilterCount = 0,
  showFilterButton = true,
  maxLength = 80,
  onFocus,
  onBlur,
  dynamicPlaceholder = true,
  onPress,
  onCameraPress,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const timerRef = useRef(null);
  const [internalValue, setInternalValue] = useState(value || '');

  useEffect(() => {
    setInternalValue(value || '');
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // ── SMART PLACEHOLDER LOGIC ──
  const [currentPlaceholder, setCurrentPlaceholder] = useState(placeholder);
  const slideAnim = useRef(new Animated.Value(dynamicPlaceholder ? 150 : 0)).current; // Start from right when animated
  const products = useStore((s) => (dynamicPlaceholder ? s.products || EMPTY_ARR : EMPTY_ARR));
  const searchHistory = useStore((s) => (dynamicPlaceholder ? s.searchHistory || EMPTY_ARR : EMPTY_ARR));
  const userInterests = useStore((s) => (dynamicPlaceholder ? s.userInterests || EMPTY_OBJ : EMPTY_OBJ));

  useEffect(() => {
    if (!dynamicPlaceholder || products.length === 0) {
      setCurrentPlaceholder(placeholder);
      slideAnim.setValue(0);
      return;
    }

    let suggestions = [];

    // 1. Prioridad: Última búsqueda del usuario
    if (searchHistory.length > 0) {
      suggestions.push(`Buscar "${searchHistory[0]}"`);
    }

    // 2. Extraer categorías/marcas favoritas
    const topCategories = Object.entries(userInterests)
      .sort((a, b) => b[1] - a[1])
      .map((e) => e[0]);

    const interestProducts = products.filter(
      (p) => topCategories.includes(p.category) || topCategories.includes(p.brand)
    );

    // 3. Tomar productos relevantes (o aleatorios si no hay intereses fuertes)
    const pool = interestProducts.length > 0 ? interestProducts : products;
    const shuffled = [...pool].sort(() => 0.5 - Math.random()).slice(0, 3);

    shuffled.forEach((p) => {
      // 50% de probabilidad de sugerir la marca si existe
      if (p.brand && Math.random() > 0.5) {
        suggestions.push(`Descubre marcas como "${p.brand}"`);
      } else {
        // Mostrar solo las primeras 2-3 palabras del producto para que encaje bien
        const shortName = p.name.split(' ').slice(0, 3).join(' ');
        suggestions.push(`Buscar "${shortName}..."`);
      }
    });

    if (suggestions.length === 0) {
      suggestions = [placeholder, 'Encuentra las mejores ofertas...'];
    }

    // Cambiar placeholder cada 3.5 segundos
    let idx = 0;
    setCurrentPlaceholder(suggestions[0]);

    // Animar el primero
    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 6, // Fricción moderada para rebote suave
      tension: 25, // Tensión muy baja para que sea lento y fluido
      useNativeDriver: true,
    }).start();

    const interval = setInterval(() => {
      idx = (idx + 1) % suggestions.length;

      // Reiniciar posición a la derecha
      slideAnim.setValue(150);

      // Cambiar texto
      setCurrentPlaceholder(suggestions[idx]);

      // Lanzar animación de "choque" fluido y lento
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 6,
        tension: 25,
        useNativeDriver: true,
      }).start();
    }, 5000);

    return () => clearInterval(interval);
  }, [dynamicPlaceholder, products, searchHistory, userInterests, placeholder]);

  const handleChange = useCallback((text) => {
    setInternalValue(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChangeText(text);
    }, DEBOUNCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onChangeText]);

  const hasFilters = activeFilterCount > 0;

  return (
    <View style={styles.row}>
      {onCameraPress && (
        <TouchableOpacity
          style={styles.cameraBtn}
          onPress={onCameraPress}
          activeOpacity={0.75}
          delayPressIn={0}
          accessibilityRole="button"
          accessibilityLabel="Buscar por cámara"
        >
          <Ionicons name="camera-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={styles.input}
        activeOpacity={onPress ? 0.7 : 1}
        delayPressIn={0}
        onPress={onPress}
      >
        {/* Animated Custom Placeholder */}
        {!internalValue && (
          <View style={styles.placeholderContainer} pointerEvents="none">
            <Animated.Text
              style={[
                styles.placeholderText,
                { transform: [{ translateX: slideAnim }] }
              ]}
              numberOfLines={1}
            >
              {currentPlaceholder}
            </Animated.Text>
          </View>
        )}

        <View pointerEvents={onPress ? "none" : "auto"} style={{ flex: 1 }}>
          <TextInput
            defaultValue={value}
            onChangeText={handleChange}
            placeholder=""
            style={styles.text}
            autoCorrect={false}
            autoCapitalize="none"
            maxLength={maxLength}
            onFocus={onFocus}
            onBlur={onBlur}
            editable={!onPress}
          />
        </View>

        <Ionicons name="search" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
      {showFilterButton && (
        <TouchableOpacity
          style={[styles.filterBtn, hasFilters && styles.filterBtnActive]}
          onPress={onFilterPress}
          activeOpacity={0.7}
          delayPressIn={0}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={hasFilters ? '#fff' : colors.text}
          />
          {hasFilters && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
});

const getStyles = (colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    input: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.md,
      minHeight: 44,
      paddingVertical: 10,
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: colors.border,
      position: 'relative',
      overflow: 'hidden',
    },
    cameraBtn: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    text: { flex: 1, color: colors.text, fontSize: 14, padding: 0, zIndex: 2 },
    placeholderContainer: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md + 20 + spacing.sm,
      top: 0,
      bottom: 0,
      justifyContent: 'center',
      zIndex: 1,
    },
    placeholderText: {
      color: colors.textMuted,
      fontSize: 14,
    },
    filterBtn: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    badge: {
      position: 'absolute',
      top: -5,
      right: -5,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.dangerStrong,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
      borderWidth: 2,
      borderColor: colors.surface,
    },
    badgeText: {
      color: '#fff',
      fontSize: 10,
      fontWeight: '800',
    },
  });

export default SearchBar;
