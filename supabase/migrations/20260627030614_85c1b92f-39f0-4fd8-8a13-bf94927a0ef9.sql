CREATE TABLE IF NOT EXISTS public.store_coupons (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  code text NOT NULL,
  type text NOT NULL CHECK (type IN ('percentual', 'valor_fixo', 'frete_gratis')),
  value numeric(10, 2) NOT NULL DEFAULT 0 CHECK (value >= 0),
  min_order numeric(10, 2) NULL CHECK (min_order IS NULL OR min_order >= 0),
  max_uses integer NOT NULL DEFAULT 50 CHECK (max_uses > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz NOT NULL,
  active boolean NOT NULL DEFAULT true,
  description text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT store_coupons_code_not_empty CHECK (length(btrim(code)) > 0),
  CONSTRAINT store_coupons_valid_period CHECK (valid_until >= valid_from),
  CONSTRAINT store_coupons_percentual_limit CHECK (type <> 'percentual' OR value <= 100)
);

GRANT SELECT ON public.store_coupons TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_coupons TO authenticated;
GRANT ALL ON public.store_coupons TO service_role;

ALTER TABLE public.store_coupons ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS store_coupons_store_code_unique_idx
  ON public.store_coupons (store_id, lower(btrim(code)));

CREATE INDEX IF NOT EXISTS store_coupons_store_id_idx
  ON public.store_coupons (store_id);

CREATE INDEX IF NOT EXISTS store_coupons_active_idx
  ON public.store_coupons (store_id, active);

DROP TRIGGER IF EXISTS update_store_coupons_updated_at ON public.store_coupons;
CREATE TRIGGER update_store_coupons_updated_at
  BEFORE UPDATE ON public.store_coupons
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS "Anyone can view active store coupons" ON public.store_coupons;
CREATE POLICY "Anyone can view active store coupons"
  ON public.store_coupons
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

DROP POLICY IF EXISTS "Store owners can view own coupons" ON public.store_coupons;
CREATE POLICY "Store owners can view own coupons"
  ON public.store_coupons
  FOR SELECT
  TO authenticated
  USING (public.is_store_owner(store_id) OR public.is_admin());

DROP POLICY IF EXISTS "Store owners can create coupons" ON public.store_coupons;
CREATE POLICY "Store owners can create coupons"
  ON public.store_coupons
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_store_owner(store_id) OR public.is_admin());

DROP POLICY IF EXISTS "Store owners can update coupons" ON public.store_coupons;
CREATE POLICY "Store owners can update coupons"
  ON public.store_coupons
  FOR UPDATE
  TO authenticated
  USING (public.is_store_owner(store_id) OR public.is_admin())
  WITH CHECK (public.is_store_owner(store_id) OR public.is_admin());

DROP POLICY IF EXISTS "Store owners can delete coupons" ON public.store_coupons;
CREATE POLICY "Store owners can delete coupons"
  ON public.store_coupons
  FOR DELETE
  TO authenticated
  USING (public.is_store_owner(store_id) OR public.is_admin());

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'store_coupons'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.store_coupons;
  END IF;
END $$;

ALTER TABLE public.store_coupons REPLICA IDENTITY FULL;

NOTIFY pgrst, 'reload schema';