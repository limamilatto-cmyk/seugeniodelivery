
-- Add max_items column to store_product_addons to limit quantity per addon
ALTER TABLE public.store_product_addons
ADD COLUMN max_items INTEGER NOT NULL DEFAULT 0;

-- 0 means unlimited
COMMENT ON COLUMN public.store_product_addons.max_items IS '0 means unlimited';
