
-- Allow admins to view ALL stores (not just active or own)
CREATE POLICY "Admins can view all stores"
ON public.stores
FOR SELECT
USING (is_admin());

-- Allow admins to update any store
CREATE POLICY "Admins can update any store"
ON public.stores
FOR UPDATE
USING (is_admin());

-- Allow admins to view all store products (including inactive)
CREATE POLICY "Admins can view all store products"
ON public.store_products
FOR SELECT
USING (is_admin());

-- Allow admins to update any store product
CREATE POLICY "Admins can update any store product"
ON public.store_products
FOR UPDATE
USING (is_admin());

-- Allow admins to view all store categories (including inactive)
CREATE POLICY "Admins can view all store categories"
ON public.store_categories
FOR SELECT
USING (is_admin());

-- Allow admins to view all store orders
CREATE POLICY "Admins can view all store orders"
ON public.store_orders
FOR SELECT
USING (is_admin());

-- Allow admins to update any store order
CREATE POLICY "Admins can update any store order"
ON public.store_orders
FOR UPDATE
USING (is_admin());

-- Allow admins to view all store delivery zones (including inactive)
CREATE POLICY "Admins can view all store delivery zones"
ON public.store_delivery_zones
FOR SELECT
USING (is_admin());
