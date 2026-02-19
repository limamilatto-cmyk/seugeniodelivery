
-- Create ingredients table for stores
CREATE TABLE public.store_ingredients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT DEFAULT '🥫',
  unit TEXT NOT NULL DEFAULT 'un',
  stock_quantity NUMERIC NOT NULL DEFAULT 0,
  min_stock NUMERIC DEFAULT 0,
  cost_per_unit NUMERIC DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_ingredients ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Store owners can manage ingredients"
ON public.store_ingredients FOR ALL
USING (is_store_owner(store_id))
WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all ingredients"
ON public.store_ingredients FOR SELECT
USING (is_admin());

-- Index
CREATE INDEX idx_store_ingredients_store_id ON public.store_ingredients(store_id);
