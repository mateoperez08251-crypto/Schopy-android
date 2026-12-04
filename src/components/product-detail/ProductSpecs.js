import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../theme/DetailTheme';

const Row = ({ label, value }) => {
  if (!value) return null;
  return (
    <View style={styles.specItem}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
};

const TagsRow = ({ label, values }) => {
  if (!values?.length) return null;
  return (
    <View style={styles.specItem}>
      <Text style={styles.specLabel}>{label}</Text>
      <View style={{ maxWidth: '65%', flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
        {values.map(v => (
          <View key={v} style={styles.tag}><Text style={styles.tagText}>{v}</Text></View>
        ))}
      </View>
    </View>
  );
};

const ProductSpecs = ({ product, showAllDetails, setShowAllDetails }) => {
  const d = product.detalles || {};

  const hasGeneral = !!(d.marca || d.modelo || d.condicion || d.genero || d.garantia || d.paisOrigen || d.piezasPorPaquete || product.category);
  const hasLogistica = !!(d.pesoProducto || d.pesoEmpaque || d.dimensionesEmpaque || product.sku);
  const hasTextil = !!(d.composicion || d.temporada || d.estilo || d.ajuste || d.manga || d.cuello || d.cierre || d.estampado || d.lavado?.length || d.secado?.length || d.sostenibilidad?.length);
  const hasElectronica = !!(d.sistemaOperativo || d.conectividad?.length || d.bateria || d.resolucion);
  const hasBici = !!(d.velocidades || d.frenos || d.suspension || d.usoBike);
  const hasEnvio = !!(d.envioEspecial?.length);

  return (
    <View style={styles.sectionPadded}>
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionHeaderTitle, { fontSize: 16 }]}>Detalles del producto</Text>
      </View>

      <View style={styles.specsContainer}>

        {/* ── Información General ── */}
        {hasGeneral && (
          <View style={styles.specCategory}>
            <View style={styles.specCategoryHeader}>
              <Ionicons name="information-circle-outline" size={16} color="#000" />
              <Text style={styles.specCategoryTitle}>Información General</Text>
            </View>
            <Row label="Marca" value={d.marca || 'Schopy Exclusive'} />
            <Row label="Modelo" value={d.modelo} />
            <Row label="Categoría" value={product.category} />
            <Row label="País de origen" value={d.paisOrigen} />
            <Row label="Condición" value={d.condicion} />
            <Row label="Género" value={d.genero} />
            <Row label="Garantía" value={d.garantia} />
            <Row label="Piezas por paquete" value={d.piezasPorPaquete} />
          </View>
        )}

        {/* ── Textil & Confección ── */}
        {hasTextil && (
          <View style={styles.specCategory}>
            <View style={styles.specCategoryHeader}>
              <Ionicons name="shirt-outline" size={16} color="#9D174D" />
              <Text style={styles.specCategoryTitle}>Textil & Confección</Text>
            </View>
            <Row label="Composición" value={d.composicion} />
            <Row label="Temporada" value={d.temporada} />
            <TagsRow label="Estilo" values={Array.isArray(d.estilo) ? d.estilo : (d.estilo ? [d.estilo] : [])} />
            <Row label="Ajuste / Corte" value={d.ajuste} />
            <Row label="Tipo de manga" value={d.manga} />
            <Row label="Tipo de cuello" value={d.cuello} />
            <Row label="Cierre" value={d.cierre} />
            <Row label="Estampado" value={d.estampado} />
            <TagsRow label="Lavado" values={d.lavado} />
            <TagsRow label="Secado" values={d.secado} />
            <TagsRow label="Sostenibilidad" values={d.sostenibilidad} />
          </View>
        )}

        {showAllDetails && (
          <>
            {/* ── Electrónica ── */}
            {hasElectronica && (
              <View style={styles.specCategory}>
                <View style={styles.specCategoryHeader}>
                  <Ionicons name="hardware-chip-outline" size={16} color="#1E40AF" />
                  <Text style={styles.specCategoryTitle}>Especificaciones Técnicas</Text>
                </View>
                <Row label="Sistema operativo" value={d.sistemaOperativo} />
                <TagsRow label="Conectividad" values={d.conectividad} />
                <Row label="Batería / Autonomía" value={d.bateria} />
                <Row label="Resolución" value={d.resolucion} />
              </View>
            )}

            {/* ── Bicicleta ── */}
            {hasBici && (
              <View style={styles.specCategory}>
                <View style={styles.specCategoryHeader}>
                  <Ionicons name="bicycle-outline" size={16} color="#065F46" />
                  <Text style={styles.specCategoryTitle}>Especificaciones de Bicicleta</Text>
                </View>
                <Row label="Velocidades" value={d.velocidades} />
                <Row label="Frenos" value={d.frenos} />
                <Row label="Suspensión" value={d.suspension} />
                <Row label="Uso / Disciplina" value={d.usoBike} />
              </View>
            )}

            {/* ── Logística ── */}
            {hasLogistica && (
              <View style={styles.specCategory}>
                <View style={styles.specCategoryHeader}>
                  <Ionicons name="cube-outline" size={16} color="#6C40B5" />
                  <Text style={styles.specCategoryTitle}>Dimensiones y Peso</Text>
                </View>
                {d.pesoProducto ? (
                  <Row label="Peso del producto" value={`${d.pesoProducto} ${d.pesoProductoUnidad || 'kg'}`} />
                ) : null}
                {d.pesoEmpaque ? (
                  <Row label="Peso del empaque" value={`${d.pesoEmpaque} ${d.pesoEmpaqueUnidad || 'kg'}`} />
                ) : null}
                <Row label="Dimensiones empaque" value={d.dimensionesEmpaque} />
                {product.sku ? <Row label="SKU" value={product.sku} /> : null}
              </View>
            )}

            {/* ── Envío especial ── */}
            {hasEnvio && (
              <View style={styles.specCategory}>
                <View style={styles.specCategoryHeader}>
                  <Ionicons name="bus-outline" size={16} color="#B45309" />
                  <Text style={styles.specCategoryTitle}>Manejo y Envío</Text>
                </View>
                <TagsRow label="Consideraciones" values={d.envioEspecial} />
              </View>
            )}
          </>
        )}
      </View>

      <TouchableOpacity
        style={styles.expandBtn}
        onPress={() => setShowAllDetails(!showAllDetails)}
      >
        <Text style={styles.expandBtnText}>
          {showAllDetails ? 'MOSTRAR MENOS' : 'VER TODAS LAS ESPECIFICACIONES'}
        </Text>
        <Ionicons
          name={showAllDetails ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={THEME.orange}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionPadded: { padding: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeaderTitle: { fontSize: 14, fontWeight: '800', color: THEME.textMain },
  specsContainer: { marginTop: 20 },
  specCategory: { marginBottom: 20 },
  specCategoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingBottom: 8 },
  specCategoryTitle: { fontSize: 13, fontWeight: '800', color: '#111', textTransform: 'uppercase', letterSpacing: 0.5 },
  specItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, paddingHorizontal: 4 },
  specLabel: { fontSize: 13, color: THEME.textMuted },
  specValue: { fontSize: 13, color: THEME.textMain, fontWeight: '600', maxWidth: '65%', textAlign: 'right' },
  tag: { backgroundColor: '#F3F4F6', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, color: '#374151', fontWeight: '600' },
  expandBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: THEME.lightOrange, paddingVertical: 12, borderRadius: 12, marginTop: 10 },
  expandBtnText: { color: THEME.orange, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
});

export default ProductSpecs;
