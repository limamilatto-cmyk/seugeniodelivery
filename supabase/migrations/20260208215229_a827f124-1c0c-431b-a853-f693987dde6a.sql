
-- =============================================
-- TABLE: stores (FIRST)
-- =============================================
CREATE TABLE public.stores (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id uuid NOT NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  logo_url text,
  phone text,
  address text,
  opening_hours text DEFAULT '08:00 - 22:00',
  delivery_active boolean NOT NULL DEFAULT true,
  pickup_active boolean NOT NULL DEFAULT true,
  min_order numeric NOT NULL DEFAULT 0,
  estimated_prep_time text DEFAULT '30-45 min',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_stores_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- HELPER FUNCTION: is_store_owner (AFTER stores table exists)
-- =============================================
CREATE OR REPLACE FUNCTION public.is_store_owner(p_store_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE id = p_store_id
      AND owner_id = auth.uid()
  )
$$;

-- =============================================
-- RLS for stores
-- =============================================
CREATE POLICY "Anyone can view active stores"
  ON public.stores FOR SELECT
  USING (is_active = true);

CREATE POLICY "Owners can view own store"
  ON public.stores FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Authenticated users can create store"
  ON public.stores FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update own store"
  ON public.stores FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete own store"
  ON public.stores FOR DELETE
  USING (auth.uid() = owner_id);

-- =============================================
-- TABLE: store_categories
-- =============================================
CREATE TABLE public.store_categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active categories"
  ON public.store_categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Store owners can create categories"
  ON public.store_categories FOR INSERT
  WITH CHECK (public.is_store_owner(store_id));

CREATE POLICY "Store owners can update categories"
  ON public.store_categories FOR UPDATE
  USING (public.is_store_owner(store_id));

CREATE POLICY "Store owners can delete categories"
  ON public.store_categories FOR DELETE
  USING (public.is_store_owner(store_id));

-- =============================================
-- TABLE: store_products
-- =============================================
CREATE TABLE public.store_products (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.store_categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  price numeric NOT NULL DEFAULT 0,
  emoji text DEFAULT '🍽️',
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active products"
  ON public.store_products FOR SELECT
  USING (is_active = true);

CREATE POLICY "Store owners can create products"
  ON public.store_products FOR INSERT
  WITH CHECK (public.is_store_owner(store_id));

CREATE POLICY "Store owners can update products"
  ON public.store_products FOR UPDATE
  USING (public.is_store_owner(store_id));

CREATE POLICY "Store owners can delete products"
  ON public.store_products FOR DELETE
  USING (public.is_store_owner(store_id));

CREATE TRIGGER update_store_products_updated_at
  BEFORE UPDATE ON public.store_products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- TABLE: store_orders
-- =============================================
CREATE TABLE public.store_orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  order_number serial,
  customer_name text NOT NULL,
  customer_phone text,
  customer_address text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'novo',
  origin text NOT NULL DEFAULT 'loja',
  payment_method text,
  subtotal numeric NOT NULL DEFAULT 0,
  delivery_fee numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view orders"
  ON public.store_orders FOR SELECT
  USING (public.is_store_owner(store_id));

CREATE POLICY "Anyone can create orders"
  ON public.store_orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Store owners can update orders"
  ON public.store_orders FOR UPDATE
  USING (public.is_store_owner(store_id));

CREATE POLICY "Store owners can delete orders"
  ON public.store_orders FOR DELETE
  USING (public.is_store_owner(store_id));

CREATE TRIGGER update_store_orders_updated_at
  BEFORE UPDATE ON public.store_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- TABLE: store_delivery_zones
-- =============================================
CREATE TABLE public.store_delivery_zones (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  fee numeric NOT NULL DEFAULT 0,
  min_order_for_free numeric,
  estimated_time text DEFAULT '30-45 min',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_delivery_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active delivery zones"
  ON public.store_delivery_zones FOR SELECT
  USING (is_active = true);

CREATE POLICY "Store owners can create delivery zones"
  ON public.store_delivery_zones FOR INSERT
  WITH CHECK (public.is_store_owner(store_id));

CREATE POLICY "Store owners can update delivery zones"
  ON public.store_delivery_zones FOR UPDATE
  USING (public.is_store_owner(store_id));

CREATE POLICY "Store owners can delete delivery zones"
  ON public.store_delivery_zones FOR DELETE
  USING (public.is_store_owner(store_id));

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_stores_slug ON public.stores(slug);
CREATE INDEX idx_stores_owner ON public.stores(owner_id);
CREATE INDEX idx_store_products_store ON public.store_products(store_id);
CREATE INDEX idx_store_categories_store ON public.store_categories(store_id);
CREATE INDEX idx_store_orders_store ON public.store_orders(store_id);
CREATE INDEX idx_store_orders_status ON public.store_orders(status);
CREATE INDEX idx_store_delivery_zones_store ON public.store_delivery_zones(store_id);
