import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useStore } from '../store/useStore';
import { spacing, radius } from '../theme/spacing';
import { FAQS } from '../config/supportKnowledge';

// ── FAQ Item ──────────────────────────────────────────────────────
const FAQItem = ({ question, answer, highlight }) => {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();

  return (
    <View style={[faqStyles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TouchableOpacity
        style={faqStyles.header}
        onPress={() => setOpen(o => !o)}
        activeOpacity={0.7}
      >
        <Text style={[faqStyles.question, { color: colors.text }]}>{question}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.primary}
        />
      </TouchableOpacity>
      {open && (
        <View style={faqStyles.answerWrap}>
          <Text style={[faqStyles.answer, { color: colors.textMuted }]}>{answer}</Text>
        </View>
      )}
    </View>
  );
};

const faqStyles = StyleSheet.create({
  item: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  question: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    paddingRight: 12,
    lineHeight: 20,
  },
  answerWrap: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 2,
  },
  answer: {
    fontSize: 14,
    lineHeight: 22,
  },
});

// ── Main Screen ───────────────────────────────────────────────────
const SupportScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [faqQuery, setFaqQuery] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  const orders = useStore(s => s.orders || []);
  const activeOrder = orders.find(o => o.status === 'En camino' || o.status === 'Procesando');

  const placeholders = [
    '¿En qué podemos ayudarte hoy?',
    'Busca entre preguntas frecuentes...',
    'Reembolsos, envíos, pagos...',
    'Escribe tu duda aquí...',
  ];

  useEffect(() => {
    const t = setInterval(() => {
      setPlaceholderIndex(i => (i + 1) % placeholders.length);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  const filteredFaqs = useMemo(() => {
    if (!faqQuery.trim()) return FAQS;
    const q = faqQuery.trim().toLowerCase();
    return FAQS.filter(
      f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const goChat = (preMessage) => {
    navigation.navigate('SupportChat', preMessage ? { preMessage } : undefined);
  };

  const QUICK_ACTIONS = [
    { id: 'order',   label: 'Mis Pedidos',    icon: 'cube-outline',           color: '#3B82F6', bg: 'rgba(59,130,246,0.1)',  msg: null,                        nav: 'Orders' },
    { id: 'tickets', label: 'Mis Tickets',    icon: 'chatbubbles-outline',    color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)',  msg: null,                        nav: 'Tickets' },
    { id: 'return',  label: 'Devoluciones',   icon: 'return-up-back-outline', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)',  msg: 'Quiero hacer una devolución', nav: null },
    { id: 'coupon',  label: 'Cupones',        icon: 'pricetag-outline',       color: '#EC4899', bg: 'rgba(236,72,153,0.1)',  msg: null,                        nav: 'Coupons' },
    { id: 'payment', label: 'Pagos',          icon: 'card-outline',           color: '#10B981', bg: 'rgba(16,185,129,0.1)', msg: 'Tengo un problema con mi pago', nav: null },
    { id: 'cancel',  label: 'Cancelar',       icon: 'close-circle-outline',   color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  msg: 'Quiero cancelar un pedido',  nav: null },
  ];

  const handleQuickAction = (action) => {
    if (action.nav) {
      if (action.nav === 'Orders') {
        // Navegación robusta al Tab de Pedidos
        navigation.reset({
          index: 0,
          routes: [{ name: 'Tabs', params: { screen: 'Orders' } }],
        });
      } else {
        navigation.navigate(action.nav);
      }
    } else {
      goChat(action.msg);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.background, borderColor: colors.border }]} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Soporte y Ayuda</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.primary }]}>
          <Ionicons name="headset" size={32} color="rgba(255,255,255,0.9)" />
          <Text style={styles.heroTitle}>¿Cómo podemos ayudarte?</Text>
          <Text style={styles.heroSub}>Soporte disponible 24/7 · Agentes Lun–Vie 8am–8pm</Text>

          {/* Active order banner */}
          {activeOrder && (
            <TouchableOpacity
              style={styles.activeOrderBanner}
              onPress={() => navigation.navigate('OrderDetail', { orderId: activeOrder.id })}
              activeOpacity={0.85}
            >
              <Ionicons name="bicycle" size={16} color={colors.primary} />
              <Text style={[styles.activeOrderText, { color: colors.primary }]}>
                Pedido #{activeOrder.id?.slice(-6)} — {activeOrder.status}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}

          {/* FAQ Search */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={placeholders[placeholderIndex]}
              placeholderTextColor={colors.textMuted}
              value={faqQuery}
              onChangeText={setFaqQuery}
            />
            {faqQuery.length > 0 && (
              <TouchableOpacity onPress={() => setFaqQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Quick Actions */}
        {!faqQuery && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Acciones rápidas</Text>
            <View style={styles.grid}>
              {QUICK_ACTIONS.map((a) => (
                <TouchableOpacity
                  key={a.id}
                  style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => handleQuickAction(a)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.actionIcon, { backgroundColor: a.bg }]}>
                    <Ionicons name={a.icon} size={22} color={a.color} />
                  </View>
                  <Text style={[styles.actionLabel, { color: colors.text }]}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* FAQs */}
        <View style={styles.section}>
          <View style={styles.faqLabelRow}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>
              {faqQuery
                ? `${filteredFaqs.length} resultado${filteredFaqs.length !== 1 ? 's' : ''}`
                : 'Preguntas frecuentes'}
            </Text>
            {faqQuery.length === 0 && (
              <Text style={[styles.faqCount, { color: colors.textMuted }]}>{FAQS.length} preguntas</Text>
            )}
          </View>

          {filteredFaqs.length === 0 ? (
            <View style={styles.noResults}>
              <Ionicons name="search-outline" size={32} color={colors.border} />
              <Text style={[styles.noResultsText, { color: colors.textMuted }]}>
                Sin resultados para "{faqQuery}"
              </Text>
              <TouchableOpacity onPress={() => goChat(`Tengo una pregunta: ${faqQuery}`)} style={[styles.askChatBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={[styles.askChatText, { color: colors.primary }]}>Preguntarle al asistente</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredFaqs.map((faq, i) => (
              <FAQItem key={i} question={faq.q} answer={faq.a} />
            ))
          )}
        </View>

        {/* Info cards */}
        {!faqQuery && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Información útil</Text>

            <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.text }]}>Respuesta del bot: inmediata · Agente humano: &lt;5 min</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="bicycle-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.text }]}>Envío gratis en pedidos ≥ RD$1,500</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="refresh-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.text }]}>Devoluciones gratis dentro de 30 días</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.text }]}>Pagos protegidos con SSL bancario</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating chat button */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md), borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity
          style={[styles.chatBtn, { backgroundColor: colors.primary }]}
          onPress={() => goChat()}
          activeOpacity={0.85}
        >
          <Ionicons name="chatbubbles" size={20} color="#fff" />
          <Text style={styles.chatBtnText}>Hablar con soporte en línea</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '700' },

  // Hero
  hero: {
    margin: spacing.md,
    borderRadius: radius.card,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroTitle: { color: '#fff', fontWeight: '800', fontSize: 20, marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, textAlign: 'center' },
  activeOrderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 4,
  },
  activeOrderText: { fontSize: 13, fontWeight: '600', flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 11,
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '500' },

  // Sections
  section: { paddingHorizontal: spacing.md, marginTop: spacing.lg },
  sectionLabel: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  faqLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  faqCount: { fontSize: 13 },

  // Quick actions grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: {
    width: '30.5%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  actionIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },

  // No results
  noResults: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  noResultsText: { fontSize: 14 },
  askChatBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderRadius: 50,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  askChatText: { fontSize: 13, fontWeight: '600' },

  // Info card
  infoCard: {
    borderRadius: 14, borderWidth: 1,
    padding: 16, gap: 12,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontSize: 13, flex: 1, lineHeight: 18 },

  // Bottom
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingTop: 12, paddingHorizontal: spacing.md,
    borderTopWidth: 1,
  },
  chatBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 50, gap: 10,
  },
  chatBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

export default SupportScreen;
