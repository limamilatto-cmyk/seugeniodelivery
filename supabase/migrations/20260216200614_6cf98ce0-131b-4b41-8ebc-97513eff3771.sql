
-- Category-level addons (e.g. stuffed crusts for all pizzas)
CREATE TABLE public.store_category_addons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.store_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.store_category_addons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active category addons"
  ON public.store_category_addons FOR SELECT
  USING (is_active = true);

CREATE POLICY "Store owners can manage category addons"
  ON public.store_category_addons FOR ALL
  USING (is_store_owner(store_id))
  WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all category addons"
  ON public.store_category_addons FOR SELECT
  USING (is_admin());
