-- ============================================================================
-- SCHOPY — Supabase PostgreSQL Row Level Security (RLS) & Least Privilege
-- Cubre H1 (messages RLS), H6 (sin hints GRANT en 401), 3.3 (Storage listado)
-- SQL plano sin bloques dollar-quoted para ejecucion directa en Supabase SQL Editor.
-- ============================================================================

-- 1. Revocar privilegios de escritura publica a roles anon / authenticated
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- 2. PRODUCTS (solo productos aprobados/activos para lectura publica)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.products FROM anon, authenticated;
GRANT SELECT ON TABLE public.products TO anon, authenticated;

DROP POLICY IF EXISTS "Acceso total admin products" ON public.products;
DROP POLICY IF EXISTS "Productos visibles públicamente" ON public.products;
DROP POLICY IF EXISTS "Productos visibles publicamente" ON public.products;
DROP POLICY IF EXISTS "Public read approved products" ON public.products;

CREATE POLICY "Public read approved products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (
    status IS NULL
    OR lower(status) IN ('approved', 'aprobado', 'active', 'activo')
  );

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS chk_products_price_nonneg;
ALTER TABLE public.products ADD CONSTRAINT chk_products_price_nonneg
  CHECK (price IS NULL OR price >= 0) NOT VALID;

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS chk_products_sale_price_nonneg;
ALTER TABLE public.products ADD CONSTRAINT chk_products_sale_price_nonneg
  CHECK (sale_price IS NULL OR sale_price >= 0) NOT VALID;

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS chk_products_stock_nonneg;
ALTER TABLE public.products ADD CONSTRAINT chk_products_stock_nonneg
  CHECK (stock IS NULL OR stock >= 0) NOT VALID;

-- 3. CATEGORIES (lectura publica de catalogo)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories FORCE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.categories FROM anon, authenticated;
GRANT SELECT ON TABLE public.categories TO anon, authenticated;

DROP POLICY IF EXISTS "Acceso total admin categories" ON public.categories;
DROP POLICY IF EXISTS "Categorías visibles públicamente" ON public.categories;
DROP POLICY IF EXISTS "Categorias visibles publicamente" ON public.categories;
DROP POLICY IF EXISTS "Public read categories" ON public.categories;

CREATE POLICY "Public read categories"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 4. VENDORS (H6: SELECT otorgado + RLS restrictivo -> anon recibe 200 [] sin hints GRANT)
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors FORCE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.vendors FROM anon, authenticated;
GRANT SELECT ON TABLE public.vendors TO anon, authenticated;

DROP POLICY IF EXISTS "Acceso total admin vendors" ON public.vendors;
DROP POLICY IF EXISTS "Vendedores visibles públicamente" ON public.vendors;
DROP POLICY IF EXISTS "Vendedores visibles publicamente" ON public.vendors;
DROP POLICY IF EXISTS "Public read vendors" ON public.vendors;
DROP POLICY IF EXISTS "Deny direct anon vendors" ON public.vendors;
DROP POLICY IF EXISTS "vendors_select_owner" ON public.vendors;

CREATE POLICY "vendors_select_owner"
  ON public.vendors
  FOR SELECT
  TO authenticated
  USING (id::text = auth.uid()::text);

-- 5. TICKETS (participante: user_id o vendor_id; anon recibe 200 [] sin hints)
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets FORCE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.tickets FROM anon, authenticated;
GRANT SELECT ON TABLE public.tickets TO anon, authenticated;

DROP POLICY IF EXISTS "Acceso total tickets" ON public.tickets;
DROP POLICY IF EXISTS "Deny public tickets" ON public.tickets;
DROP POLICY IF EXISTS "tickets_select_participant" ON public.tickets;

CREATE POLICY "tickets_select_participant"
  ON public.tickets
  FOR SELECT
  TO authenticated
  USING (
    user_id::text = auth.uid()::text
    OR vendor_id::text = auth.uid()::text
  );

