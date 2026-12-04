// ─── BannerRepository ─────────────────────────────────────────────────────────
// Toda la lógica de Firestore para banners vive aquí.
// Los componentes (DynamicBanner, HeroCarousel, OfertasLocasHero) solo llaman
// funciones de este repositorio — nunca importan db directamente.

import { db } from '../config/firebaseConfig';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { COLLECTIONS, BANNER_GROUPS } from '../config/constants';

/**
 * Suscribe a un grupo de banners en tiempo real.
 *
 * @param {string} group  - Valor del campo `group` en Firestore (usar BANNER_GROUPS)
 * @param {function} onData   - Callback recibe array de banner objects
 * @param {function} onError  - Callback recibe el error
 * @returns {function} unsubscribe — llamar al desmontar el componente
 */
const subscribeBanners = (group, onData, onError) => {
  const q = query(
    collection(db, COLLECTIONS.BANNERS),
    where('group', '==', group),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const banners = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter(b => b.active === true)
        .sort((a, b) => {
          const orderA = typeof a.order === 'number' ? a.order : 999;
          const orderB = typeof b.order === 'number' ? b.order : 999;
          return orderA - orderB;
        });
      onData(banners);
    },
    (err) => {
      console.warn(`[BannerRepository] Error (group=${group}):`, err?.message);
      if (onError) onError(err);
    },
  );
};

export const BannerRepository = {
  /** Banners del hero carousel principal */
  subscribeHero: (onData, onError) =>
    subscribeBanners(BANNER_GROUPS.HERO, onData, onError),

  /** Banners de la sección Ofertas Locas */
  subscribeOfertas: (onData, onError) =>
    subscribeBanners(BANNER_GROUPS.OFERTAS, onData, onError),

  /** Banners dinámicos generados por admin */
  subscribeDynamic: (onData, onError) =>
    subscribeBanners(BANNER_GROUPS.DYNAMIC, onData, onError),
};
