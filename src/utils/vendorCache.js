import { getAppCatalogService } from '../adapters/supabaseCatalogAdapter';

export function getCachedVendor(vendorId) {
  return getAppCatalogService().getCachedVendor(vendorId);
}

export function fetchVendorCached(vendorId) {
  return getAppCatalogService().fetchVendor(vendorId);
}

export function fetchVendorsBatchCached(vendorIds) {
  return getAppCatalogService().fetchVendorsBatch(vendorIds);
}
