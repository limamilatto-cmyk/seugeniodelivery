
-- Store max flavors per size per category
CREATE TABLE public.store_pizza_size_category_flavors (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  size_id uuid NOT NULL REFERENCES public.store_pizza_sizes(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.store_categories(id) ON DELETE CASCADE,
  max_flavors integer NOT NULL DEFAULT 1,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(size_id, category_id)
);

ALTER TABLE public.store_pizza_size_category_flavors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view size category flavors" ON public.store_pizza_size_category_flavors
  FOR SELECT USING (true);

CREATE POLICY "Store owners can manage size category flavors" ON public.store_pizza_size_category_flavors
  FOR ALL USING (is_store_owner(store_id)) WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all size category flavors" ON public.store_pizza_size_category_flavors
  FOR SELECT USING (is_admin());
