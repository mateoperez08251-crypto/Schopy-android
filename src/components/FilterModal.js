import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Pressable,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, radius } from '../theme/spacing';
const Haptics = { impactAsync: () => {}, selectionAsync: () => {}, notificationAsync: () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} };

// ── SORT OPTIONS ──────────────────────────────────────────────
const SORT_OPTIONS = [
  { id: 'relevance',   label: 'Más relevantes',    icon: 'star-outline' },
  { id: 'price_asc',  label: 'Menor precio',       icon: 'arrow-up-outline' },
  { id: 'price_desc', label: 'Mayor precio',        icon: 'arrow-down-outline' },
  { id: 'newest',     label: 'Más nuevos',          icon: 'time-outline' },
  { id: 'discount',   label: 'Mayor descuento',     icon: 'pricetag-outline' },
];

// ── PRICE RANGES ──────────────────────────────────────────────
const PRICE_RANGES = [
  { id: 'any',       label: 'Cualquier precio',   min: 0,    max: Infinity },
  { id: 'under500',  label: 'Hasta RD$ 500',      min: 0,    max: 500 },
  { id: '500_1500',  label: 'RD$ 500 – 1,500',    min: 500,  max: 1500 },
  { id: '1500_5000', label: 'RD$ 1,500 – 5,000',  min: 1500, max: 5000 },
  { id: 'over5000',  label: 'Más de RD$ 5,000',   min: 5000, max: Infinity },
];

// ── DEFAULT STATE ─────────────────────────────────────────────
export const DEFAULT_FILTERS = {
  sort: 'relevance',
  priceRange: 'any',
  onlyDeals:  false,
  freeShipping: false,
};

/**
 * Apply filters to a product array.
 * @param {object[]} products
 * @param {object}   filters
 */
export function applyFilters(products, filters) {
  let list = [...products];

  // Price range
  const range = PRICE_RANGES.find((r) => r.id === filters.priceRange);
  if (range && range.id !== 'any') {
    list = list.filter((p) => p.price >= range.min && p.price <= range.max);
  }

  // Only deals
  if (filters.onlyDeals) {
    list = list.filter((p) => p.discount > 0);
  }

  // Free shipping (flag on product, or price threshold RD$1500+)
  if (filters.freeShipping) {
    list = list.filter((p) => p.freeShipping || p.price >= 1500);
  }

  // Sort
  switch (filters.sort) {
    case 'price_asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      break;
    case 'discount':
      list.sort((a, b) => (b.discount || 0) - (a.discount || 0));
      break;
    default:
      break;
  }

  return list;
}

/**
 * Count active (non-default) filters for badge display.
 */
export function countActiveFilters(filters) {
  let n = 0;
  if (filters.sort !== DEFAULT_FILTERS.sort) n++;
  if (filters.priceRange !== DEFAULT_FILTERS.priceRange) n++;
  if (filters.onlyDeals) n++;
  if (filters.freeShipping) n++;
  return n;
}

