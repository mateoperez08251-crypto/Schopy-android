import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Share,
  Animated,
  Modal,
} from 'react-native';
import { sanitizeRouteId, sanitizeRouteText } from '../utils/safeLinking';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTheme } from "../theme/ThemeProvider";
import { useStore } from '../store/useStore';
import ConfirmModal from '../components/ConfirmModal';
import InvoiceModal from '../components/InvoiceModal';
import ReceiptModal from '../components/ReceiptModal';
import RefundDecisionModal from '../components/RefundDecisionModal';

const parseNum = (val) => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
};

const formatDRDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return dateVal; // fallback for strings like "30 abr"
  return new Intl.DateTimeFormat('es-DO', {
    timeZone: 'America/Santo_Domingo',
    year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  }).format(d);
};
/** Formatea el ID de pedido con las iniciales de la app: SCH-XXXXXX */
const formatOrderId = (rawId) => {
  if (!rawId) return 'SCH-000000';
  const clean = String(rawId).replace(/[^a-zA-Z0-9]/g, '');
  const suffix = clean.slice(-6).toUpperCase().padStart(6, '0');
  return `SCH-${suffix}`;
};

const amazonMapStyle = [
  {"elementType": "geometry", "stylers": [{"color": "#f5f5f5"}]},
  {"elementType": "labels.icon", "stylers": [{"visibility": "off"}]},
  {"elementType": "labels.text.fill", "stylers": [{"color": "#616161"}]},
  {"elementType": "labels.text.stroke", "stylers": [{"color": "#f5f5f5"}]},
  {"featureType": "administrative.land_parcel", "elementType": "labels.text.fill", "stylers": [{"color": "#bdbdbd"}]},
  {"featureType": "poi", "elementType": "geometry", "stylers": [{"color": "#eeeeee"}]},
  {"featureType": "poi", "elementType": "labels.text.fill", "stylers": [{"color": "#757575"}]},
  {"featureType": "poi.park", "elementType": "geometry", "stylers": [{"color": "#e5e5e5"}]},
  {"featureType": "poi.park", "elementType": "labels.text.fill", "stylers": [{"color": "#9e9e9e"}]},
  {"featureType": "road", "elementType": "geometry", "stylers": [{"color": "#ffffff"}]},
  {"featureType": "road.arterial", "elementType": "labels.text.fill", "stylers": [{"color": "#757575"}]},
  {"featureType": "road.highway", "elementType": "geometry", "stylers": [{"color": "#dadada"}]},
  {"featureType": "road.highway", "elementType": "labels.text.fill", "stylers": [{"color": "#616161"}]},
  {"featureType": "road.local", "elementType": "labels.text.fill", "stylers": [{"color": "#9e9e9e"}]},
  {"featureType": "transit.line", "elementType": "geometry", "stylers": [{"color": "#e5e5e5"}]},
  {"featureType": "transit.station", "elementType": "geometry", "stylers": [{"color": "#eeeeee"}]},
  {"featureType": "water", "elementType": "geometry", "stylers": [{"color": "#c9c9c9"}]},
  {"featureType": "water", "elementType": "labels.text.fill", "stylers": [{"color": "#9e9e9e"}]}
];

