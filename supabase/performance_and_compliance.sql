-- ─── SCHOPY — ÍNDICES DE RENDIMIENTO Y RETENCIÓN EN SUPABASE ─────────────────
-- Ejecutar en Supabase SQL Editor después de supabase/security_rls.sql.

SET search_path = public, extensions;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Índices compuestos y trigram para catálogo y búsqueda rápida sin full table scan
CREATE INDEX IF NOT EXISTS idx_products_status_created_at
  ON public.products (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_category_price
  ON public.products (category, price);

CREATE INDEX IF NOT EXISTS idx_products_vendor_id
  ON public.products (vendor_id);

CREATE INDEX IF NOT EXISTS idx_products_title_trgm
  ON public.products USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_categories_order_index
  ON public.categories (order_index ASC);

-- 2. Función de limpieza de registros temporales si existen tablas auxiliares
CREATE OR REPLACE FUNCTION public.purge_expired_compliance_data()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer := 0;
BEGIN
  IF to_regclass('public.carts') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.carts WHERE updated_at < NOW() - INTERVAL ''30 days''';
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
  END IF;
  RETURN deleted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_compliance_data() FROM PUBLIC, anon, authenticated;
