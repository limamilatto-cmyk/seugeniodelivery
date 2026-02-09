
-- Create table for product add-ons (adicionais)
CREATE TABLE public.store_product_addons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  is_charged BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_product_addons ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view active addons"
  ON public.store_product_addons
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Store owners can view own addons"
  ON public.store_product_addons
  FOR SELECT
  USING (is_store_owner(store_id));

CREATE POLICY "Admins can view all addons"
  ON public.store_product_addons
  FOR SELECT
  USING (is_admin());

CREATE POLICY "Store owners can create addons"
  ON public.store_product_addons
  FOR INSERT
  WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Store owners can update addons"
  ON public.store_product_addons
  FOR UPDATE
  USING (is_store_owner(store_id));

CREATE POLICY "Store owners can delete addons"
  ON public.store_product_addons
  FOR DELETE
  USING (is_store_owner(store_id));

CREATE POLICY "Admins can update any addon"
  ON public.store_product_addons
  FOR UPDATE
  USING (is_admin());

-- Index for faster lookups
CREATE INDEX idx_store_product_addons_product_id ON public.store_product_addons(product_id);
CREATE INDEX idx_store_product_addons_store_id ON public.store_product_addons(store_id);