-- 6. MESSAGES (H1 / 3.5: esquema real ticket_id + sender_id)
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.messages FROM anon, authenticated;
-- Mantener SELECT a nivel de tabla con RLS activo para devolver 200 [] sin filtrar hints GRANT (H6)
GRANT SELECT ON TABLE public.messages TO anon, authenticated;
GRANT INSERT ON TABLE public.messages TO authenticated;

DROP POLICY IF EXISTS "Acceso total messages" ON public.messages;
DROP POLICY IF EXISTS "messages_select_participant" ON public.messages;
DROP POLICY IF EXISTS "messages_insert_participant" ON public.messages;

CREATE POLICY "messages_select_participant"
  ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    sender_id::text = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.tickets t
      WHERE t.id = messages.ticket_id
        AND (t.user_id::text = auth.uid()::text OR t.vendor_id::text = auth.uid()::text)
    )
  );

CREATE POLICY "messages_insert_participant"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id::text = auth.uid()::text
    AND EXISTS (
      SELECT 1
      FROM public.tickets t
      WHERE t.id = messages.ticket_id
        AND (t.user_id::text = auth.uid()::text OR t.vendor_id::text = auth.uid()::text)
    )
  );

-- 7. Vista publica segura para tiendas (solo columnas publicas; nunca PII ni datos fiscales)
DROP VIEW IF EXISTS public.public_vendors;

CREATE VIEW public.public_vendors AS
SELECT
  id,
  store_name,
  logo_url,
  banner_url,
  NULL::numeric AS rating,
  is_top_store,
  (lower(COALESCE(kyc_status::text, '')) IN ('approved', 'aprobado', 'verified', 'verificado')) AS verified,
  NULL::text AS city,
  description,
  return_policy
FROM public.vendors
WHERE active IS DISTINCT FROM false;

GRANT SELECT ON public.public_vendors TO anon, authenticated;

-- 8. Supabase Storage (3.3): bloquear listado con anon; solo propietario autenticado
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Give anon users access to JPG images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read" ON storage.objects;
DROP POLICY IF EXISTS "storage_objects_select_owner" ON storage.objects;
DROP POLICY IF EXISTS "storage_objects_insert_owner" ON storage.objects;
DROP POLICY IF EXISTS "storage_objects_update_owner" ON storage.objects;
DROP POLICY IF EXISTS "storage_objects_delete_owner" ON storage.objects;

CREATE POLICY "storage_objects_select_owner"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (owner = auth.uid());

CREATE POLICY "storage_objects_insert_owner"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (owner = auth.uid());

CREATE POLICY "storage_objects_update_owner"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (owner = auth.uid())
  WITH CHECK (owner = auth.uid());

CREATE POLICY "storage_objects_delete_owner"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (owner = auth.uid());

-- 9. Consulta SQL parametrizada (RPC segura con cuerpo SQL entre comillas simples)
CREATE OR REPLACE FUNCTION public.search_products_safe(
  p_query text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_min_price numeric DEFAULT NULL,
  p_max_price numeric DEFAULT NULL,
  p_limit int DEFAULT 50
)
RETURNS SETOF public.products
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS '
  SELECT *
  FROM public.products
  WHERE (status IS NULL OR lower(status) IN (''approved'', ''aprobado'', ''active'', ''activo''))
    AND (p_query IS NULL OR title ILIKE ''%'' || left(trim(p_query), 80) || ''%'')
    AND (p_category IS NULL OR category = left(trim(p_category), 60))
    AND (p_min_price IS NULL OR COALESCE(sale_price, price) >= p_min_price)
    AND (p_max_price IS NULL OR COALESCE(sale_price, price) <= p_max_price)
  ORDER BY created_at DESC NULLS LAST
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 100))
';

GRANT EXECUTE ON FUNCTION public.search_products_safe(text, text, numeric, numeric, int) TO anon, authenticated;
