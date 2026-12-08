import { db } from '../../config/firebaseConfig';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  setDoc,
  writeBatch,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { canTrackPersonalization } from '../../utils/consentManager';

export const createUserSlice = (set, get) => ({
  address: null, // Dirección por defecto seleccionada
  addresses: [], // Lista de direcciones real
  addressesUnsub: null,
  profileUnsub: null,
  appNotifications: [],
  hasUnreadNotifications: false,
  notificationsUnsub: null,
  activeOrder: null,
  recentlyViewed: [],
  recentlyViewedAt: {},
  wishlistIds: [],
  followedStores: [],
  searchHistory: [],
  userInterests: {},
  userPoints: 0,
  userProfile: {
    sizes: {
      shoes: { system: 'US', value: '10' },
      shirts: { system: 'INTL', value: 'M' },
      pants: { system: 'US (Waist)', value: '32' },
      rings: { system: 'US', value: '9' },
    },
    preferences: {
      categories: [],
    },
  },

  // Perfil de Usuario en Firestore (Sincronización)
  subscribeProfile: () => {
    const { user, profileUnsub } = get();
    if (!user || profileUnsub) return;

    const docRef = doc(db, 'users', user.uid);
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        set((s) => ({
          userProfile: {
            ...s.userProfile,
            ...data.profile,
          },
          userPoints: data.points || 0,
        }));
      } else {
        get().updateUserProfile({});
      }
    });

    set({ profileUnsub: unsub });
  },

  unsubscribeProfile: () => {
    const { profileUnsub } = get();
    if (profileUnsub) profileUnsub();
    set({ profileUnsub: null });
  },

  // CRUD Direcciones en Firestore
  subscribeAddresses: () => {
    const { user, addressesUnsub } = get();
    if (!user || addressesUnsub) return;

    const q = query(collection(db, 'users', user.uid, 'addresses'));
    const unsub = onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      set({ addresses: items });

      if (!get().address && items.length > 0) {
        set({ address: items[0] });
      }
    });

    set({ addressesUnsub: unsub });
  },

  unsubscribeAddresses: () => {
    const { addressesUnsub } = get();
    if (addressesUnsub) addressesUnsub();
    set({ addressesUnsub: null, addresses: [] });
  },

  subscribeNotifications: () => {
    const { user, notificationsUnsub } = get();
    if (!user || notificationsUnsub) return;

    const q = query(
      collection(db, 'users', user.uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const hasUnread = items.some((n) => !n.read);
        set({ appNotifications: items, hasUnreadNotifications: hasUnread });
      },
      () => { }
    );

    set({ notificationsUnsub: unsub });
  },

  unsubscribeNotifications: () => {
    const { notificationsUnsub } = get();
    if (notificationsUnsub) notificationsUnsub();
    set({
      notificationsUnsub: null,
      appNotifications: [],
      hasUnreadNotifications: false,
    });
  },

  markNotificationsAsRead: async () => {
    const { user, appNotifications, hasUnreadNotifications } = get();
    if (!user) return;
    const unreadIds = appNotifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    const prevNotifications = appNotifications;
    const prevHasUnread = hasUnreadNotifications;

    // UI optimista inmediata con rollback si falla
    set({
      appNotifications: appNotifications.map((n) => ({ ...n, read: true })),
      hasUnreadNotifications: false,
    });

    try {
      const batch = writeBatch(db);
      unreadIds.forEach((id) => {
        const docRef = doc(db, 'users', user.uid, 'notifications', id);
        batch.update(docRef, { read: true });
      });
      await batch.commit();
    } catch (err) {
      set({
        appNotifications: prevNotifications,
        hasUnreadNotifications: prevHasUnread,
      });
      console.error('Error al marcar notificaciones como leídas:', err);
    }
  },

  addAddress: async (addr) => {
    const { user, addresses, address } = get();
    if (!user) return { ok: false };

    const safe = {
      label: String(addr?.label || '').slice(0, 60),
      line: String(addr?.line || '').slice(0, 300),
      sector: String(addr?.sector || '').slice(0, 100),
      reference: String(addr?.reference || '').slice(0, 300),
      city: String(addr?.city || '').slice(0, 100),
      provinciaId: addr?.provinciaId != null ? Number(addr.provinciaId) : null,
      phone: String(addr?.phone || '').slice(0, 20),
      lat: typeof addr?.lat === 'number' ? addr.lat : null,
      lng: typeof addr?.lng === 'number' ? addr.lng : null,
    };

    const tempId = `opt-${Date.now()}`;
    const prevAddresses = addresses;
    const prevSelected = address;
    const optimisticItem = { id: tempId, ...safe };

    set({
      addresses: [...addresses, optimisticItem],
      address: address || optimisticItem,
    });

    try {
      const docRef = await addDoc(collection(db, 'users', user.uid, 'addresses'), {
        ...safe,
        createdAt: serverTimestamp(),
      });
      set((s) => ({
        addresses: s.addresses.map((a) =>
          a.id === tempId ? { ...a, id: docRef.id } : a
        ),
        address: s.address?.id === tempId ? { ...s.address, id: docRef.id } : s.address,
      }));
      return { ok: true, id: docRef.id };
    } catch (error) {
      set({ addresses: prevAddresses, address: prevSelected });
      console.error('Error al añadir dirección:', error);
      return { ok: false };
    }
  },

  updateAddressItem: async (id, patch) => {
    const { user, addresses, address } = get();
    if (!user) return;

    const safePatch = {};
    if (patch?.label != null) safePatch.label = String(patch.label).slice(0, 60);
    if (patch?.line != null) safePatch.line = String(patch.line).slice(0, 300);
    if (patch?.sector != null) safePatch.sector = String(patch.sector).slice(0, 100);
    if (patch?.reference != null) safePatch.reference = String(patch.reference).slice(0, 300);
    if (patch?.city != null) safePatch.city = String(patch.city).slice(0, 100);
    if (patch?.provinciaId != null) safePatch.provinciaId = Number(patch.provinciaId);
    if (patch?.phone != null) safePatch.phone = String(patch.phone).slice(0, 20);
    if (typeof patch?.lat === 'number') safePatch.lat = patch.lat;
    if (typeof patch?.lng === 'number') safePatch.lng = patch.lng;

    const prevAddresses = addresses;
    const prevSelected = address;

    set({
      addresses: addresses.map((a) => (a.id === id ? { ...a, ...safePatch } : a)),
      address: address?.id === id ? { ...address, ...safePatch } : address,
    });

    try {
      const docRef = doc(db, 'users', user.uid, 'addresses', id);
      await updateDoc(docRef, safePatch);
    } catch (error) {
      set({ addresses: prevAddresses, address: prevSelected });
      console.error('Error al actualizar dirección:', error);
    }
  },

  removeAddress: async (id) => {
    const { user, addresses, address } = get();
    if (!user) return;

    const prevAddresses = addresses;
    const prevSelected = address;
    const nextList = addresses.filter((a) => a.id !== id);

    set({
      addresses: nextList,
      address: address?.id === id ? nextList[0] || null : address,
    });

    try {
      const docRef = doc(db, 'users', user.uid, 'addresses', id);
      await deleteDoc(docRef);
    } catch (error) {
      set({ addresses: prevAddresses, address: prevSelected });
      console.error('Error al eliminar dirección:', error);
    }
  },

  setAddress: (id) =>
    set((s) => {
      const next = s.addresses.find((a) => a.id === id);
      return next ? { address: next } : {};
    }),

  clearActiveOrder: () => set({ activeOrder: null }),

  pushRecentlyViewed: (id) => {
    if (!canTrackPersonalization(get())) return;
    if (typeof get().trackView === 'function') {
      get().trackView(id);
    }
    set((s) => {
      const nextIds = [id, ...s.recentlyViewed.filter((x) => x !== id)].slice(0, 12);
      const prevAt = s.recentlyViewedAt || {};
      const nextAt = {};
      nextIds.forEach((pid) => {
        if (pid === id) {
          nextAt[pid] = Date.now();
        } else if (prevAt[pid] != null) {
          nextAt[pid] = prevAt[pid];
        }
      });
      return {
        recentlyViewed: nextIds,
        recentlyViewedAt: nextAt,
      };
    });
  },

  trackSearch: (queryStr) => {
    if (!canTrackPersonalization(get())) return;
    if (!queryStr || queryStr.length < 3) return;
    const q = queryStr.trim().toLowerCase();
    set((s) => {
      const history = [q, ...s.searchHistory.filter((h) => h !== q)].slice(0, 10);
      const interests = { ...s.userInterests };

      if (s.products) {
        s.products.forEach((p) => {
          if (
            p.name.toLowerCase().includes(q) ||
            (p.category && p.category.toLowerCase().includes(q))
          ) {
            if (p.category) interests[p.category] = (interests[p.category] || 0) + 1;
            if (p.brand) interests[p.brand] = (interests[p.brand] || 0) + 0.5;
          }
        });
      }

      return { searchHistory: history, userInterests: interests };
    });
  },

  trackView: (productId) => {
    if (!canTrackPersonalization(get())) return;
    const product = get().products?.find((p) => p.id === productId);
    if (!product) return;

    set((s) => {
      const interests = { ...s.userInterests };
      if (product.category) {
        interests[product.category] = (interests[product.category] || 0) + 3;
      }
      if (product.brand) {
        interests[product.brand] = (interests[product.brand] || 0) + 1.5;
      }

      return { userInterests: interests };
    });
  },

  clearPersonalTrackingData: () => {
    set({
      searchHistory: [],
      recentlyViewed: [],
      recentlyViewedAt: {},
      userInterests: {},
    });
  },

  updateUserProfile: async (patch) => {
    const { user, userProfile } = get();
    if (!user) return;

    const prevProfile = userProfile;
    const nextProfile = { ...userProfile, ...patch };
    set({ userProfile: nextProfile });

    try {
      const docRef = doc(db, 'users', user.uid);
      await setDoc(
        docRef,
        {
          profile: nextProfile,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      set({ userProfile: prevProfile });
      console.error('Error al actualizar perfil:', error);
    }
  },

  getRecommendations: (maxCount = 10) => {
    const { products, userInterests, recentlyViewed } = get();
    if (!products) return [];

    const hasInterests = Object.values(userInterests).some((v) => v > 0);
    if (!hasInterests) {
      return [...products]
        .sort((a, b) => (b.sold || 0) - (a.sold || 0))
        .slice(0, maxCount);
    }

    return [...products]
      .map((p) => {
        let score = 0;
        if (p.category && userInterests[p.category]) score += userInterests[p.category] * 15;
        if (p.brand && userInterests[p.brand]) score += userInterests[p.brand] * 8;
        if (recentlyViewed.includes(p.id)) score -= 30;
        score += (p.sold || 0) * 0.01;
        return { ...p, _score: score };
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, maxCount);
  },

  toggleWishlist: (id) =>
    set((s) => {
      const ids = s.wishlistIds || [];
      const has = ids.includes(id);
      const nextIds = has ? ids.filter((x) => x !== id) : [...ids, id];
      return {
        wishlistIds: nextIds,
        products:
          s.products?.map((p) =>
            p.id === id ? { ...p, inWishlist: !has } : p
          ) || [],
      };
    }),

  _applyWishlist: () => {
    const { products, wishlistIds } = get();
    if (!wishlistIds || wishlistIds.length === 0 || !products) return;
    set({
      products: products.map((p) => ({
        ...p,
        inWishlist: wishlistIds.includes(p.id),
      })),
    });
  },

  toggleFollowStore: (storeObj) =>
    set((s) => {
      if (!storeObj || !storeObj.id) return s;
      const stores = s.followedStores || [];
      const has = stores.some((x) =>
        typeof x === 'string' ? x === storeObj.id : x.id === storeObj.id
      );
      const nextStores = has
        ? stores.filter((x) =>
          typeof x === 'string' ? x !== storeObj.id : x.id !== storeObj.id
        )
        : [...stores, { id: storeObj.id, name: storeObj.name }];
      return { followedStores: nextStores };
    }),
});
