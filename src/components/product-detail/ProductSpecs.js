import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';

const formatDimVal = (val) => (Array.isArray(val) ? val.join(', ') : val ? String(val) : '');

const ProductSpecs = ({ product, showAllDetails, setShowAllDetails }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    setDescExpanded(false);
  }, [product?.id]);

  const d = product?.detalles || {};
  const dims = product?.dimensiones || {};
  const accentText = colors.primaryAccent || colors.primary;

  const baseRows = [];
  if (d.marca) baseRows.push({ label: 'Marca', value: d.marca });
  if (d.modelo) baseRows.push({ label: 'Modelo', value: d.modelo });
  if (product?.category) baseRows.push({ label: 'Categoría', value: product.category });
  const materialVal = d.composicion || formatDimVal(dims.material);
  if (materialVal) baseRows.push({ label: 'Material', value: materialVal });
  if (d.ajuste) baseRows.push({ label: 'Calce (Fit)', value: d.ajuste });
  if (d.condicion) baseRows.push({ label: 'Condición', value: d.condicion });
  if (d.temporada) baseRows.push({ label: 'Temporada', value: d.temporada });
  if (d.garantia) baseRows.push({ label: 'Garantía', value: d.garantia });
  if (d.paisOrigen) baseRows.push({ label: 'País de origen', value: d.paisOrigen });

  const extraRows = [];
  const roomVal = formatDimVal(dims.habitacion);
  if (roomVal) extraRows.push({ label: 'Habitación / Área', value: roomVal });
  const decoStyleVal = formatDimVal(dims.estilo_deco);
  if (decoStyleVal) extraRows.push({ label: 'Estilo', value: decoStyleVal });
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
  if (product?.sku) extraRows.push({ label: 'SKU', value: product.sku });

  const allRows = [...baseRows, ...extraRows];
  const descText = product?.description ? String(product.description).trim() : '';
  const hasDesc = Boolean(descText);
  const canToggleDesc = descText.length > 115 || descText.includes('\n');

  const keyTags = [
    product?.category,
    d.condicion || 'Verificado RD',
    d.marca,
    'ITBIS incl.',
  ]
    .filter(Boolean)
    .slice(0, 4);

  const summaryPreview =
    [product?.category, d.condicion, d.marca].filter(Boolean).slice(0, 2).join(' · ') ||
    (allRows.length > 0 ? `${allRows.length} datos` : '');

  if (!hasDesc && allRows.length === 0 && keyTags.length === 0) return null;

  return (
    <View style={styles.section}>
      {hasDesc || keyTags.length > 0 ? (
        <View style={styles.descBlock}>
          {hasDesc ? (
            <>
              <Text style={styles.title}>Detalles del producto</Text>
              <Text
                style={styles.description}
                numberOfLines={descExpanded ? undefined : 3}
              >
                {descText}
              </Text>
              {canToggleDesc ? (
                <TouchableOpacity
                  style={styles.readMoreBtn}
                  activeOpacity={0.75}
                  hitSlop={6}
                  onPress={() => setDescExpanded((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={descExpanded ? 'Ver menos descripción' : 'Leer más descripción'}
                >
                  <Text style={[styles.readMoreText, { color: accentText }]}>
                    {descExpanded ? 'Ver menos' : 'Leer más'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          ) : null}

          {keyTags.length > 0 ? (
            <View style={styles.tagsRow}>
              {keyTags.map((tag) => (
                <View key={tag} style={styles.flatTag}>
                  <Text style={styles.flatTagText} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {allRows.length > 0 ? (
        <View style={styles.accordionWrap}>
          <TouchableOpacity
            style={styles.accordionHeader}
            activeOpacity={0.75}
            onPress={() => setShowAllDetails(!showAllDetails)}
            accessibilityRole="button"
            accessibilityLabel="Ficha técnica"
            accessibilityState={{ expanded: !!showAllDetails }}
          >
            <Text style={styles.accordionTitle} numberOfLines={1}>
              Ficha técnica
              {!showAllDetails && summaryPreview ? (
                <Text style={styles.accordionSummary}>{` · ${summaryPreview}`}</Text>
              ) : null}
            </Text>
            <Ionicons
              name={showAllDetails ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          {showAllDetails ? (
            <View style={styles.specsTable}>
              {allRows.map((row, idx) => (
                <View
                  key={`${row.label}-${idx}`}
                  style={[
                    styles.specRow,
                    idx % 2 === 0 && { backgroundColor: colors.surfaceDim },
                  ]}
                >
                  <Text style={styles.specLabel}>{row.label}</Text>
                  <Text style={styles.specValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    section: {
      backgroundColor: colors.background,
    },
    descBlock: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      gap: 6,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    title: {
      fontSize: 14,
      lineHeight: 19,
      fontWeight: '700',
      color: colors.text,
    },
    description: {
      fontSize: 13.5,
      lineHeight: 19.5,
      color: colors.textSecondary,
    },
    readMoreBtn: {
      alignSelf: 'flex-start',
      minHeight: 36,
      justifyContent: 'center',
    },
    readMoreText: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600',
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      paddingTop: 2,
    },
    flatTag: {
      height: 22,
      paddingHorizontal: 8,
      borderRadius: 6,
      backgroundColor: colors.surfaceDim,
      justifyContent: 'center',
    },
    flatTagText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    accordionWrap: {
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    accordionHeader: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    accordionTitle: {
      flex: 1,
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
    },
    accordionSummary: {
      fontSize: 12.5,
      fontWeight: '500',
      color: colors.textMuted,
    },
    specsTable: {
      paddingBottom: 10,
      gap: 2,
    },
    specRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7.5,
    },
    specLabel: {
      fontSize: 12.5,
      lineHeight: 17,
      color: colors.textMuted,
    },
    specValue: {
      fontSize: 12.5,
      lineHeight: 17,
      color: colors.text,
      fontWeight: '600',
      maxWidth: '62%',
      textAlign: 'right',
    },
  });

export default ProductSpecs;
