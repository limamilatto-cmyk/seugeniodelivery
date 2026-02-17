
-- Table to store waiter call requests from customers
CREATE TABLE public.table_calls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.store_tables(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.table_calls ENABLE ROW LEVEL SECURITY;

-- Anyone can create a call (customers don't have accounts)
CREATE POLICY "Anyone can create table calls"
  ON public.table_calls FOR INSERT
  WITH CHECK (true);

-- Store owners can view their calls
CREATE POLICY "Store owners can view table calls"
  ON public.table_calls FOR SELECT
  USING (is_store_owner(store_id));

-- Admins can view all calls
CREATE POLICY "Admins can view all table calls"
  ON public.table_calls FOR SELECT
  USING (is_admin());

-- Anyone can view calls (for customer feedback)
CREATE POLICY "Anyone can view table calls"
  ON public.table_calls FOR SELECT
  USING (true);

-- Store owners can update/dismiss calls
CREATE POLICY "Store owners can update table calls"
  ON public.table_calls FOR UPDATE
  USING (is_store_owner(store_id));

-- Store owners can delete calls
CREATE POLICY "Store owners can delete table calls"
  ON public.table_calls FOR DELETE
  USING (is_store_owner(store_id));

-- Index for fast lookups
CREATE INDEX idx_table_calls_store_status ON public.table_calls(store_id, status);
