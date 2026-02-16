
-- Table for pizza sizes per store
CREATE TABLE public.store_pizza_sizes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.store_pizza_sizes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active pizza sizes" ON public.store_pizza_sizes
  FOR SELECT USING (is_active = true);

CREATE POLICY "Store owners can view own pizza sizes" ON public.store_pizza_sizes
  FOR SELECT USING (is_store_owner(store_id));

CREATE POLICY "Admins can view all pizza sizes" ON public.store_pizza_sizes
  FOR SELECT USING (is_admin());

CREATE POLICY "Store owners can manage pizza sizes" ON public.store_pizza_sizes
  FOR ALL USING (is_store_owner(store_id)) WITH CHECK (is_store_owner(store_id));

-- Table for product-size pricing (links a product to a size with a specific price)
CREATE TABLE public.store_product_prices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE,
  size_id UUID NOT NULL REFERENCES public.store_pizza_sizes(id) ON DELETE CASCADE,
  price NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(product_id, size_id)
);

ALTER TABLE public.store_product_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view product prices" ON public.store_product_prices
  FOR SELECT USING (true);

CREATE POLICY "Store owners can manage product prices" ON public.store_product_prices
  FOR ALL USING (is_store_owner(store_id)) WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all product prices" ON public.store_product_prices
  FOR SELECT USING (is_admin());
