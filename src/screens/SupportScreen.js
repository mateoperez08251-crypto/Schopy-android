import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/spacing';
import { FAQS } from '../config/supportKnowledge';
import { useToast } from '../components/Toast';

const SupportScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const showToast = useToast();

  const preOrderId = route?.params?.orderId;
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [ticketMsg, setTicketMsg] = useState(
    preOrderId ? `Consulta sobre orden #${String(preOrderId).slice(0, 8).toUpperCase()}: ` : ''
  );

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const quickTopics = useMemo(
    () => [
      {
        id: 'orders',
        title: 'Mis envíos',
        sub: 'Rastreo y entregas RD',
        icon: 'car-outline',
        bg: colors.primarySoft,
        fg: colors.primary,
        onPress: () => navigation.navigate('Tabs', { screen: 'Orders' }),
      },
      {
        id: 'returns',
        title: 'Devoluciones',
        sub: 'Garantía gratis 30 días',
        icon: 'return-down-back-outline',
        bg: colors.successSoft,
        fg: colors.success,
        onPress: () => navigation.navigate('ReturnRequestScreen'),
      },
      {
        id: 'payments',
        title: 'Pagos y Toke',
        sub: 'Tarjetas y Azul Popular',
        icon: 'card-outline',
        bg: colors.warningSoft,
        fg: colors.warning,
        onPress: () => navigation.navigate('PaymentMethods'),
      },
      {
        id: 'account',
        title: 'Mi cuenta',
        sub: 'Seguridad y privacidad',
        icon: 'person-circle-outline',
        bg: colors.surfaceDim,
        fg: colors.textSecondary,
        onPress: () => navigation.navigate('Config'),
      },
    ],
    [colors, navigation]
  );

  const handleSendTicket = useCallback(() => {
    const clean = ticketMsg.trim();
    if (clean.length < 3) {
      showToast('Escribe tu consulta para continuar', 'error');
      return;
    }
    setTicketMsg('');
    showToast('Abriendo chat con tu consulta', 'info');
    navigation.navigate('SupportChat', { preMessage: clean });
  }, [ticketMsg, navigation, showToast]);

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {/* Contextual Header sin logo */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Volver a mi perfil"
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Centro de ayuda
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Soporte Schopy · República Dominicana
            </Text>
          </View>
        </View>

        <View style={styles.onlinePill}>
          <View style={styles.onlineDot} />
          <Text style={styles.onlineText}>En línea</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 20) + 24 },
          ]}
        >
          {/* Search Help Topics Pill */}
          <View style={styles.searchPill}>
            <Ionicons name="search-outline" size={19} color={colors.textMuted} />
            <TextInput
              value={faqQuery}
              onChangeText={setFaqQuery}
              placeholder="¿En qué podemos ayudarte?"
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {faqQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setFaqQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={17} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Help Topics 2x2 Grid */}
          {!faqQuery.trim() && (
            <View style={styles.topicsGrid}>
              {quickTopics.map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={styles.topicCard}
                  onPress={t.onPress}
                  activeOpacity={0.85}
                >
                  <View style={[styles.topicIconCircle, { backgroundColor: t.bg }]}>
                    <Ionicons name={t.icon} size={20} color={t.fg} />
                  </View>
                  <Text style={styles.topicTitle} numberOfLines={1}>
                    {t.title}
                  </Text>
                  <Text style={styles.topicSub} numberOfLines={1}>
                    {t.sub}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* FAQ Accordion Card */}
          <View style={styles.faqSection}>
            <View style={styles.faqHeaderRow}>
              <Text style={styles.sectionTitle}>
                {faqQuery.trim()
                  ? `Resultados (${filteredFaqs.length})`
                  : 'Preguntas frecuentes'}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Tickets')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.ticketsLink}>Mis tickets</Text>
              </TouchableOpacity>
            </View>

            {filteredFaqs.length === 0 ? (
              <View style={styles.emptyFaqCard}>
                <Ionicons name="search-outline" size={28} color={colors.textMuted} />
                <Text style={styles.emptyFaqText}>
                  {`Sin resultados para "${faqQuery.trim()}"`}
                </Text>
                <TouchableOpacity
                  style={styles.askChatBtn}
                  onPress={() =>
                    navigation.navigate('SupportChat', {
                      preMessage: faqQuery.trim(),
                    })
                  }
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={15}
                    color={colors.primaryDark}
                  />
                  <Text style={styles.askChatText}>Preguntar en chat de soporte</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.faqCard}>
                {filteredFaqs.map((faq, idx) => {
                  const open = openFaqIndex === idx;
                  return (
                    <View
                      key={`${faq.q}-${idx}`}
                      style={[styles.faqRow, idx > 0 && styles.faqRowDivider]}
                    >
                      <TouchableOpacity
                        style={styles.faqToggle}
                        onPress={() =>
                          setOpenFaqIndex((cur) => (cur === idx ? null : idx))
                        }
                        activeOpacity={0.75}
                      >
                        <Text style={styles.faqQuestion}>{faq.q}</Text>
                        <Ionicons
                          name={open ? 'chevron-up' : 'chevron-down'}
                          size={18}
                          color={colors.textMuted}
                        />
                      </TouchableOpacity>
                      {open && <Text style={styles.faqAnswer}>{faq.a}</Text>}
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Direct In-App Support Ticket */}
          <View style={styles.ticketCard}>
            <View style={styles.ticketHeader}>
              <Ionicons name="headset-outline" size={19} color={colors.primary} />
              <Text style={styles.ticketTitle}>Escribir a soporte Schopy</Text>
            </View>
            <TextInput
              value={ticketMsg}
              onChangeText={setTicketMsg}
              placeholder="Cuéntanos tu consulta o número de orden (#SCH-...)..."
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.ticketInput}
              maxLength={600}
            />
            <TouchableOpacity
              style={styles.ticketSubmitBtn}
              onPress={handleSendTicket}
              activeOpacity={0.85}
            >
              <Text style={styles.ticketSubmitText}>Enviar consulta</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
      gap: 10,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTextCol: {
      flex: 1,
    },
    headerTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    headerSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 1,
    },
    onlinePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.successSoft,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    onlineDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.success,
    },
    onlineText: {
      color: colors.success,
      fontSize: 11,
      fontWeight: '700',
    },

    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      gap: 16,
    },
    searchPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      minHeight: 46,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      paddingVertical: 8,
    },

    topicsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 10,
    },
    topicCard: {
      width: '48.5%',
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 6,
      shadowColor: colors.shadowSoft,
      shadowOpacity: 1,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    topicIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 2,
    },
    topicTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    topicSub: {
      color: colors.textMuted,
      fontSize: 12,
    },

    faqSection: {
      gap: 10,
    },
    faqHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '700',
    },
    ticketsLink: {
      color: colors.primary,
      fontSize: 12.5,
      fontWeight: '700',
    },
    faqCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      overflow: 'hidden',
    },
    faqRow: {
      padding: 16,
      gap: 8,
    },
    faqRowDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    faqToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    faqQuestion: {
      flex: 1,
      color: colors.text,
      fontSize: 13.5,
      fontWeight: '700',
      lineHeight: 19,
    },
    faqAnswer: {
      color: colors.textSecondary,
      fontSize: 12.5,
      lineHeight: 18,
    },
    emptyFaqCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 20,
      alignItems: 'center',
      gap: 10,
    },
    emptyFaqText: {
      color: colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
    },
    askChatBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      minHeight: 38,
    },
    askChatText: {
      color: colors.primaryDark,
      fontSize: 12.5,
      fontWeight: '700',
    },

    ticketCard: {
      backgroundColor: colors.primaryTint,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      padding: 16,
      gap: 10,
    },
    ticketHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    ticketTitle: {
      color: colors.text,
      fontSize: 14.5,
      fontWeight: '700',
    },
    ticketInput: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      minHeight: 84,
      color: colors.text,
      fontSize: 13.5,
    },
    ticketSubmitBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.pill,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ticketSubmitText: {
      color: '#FFFFFF',
      fontSize: 13.5,
      fontWeight: '700',
    },
  });

export default SupportScreen;
