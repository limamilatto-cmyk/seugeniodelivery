
-- Create store_tables table
CREATE TABLE public.store_tables (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  name TEXT,
  status TEXT NOT NULL DEFAULT 'free',
  current_order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(store_id, number)
);

-- Enable RLS
ALTER TABLE public.store_tables ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Store owners can manage tables"
  ON public.store_tables FOR ALL
  USING (is_store_owner(store_id))
  WITH CHECK (is_store_owner(store_id));

CREATE POLICY "Admins can view all tables"
  ON public.store_tables FOR SELECT
  USING (is_admin());

CREATE POLICY "Anyone can view tables for active stores"
  ON public.store_tables FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.stores WHERE stores.id = store_tables.store_id AND stores.is_active = true
  ));

-- Add table_id column to store_orders
ALTER TABLE public.store_orders
  ADD COLUMN table_id UUID REFERENCES public.store_tables(id) ON DELETE SET NULL;

-- Trigger for updated_at
CREATE TRIGGER update_store_tables_updated_at
  BEFORE UPDATE ON public.store_tables
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-update table status when order status changes
CREATE OR REPLACE FUNCTION public.update_table_status_on_order_change()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
AS $$
BEGIN
  -- When order is created with a table_id, mark table as occupied
  IF TG_OP = 'INSERT' AND NEW.table_id IS NOT NULL THEN
    UPDATE public.store_tables
    SET status = 'occupied', current_order_id = NEW.id
    WHERE id = NEW.table_id;
  END IF;

  -- When order status changes to finalizado or cancelado, free the table
  IF TG_OP = 'UPDATE' AND NEW.table_id IS NOT NULL AND 
     NEW.status IN ('finalizado', 'cancelado') AND 
     OLD.status NOT IN ('finalizado', 'cancelado') THEN
    UPDATE public.store_tables
    SET status = 'free', current_order_id = NULL
    WHERE id = NEW.table_id;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger on store_orders
CREATE TRIGGER on_order_change_update_table
  AFTER INSERT OR UPDATE ON public.store_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_table_status_on_order_change();
