const catalogCore = require('../../functions/security/catalogCore');

export const PUBLIC_PRODUCT_STATUSES = catalogCore.PUBLIC_PRODUCT_STATUSES;
export const PUBLIC_VENDOR_COLUMNS = catalogCore.PUBLIC_VENDOR_COLUMNS;
export const DEFAULT_CATEGORIES = catalogCore.DEFAULT_CATEGORIES;
export const PRICE_RANGES = catalogCore.PRICE_RANGES;
export const PUBLIC_STATUS_POSTGREST_OR = catalogCore.PUBLIC_STATUS_POSTGREST_OR;

export const sanitizePlainText = catalogCore.sanitizePlainText;
export const safeHttpsUrl = catalogCore.safeHttpsUrl;
export const sanitizePostgrestSearchTerm = catalogCore.sanitizePostgrestSearchTerm;
export const isProductPubliclyVisible = catalogCore.isProductPubliclyVisible;
export const parseTimestampMs = catalogCore.parseTimestampMs;
export const computeEffectiveDiscount = catalogCore.computeEffectiveDiscount;
export const normalizeCatalogProduct = catalogCore.normalizeCatalogProduct;
export const normalizePublicVendor = catalogCore.normalizePublicVendor;
export const normalizeCategoryRow = catalogCore.normalizeCategoryRow;
export const foldSpanish = catalogCore.foldSpanish;
export const bigramDiceScore = catalogCore.bigramDiceScore;
export const scoreProductRelevance = catalogCore.scoreProductRelevance;
export const filterAndRankCatalog = catalogCore.filterAndRankCatalog;

