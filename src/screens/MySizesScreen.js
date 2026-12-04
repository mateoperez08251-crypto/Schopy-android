import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';
import { useStore } from '../store/useStore';

const SIZE_CATEGORIES = [
  {
    id: 'shoes',
    label: 'Calzado',
    icon: 'footsteps-outline',
    systems: ['US', 'EU', 'UK', 'CM'],
    options: {
      US: ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11'],
      EU: ['40', '41', '42', '43', '44', '45'],
      UK: ['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'],
      CM: ['25', '25.5', '26', '26.5', '27', '27.5', '28', '28.5', '29'],
    }
  },
  {
    id: 'shirts',
    label: 'Camisas y Tops',
    icon: 'shirt-outline',
    systems: ['INTL', 'US', 'EU'],
    options: {
      INTL: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      US: ['36', '38', '40', '42', '44', '46'],
      EU: ['46', '48', '50', '52', '54', '56'],
    }
  },
  {
    id: 'pants',
    label: 'Pantalones',
    icon: 'browsers-outline',
    systems: ['US (Waist)', 'EU', 'INTL'],
    options: {
      'US (Waist)': ['28', '30', '32', '34', '36', '38'],
      EU: ['38', '40', '42', '44', '46', '48'],
      INTL: ['S', 'M', 'L', 'XL', 'XXL'],
    }
  },
  {
    id: 'rings',
    label: 'Anillos y Joyería',
    icon: 'sparkles-outline',
    systems: ['US', 'MM'],
    options: {
      US: ['5', '6', '7', '8', '9', '10', '11', '12'],
      MM: ['15.7', '16.5', '17.3', '18.1', '19.0', '19.8', '20.6', '21.4'],
    }
  }
];

const CONVERSIONS = {
  shoes: {
    'US': { 'EU': (v) => (parseFloat(v) + 33).toString(), 'UK': (v) => (parseFloat(v) - 1).toString() },
    'EU': { 'US': (v) => (parseFloat(v) - 33).toString(), 'CM': (v) => (parseFloat(v) - 14).toString() }
  }
};

const MySizesScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const userProfile = useStore((s) => s.userProfile);
  const updateUserProfile = useStore((s) => s.updateUserProfile);
  const subscribeProfile = useStore((s) => s.subscribeProfile);
  const unsubscribeProfile = useStore((s) => s.unsubscribeProfile);

  useEffect(() => {
    subscribeProfile();
    return () => unsubscribeProfile();
  }, []);

  const [selections, setSelections] = useState(userProfile?.sizes || {
    shoes: { system: 'US', value: '10' },
    shirts: { system: 'INTL', value: 'M' },
    pants: { system: 'US (Waist)', value: '32' },
    rings: { system: 'US', value: '9' },
  });

  // Si el perfil cambia desde Firestore, actualizar el estado local del formulario
  useEffect(() => {
    if (userProfile?.sizes) {
      setSelections(userProfile.sizes);
    }
  }, [userProfile?.sizes]);

  const updateSelection = (categoryId, system, value) => {
    setSelections(prev => ({
      ...prev,
      [categoryId]: { system, value }
    }));
  };

  const handleSave = () => {
    updateUserProfile({ sizes: selections });
    navigation.goBack();
  };

  const renderCategory = (cat) => {
    const current = selections[cat.id] || { system: cat.systems[0], value: cat.options[cat.systems[0]][0] };

    return (
      <View key={cat.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconCircle}>
            <Ionicons name={cat.icon} size={20} color={colors.primary} />
          </View>
          <Text style={styles.cardTitle}>{cat.label}</Text>
        </View>
        <Text style={styles.label}>Sistema de medida</Text>
        <View style={styles.systemRow}>
          {cat.systems.map(sys => {
            return (
              <TouchableOpacity 
                key={sys} 
                style={[styles.systemBtn, current.system === sys && styles.systemBtnActive]}
                onPress={() => updateSelection(cat.id, sys, cat.options[sys][0])}
              >
                <Text style={[styles.systemBtnText, current.system === sys && styles.systemBtnTextActive]}>{sys}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.label}>Talla seleccionada</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionsRow}>
          {cat.options[current.system].map(val => {
            return (
              <TouchableOpacity 
                key={val} 
                style={[styles.optionBtn, current.value === val && styles.optionBtnActive]}
                onPress={() => updateSelection(cat.id, current.system, val)}
              >
                <Text style={[styles.optionBtnText, current.value === val && styles.optionBtnTextActive]}>{val}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {CONVERSIONS[cat.id] && CONVERSIONS[cat.id][current.system] && (
          <View style={styles.conversionBox}>
            <Ionicons name="swap-horizontal" size={12} color={colors.textMuted} />
            <Text style={styles.conversionText}>
              Equivale aprox. a: {Object.entries(CONVERSIONS[cat.id][current.system]).map(([sys, conv]) => `${sys} ${conv(current.value)}`).join(', ')}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mis Tallas</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>
            Configura tus tallas para que podamos recomendarte los productos que mejor te queden.
          </Text>
        </View>

        {SIZE_CATEGORIES.map(renderCategory)}

        <TouchableOpacity 
          style={styles.saveBtn}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>Guardar Preferencias</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  content: { padding: 20 },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.primarySoft,
    padding: 16,
    borderRadius: radius.md,
    gap: 12,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryEdge,
  },
  infoText: { flex: 1, fontSize: 13, color: colors.text, opacity: 0.8, lineHeight: 18 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowSoft,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, color: colors.textMuted, fontWeight: '600', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  systemRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  systemBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceDim,
    borderWidth: 1,
    borderColor: colors.border,
  },
  systemBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  systemBtnText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  systemBtnTextActive: { color: '#fff' },
  optionsRow: { gap: 10 },
  optionBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceDim,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionBtnActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  optionBtnText: { fontSize: 14, fontWeight: '700', color: colors.text },
  optionBtnTextActive: { color: colors.primary },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  conversionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  conversionText: { fontSize: 11, color: colors.textMuted, fontStyle: 'italic' },
});

export default MySizesScreen;