// ─── Tracking Banner (estilo foto adjunta) ─────────────────────────────────
const TrackingBanner = ({ status, orderId, date }) => {
  const {
    colors: colors
  } = useTheme();
  const tbStyles = getTbStyles(colors);

  const isShipping = status === 'shipping';
  const isDelivered = status === 'delivered';

  const steps = ['Confirmado', 'Preparando', 'En camino', 'Entregado'];
  const stepIndex = isDelivered ? 3 : isShipping ? 2 : 1;

  return (
    <View style={tbStyles.container}>
      <View style={tbStyles.row}>
        <View style={tbStyles.iconBox}>
          <Ionicons name={isDelivered ? 'checkmark-circle' : 'car'} size={28} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={tbStyles.title}>
            Pedido {formatOrderId(orderId)}{' '}
            {isDelivered ? 'entregado' : isShipping ? 'en camino' : 'en proceso'}
          </Text>
          <Text style={tbStyles.subtitle}>
            {isDelivered
              ? 'Tu pedido fue entregado exitosamente'
              : isShipping
              ? `Llegada estimada: ${date || 'Pronto'}`
              : 'Preparando tu pedido'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.8)" />
      </View>
      {/* Progress bar */}
      <View style={tbStyles.progressRow}>
        {steps.map((s, i) => {
          return (
            <React.Fragment key={s}>
              <View style={[tbStyles.step, i <= stepIndex && tbStyles.stepActive]}>
                <View style={[tbStyles.dot, i <= stepIndex && tbStyles.dotActive]} />
                <Text style={tbStyles.stepLabel}>{s}</Text>
              </View>
              {i < steps.length - 1 && (
                <View style={[tbStyles.line, i < stepIndex && tbStyles.lineActive]} />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const getTbStyles = colors => StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#fff', fontWeight: '700', fontSize: 15, marginBottom: 2 },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  step: { alignItems: 'center', width: 60 },
  stepActive: {},
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.35)',
    marginBottom: 4,
  },
  dotActive: { backgroundColor: '#fff' },
  stepLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 10, textAlign: 'center' },
  line: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginTop: 4,
    borderRadius: 2,
  },
  lineActive: { backgroundColor: '#fff' },
});

// ─── Collapsible Section ───────────────────────────────────────────────────
const CollapsibleSection = ({ title, icon, children, defaultOpen = false }) => {
  const {
    colors: colors
  } = useTheme();
  const cs = getCs(colors);

  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={cs.container}>
      <TouchableOpacity style={cs.header} onPress={() => setOpen(!open)} activeOpacity={0.7}>
        <View style={cs.titleRow}>
          {icon && <Ionicons name={icon} size={20} color={colors.text} />}
          <Text style={cs.title}>{title}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </TouchableOpacity>
      {open && <View style={cs.body}>{children}</View>}
    </View>
  );
};

const getCs = colors => StyleSheet.create({
  container: { backgroundColor: colors.surface, marginBottom: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: { fontWeight: '600', fontSize: 15, color: colors.text },
  body: { paddingHorizontal: 16, paddingBottom: 16 },
});

// ─── PDF Mini Banner ───────────────────────────────────────────────────────
const PdfBanner = ({ orderId, onPress }) => {
  const { colors } = useTheme();
  const pdfS = getPdfS(colors);

  return (
    <TouchableOpacity style={pdfS.container} activeOpacity={0.8} onPress={onPress}>
      <View style={pdfS.icon}>
        <Ionicons name="document-text-outline" size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={pdfS.label}>Factura</Text>
        <Text style={pdfS.sub} numberOfLines={1}>Ver PDF</Text>
      </View>
    </TouchableOpacity>
  );
};

const getPdfS = colors => StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryEdge,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '600', fontSize: 13, color: colors.text },
  sub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
});