// ─────────────────────────────────────────────────────────────────
// FILTER MODAL COMPONENT
// ─────────────────────────────────────────────────────────────────
const FilterModal = ({ visible, onClose, filters, onApply }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = getStyles(colors);

  // Local state — only commit on "Aplicar"
  const [localFilters, setLocalFilters] = useState({ ...DEFAULT_FILTERS, ...filters });

  // Sync when modal opens
  useEffect(() => {
    if (visible) setLocalFilters({ ...DEFAULT_FILTERS, ...filters });
  }, [visible, filters]);

  // Slide-up animation
  const slideY = useRef(new Animated.Value(600)).current;
  const bgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          friction: 22,
          tension: 200,
          useNativeDriver: true,
        }),
        Animated.timing(bgOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, {
          toValue: 600,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(bgOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideY, bgOpacity]);

  const set = useCallback((key, val) => {
    Haptics.selectionAsync();
    setLocalFilters((prev) => ({ ...prev, [key]: val }));
  }, []);

  const reset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocalFilters({ ...DEFAULT_FILTERS });
  }, []);

  const apply = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onApply(localFilters);
    onClose();
  }, [localFilters, onApply, onClose]);

  const activeCount = countActiveFilters(localFilters);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: bgOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + spacing.md },
          { transform: [{ translateY: slideY }] },
        ]}
      >
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Filtros</Text>
          <TouchableOpacity onPress={reset} activeOpacity={0.7} style={styles.resetBtn}>
            <Text style={styles.resetText}>Limpiar</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.body}
          bounces={false}
        >
          {/* ── SORT ── */}
          <Text style={styles.sectionTitle}>Ordenar por</Text>
          <View style={styles.optionGroup}>
            {SORT_OPTIONS.map((opt) => {
              const isActive = localFilters.sort === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[styles.optionRow, isActive && styles.optionRowActive]}
                  onPress={() => set('sort', opt.id)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.optionIcon, isActive && styles.optionIconActive]}>
                    <Ionicons
                      name={opt.icon}
                      size={16}
                      color={isActive ? '#fff' : colors.textMuted}
                    />
                  </View>
                  <Text style={[styles.optionLabel, isActive && styles.optionLabelActive]}>
                    {opt.label}
                  </Text>
                  {isActive && (
                    <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── PRICE RANGE ── */}
          <Text style={styles.sectionTitle}>Rango de precio</Text>
          <View style={styles.pillRow}>
            {PRICE_RANGES.map((range) => {
              const isActive = localFilters.priceRange === range.id;
              return (
                <TouchableOpacity
                  key={range.id}
                  style={[styles.pill, isActive && styles.pillActive]}
                  onPress={() => set('priceRange', range.id)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
                    {range.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── TOGGLES ── */}
          <Text style={styles.sectionTitle}>Opciones</Text>
          <View style={styles.optionGroup}>
            <ToggleRow
              icon="pricetag-outline"
              label="Solo con descuento"
              value={localFilters.onlyDeals}
              onToggle={() => set('onlyDeals', !localFilters.onlyDeals)}
              colors={colors}
              styles={styles}
            />
            <ToggleRow
              icon="bicycle-outline"
              label="Envío gratis"
              value={localFilters.freeShipping}
              onToggle={() => set('freeShipping', !localFilters.freeShipping)}
              colors={colors}
              styles={styles}
              noBorder
            />
          </View>
        </ScrollView>

        {/* Apply Button */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.applyBtn} onPress={apply} activeOpacity={0.85}>
            <Text style={styles.applyText}>
              {activeCount > 0
                ? `Aplicar filtros (${activeCount})`
                : 'Aplicar'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
};

// ── Toggle row helper ──────────────────────────────────────────
const ToggleRow = ({ icon, label, value, onToggle, colors, styles, noBorder }) => (
  <TouchableOpacity
    style={[styles.optionRow, noBorder && { borderBottomWidth: 0 }]}
    onPress={onToggle}
    activeOpacity={0.75}
  >
    <View style={[styles.optionIcon, value && styles.optionIconActive]}>
      <Ionicons name={icon} size={16} color={value ? '#fff' : colors.textMuted} />
    </View>
    <Text style={[styles.optionLabel, value && styles.optionLabelActive]}>{label}</Text>
    {/* Toggle pill */}
    <View style={[styles.toggle, value && styles.toggleOn]}>
      <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
    </View>
  </TouchableOpacity>
);

// ─────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────
const getStyles = (colors) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
    sheet: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      maxHeight: '90%',
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: -8 },
      elevation: 30,
    },
    handle: {
      width: 38,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: 'center',
      marginTop: 12,
      marginBottom: 4,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },
    resetBtn: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
    },
    resetText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.primary,
    },
    body: {
      padding: spacing.md,
      gap: spacing.sm,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginTop: spacing.md,
      marginBottom: spacing.xs,
    },
    optionGroup: {
      backgroundColor: colors.surfaceElevated,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: 14,
      gap: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    optionRowActive: {
      backgroundColor: colors.primaryTint,
    },
    optionIcon: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    optionIconActive: {
      backgroundColor: colors.primary,
    },
    optionLabel: {
      flex: 1,
      fontSize: 15,
      fontWeight: '500',
      color: colors.text,
    },
    optionLabelActive: {
      fontWeight: '600',
      color: colors.primary,
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    pill: {
      paddingHorizontal: spacing.md,
      paddingVertical: 9,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
    },
    pillActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    pillText: {
      fontSize: 13,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    pillTextActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    // Toggle switch
    toggle: {
      width: 44,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.border,
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    toggleOn: {
      backgroundColor: colors.primary,
    },
    toggleThumb: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: '#fff',
      shadowColor: '#000',
      shadowOpacity: 0.15,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
      alignSelf: 'flex-start',
    },
    toggleThumbOn: {
      alignSelf: 'flex-end',
    },
    footer: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.md,
    },
    applyBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.md,
      paddingVertical: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      shadowColor: colors.primary,
      shadowOpacity: 0.35,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    applyText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
  });

export default FilterModal;
