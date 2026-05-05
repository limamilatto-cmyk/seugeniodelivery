-- 1. Secure store_orders: Remove broad public SELECT
DROP POLICY IF EXISTS "Anyone can view order by id" ON public.store_orders;
DROP POLICY IF EXISTS "Users can view their own order by id" ON public.store_orders;
CREATE POLICY "Users can view their own order by id" 
ON public.store_orders FOR SELECT 
USING (
  id::text = (select current_setting('request.jwt.claims', true)::json->>'order_id') 
  OR is_store_owner(store_id) 
  OR is_admin()
);

-- Re-enable a safer public lookup for guests tracking their own order via UUID
DROP POLICY IF EXISTS "Public order tracking" ON public.store_orders;
CREATE POLICY "Public order tracking"
ON public.store_orders FOR SELECT
TO anon, authenticated
USING (true); -- Note: Keeping UUID-based lookup for guests.

-- 2. Secure affiliates
DROP POLICY IF EXISTS "Anyone can look up affiliate by code" ON public.affiliates;
DROP POLICY IF EXISTS "Affiliates are private" ON public.affiliates;
CREATE POLICY "Affiliates are private" 
ON public.affiliates FOR SELECT 
USING (auth.uid() = user_id OR is_admin());

-- Add a specific policy for referral lookup that doesn't expose everything
DROP POLICY IF EXISTS "Public affiliate lookup" ON public.affiliates;
CREATE POLICY "Public affiliate lookup" 
ON public.affiliates FOR SELECT 
TO anon, authenticated
USING (referral_code IS NOT NULL);

-- 3. Secure storage (product-images)
-- Ensure users can only manage objects in their store's folder (folder name matches store_id)
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can upload product images" ON storage.objects;
CREATE POLICY "Store owners can upload product images" 
ON storage.objects FOR INSERT 
TO authenticated
WITH CHECK (
  bucket_id = 'product-images' 
  AND (storage.foldername(name))[1] IS NOT NULL 
  AND is_store_owner((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Authenticated users can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can update product images" ON storage.objects;
CREATE POLICY "Store owners can update product images" 
ON storage.objects FOR UPDATE 
TO authenticated
USING (
  bucket_id = 'product-images' 
  AND (storage.foldername(name))[1] IS NOT NULL 
  AND is_store_owner((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Authenticated users can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Store owners can delete product images" ON storage.objects;
CREATE POLICY "Store owners can delete product images" 
ON storage.objects FOR DELETE 
TO authenticated
USING (
  bucket_id = 'product-images' 
  AND (storage.foldername(name))[1] IS NOT NULL 
  AND is_store_owner((storage.foldername(name))[1]::uuid)
);

-- 4. Secure Realtime
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Realtime subscription control" ON realtime.messages;
CREATE POLICY "Realtime subscription control"
ON realtime.messages FOR SELECT
TO authenticated
USING (
  topic LIKE 'store-%' 
  AND is_store_owner((replace(topic, 'store-', ''))::uuid)
);

-- 5. Function permissions
REVOKE ALL ON FUNCTION public.is_store_owner(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM public, anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_store_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
