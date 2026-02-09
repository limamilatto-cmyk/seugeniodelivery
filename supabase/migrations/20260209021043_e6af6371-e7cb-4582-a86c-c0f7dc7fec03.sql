
-- Create store_motoboys table
CREATE TABLE public.store_motoboys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle TEXT NOT NULL DEFAULT 'Moto',
  license_plate TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_motoboys ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Store owners can manage motoboys"
  ON public.store_motoboys FOR ALL
  USING (is_store_owner(store_id))
  WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all motoboys"
  ON public.store_motoboys FOR SELECT
  USING (is_admin());

-- Add motoboy_id column to store_orders
ALTER TABLE public.store_orders
  ADD COLUMN motoboy_id UUID REFERENCES public.store_motoboys(id) ON DELETE SET NULL;
