import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { useToast } from '../components/Toast';

const STORAGE_KEY = 'schopy_payment_methods_v1';

const DEFAULT_METHODS = [
  {
    id: 'toke_rd',
    type: 'wallet',
    brand: 'Pago con Toke',
    last4: '',
    subtitle: 'Pago instantáneo desde tu móvil en RD',
    icon: 'phone-portrait-outline',
    isDefault: true,
  },
  {
    id: 'azul_popular',
    type: 'bank',
    brand: 'Azul del Popular',
    last4: '',
    subtitle: 'Pasarela segura · Banco Popular',
    icon: 'business-outline',
    isDefault: false,
  },
];

const LEGACY_FAKE_IDS = new Set(['visa_4821', 'mc_9104']);

const PaymentMethodsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const [methods, setMethods] = useState(DEFAULT_METHODS);
  const [selectedId, setSelectedId] = useState('toke_rd');
  const [showAddForm, setShowAddForm] = useState(false);

  // Solo metadatos seguros (últimos 4 dígitos, vencimiento y banco; sin PAN completo ni CVV)
  const [cardAliasBank, setCardAliasBank] = useState('');
  const [cardLast4Input, setCardLast4Input] = useState('');
  const [cardExpiryInput, setCardExpiryInput] = useState('');
  const [brandChoice, setBrandChoice] = useState('Visa');

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        const rawList = Array.isArray(parsed?.methods) ? parsed.methods : [];
        const cleaned = rawList.filter((m) => m?.id && !LEGACY_FAKE_IDS.has(m.id));
        const nextList = cleaned.length > 0 ? cleaned : DEFAULT_METHODS;
        setMethods(nextList);

        const nextSel =
          parsed?.selectedId &&
          !LEGACY_FAKE_IDS.has(parsed.selectedId) &&
          nextList.some((m) => m.id === parsed.selectedId)
            ? parsed.selectedId
            : nextList[0].id;
        setSelectedId(nextSel);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const persistMethods = useCallback((nextMethods, nextSelectedId) => {
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ methods: nextMethods, selectedId: nextSelectedId })
    ).catch(() => {});
  }, []);

  const handleSelectMethod = useCallback(
    (id) => {
      const nextMethods = methods.map((m) => ({ ...m, isDefault: m.id === id }));
      setSelectedId(id);
      setMethods(nextMethods);
      persistMethods(nextMethods, id);
      showToast('Método de pago actualizado', 'success');
    },
    [methods, persistMethods, showToast]
  );

  const handleDeleteMethod = useCallback(
    (item) => {
      Alert.alert(
        'Eliminar tarjeta',
        `¿Quitar ${item.brand} •••• ${item.last4} de tus métodos guardados?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: () => {
              const filtered = methods.filter((m) => m.id !== item.id);
              const nextMethods = filtered.length > 0 ? filtered : DEFAULT_METHODS;
              const nextSel =
                selectedId === item.id ? nextMethods[0].id : selectedId;
              const normalized = nextMethods.map((m) => ({
                ...m,
                isDefault: m.id === nextSel,
              }));
              setMethods(normalized);
              setSelectedId(nextSel);
              persistMethods(normalized, nextSel);
              showToast('Método eliminado', 'info');
            },
          },
        ]
      );
    },
    [methods, selectedId, persistMethods, showToast]
  );

  const handleSaveCardMetadata = useCallback(() => {
    const digitsOnly = cardLast4Input.replace(/\D/g, '');
    const last4 = digitsOnly.slice(-4);
    const expiryClean = cardExpiryInput.replace(/[^0-9/]/g, '').slice(0, 5);
    if (last4.length !== 4 || !/^\d{2}\/\d{2}$/.test(expiryClean)) {
      Alert.alert(
        'Datos incompletos',
        'Ingresa los últimos 4 dígitos de tu tarjeta y el vencimiento (MM/AA).'
      );
      return;
    }

    const bankLabel = (cardAliasBank || 'Banco local RD').trim().slice(0, 40);
    const newMethod = {
      id: `card_${Date.now()}`,
      type: 'card',
      brand: brandChoice,
      last4,
      subtitle: `Expira ${expiryClean} · ${bankLabel}`,
      icon: 'card-outline',
      isDefault: true,
    };

    const nextMethods = [
      newMethod,
      ...methods.map((m) => ({ ...m, isDefault: false })),
    ];
    setMethods(nextMethods);
    setSelectedId(newMethod.id);
    persistMethods(nextMethods, newMethod.id);

    setCardAliasBank('');
    setCardLast4Input('');
    setCardExpiryInput('');
    setShowAddForm(false);
    showToast(`${brandChoice} •••• ${last4} agregada`, 'success');
  }, [
    cardLast4Input,
    cardExpiryInput,
    cardAliasBank,
    brandChoice,
    methods,
    persistMethods,
    showToast,
  ]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Modal Header limpio sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Cerrar y volver a Configuración"
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Métodos de pago
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Tarjetas, Toke y Azul del Popular
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addHeaderBtn}
          onPress={() => setShowAddForm((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={showAddForm ? 'Cerrar formulario' : 'Agregar método de pago'}
          activeOpacity={0.8}
        >
          <Ionicons
            name={showAddForm ? 'close' : 'card-outline'}
            size={16}
            color={colors.primaryDark}
          />
          <Text style={styles.addHeaderText}>
            {showAddForm ? 'Cerrar' : 'Agregar'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
      >
        <View style={styles.listGap}>
          {methods.map((item) => {
            const active = selectedId === item.id;
            const titleText = item.last4 ? `${item.brand} •••• ${item.last4}` : item.brand;
            const isToke = item.id === 'toke_rd';

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.methodCard, active && styles.methodCardActive]}
                onPress={() => handleSelectMethod(item.id)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.methodIconBox,
                    isToke && styles.tokeIconBox,
                    active && styles.methodIconBoxActive,
                  ]}
                >
                  <Ionicons
                    name={item.icon || 'card-outline'}
                    size={19}
                    color={
                      active || isToke || item.id === 'azul_popular'
                        ? colors.primary
                        : colors.textSecondary
                    }
                  />
                </View>

                <View style={styles.methodInfoCol}>
                  <View style={styles.methodTitleRow}>
                    <Text style={styles.methodTitle} numberOfLines={1}>
                      {titleText}
                    </Text>
                    {active && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeText}>Principal</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.methodSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>

                <View style={styles.rightControls}>
                  {item.type === 'card' && (
                    <TouchableOpacity
                      onPress={() => handleDeleteMethod(item)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel="Eliminar tarjeta"
                    >
                      <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={active ? colors.primary : colors.textMuted}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {showAddForm && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Agregar nueva tarjeta</Text>

            <View style={styles.brandRow}>
              {['Visa', 'Mastercard'].map((b) => {
                const active = brandChoice === b;
                return (
                  <TouchableOpacity
                    key={b}
                    style={[styles.brandChip, active && styles.brandChipActive]}
                    onPress={() => setBrandChoice(b)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.brandChipText,
                        active && styles.brandChipTextActive,
                      ]}
                    >
                      {b}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Últimos 4 dígitos</Text>
              <TextInput
                style={styles.input}
                value={cardLast4Input}
                onChangeText={(t) => setCardLast4Input(t.replace(/\D/g, '').slice(0, 4))}
                placeholder="0000"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                maxLength={4}
              />
            </View>

            <View style={styles.row2}>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Vencimiento (MM/AA)</Text>
                <TextInput
                  style={styles.input}
                  value={cardExpiryInput}
                  onChangeText={(t) => setCardExpiryInput(t.slice(0, 5))}
                  placeholder="MM/AA"
                  placeholderTextColor={colors.textMuted}
                  maxLength={5}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Banco emisor</Text>
                <TextInput
                  style={styles.input}
                  value={cardAliasBank}
                  onChangeText={setCardAliasBank}
                  placeholder="Banco Popular"
                  placeholderTextColor={colors.textMuted}
                  maxLength={36}
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveCardMetadata}
              activeOpacity={0.85}
            >
              <Text style={styles.saveBtnText}>Guardar tarjeta</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.securityBox}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.success} />
          <Text style={styles.securityText}>
            Schopy nunca almacena números completos de tarjeta ni códigos CVV en tu dispositivo. Tus pagos en RD están cifrados bajo estándar PCI-DSS.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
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
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    closeBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    headerSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 1,
    },
    addHeaderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      minHeight: 36,
    },
    addHeaderText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      gap: 14,
    },
    listGap: {
      gap: 10,
    },
    methodCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
    },
    methodCardActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryTint,
    },
    methodIconBox: {
      width: 40,
      height: 32,
      borderRadius: 10,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tokeIconBox: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryEdge,
    },
    methodIconBoxActive: {
      backgroundColor: colors.surface,
      borderColor: colors.primary,
    },
    methodInfoCol: {
      flex: 1,
      gap: 2,
    },
    methodTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    methodTitle: {
      fontSize: 14.5,
      fontWeight: '700',
      color: colors.text,
    },
    defaultBadge: {
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    defaultBadgeText: {
      fontSize: 10.5,
      fontWeight: '700',
      color: colors.success,
    },
    methodSub: {
      fontSize: 12,
      color: colors.textMuted,
    },
    rightControls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    formCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 12,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    formTitle: {
      fontSize: 15.5,
      fontWeight: '700',
      color: colors.text,
    },
    brandRow: {
      flexDirection: 'row',
      gap: 8,
    },
    brandChip: {
      paddingHorizontal: 14,
      minHeight: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    brandChipText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    brandChipTextActive: {
      color: '#FFFFFF',
    },
    fieldGroup: {
      gap: 5,
    },
    row2: {
      flexDirection: 'row',
      gap: 10,
    },
    flex1: {
      flex: 1,
      gap: 5,
    },
    inputLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    input: {
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      minHeight: 44,
      fontSize: 14,
      color: colors.text,
    },
    saveBtn: {
      marginTop: 2,
      backgroundColor: colors.primary,
      minHeight: 46,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    securityBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: colors.surfaceDim,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 14,
    },
    securityText: {
      flex: 1,
      fontSize: 12,
      color: colors.textSecondary,
      lineHeight: 18,
    },
  });

export default PaymentMethodsScreen;
