import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../../theme/ThemeProvider";
import { spacing, radius } from '../../theme/spacing';

const CheckoutItemCard = ({ item }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const colorObj =
    item.availableColors && item.availableColors.length > 0
      ? item.availableColors.find((c) => c.name === item.color) ||
        item.availableColors[0]
      : null;

  const lineTotal = (item.price * item.quantity).toFixed(2);

  return (
    <View style={styles.card}>
      {(item.imageUrl || item.image) ? (
        <Image
          source={{ uri: item.imageUrl || item.image }}
          style={styles.thumb}
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel={item.name || 'Artículo en checkout'}
          alt={item.name || 'Artículo en checkout'}
        />
      ) : (
        <View style={[styles.thumb, { backgroundColor: '#eee' }]} />
      )}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>

        {/* Variaciones: Marca, Color, Talla */}
        <View style={styles.variations}>
          {item.brand ? (
            <View style={styles.varRow}>
              <Ionicons
                name="pricetag-outline"
                size={12}
                color={colors.textMuted}
              />
              <Text style={styles.varLabel}>Marca:</Text>
              <Text style={styles.varValue}>{item.brand}</Text>
            </View>
          ) : null}

          {colorObj ? (
            <View style={styles.varRow}>
              <View
                style={[styles.colorDot, { backgroundColor: colorObj.hex }]}
              />
              <Text style={styles.varLabel}>Color:</Text>
              <Text style={styles.varValue}>{colorObj.name}</Text>
            </View>
          ) : null}

          {item.size ? (
            <View style={styles.varRow}>
              <Ionicons
                name="resize-outline"
                size={12}
                color={colors.textMuted}
              />
              <Text style={styles.varLabel}>Talla:</Text>
              <Text style={styles.varValue}>{item.size}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceCol}>
            <Text style={styles.price}>${item.price.toFixed(2)}</Text>
            {item.originalPrice ? (
              <Text style={styles.originalPrice}>
                ${item.originalPrice.toFixed(2)}
              </Text>
            ) : null}
          </View>
          <View style={styles.qtyBadge}>
            <Text style={styles.qtyText}>×{item.quantity}</Text>
          </View>
          <Text style={styles.lineTotal}>${lineTotal}</Text>
        </View>

        {/* Envío info */}
        <View style={styles.shipRow}>
          <Ionicons name="car-outline" size={13} color={colors.success} />
          <Text style={styles.shipText}>
            Entrega: 2-5 días hábiles
          </Text>
        </View>
      </View>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    backgroundColor: '#FAFAFA',
  },
  info: { flex: 1 },
  name: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 19,
  },
  variations: {
    marginTop: 6,
    gap: 3,
  },
  varRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  varLabel: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  varValue: {
    color: colors.text,
    fontSize: 11.5,
    fontWeight: '700',
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  priceCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  price: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 15,
  },
  originalPrice: {
    color: colors.textStrike,
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
  qtyBadge: {
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  qtyText: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 12,
  },
  lineTotal: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14,
    marginLeft: 'auto',
  },
  shipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  shipText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '600',
  },
});

export default React.memo(CheckoutItemCard);
