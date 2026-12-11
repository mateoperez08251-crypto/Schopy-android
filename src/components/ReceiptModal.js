import React from 'react';
import {
  Modal, View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { escapeHtml } from '../utils/validators';
import { computeFiscalDocument, formatRD } from '../domain/orderPricing';

const PRIMARY = '#B85021';
const DARK    = '#262629';
const GRAY    = '#6E6E76';
const BORDER  = '#F2F3F6';
const BG      = '#F6F7F9';

/* ── helpers ── */
const parseNum = (val) => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
};
const fmt = (n) => formatRD(parseNum(n));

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

/* ── Receipt Modal ────────────────────────────────────────────── */
const ReceiptModal = ({ visible, onClose, order }) => {
  const insets = useSafeAreaInsets();
  if (!order) return null;

  const items = order.items ?? [{
    id: '1', name: order.store ?? 'Artículo', qty: order.qty ?? 1, price: order.total ?? 0,
    image: order.image ?? 'https://picsum.photos/100'
  }];
  const fiscalDoc = computeFiscalDocument(order);
  const subtotal = fiscalDoc.subtotal;
  const discount = fiscalDoc.discount;
  const shipping = fiscalDoc.shippingCost;
  const tax = fiscalDoc.taxes;
  const total = fiscalDoc.total;

  const handleShare = async () => {
    try {
      const safeOrderId = escapeHtml(fiscalDoc.shortId);
      const isPaid = fiscalDoc.isPaid;
      const totalLabel = isPaid ? 'TOTAL PAGADO' : 'TOTAL PENDIENTE';

      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: monospace; padding: 20px; color: #111827; background-color: #F9FAFB; text-align: center; }
              .receipt-container { background-color: #fff; padding: 30px; border: 1px dashed #D1D5DB; max-width: 400px; margin: 0 auto; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
              .title { font-size: 22px; font-weight: bold; margin-bottom: 5px; }
              .subtitle { font-size: 14px; color: #6B7280; margin-bottom: 20px; }
              .divider { border-bottom: 1px dashed #D1D5DB; margin: 15px 0; }
              .item { display: flex; justify-content: space-between; font-size: 14px; margin: 10px 0; text-align: left; }
              .item-name { max-width: 70%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
              .total-row { display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; margin-top: 15px; color: #FF2D55; }
              .footer { margin-top: 30px; font-size: 12px; color: #9CA3AF; }
              .barcode { letter-spacing: 5px; font-size: 24px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="receipt-container">
              <div class="title">SCHOPY</div>
              <div class="subtitle">Recibo de Pago #${safeOrderId}</div>
              <div class="divider"></div>
              
              ${items.map(i => `
                <div class="item">
                  <span class="item-name">${parseNum(i.quantity || i.qty || 1)}x ${escapeHtml(i.name)}</span>
                  <span>${escapeHtml(fmt(parseNum(i.price) * parseNum(i.quantity || i.qty || 1)))}</span>
                </div>
              `).join('')}
              
              <div class="divider"></div>
              <div class="item"><span>Subtotal</span><span>${escapeHtml(fmt(subtotal))}</span></div>
              ${discount > 0 ? `<div class="item"><span>Descuento</span><span>- ${escapeHtml(fmt(discount))}</span></div>` : ''}
              <div class="item"><span>Envío</span><span>${shipping === 0 ? 'Gratis' : escapeHtml(fmt(shipping))}</span></div>
              ${tax > 0 ? `<div class="item"><span>Impuestos</span><span>${escapeHtml(fmt(tax))}</span></div>` : ''}
              <div class="divider"></div>
              
              <div class="total-row"><span>${totalLabel}</span><span>${escapeHtml(fmt(total))}</span></div>
              
              <div class="barcode">|||| | || ||||| | |||</div>
              
              <div class="footer">
                ¡Gracias por tu compra!<br>schopy.com
              </div>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Compartir Recibo' });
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
            <Text style={s.toolbarTitle}>Recibo de Pago</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={handleShare} style={s.closeBtn}>
                <Ionicons name="share-outline" size={22} color={DARK} />
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={s.closeBtn}>
                <Ionicons name="close" size={22} color={DARK} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

            {/* ══════════ RECEIPT PAPER ══════════ */}
            <View style={s.paper}>

              {/* ── Brand Header (sin logo) ── */}
              <View style={s.head}>
                <Text style={s.brand}>Schopy Marketplace RD</Text>
              </View>

              <View style={s.divider} />

              {/* ── Resumen ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Resumen</Text>
                
                <View style={s.row}>
                  <Text style={s.label}>ID de pedido:</Text>
                  <Text style={s.val}>{fiscalDoc.orderId}</Text>
                </View>
                <View style={s.row}>
                  <Text style={s.label}>Tiempo de la orden:</Text>
                  <Text style={s.val}>{order.date ? formatDRDate(order.date) : nowStr()}</Text>
                </View>

                {items.map((item, i) => (
                  <View key={item.id ?? i} style={s.itemRow}>
                    <View style={s.itemQtyBox}>
                      <Text style={s.itemQtyText}>{item.quantity || item.qty || 1}x</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemName}>{item.name}</Text>
                      <Text style={s.itemPriceUnit}>{fmt(item.price)} c/u</Text>
                    </View>
                  </View>
                ))}

                <View style={{ height: 12 }} />

                <View style={s.row}>
                  <Text style={s.label}>Subtotal:</Text>
                  <Text style={s.val}>{fmt(subtotal)}</Text>
                </View>
                {discount > 0 && (
                  <View style={s.row}>
                    <Text style={s.label}>Descuento:</Text>
                    <Text style={s.val}>- {fmt(discount)}</Text>
                  </View>
                )}
                <View style={s.row}>
                  <Text style={s.label}>Tarifa de envío:</Text>
                  <Text style={s.val}>{shipping === 0 ? 'Gratis' : fmt(shipping)}</Text>
                </View>
                {tax > 0 && (
                  <View style={s.row}>
                    <Text style={s.label}>Impuesto:</Text>
                    <Text style={s.val}>{fmt(tax)}</Text>
                  </View>
                )}
                
                <View style={[s.row, { marginTop: 8 }]}>
                  <Text style={s.totalLabel}>Total:</Text>
                  <Text style={s.totalVal}>{fmt(total)}</Text>
                </View>
              </View>

              <View style={s.divider} />

              {/* ── Dirección de envío ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Dirección de envío</Text>
                <Text style={s.addressName}>{order.customerName || 'Cliente Schopy'} <Text style={s.addressPhone}>{order.phone || ''}</Text></Text>
                <Text style={s.addressText}>{order.address || 'Dirección no especificada'}</Text>
              </View>

              <View style={s.divider} />

              {/* ── Método de pago ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Método de pago</Text>
                <View style={s.paymentRow}>
                  <View style={s.cardBox}>
                    <Text style={s.cardBrand}>VISA</Text>
                  </View>
                  <View style={s.paymentInfo}>
                    <Text style={s.paymentDate}>Pagado en {order.date ? formatDRDate(order.date) : nowStr()}</Text>
                  </View>
                  <Text style={s.paymentAmount}>{fmt(total)}</Text>
                </View>
              </View>

              <View style={s.divider} />

              {/* ── Detalle del artículo ── */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Detalle del artículo</Text>
                {items.map((item, i) => (
                  <View key={i} style={s.itemRow}>
                    <Image
                      source={{ uri: item.image }}
                      style={s.itemImage}
                      accessible={true}
                      accessibilityRole="image"
                      accessibilityLabel={item.name || 'Artículo del recibo'}
                      alt={item.name || 'Artículo del recibo'}
                    />
                    <View style={s.itemInfo}>
                      <Text style={s.itemName} numberOfLines={2}>{item.name}</Text>
                      <Text style={s.itemSub} numberOfLines={1}>{order.store ?? 'Tienda de accesorios'}</Text>
                      <View style={s.itemBottom}>
                        <Text style={s.itemPrice}>{fmt(item.price)}</Text>
                        <Text style={s.itemQty}>x{item.quantity || item.qty || 1}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              <View style={s.divider} />

              {/* ── Disclaimer ── */}
              <View style={[s.section, { paddingBottom: 20 }]}>
                <Text style={s.disclaimer}>Cosas a tener en cuenta:{'\n'}
Los artículos son vendidos por un vendedor externo, no Schopy. Para obtener más información sobre el vendedor, consulte en línea o en la aplicación de Schopy.{'\n'}
El impuesto de importación, los derechos y las tasas pueden ser aplicables a la importación. Esto dependerá de las políticas fiscales y aduaneras del país de destino.</Text>
              </View>

            </View>
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:   { backgroundColor: BG, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%', paddingTop: 8 },
  handle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 8 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14, backgroundColor: BG },
  toolbarTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  closeBtn: { padding: 4 },
  scroll: { paddingBottom: 20 },

  paper: { backgroundColor: '#fff' },
  divider: { height: 8, backgroundColor: BG },

  /* Head */
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  logo: { width: 36, height: 36, borderRadius: 8 },
  brand: { fontSize: 18, fontWeight: '600', color: PRIMARY },

  /* Sections */
  section: { padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: DARK, marginBottom: 16 },
  
  /* Rows */
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label: { fontSize: 13, color: GRAY },
  val: { fontSize: 13, color: DARK },
  totalLabel: { fontSize: 15, fontWeight: '700', color: DARK },
  totalVal: { fontSize: 15, fontWeight: '800', color: DARK },

  /* Address */
  addressName: { fontSize: 14, fontWeight: '600', color: DARK, marginBottom: 4 },
  addressPhone: { fontWeight: '400', color: GRAY },
  addressText: { fontSize: 13, color: GRAY, lineHeight: 18 },

  /* Payment */
  paymentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardBox: { borderWidth: 1, borderColor: '#eee', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  cardBrand: { fontSize: 12, fontWeight: '800', color: '#1a1f71', fontStyle: 'italic' },
  paymentInfo: { flex: 1 },
  paymentDate: { fontSize: 12, color: GRAY },
  paymentAmount: { fontSize: 14, fontWeight: '700', color: DARK },

  /* Item */
  itemRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  itemImage: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#f0f0f0' },
  itemInfo: { flex: 1, justifyContent: 'space-between' },
  itemName: { fontSize: 13, color: DARK, lineHeight: 18 },
  itemSub: { fontSize: 12, color: '#888' },
  itemBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: DARK },
  itemQty: { fontSize: 13, fontWeight: '600', color: DARK },

  /* Disclaimer */
  disclaimer: { fontSize: 12, color: '#888', lineHeight: 18 },
});

export default ReceiptModal;
