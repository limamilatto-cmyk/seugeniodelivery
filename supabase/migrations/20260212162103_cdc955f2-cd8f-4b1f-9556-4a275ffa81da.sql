
-- Replace the default sequence-based order_number with a daily reset per store
CREATE OR REPLACE FUNCTION public.set_daily_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  max_number integer;
  today_start timestamptz;
BEGIN
  today_start := date_trunc('day', now());
  
  SELECT COALESCE(MAX(order_number), 0) INTO max_number
  FROM public.store_orders
  WHERE store_id = NEW.store_id
    AND created_at >= today_start;
  
  NEW.order_number := max_number + 1;
  RETURN NEW;
END;
$$;

-- Create the trigger (runs BEFORE INSERT)
CREATE TRIGGER set_order_number_daily
  BEFORE INSERT ON public.store_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_daily_order_number();
