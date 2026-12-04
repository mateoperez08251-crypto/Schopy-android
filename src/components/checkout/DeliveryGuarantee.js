import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../../theme/ThemeProvider";
import { spacing, radius } from '../../theme/spacing';

const GUARANTEES = [
  {
    id: 'g1',
    icon: 'shield-checkmark',
    iconColor: '#FF6600',
    title: 'Entrega garantizada',
    bullets: [
      { icon: 'checkmark-circle', color: '#22C55E', text: '$5.00 de crédito por retraso' },
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Devolución si el artículo está dañado' },
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Reembolso por 15 días sin actualizaciones' },
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Reembolso por 20 días sin entrega' },
    ],
  },
  {
    id: 'g2',
    icon: 'lock-closed',
    iconColor: '#22C55E',
    title: 'Schopy protege tu información',
    bullets: [
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Cumplimiento PCI DSS para tarjetas' },
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Información segura y sin riesgos' },
      { icon: 'checkmark-circle', color: '#22C55E', text: 'Todos los datos están protegidos' },
    ],
  },
  {
    id: 'g3',
    icon: 'bag-check',
    iconColor: '#7C4DFF',
    title: 'Protección de compras de Schopy',
    desc: 'Compra con confianza sabiendo que, si algo va mal con un pedido, estamos para ayudarte.',
  },
];

const DeliveryGuarantee = () => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      {GUARANTEES.map(g => {
        return (
          <View key={g.id} style={styles.card}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.titleIcon,
                  { backgroundColor: `${g.iconColor}18` },
                ]}
              >
                <Ionicons name={g.icon} size={16} color={g.iconColor} />
              </View>
              <Text style={styles.title}>{g.title}</Text>
            </View>
            {g.bullets
              ? g.bullets.map((b, i) => {
              return (
                <View key={i} style={styles.bulletRow}>
                  <Ionicons name={b.icon} size={14} color={b.color} />
                  <Text style={styles.bulletText}>{b.text}</Text>
                </View>
              );
            })
              : null}
            {g.desc ? (
              <Text style={styles.desc}>{g.desc}</Text>
            ) : null}
            <TouchableOpacity style={styles.moreBtn} activeOpacity={0.7}>
              <Text style={styles.moreText}>Obtén más información</Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  container: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    shadowColor: colors.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  titleIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14,
    flex: 1,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
    paddingLeft: 4,
  },
  bulletText: {
    color: colors.text,
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
  },
  desc: {
    color: colors.text,
    fontSize: 12.5,
    lineHeight: 18,
    paddingLeft: 4,
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: spacing.sm,
    paddingLeft: 4,
  },
  moreText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default React.memo(DeliveryGuarantee);
