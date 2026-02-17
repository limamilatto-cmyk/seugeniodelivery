-- Add stock quantity column to store_products
ALTER TABLE public.store_products
ADD COLUMN stock_quantity integer DEFAULT NULL;

-- NULL means "sem controle de estoque" (unlimited)
-- A number means controlled stock