import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';

const ProductSpecs = ({ product, showAllDetails, setShowAllDetails }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const d = product.detalles || {};

  const baseRows = [];
  if (d.marca) baseRows.push({ label: 'Marca', value: d.marca });
  if (d.modelo) baseRows.push({ label: 'Modelo', value: d.modelo });
  if (product.category) baseRows.push({ label: 'Categoría', value: product.category });
  if (d.composicion) baseRows.push({ label: 'Material', value: d.composicion });
  if (d.ajuste) baseRows.push({ label: 'Calce (Fit)', value: d.ajuste });
  if (d.condicion) baseRows.push({ label: 'Condición', value: d.condicion });
  if (d.temporada) baseRows.push({ label: 'Temporada', value: d.temporada });
  if (d.garantia) baseRows.push({ label: 'Garantía', value: d.garantia });
  if (d.paisOrigen) baseRows.push({ label: 'País de origen', value: d.paisOrigen });

  const extraRows = [];
  if (d.genero) extraRows.push({ label: 'Género', value: d.genero });
  if (d.piezasPorPaquete) extraRows.push({ label: 'Piezas por paquete', value: String(d.piezasPorPaquete) });
  if (d.manga) extraRows.push({ label: 'Tipo de manga', value: d.manga });
  if (d.cuello) extraRows.push({ label: 'Tipo de cuello', value: d.cuello });
  if (d.cierre) extraRows.push({ label: 'Cierre', value: d.cierre });
  if (d.estampado) extraRows.push({ label: 'Estampado', value: d.estampado });
  if (d.lavado?.length) extraRows.push({ label: 'Cuidados', value: d.lavado.join(' · ') });
  if (d.sistemaOperativo) extraRows.push({ label: 'Sistema operativo', value: d.sistemaOperativo });
  if (d.conectividad?.length) extraRows.push({ label: 'Conectividad', value: d.conectividad.join(', ') });
  if (d.bateria) extraRows.push({ label: 'Batería', value: d.bateria });
  if (d.resolucion) extraRows.push({ label: 'Resolución', value: d.resolucion });
  if (d.velocidades) extraRows.push({ label: 'Velocidades', value: String(d.velocidades) });
  if (d.frenos) extraRows.push({ label: 'Frenos', value: d.frenos });
  if (d.suspension) extraRows.push({ label: 'Suspensión', value: d.suspension });
  if (d.pesoProducto) extraRows.push({ label: 'Peso del producto', value: `${d.pesoProducto} ${d.pesoProductoUnidad || 'kg'}` });
  if (d.dimensionesEmpaque) extraRows.push({ label: 'Dimensiones', value: d.dimensionesEmpaque });
  if (product.sku) extraRows.push({ label: 'SKU', value: product.sku });

  const visibleRows = showAllDetails ? [...baseRows, ...extraRows] : baseRows;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Detalles del producto</Text>

      {product.description ? (
        <Text style={styles.description}>{product.description}</Text>
      ) : null}

      {visibleRows.length > 0 ? (
        <View style={styles.list}>
          {visibleRows.map((row, idx) => (
            <View
              key={`${row.label}-${idx}`}
              style={[
                styles.row,
                idx === visibleRows.length - 1 && styles.rowLast,
              ]}
            >
              <Text style={styles.label}>{row.label}</Text>
              <Text style={styles.value}>{row.value}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {extraRows.length > 0 ? (
        <TouchableOpacity
          style={styles.expandBtn}
          onPress={() => setShowAllDetails(!showAllDetails)}
          activeOpacity={0.8}
        >
          <Text style={styles.expandBtnText}>
            {showAllDetails ? 'Mostrar menos' : 'Ver todas las especificaciones'}
          </Text>
          <Ionicons
            name={showAllDetails ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={colors.primary}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    card: {
      marginHorizontal: 20,
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 10,
    },
    title: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
      color: colors.text,
    },
    description: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textSecondary,
    },
    list: {
      gap: 8,
      paddingTop: 4,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    rowLast: {
      paddingBottom: 0,
      borderBottomWidth: 0,
    },
    label: {
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    value: {
      fontSize: 12,
      lineHeight: 16,
      color: colors.text,
      fontWeight: '600',
      maxWidth: '62%',
      textAlign: 'right',
    },
    expandBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.primarySoft,
      paddingVertical: 10,
      borderRadius: 50,
      marginTop: 4,
    },
    expandBtnText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '600',
    },
  });

export default ProductSpecs;
