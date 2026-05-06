ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS printer_trigger TEXT DEFAULT 'approval',
ADD COLUMN IF NOT EXISTS auto_approve_orders BOOLEAN DEFAULT true;