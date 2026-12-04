// Helpers de geolocalización con expo-location (React Native).
// Pide permiso → captura GPS → reverse geocode (offline expo) → llena ciudad/provincia.

import * as Location from 'expo-location';
import { detectarProvincia } from '../constants/provincias';

/**
 * Pide permiso + GPS al dispositivo. Devuelve { lat, lng, accuracy } o null si denegado.
 * Llamar SOLO desde acción explícita del usuario (botón "Usar mi ubicación").
 */
export async function getDeviceLocation() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { error: 'permission_denied' };

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
    };
  } catch (e) {
    console.warn('[getDeviceLocation]', e);
    return { error: 'gps_failed' };
  }
}

/**
 * Reverse geocode usando el servicio nativo del OS (expo-location) sin exponer
 * claves de Google Maps en URLs desde el cliente.
 * Devuelve { city, region, country, street, district }.
 */
export async function reverseGeocode(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || numLat < -90 || numLat > 90) return null;
  if (!Number.isFinite(numLng) || numLng < -180 || numLng > 180) return null;

  try {
    const results = await Location.reverseGeocodeAsync({ latitude: numLat, longitude: numLng });
    if (!results?.length) return null;
    const r = results[0];
    
    // expo-location return fields: city, region, country, street, streetNumber, name, district, subregion
    let fullStreet = [r.street, r.streetNumber].filter(Boolean).join(' ');
    
    // Check if name is a Plus Code (e.g., 4HR8+47Q)
    const isPlusCode = r.name && /^[A-Z0-9]{4}\+[A-Z0-9]{2,3}/.test(r.name);
    
    if (!fullStreet && r.name && !isPlusCode) {
      fullStreet = r.name;
    } else if (r.name && !isPlusCode && !fullStreet.includes(r.name)) {
      fullStreet = `${r.name}, ${fullStreet}`;
    }

    return {
      city: r.city || r.subregion || r.region || null,
      region: r.region || null,
      country: r.country || null,
      street: fullStreet || null,
      district: r.district || null,
    };
  } catch (e) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[reverseGeocode]', e);
    }
    return null;
  }
}

/**
 * Builder completo: GPS → reverse geocode → objeto shipping listo para Firestore.
 * Usar en checkout o al guardar dirección.
 */
export async function captureLocation() {
  const loc = await getDeviceLocation();
  if (!loc || loc.error) return loc;

  const geo = await reverseGeocode(loc.lat, loc.lng);
  return {
    lat: loc.lat,
    lng: loc.lng,
    accuracy: loc.accuracy,
    city: geo?.city || null,
    region: geo?.region || null,
    country: geo?.country || 'DO',
    street: geo?.street || null,
    sector: geo?.district || null,
    provinciaId: detectarProvincia(geo?.city),
  };
}
