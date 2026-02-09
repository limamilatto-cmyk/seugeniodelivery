-- Store owners need to see ALL categories (including inactive) in admin panel
CREATE POLICY "Store owners can view own categories"
ON public.store_categories
FOR SELECT
USING (is_store_owner(store_id));

-- Store owners need to see ALL products (including inactive) in admin panel
CREATE POLICY "Store owners can view own products"
ON public.store_products
FOR SELECT
USING (is_store_owner(store_id));