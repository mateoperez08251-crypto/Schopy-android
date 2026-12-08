import React, { useState, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { escapeHtml } from '../utils/validators';
import { useTheme } from '../theme/ThemeProvider';

const PAYMENT_LABELS = {
  card: 'Tarjeta de Crédito / Débito',
  transfer: 'Transferencia BHD / Popular',
  toke: 'Pago con Toke',
  azul: 'Azul del Popular',
  cash: 'Pago contra Entrega',
};

const parseNum = (val) => {
  if (typeof val === 'number') return Number.isNaN(val) ? 0 : val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(str);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const fmt = (n) =>
  `RD$ ${parseNum(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDRDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return String(dateVal);
  return new Intl.DateTimeFormat('es-DO', {
    timeZone: 'America/Santo_Domingo',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
};

const deriveNcfSuffix = (orderId) => {
  const str = String(orderId || '');
  const digits = str.replace(/[^0-9]/g, '');
  if (digits.length > 0) return digits.slice(-8).padStart(8, '0');
  if (!str) return '00000001';
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000000;
  }
  return String(hash || 1).padStart(8, '0');
};

/* ════════════════════════════════════════════
   INVOICE MODAL (Stitch Factura Digital NCF)
═══════════════════════════════════════════ */
const InvoiceModal = ({ visible, onClose, order }) => {
  const { colors } = useTheme();
  const s = getStyles(colors);
  const insets = useSafeAreaInsets();

  const [b01Open, setB01Open] = useState(false);
  const [rncInput, setRncInput] = useState('');
  const [cleanRnc, setCleanRnc] = useState('');
  const [b01Saved, setB01Saved] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    setB01Open(false);
    setRncInput('');
    setCleanRnc('');
    setB01Saved(false);
    setToastMsg('');
  }, [order?.id, visible]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  if (!order) return null;

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToastMsg('');
    }, 2200);
  };

  const shortId = String(order.id || '0000').slice(0, 8).toUpperCase();
  const ncfSuffix = deriveNcfSuffix(order.id);
  const baseNcf = order.ncf ? String(order.ncf) : `B02${ncfSuffix}`;
  const ncfNumberTail = baseNcf.replace(/^[A-Z]\d{2}/i, '').slice(-8).padStart(8, '0') || ncfSuffix;
  const effectiveNcf = b01Saved ? `B01${ncfNumberTail}` : baseNcf;

  const date = order.date ? formatDRDate(order.date) : formatDRDate(new Date());
  const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : [];
  const itemsGross = items.reduce(
    (acc, it) => acc + parseNum(it.price) * parseNum(it.quantity ?? it.qty ?? 1),
    0
  );
  const shippingVal = parseNum(order.shippingCost ?? order.shippingFee ?? 0);
  const discountVal = parseNum(order.discount ?? 0);
  const totalPaid =
    order.total != null
      ? parseNum(order.total)
      : order.amount != null
        ? parseNum(order.amount)
        : Math.max(0, itemsGross - discountVal + shippingVal);
  const taxableGross = Math.max(0, totalPaid - shippingVal);
  const subtotalGravado = +(taxableGross / 1.18).toFixed(2);
  const itbis18 = +(taxableGross - subtotalGravado).toFixed(2);

  const statusLower = String(order.status || '').toLowerCase();
  const isPaid =
    order.paymentStatus === 'paid' ||
    ['delivered', 'entregado', 'completed', 'completado'].includes(statusLower);

  const storeName = order.store || 'Marketplace de Schopy';
  const carrierName = order.carrier || 'Caribe Express';
  const shippingObj = order.shipping || {};
  const customerName =
    order.customerName || shippingObj.recipient || shippingObj.fullName || 'Consumidor Final';
  const billedToLabel = b01Saved ? `RNC ${cleanRnc}` : customerName;

  const rawPayMethod = order.paymentMethod || '';
  const payMethodLabel =
    PAYMENT_LABELS[String(rawPayMethod).toLowerCase()] || rawPayMethod || 'No especificado';

  const handleApplyB01 = () => {
    const digits = rncInput.replace(/\D/g, '');
    if (digits.length !== 9 && digits.length !== 11) {
      showToast('Escribe un RNC (9 dígitos) o Cédula (11 dígitos) válido');
      return;
    }
    setCleanRnc(digits);
    setB01Saved(true);
    setB01Open(false);
    showToast('Comprobante actualizado a Crédito Fiscal (B01)');
  };

  const handleShare = async () => {
    try {
      const safeOrderId = escapeHtml(shortId);
      const safeNcf = escapeHtml(effectiveNcf);
      const safeDate = escapeHtml(date);
      const safeStore = escapeHtml(storeName);
      const safeBilledTo = escapeHtml(billedToLabel);
      const safePayMethod = escapeHtml(payMethodLabel);
      const safeCarrier = escapeHtml(carrierName);
      const ncfLabel = b01Saved ? 'Crédito Fiscal (B01)' : 'Consumo (B02)';
      const badgeLabel = isPaid ? 'Pagada' : 'Pendiente';

      const rowsHtml =
        items.length > 0
          ? items
              .map((it, idx) => {
                const qty = parseNum(it.quantity ?? it.qty ?? 1);
                const lineTotal = parseNum(it.price) * qty;
                const meta = [
                  it.vendorName || storeName,
                  `Cant. ${qty}`,
                  it.size ? `Talla ${it.size}` : null,
                  it.variant || null,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return `<tr>
                  <td>${idx + 1}</td>
                  <td><strong>${escapeHtml(it.name || 'Artículo')}</strong><br/><span style="font-size:11px;color:#6E6E76">${escapeHtml(meta)}</span></td>
                  <td style="text-align:right;font-weight:700">${escapeHtml(fmt(lineTotal))}</td>
                </tr>`;
              })
              .join('')
          : '<tr><td colspan="3" style="text-align:center;color:#6E6E76">Sin artículos registrados</td></tr>';

      const discountRowHtml =
        discountVal > 0
          ? `<div class="total-row"><span>Descuento aplicado</span><span style="color:#2A7B56">- ${escapeHtml(fmt(discountVal))}</span></div>`
          : '';

      const htmlContent = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 28px; color: #262629; background: #FFFFFF; }
              .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #B85021; padding-bottom: 14px; margin-bottom: 20px; }
              .title { font-size: 20px; font-weight: 800; color: #262629; }
              .sub { font-size: 12px; color: #55555C; margin-top: 2px; }
              .pill { background: ${isPaid ? '#EDF7F2' : '#FDF6EB'}; color: ${isPaid ? '#2A7B56' : '#A1681F'}; font-size: 11px; font-weight: 700; padding: 5px 12px; border-radius: 50px; }
              .ncf-pill { background: #FDF1EB; color: #963D16; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 50px; display: inline-block; }
              .issuer { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
              .meta { background: #F6F7F9; border: 1px solid #F2F3F6; border-radius: 16px; padding: 14px; margin-bottom: 18px; }
              .meta-grid { display: flex; justify-content: space-between; font-size: 12px; padding: 5px 0; }
              .meta-label { color: #6E6E76; }
              .meta-value { font-weight: 700; color: #262629; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
              th { background: #F6F7F9; color: #262629; text-align: left; padding: 10px; font-size: 12px; border-bottom: 1px solid #E8EAEE; }
              td { padding: 10px; font-size: 13px; border-bottom: 1px solid #F2F3F6; color: #262629; vertical-align: top; }
              .totals { border-top: 1px solid #F2F3F6; padding-top: 12px; }
              .total-row { display: flex; justify-content: space-between; font-size: 13px; color: #55555C; padding: 4px 0; }
              .grand { display: flex; justify-content: space-between; font-size: 18px; font-weight: 800; color: #B85021; border-top: 1px solid #E8EAEE; padding-top: 10px; margin-top: 8px; }
              .footer { margin-top: 24px; text-align: center; font-size: 11px; color: #6E6E76; border-top: 1px solid #F2F3F6; padding-top: 14px; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <div class="title">Factura digital</div>
                <div class="sub">Orden #${safeOrderId} · NCF ${safeNcf}</div>
              </div>
              <span class="pill">${badgeLabel}</span>
            </div>

            <div class="issuer">
              <div>
                <div style="font-size:15px;font-weight:800;color:#262629">Schopy Marketplace RD</div>
                <div style="font-size:11px;color:#6E6E76">RNC 1-32-48910-5 · Santo Domingo · ${safeStore}</div>
              </div>
              <span class="ncf-pill">${ncfLabel}</span>
            </div>

            <div class="meta">
              <div class="meta-grid"><span class="meta-label">Número de NCF</span><span class="meta-value">${safeNcf}</span></div>
              <div class="meta-grid"><span class="meta-label">Fecha de emisión</span><span class="meta-value">${safeDate}</span></div>
              <div class="meta-grid"><span class="meta-label">Facturado a</span><span class="meta-value">${safeBilledTo}</span></div>
              <div class="meta-grid"><span class="meta-label">Método de pago</span><span class="meta-value">${safePayMethod}</span></div>
            </div>

            <table>
              <tr><th>#</th><th>Detalle de artículos</th><th style="text-align:right">Total</th></tr>
              ${rowsHtml}
            </table>

            <div class="totals">
              <div class="total-row"><span>Subtotal gravado</span><span>${escapeHtml(fmt(subtotalGravado))}</span></div>
              <div class="total-row"><span>ITBIS (18% incluido)</span><span>${escapeHtml(fmt(itbis18))}</span></div>
              ${discountRowHtml}
              <div class="total-row"><span>Envío (${safeCarrier})</span><span style="color:#2A7B56">${shippingVal === 0 ? 'Gratis' : escapeHtml(fmt(shippingVal))}</span></div>
              <div class="grand"><span style="color:#262629">${isPaid ? 'Total pagado' : 'Total del pedido'}</span><span>${escapeHtml(fmt(totalPaid))}</span></div>
            </div>

            <div class="footer">
              Comprobante fiscal electrónico emitido por Schopy Marketplace RD.
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent, base64: false });
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir Comprobante PDF',
      });
      showToast('Comprobante listo');
    } catch (error) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.log('Error generating PDF:', error);
      }
      showToast('No se pudo compartir el comprobante');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={s.overlay}>
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.handle} />

          {/* HEADER */}
          <View style={s.header}>
            <View style={s.headerLeft}>
              <TouchableOpacity
                onPress={onClose}
                style={s.backBtn}
                accessibilityRole="button"
                accessibilityLabel="Volver a detalles del envío"
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </TouchableOpacity>
              <View style={s.headerTitleWrap}>
                <Text style={s.headerTitle} numberOfLines={1}>
                  Factura digital
                </Text>
                <Text style={s.headerSub} numberOfLines={1}>
                  Orden #{shortId} · NCF {effectiveNcf}
                </Text>
              </View>
            </View>

            <View
              style={[
                s.statusPill,
                { backgroundColor: isPaid ? colors.successSoft : colors.warningSoft },
              ]}
            >
              <Text
                style={[
                  s.statusPillText,
                  { color: isPaid ? colors.success : colors.warning },
                ]}
              >
                {isPaid ? 'Pagada' : 'Pendiente'}
              </Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.scrollContent}
          >
            {/* CARD 1: COMPROBANTE FISCAL DGII / RD */}
            <View style={s.card}>
              <View style={s.issuerRow}>
                <View style={s.issuerLeft}>
                  <Text style={s.brand} numberOfLines={1}>
                    Schopy Marketplace RD
                  </Text>
                  <Text style={s.brandSub}>RNC 1-32-48910-5 · Santo Domingo</Text>
                </View>

                <View style={s.ncfBadge}>
                  <Text style={s.ncfBadgeText}>
                    {b01Saved ? 'Crédito Fiscal (B01)' : 'Consumo (B02)'}
                  </Text>
                </View>
              </View>

              {/* 2x2 METADATA GRID */}
              <View style={s.metaGrid}>
                <View style={s.metaPairRow}>
                  <View style={s.metaCell}>
                    <Text style={s.metaLabel}>Número de NCF</Text>
                    <Text style={s.metaValue}>{effectiveNcf}</Text>
                  </View>
                  <View style={[s.metaCell, s.metaCellRight]}>
                    <Text style={s.metaLabel}>Fecha de emisión</Text>
                    <Text style={[s.metaValue, s.textRight]}>{date}</Text>
                  </View>
                </View>

                <View style={[s.metaPairRow, s.metaPairDivider]}>
                  <View style={s.metaCell}>
                    <Text style={s.metaLabel}>Facturado a</Text>
                    <Text style={s.metaValue} numberOfLines={1}>
                      {billedToLabel}
                    </Text>
                  </View>
                  <View style={[s.metaCell, s.metaCellRight]}>
                    <Text style={s.metaLabel}>Método de pago</Text>
                    <Text style={[s.metaValue, s.textRight]} numberOfLines={1}>
                      {payMethodLabel}
                    </Text>
                  </View>
                </View>
              </View>

              {/* LINE ITEMS */}
              <View style={s.itemsSection}>
                <Text style={s.sectionTitle}>Detalle de artículos</Text>
                {items.length === 0 ? (
                  <Text style={s.emptyItemsText}>Sin artículos registrados</Text>
                ) : (
                  items.map((item, idx) => {
                    const qty = parseNum(item.quantity ?? item.qty ?? 1);
                    const lineTotal = parseNum(item.price) * qty;
                    const metaText = [
                      item.vendorName || storeName,
                      `Cant. ${qty}`,
                      item.size ? `Talla ${item.size}` : null,
                      item.variant || null,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    return (
                      <View
                        key={item.id ?? idx}
                        style={[s.itemRow, idx === items.length - 1 && s.itemRowLast]}
                      >
                        <View style={s.itemLeft}>
                          <Text style={s.itemName} numberOfLines={1}>
                            {item.name || 'Artículo'}
                          </Text>
                          <Text style={s.itemMeta} numberOfLines={1}>
                            {metaText}
                          </Text>
                        </View>
                        <Text style={s.itemPrice}>{fmt(lineTotal)}</Text>
                      </View>
                    );
                  })
                )}
              </View>

              {/* TAX & TOTAL BREAKDOWN */}
              <View style={s.totalsSection}>
                <View style={s.totalRow}>
                  <Text style={s.totalKey}>Subtotal gravado</Text>
                  <Text style={s.totalVal}>{fmt(subtotalGravado)}</Text>
                </View>
                <View style={s.totalRow}>
                  <Text style={s.totalKey}>ITBIS (18% incluido)</Text>
                  <Text style={s.totalVal}>{fmt(itbis18)}</Text>
                </View>
                {discountVal > 0 && (
                  <View style={s.totalRow}>
                    <Text style={s.totalKey}>Descuento aplicado</Text>
                    <Text style={[s.totalVal, { color: colors.success }]}>
                      - {fmt(discountVal)}
                    </Text>
                  </View>
                )}
                <View style={[s.totalRow, s.totalShippingRow]}>
                  <Text style={s.totalKey}>Envío ({carrierName})</Text>
                  <Text
                    style={[
                      s.totalVal,
                      shippingVal === 0 && { color: colors.success, fontWeight: '700' },
                    ]}
                  >
                    {shippingVal === 0 ? 'Gratis' : fmt(shippingVal)}
                  </Text>
                </View>
                <View style={s.grandRow}>
                  <Text style={s.grandKey}>
                    {isPaid ? 'Total pagado' : 'Total del pedido'}
                  </Text>
                  <Text style={s.grandVal}>{fmt(totalPaid)}</Text>
                </View>
              </View>
            </View>

            {/* CARD 2: CREDITO FISCAL B01 OPCIONAL */}
            <View style={s.card}>
              <View style={s.b01HeaderRow}>
                <View style={s.b01Copy}>
                  <Text style={s.b01Title}>¿Necesitas crédito fiscal (B01)?</Text>
                  <Text style={s.b01Sub}>
                    Agrega tu RNC o Cédula para actualizar el NCF
                  </Text>
                </View>
                <TouchableOpacity
                  style={s.b01ToggleBtn}
                  onPress={() => setB01Open((v) => !v)}
                  activeOpacity={0.85}
                >
                  <Text style={s.b01ToggleText}>
                    {b01Saved ? 'Editar RNC' : 'Agregar RNC'}
                  </Text>
                </TouchableOpacity>
              </View>

              {b01Open && (
                <View style={s.b01Form}>
                  <TextInput
                    style={s.b01Input}
                    value={rncInput}
                    onChangeText={setRncInput}
                    placeholder="Escribe tu RNC o Cédula aquí"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    maxLength={13}
                    accessibilityLabel="RNC o Cédula"
                  />
                  <TouchableOpacity
                    style={s.b01SubmitBtn}
                    onPress={handleApplyB01}
                    activeOpacity={0.85}
                  >
                    <Text style={s.b01SubmitText}>Actualizar comprobante a B01</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* PRIMARY SHARE BUTTON */}
            <TouchableOpacity
              style={s.shareBtn}
              onPress={handleShare}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Compartir comprobante"
            >
              <Ionicons name="share-outline" size={18} color="#FFFFFF" />
              <Text style={s.shareBtnText}>Compartir comprobante</Text>
            </TouchableOpacity>
          </ScrollView>

          {toastMsg ? (
            <View style={s.toastPill} pointerEvents="none">
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
              <Text style={s.toastText}>{toastMsg}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.52)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      maxHeight: '94%',
      paddingTop: 8,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginBottom: 8,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    headerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minWidth: 0,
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
    headerTitleWrap: { flex: 1, minWidth: 0 },
    headerTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
    headerSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    statusPill: {
      borderRadius: 50,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    statusPillText: { fontSize: 11, fontWeight: '700' },

    scrollContent: { padding: 20, gap: 16, paddingBottom: 28 },
    card: {
      borderRadius: 24,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 16,
      gap: 14,
    },
    issuerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 12,
    },
    issuerLeft: { flex: 1, minWidth: 0 },
    brand: { fontSize: 15, fontWeight: '800', color: colors.text },
    brandSub: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    ncfBadge: {
      borderRadius: 50,
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    ncfBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryDark || colors.primary,
    },

    metaGrid: {
      borderRadius: 16,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 12,
      gap: 10,
    },
    metaPairRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    metaPairDivider: {
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      paddingTop: 10,
    },
    metaCell: { flex: 1, gap: 2, minWidth: 0 },
    metaCellRight: { alignItems: 'flex-end' },
    metaLabel: { fontSize: 11, color: colors.textMuted },
    metaValue: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    textRight: { textAlign: 'right' },

    itemsSection: { gap: 8 },
    sectionTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
    emptyItemsText: { fontSize: 12, color: colors.textMuted, paddingVertical: 4 },
    itemRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
    },
    itemRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
    itemLeft: { flex: 1, minWidth: 0, gap: 2 },
    itemName: { fontSize: 13, fontWeight: '600', color: colors.text },
    itemMeta: { fontSize: 11, color: colors.textMuted },
    itemPrice: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },

    totalsSection: { gap: 6, paddingTop: 4 },
    totalRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    totalShippingRow: {
      borderBottomWidth: 1,
      borderBottomColor: colors.borderLight,
      paddingBottom: 10,
    },
    totalKey: { fontSize: 12, color: colors.textSecondary },
    totalVal: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    grandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingTop: 6,
    },
    grandKey: { fontSize: 16, fontWeight: '800', color: colors.text },
    grandVal: {
      fontSize: 20,
      fontWeight: '900',
      color: colors.primary,
      fontVariant: ['tabular-nums'],
    },

    b01HeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    b01Copy: { flex: 1, minWidth: 0, gap: 2 },
    b01Title: { fontSize: 13, fontWeight: '800', color: colors.text },
    b01Sub: { fontSize: 12, color: colors.textMuted },
    b01ToggleBtn: {
      minHeight: 36,
      borderRadius: 50,
      backgroundColor: colors.primaryLight,
      borderWidth: 1,
      borderColor: colors.primaryEdge,
      paddingHorizontal: 14,
      justifyContent: 'center',
      alignItems: 'center',
    },
    b01ToggleText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primaryDark || colors.primary,
    },
    b01Form: {
      gap: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    b01Input: {
      minHeight: 44,
      borderRadius: 16,
      backgroundColor: colors.surfaceDim,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.text,
    },
    b01SubmitBtn: {
      minHeight: 44,
      borderRadius: 50,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    b01SubmitText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },

    shareBtn: {
      minHeight: 48,
      borderRadius: 50,
      backgroundColor: colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    shareBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },

    toastPill: {
      position: 'absolute',
      bottom: 24,
      alignSelf: 'center',
      borderRadius: 50,
      backgroundColor: colors.text,
      paddingHorizontal: 16,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      elevation: 6,
    },
    toastText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  });

export default InvoiceModal;