// ─── Action Buttons Row ────────────────────────────────────────────────────
const ActionButtons = ({ status, onReturn, onBuyAgain, onReview, onTrack, onDetails }) => {
  const {
    colors: colors
  } = useTheme();
  const abS = getAbS(colors);

  const buttons =
    status === 'delivered'
      ? [
          { label: 'Devolución/\nReembolso', icon: 'refresh-outline', onPress: onReturn, outline: true },
          { label: 'Comprar\nde nuevo', icon: 'cart-outline', onPress: onBuyAgain, outline: true },
          { label: 'Dejar una\nreseña', icon: 'star-outline', onPress: onReview, primary: true },
        ]
      : status === 'shipping'
      ? [
          { label: 'Devolución/\nReembolso', icon: 'refresh-outline', onPress: onReturn, outline: true },
          { label: 'Rastrear\npedido', icon: 'location-outline', onPress: onTrack, primary: true },
        ]
      : [
          { label: 'Cancelar/\nReembolso', icon: 'refresh-outline', onPress: onReturn, outline: true },
          { label: 'Detalles', icon: 'information-circle-outline', onPress: onDetails, primary: true }
        ];

  return (
    <View style={abS.row}>
      {buttons.map(b => {
        return (
          <TouchableOpacity
            key={b.label}
            style={[abS.btn, b.primary && abS.btnPrimary, b.outline && abS.btnOutline]}
            onPress={b.onPress}
            activeOpacity={0.8}
          >
            <Ionicons
              name={b.icon}
              size={20}
              color={b.primary ? '#fff' : colors.primary}
            />
            <Text style={[abS.label, b.primary && abS.labelPrimary]}>{b.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const getAbS = colors => StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  btn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 12,
    gap: 6,
    backgroundColor: colors.surface,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1.5, borderColor: colors.primary },
  label: { fontSize: 11, fontWeight: '600', color: colors.primary, textAlign: 'center' },
  labelPrimary: { color: '#fff' },
});

// ─── Recommended Product Card ──────────────────────────────────────────────
const RECO = [
  { id: 'r1', name: 'Base de maquillaje HD', price: 24.99, image: 'https://picsum.photos/seed/reco1/200/200' },
  { id: 'r2', name: 'Paleta de sombras PRO', price: 19.99, image: 'https://picsum.photos/seed/reco2/200/200' },
  { id: 'r3', name: 'Labial mate intense', price: 12.99, image: 'https://picsum.photos/seed/reco3/200/200' },
];

const RecoCard = ({ item, onAdd, onPress }) => {
  const {
    colors: colors
  } = useTheme();
  const rcS = getRcS(colors);

  return (
    <TouchableOpacity style={rcS.card} activeOpacity={0.85} onPress={onPress}>
      {item.image && (typeof item.image === 'string' ? item.image : item.image[0]) ? (
        <Image
          source={{ uri: typeof item.image === 'string' ? item.image : item.image[0] }}
          style={rcS.img}
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel={item.name || 'Producto recomendado'}
          alt={item.name || 'Producto recomendado'}
        />
      ) : (
        <View style={[rcS.img, { backgroundColor: '#eee' }]} />
      )}
      <Text style={rcS.name} numberOfLines={2}>{item.name}</Text>
      <Text style={rcS.price}>${(item.price || 0).toFixed(2)}</Text>
      <TouchableOpacity style={rcS.addBtn} activeOpacity={0.8} onPress={onAdd}>
        <Text style={rcS.addLabel}>Agregar</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const getRcS = colors => StyleSheet.create({
  card: {
    width: 140,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    marginRight: 10,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  img: { width: '100%', height: 110, borderRadius: 8, marginBottom: 8 },
  name: { fontSize: 12, fontWeight: '500', color: colors.text, marginBottom: 4 },
  price: { fontSize: 14, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  addLabel: { color: '#fff', fontWeight: '700', fontSize: 12 },
});

// ─── Main Screen ───────────────────────────────────────────────────────────
const OrderDetailScreen = ({ navigation, route }) => {
  const {
    colors: colors
  } = useTheme();
  const tbStyles = getTbStyles(colors);
  const s = getS(colors);
  const rcS = getRcS(colors);
  const abS = getAbS(colors);
  const pdfS = getPdfS(colors);

  const cs = getCs(colors);

  const insets = useSafeAreaInsets();
  const rawOrder = route?.params?.order;
  const order = rawOrder && typeof rawOrder === 'object'
    ? {
        ...rawOrder,
        id: sanitizeRouteId(rawOrder.id) || rawOrder.id,
        store: sanitizeRouteText(rawOrder.store, 80) || 'Tienda en Schopy',
      }
    : {
    id: 'A4821',
    status: 'shipping',
    total: 45.98,
    qty: 2,
    date: '30 abr',
    store: 'YUEZE MAKEUP',
    image: 'https://picsum.photos/seed/makeup/200/200',
    items: [
      { id: 'i1', name: 'Labial Rojo Pasión 24H', qty: 1, price: 22.99, image: 'https://picsum.photos/seed/lip/200/200' },
      { id: 'i2', name: 'Base líquida HD Matte', qty: 1, price: 22.99, image: 'https://picsum.photos/seed/base/200/200' },
    ],
    address: 'Calle 45 #12-34, Santo Domingo, RD',
  };

  const addToCart = useStore((s) => s.addToCart);
  const getRecommendations = useStore((s) => s.getRecommendations);
  const products = useStore((s) => s.products);
  const recommendations = getRecommendations ? getRecommendations() : (products || []);
  
  const [modalConfig, setModalConfig] = useState(null);
  const [trackingVisible, setTrackingVisible] = useState(false);
  const [invoiceVisible, setInvoiceVisible] = useState(false);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [refundModalVisible, setRefundModalVisible] = useState(false);

  const handleBuyAgain = () => {
    order.items.forEach(item => {
      addToCart(item.id, item.size || 'M', item.qty);
    });
    setModalConfig({
      title: '¡Listo!',
      message: 'Los productos se han añadido a tu carrito.',
      options: [{ text: 'Ver Carrito', style: 'primary', onPress: () => { setModalConfig(null); navigation.navigate('Cart'); } }, { text: 'OK', style: 'outline', onPress: () => setModalConfig(null) }]
    });
  };



  const handleAddReco = (item) => {
    addToCart(item.id, 'M', 1);
    setModalConfig({
      title: 'Añadido',
      message: `${item.name} se añadió a tu carrito.`,
      options: [{ text: 'OK', style: 'primary', onPress: () => setModalConfig(null) }]
    });
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: `Mira mi pedido #${order.id} en Schopy.` });
    } catch {}
  };

  const handleSupport = () => {
    // OrderDetailScreen vive en el stack raíz pero puede ser llamado desde
    // dentro de una Tab, por lo que usamos getParent para asegurarnos
    const rootNav = navigation.getParent() ?? navigation;
    rootNav.navigate('Support');
  };

  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Detalle del pedido</Text>
        <TouchableOpacity style={s.iconBtn} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Order ID + Status pill */}
        <View style={s.orderIdRow}>
          <View>
            <Text style={s.orderIdLabel}>Pedido {formatOrderId(order.id)}</Text>
            <Text style={s.orderDate}>Realizado el {formatDRDate(order.date)}</Text>
          </View>
          <View style={[s.pill, order.status === 'delivered' && s.pillGreen, (order.status === 'processing' || order.status === 'pending') && s.pillGray]}>
            <Text style={s.pillText}>
              {order.status === 'delivered' ? 'Entregado' : order.status === 'shipping' ? 'En camino' : 'Procesando'}
            </Text>
          </View>
        </View>

        {/* Tracking Banner */}
        <TrackingBanner status={order.status} orderId={order.id} date={order.date} />

        {/* Address (collapsible) */}
        <CollapsibleSection title="Dirección de entrega" icon="location-outline" defaultOpen={false}>
          <Text style={s.addressText}>{order.address}</Text>
          <Text style={s.addressSub}>Artículo pendiente de entrega</Text>
        </CollapsibleSection>

        {/* Items (collapsible) */}
        <CollapsibleSection title={`Artículos comprados (${order.qty})`} icon="cube-outline" defaultOpen={true}>
          {(order.items ?? [{ id: '1', name: order.store, qty: order.qty, price: order.total, image: order.image }]).map(item => {
            return (
              <View key={item.id} style={{ marginBottom: 16 }}>
                <TouchableOpacity 
                  style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 8, gap: 4 }}
                  onPress={() => navigation.navigate('StoreProfile', { storeId: item.storeId || order.storeId || '1', storeName: item.store || order.store })}
                >
                  <Ionicons name="storefront-outline" size={14} color={colors.primary} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary }}>Visitar Vendedor</Text>
                </TouchableOpacity>
                <View style={s.itemRow}>
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      style={s.itemImg}
                      accessible={true}
                      accessibilityRole="image"
                      accessibilityLabel={item.name || 'Artículo comprado'}
                      alt={item.name || 'Artículo comprado'}
                    />
                  ) : (
                    <View style={[s.itemImg, { backgroundColor: '#eee' }]} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemName} numberOfLines={2}>{item.name}</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>{item.attributes || 'Color: Aleatorio, Talla: M'}</Text>
                    <Text style={s.itemQty}>Cantidad: {parseNum(item.qty || 1)}</Text>
                  </View>
                  <Text style={s.itemPrice}>${parseNum(item.price).toFixed(2)}</Text>
                </View>
              </View>
            );
          })}
        </CollapsibleSection>


        {/* PDF banner & Receipt Banner */}
        <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginBottom: 8, gap: 8 }}>
          <PdfBanner orderId={order.id} onPress={() => setInvoiceVisible(true)} />
          
          <TouchableOpacity 
            style={[getPdfS(colors).container, { backgroundColor: 'rgba(255, 45, 85, 0.08)', borderColor: 'rgba(255, 45, 85, 0.2)' }]} 
            activeOpacity={0.8} 
            onPress={() => setReceiptVisible(true)}
          >
            <View style={[getPdfS(colors).icon, { backgroundColor: 'rgba(255, 45, 85, 0.15)' }]}>
              <Ionicons name="receipt-outline" size={18} color="#FF2D55" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={getPdfS(colors).label}>Recibo</Text>
              <Text style={getPdfS(colors).sub} numberOfLines={1}>Ver resumen</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Action Buttons */}
        <ActionButtons
          status={order.status}
          onReturn={() => setRefundModalVisible(true)}
          onBuyAgain={handleBuyAgain}
          onReview={() => {}}
          onTrack={() => setTrackingVisible(true)}
          onDetails={() => setReceiptVisible(true)}
        />

        {/* More info (collapsible) */}
        <CollapsibleSection title="Más información del pedido" icon="information-circle-outline">
          {(() => {
            const itemsList = order.items ?? [{ price: order.total, qty: order.qty }];
            const subtotal = itemsList.reduce((acc, i) => acc + (parseNum(i.price) * parseNum(i.qty || 1)), 0);
            const tax = subtotal * 0.07;
            const finalTotal = subtotal + tax;

            return [
              ['Vendido por', order.store],
              ['Método de pago', 'Tarjeta •••• 4321'],
              ['Subtotal del pedido', `$${subtotal.toFixed(2)}`],
              ['Impuestos (7%)', `$${tax.toFixed(2)}`],
              ['Envío', 'Gratis'],
              ['Total final', `$${finalTotal.toFixed(2)}`],
            ].map(([k, v]) => {
              return (
                <View key={k} style={s.infoRow}>
                  <Text style={s.infoKey}>{k}</Text>
                  <Text style={[s.infoVal, k === 'Total final' && { color: colors.primary, fontSize: 16 }]}>{v}</Text>
                </View>
              );
            });
          })()}
        </CollapsibleSection>

        {/* Policies Banners */}
        <View style={s.policiesContainer}>
          <TouchableOpacity style={[s.policyBanner, { backgroundColor: colors.surface }]} onPress={() => navigation.navigate('Policies', { section: 'returns' })}>
            <View style={s.policyIconBox}>
              <Ionicons name="return-down-back-outline" size={24} color={colors.primary} />
            </View>
            <View style={s.policyTextContainer}>
              <Text style={[s.policyTitle, { color: colors.text }]}>Política de Devoluciones</Text>
              <Text style={s.policyDesc}>Tienes hasta 30 días para solicitar devoluciones de forma fácil y rápida si no estás satisfecho.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
          
          <TouchableOpacity style={[s.policyBanner, { backgroundColor: colors.surface }]} onPress={() => navigation.navigate('Policies', { section: 'shipping' })}>
            <View style={s.policyIconBox}>
              <Ionicons name="flash-outline" size={24} color={colors.primary} />
            </View>
            <View style={s.policyTextContainer}>
              <Text style={[s.policyTitle, { color: colors.text }]}>Envíos y Entrega Rápida</Text>
              <Text style={s.policyDesc}>Procesamos tu orden en 24 horas con tiempos de entrega rápidos garantizados a tu puerta.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={[s.policyBanner, { backgroundColor: colors.surface }]} onPress={() => navigation.navigate('Policies', { section: 'payments' })}>
            <View style={s.policyIconBox}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.primary} />
            </View>
            <View style={s.policyTextContainer}>
              <Text style={[s.policyTitle, { color: colors.text }]}>Pagos 100% Seguros</Text>
              <Text style={s.policyDesc}>Tus datos están encriptados. Múltiples métodos de pago con protección antifraude.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Recommended */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Artículos recomendados</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {recommendations.slice(0, 5).map(r => {
              return <RecoCard key={r.id} item={r} onAdd={() => handleAddReco(r)} onPress={() => navigation.push('Detail', { product: r })} />;
            })}
          </ScrollView>
        </View>

        {/* Support button */}
        <TouchableOpacity style={s.supportBtn} onPress={handleSupport} activeOpacity={0.85}>
          <Ionicons name="chatbubbles-outline" size={20} color={colors.primary} />
          <Text style={s.supportLabel}>Contactar Soporte</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* TRACKING MODAL */}
      <Modal visible={trackingVisible} animationType="slide" transparent>
        <View style={[s.modalOverlay, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20, paddingHorizontal: 16 }]}>
          <View style={[s.trackingModal, { paddingBottom: 20 }]}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Rastreo detallado</Text>
              <TouchableOpacity onPress={() => setTrackingVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView contentContainerStyle={s.timeline} showsVerticalScrollIndicator={false}>
              {/* ETA & Status Block */}
              <View style={{ backgroundColor: colors.primary + '15', padding: 16, borderRadius: 16, marginBottom: 24 }}>
                 <Text style={{ fontSize: 14, color: colors.primary, fontWeight: '600', marginBottom: 4 }}>
                    {order.status === 'delivered' ? 'Entregado' : order.status === 'shipping' ? 'En camino' : 'Llegada Estimada'}
                 </Text>
                 <Text style={{ fontSize: 22, color: colors.primary, fontWeight: '800' }}>
                    {order.status === 'delivered' ? formatDRDate(order.date) : `Aprox: ${formatDRDate(order.date)}`}
                 </Text>
                 <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>
                    {order.status === 'delivered' 
                      ? 'El pedido fue entregado en tu dirección.' 
                      : order.status === 'shipping'
                      ? 'Tu pedido está en manos de la paquetería y va en camino.'
                      : 'Estamos preparando tu paquete en el almacén.'}
                 </Text>
              </View>

              {/* Real Map */}
              <View style={{ height: 220, borderRadius: 16, marginBottom: 24, overflow: 'hidden', borderWidth: 1, borderColor: colors.border + '50' }}>
                 <MapView 
                    style={{ flex: 1 }}
                    customMapStyle={amazonMapStyle}
                    initialRegion={{
                      latitude: 18.48455,
                      longitude: -69.9326,
                      latitudeDelta: 0.012,
                      longitudeDelta: 0.012,
                    }}
                 >
                    {/* Línea de ruta simulada */}
                    <Polyline
                      coordinates={[
                        { latitude: 18.4830, longitude: -69.9340 },
                        { latitude: 18.4845, longitude: -69.9325 },
                        { latitude: 18.4861, longitude: -69.9312 }
                      ]}
                      strokeColor={colors.primary}
                      strokeWidth={4}
                      lineDashPattern={[6, 4]}
                    />

                    {/* Ubicación del cliente */}
                    <Marker coordinate={{ latitude: 18.4861, longitude: -69.9312 }}>
                      <View style={{ backgroundColor: '#fff', padding: 6, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 }}>
                        <Ionicons name="home" size={20} color={colors.text} />
                      </View>
                    </Marker>
                    
                    {/* Ubicación del Repartidor */}
                    <Marker coordinate={{ latitude: 18.4830, longitude: -69.9340 }}>
                      <View style={{ backgroundColor: colors.primary, padding: 8, borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5, elevation: 6 }}>
                        <Ionicons name="cube" size={22} color="#fff" />
                      </View>
                    </Marker>
                 </MapView>
              </View>

              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 16 }}>Historial de seguimiento</Text>
              {[
                { time: '02:30 p.m.', title: 'Salida del Centro Logístico', sub: 'Santo Domingo Este', active: true },
                { time: '11:15 a.m.', title: 'Paquete procesado', sub: 'Hub Schopy Principal', active: true },
                { time: '09:00 a.m.', title: 'Pedido confirmado', sub: 'Pago recibido correctamente', active: true },
                { time: 'Ayer', title: 'Orden recibida', sub: 'Estamos preparando tu paquete', active: true },
              ].map((step, i) => {
                return (
                  <View key={i} style={s.timelineItem}>
                    <View style={s.timelineLeft}>
                      <Text style={s.timelineTime}>{step.time}</Text>
                      <View style={[s.timelineDot, step.active && s.dotPrimary]} />
                      {i < 3 && <View style={s.timelineLine} />}
                    </View>
                    <View style={s.timelineRight}>
                      <Text style={[s.timelineTitle, step.active && s.textActive]}>{step.title}</Text>
                      <Text style={s.timelineSub}>{step.sub}</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
            
            <TouchableOpacity style={s.closeBtn} onPress={() => setTrackingVisible(false)}>
              <Text style={s.closeBtnLabel}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <InvoiceModal
        visible={invoiceVisible}
        onClose={() => setInvoiceVisible(false)}
        order={order}
      />
      <ReceiptModal
        visible={receiptVisible}
        onClose={() => setReceiptVisible(false)}
        order={order}
      />
      <ConfirmModal
        visible={!!modalConfig}
        title={modalConfig?.title}
        message={modalConfig?.message}
        options={modalConfig?.options || []}
        onClose={() => setModalConfig(null)}
      />
      <RefundDecisionModal
        visible={refundModalVisible}
        onClose={() => setRefundModalVisible(false)}
        onReceived={() => {
          setRefundModalVisible(false);
          navigation.navigate('ReturnRequestScreen', { order });
        }}
        onNotReceived={() => {
          setRefundModalVisible(false);
          navigation.navigate('CancelRequestScreen', { order });
        }}
      />
    </SafeAreaView>
  );
};

const getS = colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontWeight: '700', fontSize: 16, color: colors.text },
  orderIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  orderIdLabel: { fontWeight: '700', fontSize: 17, color: colors.text },
  orderDate: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  pill: {
    backgroundColor: '#FF8C00',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillGreen: { backgroundColor: '#22c55e' },
  pillGray: { backgroundColor: '#94a3b8' },
  pillText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  addressText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  addressSub: { fontSize: 12, color: colors.primary, marginTop: 6, fontWeight: '600' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemImg: { width: 56, height: 56, borderRadius: 10 },
  itemName: { fontSize: 13, color: colors.text, fontWeight: '500' },
  itemQty: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  itemPrice: { fontWeight: '700', fontSize: 14, color: colors.text },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoKey: { fontSize: 14, color: colors.textMuted },
  infoVal: { fontSize: 14, color: colors.text, fontWeight: '600' },
  section: { paddingVertical: 16, backgroundColor: colors.surface, marginBottom: 8 },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 15,
    color: colors.text,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  supportLabel: { fontWeight: '700', fontSize: 14, color: colors.primary },
  
  policiesContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  policyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  policyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  policyTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  policyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  policyDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
  trackingModal: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  timeline: { paddingVertical: 10 },
  timelineItem: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  timelineLeft: { alignItems: 'center', width: 50 },
  timelineTime: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.border, marginTop: 4 },
  dotPrimary: { backgroundColor: colors.primary },
  timelineLine: { width: 2, flex: 1, backgroundColor: colors.border, marginTop: 4 },
  timelineRight: { flex: 1 },
  timelineTitle: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  textActive: { color: colors.text },
  timelineSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  closeBtn: { backgroundColor: colors.surfaceDim, paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  closeBtnLabel: { fontWeight: '700', color: colors.text },
});

export default OrderDetailScreen;
