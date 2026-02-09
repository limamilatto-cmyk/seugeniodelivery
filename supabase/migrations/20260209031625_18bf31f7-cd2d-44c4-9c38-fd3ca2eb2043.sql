
-- Create payment methods table for each store
CREATE TABLE public.store_payment_methods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '💳',
  enabled BOOLEAN NOT NULL DEFAULT true,
  fee NUMERIC(5,2) NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(store_id, method)
);

-- Enable RLS
ALTER TABLE public.store_payment_methods ENABLE ROW LEVEL SECURITY;

-- Anyone can read payment methods (needed for checkout)
CREATE POLICY "Payment methods are publicly readable"
  ON public.store_payment_methods
  FOR SELECT
  USING (true);

-- Only store owners can manage payment methods
CREATE POLICY "Store owners can insert payment methods"
  ON public.store_payment_methods
  FOR INSERT
  WITH CHECK (public.is_store_owner(store_id));

CREATE POLICY "Store owners can update payment methods"
  ON public.store_payment_methods
  FOR UPDATE
  USING (public.is_store_owner(store_id));

CREATE POLICY "Store owners can delete payment methods"
  ON public.store_payment_methods
  FOR DELETE
  USING (public.is_store_owner(store_id));

-- Auto-update timestamp
CREATE TRIGGER update_store_payment_methods_updated_at
  BEFORE UPDATE ON public.store_payment_methods
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default payment methods when a new store is created
CREATE OR REPLACE FUNCTION public.seed_default_payment_methods()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.store_payment_methods (store_id, method, name, icon, enabled, fee, sort_order) VALUES
    (NEW.id, 'dinheiro', 'Dinheiro', '💵', true, 0, 0),
    (NEW.id, 'pix', 'PIX', '📱', true, 0, 1),
    (NEW.id, 'credito', 'Cartão de Crédito', '💳', true, 2.5, 2),
    (NEW.id, 'debito', 'Cartão de Débito', '💳', true, 1.5, 3);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER seed_payment_methods_on_store_create
  AFTER INSERT ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_default_payment_methods();

-- Seed for existing stores that don't have payment methods yet
INSERT INTO public.store_payment_methods (store_id, method, name, icon, enabled, fee, sort_order)
SELECT s.id, v.method, v.name, v.icon, v.enabled, v.fee, v.sort_order
FROM public.stores s
CROSS JOIN (VALUES
  ('dinheiro', 'Dinheiro', '💵', true, 0::numeric, 0),
  ('pix', 'PIX', '📱', true, 0::numeric, 1),
  ('credito', 'Cartão de Crédito', '💳', true, 2.5::numeric, 2),
  ('debito', 'Cartão de Débito', '💳', true, 1.5::numeric, 3)
) AS v(method, name, icon, enabled, fee, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.store_payment_methods pm WHERE pm.store_id = s.id
);
