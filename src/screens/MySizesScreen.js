import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useStore } from '../store/useStore';
import { useToast } from '../components/Toast';

const TOP_SIZES = [
  { key: 'XS', hint: 'Pecho: 86–90 cm · Camisas y T-shirts' },
  { key: 'S', hint: 'Pecho: 91–95 cm · Camisas y T-shirts' },
  { key: 'M', hint: 'Pecho: 96–101 cm · Camisas y T-shirts' },
  { key: 'L', hint: 'Pecho: 102–107 cm · Camisas y T-shirts' },
  { key: 'XL', hint: 'Pecho: 108–114 cm · Camisas y T-shirts' },
  { key: 'XXL', hint: 'Pecho: 115–122 cm · Camisas y T-shirts' },
];

const SHOE_EU = ['39', '40', '41', '42', '43', '44'];
const SHOE_US = ['7', '7.5', '8', '9', '10', '11'];
const SHOE_CM_MAP = {
  '39': '25.0 cm · 6.5 US',
  '40': '25.5 cm · 7.5 US',
  '41': '26.0 cm · 8 US',
  '42': '26.5 cm · 9 US',
  '43': '27.5 cm · 10 US',
  '44': '28.5 cm · 11 US',
  '7': '25.0 cm · 40 EU',
  '7.5': '25.5 cm · 40.5 EU',
  '8': '26.0 cm · 41 EU',
  '9': '26.5 cm · 42 EU',
  '10': '27.5 cm · 43 EU',
  '11': '28.5 cm · 44 EU',
};

const PANTS_WAISTS = ['28', '30', '32', '34', '36', '38'];
const PANTS_INSEAMS = ['30', '32', '34'];
const PANTS_CUTS = ['Slim', 'Recto', 'Relax'];
const FIT_PREFS = ['Ajustado', 'Regular', 'Holgado'];
const FOOT_WIDTHS = ['Estrecho', 'Normal', 'Ancho'];

const MySizesScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const userProfile = useStore((s) => s.userProfile);
  const updateUserProfile = useStore((s) => s.updateUserProfile);
  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);

  useEffect(() => {
    subscribeProfile();
    return () => unsubscribeProfile();
  }, [subscribeProfile, unsubscribeProfile]);

  const saved = userProfile?.sizes || {};

  const [heightCm, setHeightCm] = useState(Number(saved.heightCm || 175));
  const [weightLb, setWeightLb] = useState(Number(saved.weightLb || 165));
  const [chestCm, setChestCm] = useState(String(saved.chestCm || '98'));
  const [waistCm, setWaistCm] = useState(String(saved.waistCm || '82'));
  const [hipCm, setHipCm] = useState(String(saved.hipCm || '96'));

  const [topSize, setTopSize] = useState(saved.shirts?.value || 'M');
  const [fitPref, setFitPref] = useState(saved.fitPref || 'Regular');

  const [shoeScale, setShoeScale] = useState(
    saved.shoes?.system === 'US' ? 'US' : 'EU'
  );
  const [shoeSize, setShoeSize] = useState(saved.shoes?.value || '42');
  const [footWidth, setFootWidth] = useState(saved.footWidth || 'Normal');

  const [pantsWaist, setPantsWaist] = useState(saved.pants?.value || '32');
  const [pantsInseam, setPantsInseam] = useState(saved.pantsInseam || '32');
  const [pantsCut, setPantsCut] = useState(saved.pantsCut || 'Recto');

  const [guideVisible, setGuideVisible] = useState(false);
  const [guideTab, setGuideTab] = useState('ropa');

  useEffect(() => {
    if (!userProfile?.sizes) return;
    const s = userProfile.sizes;
    if (s.shirts?.value) setTopSize(s.shirts.value);
    if (s.shoes?.system === 'US' || s.shoes?.system === 'EU') setShoeScale(s.shoes.system);
    if (s.shoes?.value) setShoeSize(s.shoes.value);
    if (s.pants?.value) setPantsWaist(s.pants.value);
    if (s.fitPref) setFitPref(s.fitPref);
    if (s.footWidth) setFootWidth(s.footWidth);
    if (s.pantsInseam) setPantsInseam(s.pantsInseam);
    if (s.pantsCut) setPantsCut(s.pantsCut);
    if (s.heightCm) setHeightCm(Number(s.heightCm));
    if (s.weightLb) setWeightLb(Number(s.weightLb));
    if (s.chestCm) setChestCm(String(s.chestCm));
    if (s.waistCm) setWaistCm(String(s.waistCm));
    if (s.hipCm) setHipCm(String(s.hipCm));
  }, [userProfile?.sizes]);

  const suggestedTopSize = useMemo(() => {
    if (weightLb < 130) return 'S';
    if (weightLb <= 175) return 'M';
    if (weightLb <= 205) return 'L';
    return 'XL';
  }, [weightLb]);

  const topHint = useMemo(() => {
    const found = TOP_SIZES.find((t) => t.key === topSize);
    return found?.hint || 'Pecho: 96–101 cm · Camisas y T-shirts';
  }, [topSize]);

  const shoeHint = useMemo(
    () => `Equivale a ${SHOE_CM_MAP[shoeSize] || '26.5 cm · 9 US'}`,
    [shoeSize]
  );

  const handleToggleShoeScale = useCallback((nextScale) => {
    setShoeScale(nextScale);
    setShoeSize(nextScale === 'EU' ? '42' : '9');
  }, []);

  const handleSave = useCallback(() => {
    updateUserProfile({
      sizes: {
        shirts: { system: 'INTL', value: topSize },
        shoes: { system: shoeScale, value: shoeSize },
        pants: { system: 'US (Waist)', value: pantsWaist },
        rings: userProfile?.sizes?.rings || { system: 'US', value: '9' },
        fitPref,
        footWidth,
        pantsInseam,
        pantsCut,
        heightCm,
        weightLb,
        chestCm,
        waistCm,
        hipCm,
      },
    });
    showToast('Tallas guardadas en tu perfil', 'success');
    navigation.goBack();
  }, [
    updateUserProfile,
    topSize,
    shoeScale,
    shoeSize,
    pantsWaist,
    userProfile?.sizes?.rings,
    fitPref,
    footWidth,
    pantsInseam,
    pantsCut,
    heightCm,
    weightLb,
    chestCm,
    waistCm,
    hipCm,
    showToast,
    navigation,
  ]);

  const shoeList = shoeScale === 'EU' ? SHOE_EU : SHOE_US;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Cerrar y volver al perfil"
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Mis tallas (RD)
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Medidas y ajuste inteligente
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.guideHeaderBtn}
          onPress={() => setGuideVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="help-circle-outline" size={17} color={colors.primaryDark} />
          <Text style={styles.guideHeaderText}>Guía</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 92 },
        ]}
      >
        {/* Live Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryOverline}>Tu perfil guardado</Text>
            <Text style={styles.summaryMain} numberOfLines={1}>
              {`Ropa ${topSize} · Calzado ${shoeSize} ${shoeScale} · Jean ${pantsWaist}×${pantsInseam}`}
            </Text>
            <Text style={styles.summarySub} numberOfLines={1}>
              {`${heightCm} cm · ${weightLb} lb · Ajuste ${fitPref}`}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.rulerCircle}
            onPress={() => setGuideVisible(true)}
            accessibilityLabel="Ver equivalencias en guía"
          >
            <Ionicons name="resize-outline" size={19} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Estatura y Peso */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleCol}>
              <Text style={styles.cardTitle}>Estatura y peso</Text>
              <Text style={styles.cardSub}>Para sugerirte talla en cada tienda</Text>
            </View>
            <View style={styles.suggestPill}>
              <Text style={styles.suggestText}>{`Sugerencia: ${suggestedTopSize}`}</Text>
            </View>
          </View>

          <View style={styles.row2}>
            <View style={styles.stepperBox}>
              <View style={styles.stepperTop}>
                <Text style={styles.microLabel}>Estatura</Text>
                <Text style={styles.stepperVal}>{`${heightCm} cm`}</Text>
              </View>
              <View style={styles.stepperControls}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setHeightCm((h) => Math.max(150, h - 1))}
                >
                  <Ionicons name="remove" size={16} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setHeightCm((h) => Math.min(200, h + 1))}
                >
                  <Ionicons name="add" size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.stepperBox}>
              <View style={styles.stepperTop}>
                <Text style={styles.microLabel}>Peso (RD)</Text>
                <Text style={styles.stepperVal}>{`${weightLb} lb`}</Text>
              </View>
              <View style={styles.stepperControls}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setWeightLb((w) => Math.max(95, w - 2))}
                >
                  <Ionicons name="remove" size={16} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setWeightLb((w) => Math.min(260, w + 2))}
                >
                  <Ionicons name="add" size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.row3}>
            <View style={styles.measureCol}>
              <Text style={styles.microLabel}>Pecho (cm)</Text>
              <TextInput
                value={chestCm}
                onChangeText={(t) => setChestCm(t.replace(/\D/g, '').slice(0, 3))}
                keyboardType="numeric"
                style={styles.measureInput}
              />
            </View>
            <View style={styles.measureCol}>
              <Text style={styles.microLabel}>Cintura (cm)</Text>
              <TextInput
                value={waistCm}
                onChangeText={(t) => setWaistCm(t.replace(/\D/g, '').slice(0, 3))}
                keyboardType="numeric"
                style={styles.measureInput}
              />
            </View>
            <View style={styles.measureCol}>
              <Text style={styles.microLabel}>Cadera (cm)</Text>
              <TextInput
                value={hipCm}
                onChangeText={(t) => setHipCm(t.replace(/\D/g, '').slice(0, 3))}
                keyboardType="numeric"
                style={styles.measureInput}
              />
            </View>
          </View>
        </View>

        {/* Ropa superior */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleCol}>
              <Text style={styles.cardTitle}>Ropa superior</Text>
              <Text style={styles.cardSub}>{topHint}</Text>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>{`Talla ${topSize}`}</Text>
            </View>
          </View>

          <View style={styles.grid6}>
            {TOP_SIZES.map((t) => {
              const active = topSize === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.sizeCell6, active && styles.sizeCellActive]}
                  onPress={() => setTopSize(t.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.sizeCellText, active && styles.sizeCellTextActive]}>
                    {t.key === 'XXL' ? '2XL' : t.key}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.subGroup}>
            <Text style={styles.subLabel}>Preferencia de ajuste</Text>
            <View style={styles.row3}>
              {FIT_PREFS.map((p) => {
                const active = fitPref === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[styles.prefPill, active && styles.prefPillActive]}
                    onPress={() => setFitPref(p)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.prefText, active && styles.prefTextActive]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Calzado */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleCol}>
              <Text style={styles.cardTitle}>Calzado</Text>
              <Text style={styles.cardSub}>{shoeHint}</Text>
            </View>
            <View style={styles.scaleSwitch}>
              {['EU', 'US'].map((sc) => {
                const active = shoeScale === sc;
                return (
                  <TouchableOpacity
                    key={sc}
                    style={[styles.scaleBtn, active && styles.scaleBtnActive]}
                    onPress={() => handleToggleShoeScale(sc)}
                  >
                    <Text style={[styles.scaleText, active && styles.scaleTextActive]}>
                      {sc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.grid6}>
            {shoeList.map((val) => {
              const active = shoeSize === val;
              return (
                <TouchableOpacity
                  key={val}
                  style={[styles.sizeCell6, active && styles.sizeCellActive]}
                  onPress={() => setShoeSize(val)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.sizeCellText, active && styles.sizeCellTextActive]}>
                    {val}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.subGroup}>
            <Text style={styles.subLabel}>Ancho del pie</Text>
            <View style={styles.row3}>
              {FOOT_WIDTHS.map((fw) => {
                const active = footWidth === fw;
                return (
                  <TouchableOpacity
                    key={fw}
                    style={[styles.prefPill, active && styles.prefPillActive]}
                    onPress={() => setFootWidth(fw)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.prefText, active && styles.prefTextActive]}>
                      {fw}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Pantalones y Jeans */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardTitleCol}>
              <Text style={styles.cardTitle}>Pantalones y Jeans</Text>
              <Text style={styles.cardSub}>Cintura × Largo (pulgadas)</Text>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>{`${pantsWaist} × ${pantsInseam}`}</Text>
            </View>
          </View>

          <View style={styles.grid6}>
            {PANTS_WAISTS.map((w) => {
              const active = pantsWaist === w;
              return (
                <TouchableOpacity
                  key={w}
                  style={[styles.sizeCell6, active && styles.sizeCellActive]}
                  onPress={() => setPantsWaist(w)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.sizeCellText, active && styles.sizeCellTextActive]}>
                    {w}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.row2Divider}>
            <View style={styles.halfCol}>
              <Text style={styles.subLabel}>Largo</Text>
              <View style={styles.row3}>
                {PANTS_INSEAMS.map((ins) => {
                  const active = pantsInseam === ins;
                  return (
                    <TouchableOpacity
                      key={ins}
                      style={[styles.prefPill, active && styles.prefPillActive]}
                      onPress={() => setPantsInseam(ins)}
                    >
                      <Text style={[styles.prefText, active && styles.prefTextActive]}>
                        {`${ins}"`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.halfCol}>
              <Text style={styles.subLabel}>Corte</Text>
              <View style={styles.row3}>
                {PANTS_CUTS.map((cut) => {
                  const active = pantsCut === cut;
                  return (
                    <TouchableOpacity
                      key={cut}
                      style={[styles.prefPill, active && styles.prefPillActive]}
                      onPress={() => setPantsCut(cut)}
                    >
                      <Text style={[styles.prefText, active && styles.prefTextActive]}>
                        {cut}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <TouchableOpacity
          style={styles.footerHelpBtn}
          onPress={() => setGuideVisible(true)}
          accessibilityLabel="Abrir guía de tallas"
        >
          <Ionicons name="help-outline" size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.footerSaveBtn}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Text style={styles.footerSaveText}>Guardar mis tallas</Text>
        </TouchableOpacity>
      </View>

      {/* Size Guide Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={guideVisible}
        onRequestClose={() => setGuideVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.guideModalCard}>
            <View style={styles.guideHeader}>
              <View style={styles.guideTitleGroup}>
                <View style={styles.guideIcon}>
                  <Ionicons name="resize-outline" size={18} color={colors.primary} />
                </View>
                <Text style={styles.guideTitle}>Guía de tallas RD</Text>
              </View>
              <TouchableOpacity
                style={styles.guideCloseBtn}
                onPress={() => setGuideVisible(false)}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.guideTabs}>
              {[
                { id: 'ropa', label: 'Ropa' },
                { id: 'calzado', label: 'Calzado' },
                { id: 'jeans', label: 'Jeans' },
              ].map((gt) => {
                const active = guideTab === gt.id;
                return (
                  <TouchableOpacity
                    key={gt.id}
                    style={[styles.guideTabBtn, active && styles.guideTabBtnActive]}
                    onPress={() => setGuideTab(gt.id)}
                  >
                    <Text
                      style={[
                        styles.guideTabText,
                        active && styles.guideTabTextActive,
                      ]}
                    >
                      {gt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {guideTab === 'ropa' ? (
              <View style={styles.tableBox}>
                <View style={styles.tableHead}>
                  <Text style={styles.th}>Talla</Text>
                  <Text style={styles.th}>Pecho</Text>
                  <Text style={styles.th}>Cintura</Text>
                </View>
                {[
                  ['S', '91–95 cm', '76–80 cm'],
                  ['M', '96–101 cm', '81–86 cm'],
                  ['L', '102–107 cm', '87–92 cm'],
                  ['XL', '108–114 cm', '93–99 cm'],
                ].map(([t, p, c]) => (
                  <View key={t} style={styles.tr}>
                    <Text style={[styles.td, { fontWeight: '700' }]}>{t}</Text>
                    <Text style={styles.td}>{p}</Text>
                    <Text style={styles.td}>{c}</Text>
                  </View>
                ))}
              </View>
            ) : guideTab === 'calzado' ? (
              <View style={styles.tableBox}>
                <View style={styles.tableHead}>
                  <Text style={styles.th}>EU</Text>
                  <Text style={styles.th}>US</Text>
                  <Text style={styles.th}>Pie (cm)</Text>
                </View>
                {[
                  ['40', '7.5', '25.5 cm'],
                  ['41', '8.0', '26.0 cm'],
                  ['42', '9.0', '26.5 cm'],
                  ['43', '10.0', '27.5 cm'],
                ].map(([e, u, cm]) => (
                  <View key={e} style={styles.tr}>
                    <Text style={[styles.td, { fontWeight: '700' }]}>{e}</Text>
                    <Text style={styles.td}>{u}</Text>
                    <Text style={styles.td}>{cm}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.tableBox}>
                <View style={styles.tableHead}>
                  <Text style={styles.th}>Jean</Text>
                  <Text style={styles.th}>Cintura</Text>
                  <Text style={styles.th}>Equiv.</Text>
                </View>
                {[
                  ['30', '76–79 cm', 'S'],
                  ['32', '81–84 cm', 'M'],
                  ['34', '86–89 cm', 'L'],
                  ['36', '91–95 cm', 'XL'],
                ].map(([j, c, eq]) => (
                  <View key={j} style={styles.tr}>
                    <Text style={[styles.td, { fontWeight: '700' }]}>{j}</Text>
                    <Text style={styles.td}>{c}</Text>
                    <Text style={styles.td}>{eq}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.guideOkBtn}
              onPress={() => setGuideVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.guideOkText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      gap: 10,
    },
    headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: { flex: 1 },
    headerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
    headerSub: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
    guideHeaderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 36,
    },
    guideHeaderText: { color: colors.primaryDark, fontSize: 12.5, fontWeight: '700' },

    content: { paddingHorizontal: 20, paddingTop: 16, gap: 14 },
    summaryCard: {
      backgroundColor: colors.primaryTint,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.card,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    summaryLeft: { flex: 1, gap: 2 },
    summaryOverline: { color: colors.primary, fontSize: 11, fontWeight: '700' },
    summaryMain: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
    summarySub: { color: colors.textSecondary, fontSize: 12 },
    rulerCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    cardTitleCol: { flex: 1, gap: 2 },
    cardTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
    cardSub: { color: colors.textMuted, fontSize: 12 },
    suggestPill: {
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    suggestText: { color: colors.success, fontSize: 11, fontWeight: '700' },
    badgePill: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    badgePillText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },

    row2: { flexDirection: 'row', gap: 10 },
    stepperBox: {
      flex: 1,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: radius.md,
      padding: 10,
      gap: 8,
    },
    stepperTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    microLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
    stepperVal: { color: colors.text, fontSize: 13, fontWeight: '700' },
    stepperControls: { flexDirection: 'row', gap: 8 },
    stepBtn: {
      flex: 1,
      minHeight: 30,
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    row3: { flexDirection: 'row', gap: 6 },
    measureCol: { flex: 1, gap: 4 },
    measureInput: {
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 10,
      minHeight: 38,
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '600',
    },

    grid6: { flexDirection: 'row', gap: 6 },
    sizeCell6: {
      flex: 1,
      minHeight: 40,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sizeCellActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    sizeCellText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
    sizeCellTextActive: { color: '#FFFFFF' },

    subGroup: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
      gap: 6,
    },
    subLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    prefPill: {
      flex: 1,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    prefPillActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryEdge,
    },
    prefText: { color: colors.textSecondary, fontSize: 11.5, fontWeight: '600' },
    prefTextActive: { color: colors.primaryDark, fontWeight: '700' },

    scaleSwitch: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 3,
      gap: 2,
    },
    scaleBtn: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: radius.pill,
    },
    scaleBtnActive: { backgroundColor: colors.primary },
    scaleText: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
    scaleTextActive: { color: '#FFFFFF' },

    row2Divider: {
      flexDirection: 'row',
      gap: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
    },
    halfCol: { flex: 1, gap: 6 },

    footer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    footerHelpBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footerSaveBtn: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footerSaveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: 20,
    },
    guideModalCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 18,
      gap: 12,
    },
    guideHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 10,
    },
    guideTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    guideIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
    guideCloseBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surfaceDim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideTabs: {
      flexDirection: 'row',
      gap: 4,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 4,
    },
    guideTabBtn: {
      flex: 1,
      minHeight: 32,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideTabBtnActive: { backgroundColor: colors.primary },
    guideTabText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    guideTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
    tableBox: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    tableHead: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceDim,
      paddingVertical: 8,
      paddingHorizontal: 10,
    },
    th: { flex: 1, color: colors.textMuted, fontSize: 11.5, fontWeight: '700' },
    tr: {
      flexDirection: 'row',
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    td: { flex: 1, color: colors.text, fontSize: 12.5 },
    guideOkBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideOkText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
  });

export default MySizesScreen;
