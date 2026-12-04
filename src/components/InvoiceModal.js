import React from 'react';
import {
  Modal, View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { escapeHtml } from '../utils/validators';

const PRIMARY = '#FF2D55'; // App main color
const DARK = '#111827';
const GRAY = '#6B7280';
const BORDER = '#E5E7EB';
const BG = '#F9FAFB';

/* ── helpers ── */
const USD_TO_DOP = 59.0;
const parseNum = (val) => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
};
const fmt = (n) => {
  const inDop = parseNum(n) * USD_TO_DOP;
  return `RD$ ${inDop.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
};
const formatDRDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return dateVal;
  return new Intl.DateTimeFormat('es-DO', {
    timeZone: 'America/Santo_Domingo',
    year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  }).format(d);
};
const nowStr = () => formatDRDate(new Date());

const HR = () => <View style={s.hr} />;

/* ════════════════════════════════════════════
   INVOICE MODAL (B2C / Amazon Style)
═══════════════════════════════════════════ */
const InvoiceModal = ({ visible, onClose, order }) => {
  const insets = useSafeAreaInsets();
  if (!order) return null;

  const date = order.date ? formatDRDate(order.date) : nowStr();
  const items = order.items ?? [{ id: '1', name: order.store ?? 'Artículo', qty: order.qty ?? 1, price: order.total ?? 0 }];
  const subtotal = items.reduce((acc, i) => acc + (parseNum(i.price) * parseNum(i.qty || 1)), 0);
  const shipping = 0.00;
  const tax = +(subtotal * 0.07).toFixed(2);
  const total = +(subtotal + shipping + tax).toFixed(2);
  const storeName = order.store ?? 'Vendedor Internacional';

  const handleShare = async () => {
    try {
      const safeOrderId = escapeHtml(order.id);
      const safeDate = escapeHtml(date);
      const safeStore = escapeHtml(storeName);
      const safeCustomer = escapeHtml(order.customerName ?? 'Cliente Schopy');
      const safeAddress = escapeHtml(order.address ?? 'Dirección no especificada');
      const safePhone = escapeHtml(order.phone ?? 'N/A');
      const safePayMethod = escapeHtml(order.paymentMethod ?? 'Tarjeta');
      const isPaid = order.paymentStatus === 'paid';
      const badgeLabel = isPaid ? 'PAGADO ✓' : 'PENDIENTE DE VERIFICACIÓN';
      const payStatusLine = isPaid
        ? '<span style="color:#16A34A">✓ Pago procesado con éxito</span>'
        : '<span style="color:#D97706">⏳ Pago pendiente de verificación</span>';

      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #111827; }
              .header { display: flex; align-items: center; border-bottom: 3px solid #FF2D55; padding-bottom: 16px; margin-bottom: 24px; }
              .brand { font-size: 28px; font-weight: 900; color: #111827; letter-spacing: -1px; }
              .subtitle { font-size: 13px; color: #6B7280; margin-top: 2px; }
              .badge { background: ${isPaid ? '#22C55E' : '#F59E0B'}; color: white; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px; display: inline-block; }
              .meta { background: #F3F4F6; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px; }
              .meta-row { display: flex; justify-content: space-between; font-size: 13px; padding: 4px 0; }
              .meta-label { color: #6B7280; }
              .meta-value { font-weight: 700; color: #111827; }
              .parties { display: flex; gap: 16px; margin-bottom: 20px; }
              .party { flex: 1; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; }
              .party-title { font-size: 10px; font-weight: 800; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
              .party-name { font-size: 14px; font-weight: 800; color: #111827; }
              .party-desc { font-size: 12px; color: #6B7280; margin-top: 2px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
              th { background: #FF2D55; color: white; text-align: left; padding: 10px 12px; font-size: 12px; }
              td { padding: 10px 12px; font-size: 13px; border-bottom: 1px solid #E5E7EB; color: #111827; }
              tr:nth-child(even) td { background: #F9FAFB; }
              .totals { text-align: right; margin-bottom: 20px; }
              .total-row { display: flex; justify-content: flex-end; gap: 80px; font-size: 13px; padding: 4px 0; color: #6B7280; }
              .grand { font-size: 18px; font-weight: 900; color: #FF2D55; border-top: 2px solid #E5E7EB; padding-top: 10px; margin-top: 8px; display: flex; justify-content: flex-end; gap: 40px; }
              .payment { background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 8px; padding: 14px; margin-bottom: 24px; font-size: 13px; color: #111827; }
              .footer { text-align: center; font-size: 11px; color: #9CA3AF; border-top: 1px solid #E5E7EB; padding-top: 20px; line-height: 1.6; }
            </style>
          </head>
          <body>
            <div class="header">
              <div style="flex:1">
                <div class="brand">Schopy</div>
                <div class="subtitle">Resumen de Compra &nbsp;&nbsp; <span class="badge">${badgeLabel}</span></div>
              </div>
            </div>

            <div class="meta">
              <div class="meta-row"><span class="meta-label">Orden N°</span><span class="meta-value">#${safeOrderId}</span></div>
              <div class="meta-row"><span class="meta-label">Fecha</span><span class="meta-value">${safeDate}</span></div>
              <div class="meta-row"><span class="meta-label">Total del pedido</span><span class="meta-value" style="color:#FF2D55">${escapeHtml(fmt(total))}</span></div>
            </div>

            <div class="parties">
              <div class="party">
                <div class="party-title">Vendido por</div>
                <div class="party-name">${safeStore}</div>
                <div class="party-desc">Marketplace de Schopy</div>
              </div>
              <div class="party">
                <div class="party-title">Enviado a</div>
                <div class="party-name">${safeCustomer}</div>
                <div class="party-desc">${safeAddress}</div>
                <div class="party-desc">Tel: ${safePhone}</div>
              </div>
            </div>

            <table>
              <tr><th>#</th><th>Producto</th><th>Cant.</th><th>Precio</th><th>Total</th></tr>
              ${items.map((i, idx) => `<tr><td>${idx+1}</td><td>${escapeHtml(i.name)}</td><td>${parseNum(i.qty || 1)}</td><td>${escapeHtml(fmt(i.price))}</td><td><strong>${escapeHtml(fmt(parseNum(i.price) * parseNum(i.qty || 1)))}</strong></td></tr>`).join('')}
            </table>

            <div class="totals">
              <div class="total-row"><span>Subtotal</span><span>${escapeHtml(fmt(subtotal))}</span></div>
              <div class="total-row"><span>Envío y manejo</span><span>${escapeHtml(fmt(shipping))}</span></div>
              <div class="total-row"><span>Impuestos (7%)</span><span>${escapeHtml(fmt(tax))}</span></div>
              <div class="grand"><span>Total Final</span><span>${escapeHtml(fmt(total))}</span></div>
            </div>

            <div class="payment">
              💳 <strong>Método de pago:</strong> ${safePayMethod}<br/>
              ${payStatusLine}
            </div>

            <div class="footer">
              Gracias por tu compra en Schopy 🎉<br/>
              Este documento es un comprobante electrónico de tu orden.<br/>
              Para soporte visita <strong>www.schopy.com</strong>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent, base64: false });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Compartir Factura PDF' });
    } catch (error) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.log('Error generating PDF:', error);
      }
    }
  };


  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={s.overlay}>
        <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>

          {/* ── Handle ── */}
          <View style={s.handle} />

          {/* ── Toolbar ── */}
          <View style={s.toolbar}>
            <Text style={s.toolbarTitle}>Resumen de Orden</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={handleShare} style={s.closeBtn}>
                <Ionicons name="share-outline" size={22} color={DARK} />
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={s.closeBtn}>
                <Ionicons name="close" size={22} color={DARK} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
            {/* ══════════ PAPER ══════════ */}
            <View style={s.paper}>

              {/* ── HEAD ── */}
              <View style={s.head}>
                <Image
                  source={require('../../assets/icon.png')}
                  style={s.logo}
                  resizeMode="contain"
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel="Logotipo de Schopy"
                  alt="Logotipo de Schopy"
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.brand}>Schopy</Text>
                  <Text style={s.brandSub}>Recibo de Compra</Text>
                </View>
              </View>

              {/* ── INVOICE META ── */}
              <View style={s.metaWrap}>
                <View style={s.metaRow}>
                  <Text style={s.metaLabel}>Orden N°</Text>
                  <Text style={s.metaValue}>#{order.id}</Text>
                </View>
                <View style={s.metaRow}>
                  <Text style={s.metaLabel}>Fecha de pedido</Text>
                  <Text style={s.metaValue}>{date}</Text>
                </View>
                <View style={[s.metaRow, { borderBottomWidth: 0 }]}>
                  <Text style={s.metaLabel}>Total del pedido</Text>
                  <Text style={[s.metaValue, { color: PRIMARY, fontWeight: '800' }]}>{fmt(total)}</Text>
                </View>
              </View>

              <HR />

              {/* ── VENDEDOR / COMPRADOR ── */}
              <View style={s.partiesWrap}>
                <View style={s.partyBox}>
                  <Text style={s.partyTitle}>Vendido por</Text>
                  <Text style={s.partyName}>{storeName}</Text>
                  <Text style={s.partyDesc}>Marketplace de Schopy</Text>
                </View>

                <View style={s.partyBox}>
                  <Text style={s.partyTitle}>Enviado a</Text>
                  <Text style={s.partyName}>{order.customerName ?? 'Cliente Schopy'}</Text>
                  <Text style={s.partyDesc}>{order.address ?? 'Dirección no especificada'}</Text>
                  <Text style={s.partyDesc}>Tel: {order.phone ?? 'N/A'}</Text>
                </View>
              </View>

              <HR />

              {/* ── ITEMS ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Detalles del Pedido</Text>
                {items.map((item, i) => (
                  <View key={item.id ?? i} style={s.itemRow}>
                    <View style={s.itemQtyBox}>
                      <Text style={s.itemQtyText}>{item.qty}x</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemName}>{item.name}</Text>
                      <Text style={s.itemPriceUnit}>{fmt(item.price)} c/u</Text>
                    </View>
                    <Text style={s.itemTotal}>{fmt(parseNum(item.price) * parseNum(item.qty || 1))}</Text>
                  </View>
                ))}
              </View>

              <HR />

              {/* ── TOTALS ── */}
              <View style={s.totalsWrap}>
                <View style={s.totalRow}>
                  <Text style={s.totalKey}>Subtotal de los productos:</Text>
                  <Text style={s.totalVal}>{fmt(subtotal)}</Text>
                </View>
                <View style={s.totalRow}>
                  <Text style={s.totalKey}>Envío y manejo:</Text>
                  <Text style={s.totalVal}>{fmt(shipping)}</Text>
                </View>
                <View style={s.totalRow}>
                  <Text style={s.totalKey}>Impuestos estimados:</Text>
                  <Text style={s.totalVal}>{fmt(tax)}</Text>
                </View>
                <View style={[s.totalRow, { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: BORDER }]}>
                  <Text style={s.grandTotalKey}>Total Final:</Text>
                  <Text style={s.grandTotalVal}>{fmt(total)}</Text>
                </View>
              </View>

              <HR />

              {/* ── PAGO ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Información de Pago</Text>
                <View style={s.paymentBox}>
                  {(() => {
                    const method = order.paymentMethod ?? 'Visa terminada en 4321';
                    const isVisa = method.toLowerCase().includes('visa');
                    const isMaster = method.toLowerCase().includes('master');
                    return (
                      <View style={{ width: 42, height: 28, justifyContent: 'center', alignItems: 'center' }}>
                        {isVisa ? (
                          <View style={{ width: 38, height: 24, backgroundColor: '#1A1F71', borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 }}>VISA</Text>
                          </View>
                        ) : isMaster ? (
                          <View style={{ width: 38, height: 24, backgroundColor: '#222', borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}>
                            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: '#EB001B', position: 'absolute', left: 6 }} />
                            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: '#F79E1B', position: 'absolute', right: 6, opacity: 0.9 }} />
                          </View>
                        ) : (
                          <Ionicons name="card" size={24} color={PRIMARY} />
                        )}
                      </View>
                    );
                  })()}
                  <View style={{ marginLeft: 12 }}>
                    <Text style={s.paymentMethod}>{order.paymentMethod ?? 'Tarjeta'}</Text>
                    <Text style={[s.paymentStatus, order.paymentStatus !== 'paid' && { color: '#D97706' }]}>
                      {order.paymentStatus === 'paid' ? 'Pago procesado con éxito' : 'Pago pendiente de verificación'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* ── FOOTER ── */}
              <View style={s.footer}>
                <Text style={s.footerText}>Gracias por tu compra en Schopy.</Text>
                <Text style={s.footerText}>Para consultas sobre este pedido, contacta directamente al vendedor o visita la sección de Ayuda en la app.</Text>
              </View>

            </View>
          </ScrollView>

          {/* ── CTA ── */}
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <TouchableOpacity style={s.cta} onPress={onClose} activeOpacity={0.85}>
              <Text style={s.ctaLabel}>Cerrar</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
};

/* ════════════════════════════════════════════ STYLES */
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: BG, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%', paddingTop: 8 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', alignSelf: 'center', marginBottom: 12 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16 },
  toolbarTitle: { fontSize: 18, fontWeight: '800', color: DARK },
  closeBtn: { padding: 6, backgroundColor: '#E5E7EB', borderRadius: 20 },

  paper: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },

  head: { flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: '#fff' },
  logo: { width: 40, height: 40, borderRadius: 8 },
  brand: { fontSize: 20, fontWeight: '900', color: DARK, letterSpacing: -0.5 },
  brandSub: { fontSize: 13, color: GRAY, marginTop: 2 },

  metaWrap: { backgroundColor: '#F3F4F6', paddingHorizontal: 20, paddingVertical: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  metaLabel: { fontSize: 13, color: GRAY, fontWeight: '500' },
  metaValue: { fontSize: 13, color: DARK, fontWeight: '700' },

  hr: { height: 1, backgroundColor: BORDER, marginHorizontal: 20, marginVertical: 16 },

  partiesWrap: { paddingHorizontal: 20, gap: 16 },
  partyBox: { flex: 1 },
  partyTitle: { fontSize: 11, fontWeight: '700', color: GRAY, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  partyName: { fontSize: 14, fontWeight: '800', color: DARK, marginBottom: 2 },
  partyDesc: { fontSize: 13, color: GRAY, lineHeight: 18 },

  section: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: DARK, marginBottom: 12 },

  itemRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  itemQtyBox: { backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginRight: 12 },
  itemQtyText: { fontSize: 13, fontWeight: '800', color: DARK },
  itemName: { fontSize: 14, color: DARK, fontWeight: '600', lineHeight: 20 },
  itemPriceUnit: { fontSize: 13, color: GRAY, marginTop: 2 },
  itemTotal: { fontSize: 15, fontWeight: '800', color: DARK, marginLeft: 12 },

  totalsWrap: { paddingHorizontal: 20 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  totalKey: { fontSize: 13, color: GRAY },
  totalVal: { fontSize: 13, color: DARK, fontWeight: '600' },
  grandTotalKey: { fontSize: 16, fontWeight: '800', color: DARK },
  grandTotalVal: { fontSize: 18, fontWeight: '900', color: PRIMARY },

  paymentBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: BORDER },
  paymentMethod: { fontSize: 14, fontWeight: '700', color: DARK },
  paymentStatus: { fontSize: 12, color: '#10B981', fontWeight: '600', marginTop: 2 },

  footer: { backgroundColor: '#F9FAFB', padding: 20, marginTop: 16, borderTopWidth: 1, borderTopColor: BORDER },
  footerText: { fontSize: 12, color: GRAY, textAlign: 'center', lineHeight: 18, marginBottom: 4 },

  cta: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 16, backgroundColor: DARK },
  ctaLabel: { color: '#fff', fontWeight: '800', fontSize: 16 },
});

export default InvoiceModal;
