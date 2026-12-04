import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import { useTheme } from "../theme/ThemeProvider";
import EmptyState from '../components/EmptyState';
import GuaranteeBanner from '../components/GuaranteeBanner';
import ConfirmModal from '../components/ConfirmModal';
import RefundDecisionModal from '../components/RefundDecisionModal';
import { SkeletonOrderList } from '../components/Skeleton';
import { useDebounce } from '../hooks/useDebounce';

const STATUSES = [
  { id: 'all', label: 'Todos' },
  { id: 'pending', label: 'Procesando' },
  { id: 'shipping', label: 'Enviado' },
  { id: 'delivered', label: 'Entregado' },
  { id: 'returns', label: 'Devolución' },
];

const StatusTab = ({ label, active, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.tab, active && styles.tabActive]}
    >
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
};

const ActionBtn = ({ variant, label, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const v = styles[`btn_${variant}`];
  const t = styles[`btnLabel_${variant}`];
  return (
    <TouchableOpacity style={[styles.actionBtn, v]} onPress={onPress} activeOpacity={0.85}>
      <Text style={[styles.actionLabel, t]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const OrderActions = ({ status, onTrack, onSupport, onBuyAgain, onReview, onReturn, onCancel, onMore }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.actionsWrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.actionButtonsScroll}
        nestedScrollEnabled
      >
        <TouchableOpacity style={styles.moreBtn} activeOpacity={0.7} onPress={onMore}>
          <Text style={styles.moreText}>···</Text>
        </TouchableOpacity>

        {status === 'delivered' && (
          <>
            <ActionBtn variant="outline" label="Devolución/Reembolso" onPress={onReturn} />
            <ActionBtn variant="outline_primary" label="Comprar de nuevo" onPress={onBuyAgain} />
            <ActionBtn variant="primary" label="Dejar una reseña" onPress={onReview} />
          </>
        )}
        {status === 'shipping' && (
          <>
            <ActionBtn variant="outline" label="Devolución/Reembolso" onPress={onReturn} />
            <ActionBtn variant="outline" label="Rastreo" onPress={onTrack} />
            <ActionBtn variant="primary" label="Contactar Soporte" onPress={onSupport} />
          </>
        )}
        {(status === 'pending' || status === 'processing') && (
           <>
             <ActionBtn variant="outline" label="Cancelar/Reembolso" onPress={onReturn} />
           </>
        )}
      </ScrollView>
    </View>
  );
};

const OrderCard = ({ order, onShowModal, onShowRefundModal, navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  const statusText = order.status === 'delivered' ? `Entregado el ${order.date}` : 
                     order.status === 'shipping' ? `En camino · Llega el ${order.date}` : 
                     `Procesando pedido`;

  const goDetail = () => navigation?.navigate('OrderDetail', { order });

  const handleSupport = () => {
    navigation?.getParent()?.navigate('Support') ?? navigation?.navigate('Support');
  };

  const handleReturn = () => {
    onShowRefundModal(order);
  };

  const displayTotal = order.total ?? ((order.subtotal || 0) + (order.shippingCost || 0));
  const displayQty = order.qty ?? (order.items ? order.items.reduce((acc, item) => acc + (item.quantity || item.qty || 1), 0) : 0);

  return (
    <View style={styles.card}>
      <Text style={styles.statusHeader}>{statusText}</Text>
      {order.status === 'delivered' && (
        <TouchableOpacity style={styles.photoLink}>
          <Text style={styles.photoLinkText}>Ver foto de entrega {'>'}</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.cardMain} onPress={goDetail} activeOpacity={0.85}>
        {(order.imageUrl || order.image || (order.items && order.items[0]?.image)) ? (
          <Image
            source={{ uri: order.imageUrl || order.image || order.items[0]?.image }}
            style={styles.thumb}
            accessible={true}
            accessibilityRole="image"
            accessibilityLabel={`Foto del pedido ${order.orderNumber || order.id}`}
            alt={`Foto del pedido ${order.orderNumber || order.id}`}
          />
        ) : (
          <View style={[styles.thumb, { backgroundColor: colors.surfaceDim || '#eee' }]} />
        )}
        <View style={styles.cardDetails}>
          <View style={styles.priceRow}>
            <Text style={styles.total}>${(displayTotal || 0).toFixed(2)}</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
          </View>
          <Text style={styles.qty}>{displayQty} artículo{displayQty !== 1 ? 's' : ''}</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.storeRow} onPress={goDetail}>
        <Text style={styles.storeText}>Vendido y enviado por {order.store || 'SCHOPY GLOBAL'} {'>'}</Text>
      </TouchableOpacity>

      <OrderActions
        status={order.status}
        onTrack={goDetail}
        onSupport={handleSupport}
        onBuyAgain={() => {}}
        onReview={() => {}}
        onReturn={handleReturn}
        onCancel={() => {}}
        onMore={() => onShowModal({
          title: 'Opciones del pedido',
          options: [
            { text: 'Ver factura', style: 'primary', onPress: () => {
              onShowModal(null);
              setTimeout(() => {
                onShowModal({ title: 'Factura', message: 'La factura se abrirá en tu navegador.', options: [{text: 'OK', style:'primary', onPress: ()=>onShowModal(null)}] });
              }, 400);
            }},
            { text: 'Cerrar', style: 'cancel', onPress: () => onShowModal(null) },
          ]
        })}
      />
    </View>
  );
};



const OrdersScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  const orders = useStore((s) => s.orders);
  const subscribeOrders = useStore((s) => s.subscribeOrders);
  const unsubscribeOrders = useStore((s) => s.unsubscribeOrders);
  const ordersLoading = useStore((s) => s.ordersLoading);

  const initial = route?.params?.status || 'all';
  const [active, setActive] = useState(initial);
  const [modalConfig, setModalConfig] = useState(null);
  const [refundModalVisible, setRefundModalVisible] = useState(false);
  const [activeRefundOrder, setActiveRefundOrder] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 300);
  const searchRef = useRef(null);

  useEffect(() => {
    subscribeOrders();
    return () => unsubscribeOrders();
  }, []);

  const baseFiltered = active === 'all'
    ? orders
    : orders.filter((o) => o.status === active);

  const filtered = debouncedQuery.trim()
    ? baseFiltered.filter((o) => {
        const q = debouncedQuery.toLowerCase();
        const title = (o.items?.[0]?.name || '').toLowerCase();
        const store = (o.store || '').toLowerCase();
        const id = (o.id || '').toLowerCase();
        return title.includes(q) || store.includes(q) || id.includes(q);
      })
    : baseFiltered;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44, height: 44 }} />
        )}
        <Text style={styles.title}>Tus pedidos</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.getParent()?.navigate('Support') ?? navigation.navigate('Support')}>
            <Ionicons name="headset-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              setShowSearch((v) => {
                if (v) setSearchQuery('');
                else setTimeout(() => searchRef.current?.focus(), 50);
                return !v;
              });
            }}
          >
            <Ionicons
              name={showSearch ? 'close-outline' : 'search-outline'}
              size={22}
              color={showSearch ? colors.primary : colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>
      {showSearch && (
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            ref={searchRef}
            style={styles.searchInput}
            placeholder="Buscar por ID, producto o tienda…"
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      )}
      <View style={styles.tabBarContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {STATUSES.map(s => {
            return (<StatusTab key={s.id} label={s.label} active={s.id === active} onPress={() => setActive(s.id)} />);
          })}
        </ScrollView>
      </View>
      <GuaranteeBanner style={{ backgroundColor: colors.background, paddingBottom: 0 }} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {ordersLoading && orders.length === 0 ? (
          <SkeletonOrderList count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No hay pedidos aquí"
            subtitle={`No encontramos pedidos con el filtro\nseleccionado. ¡Explora y compra algo!`}
            ctaLabel="Ir a explorar"
            onCta={() => navigation.navigate('Home')}
            iconColor={colors.primary}
          />
        ) : (
          filtered.map(o => {
            // Asegurarnos de que el pedido tenga los campos necesarios para la OrderCard
            const displayOrder = {
              ...o,
              title: o.items?.[0]?.name || 'Pedido sin título',
              image: o.items?.[0]?.image || o.items?.[0]?.imageUrl || '',
              qty: o.items?.reduce((sum, it) => sum + it.quantity, 0) || 0,
            };
            return <OrderCard key={o.id} order={displayOrder} onShowModal={setModalConfig} onShowRefundModal={(order) => { setActiveRefundOrder(order); setRefundModalVisible(true); }} navigation={navigation} />;
          })
        )}
      </ScrollView>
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
          navigation.navigate('ReturnRequestScreen', { order: activeRefundOrder });
        }}
        onNotReceived={() => {
          setRefundModalVisible(false);
          navigation.navigate('CancelRequestScreen', { order: activeRefundOrder });
        }}
      />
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
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 4,
  },
  title: { color: colors.text, fontWeight: '600', fontSize: 17 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  tabBarContainer: {
    height: 50,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabRow: {
    paddingHorizontal: 8,
    height: 50,
    alignItems: 'flex-end',
  },
  tab: {
    paddingHorizontal: 16,
    height: 50,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.text,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  tabLabelActive: {
    color: colors.text,
    fontWeight: '700',
  },
  content: {
    gap: 8,
    paddingTop: 8,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
  },
  statusHeader: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  photoLinkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 12,
  },
  cardMain: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  thumb: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: colors.surfaceDim,
    marginRight: 12,
  },
  cardDetails: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  total: { color: colors.text, fontWeight: '500', fontSize: 14 },
  qty: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  storeRow: {
    marginBottom: 16,
  },
  storeText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  actionsWrapper: {
    height: 42,
    overflow: 'visible',
  },
  moreBtn: {
    paddingRight: 10,
    height: 38,
    justifyContent: 'center',
  },
  moreText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  actionButtonsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
    minHeight: 38,
  },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  btn_primary: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  btnLabel_primary: { color: '#fff' },
  btn_outline_primary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  btnLabel_outline_primary: { color: colors.primary },
  btn_outline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnLabel_outline: { color: colors.text },
  
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
});

export default OrdersScreen;
