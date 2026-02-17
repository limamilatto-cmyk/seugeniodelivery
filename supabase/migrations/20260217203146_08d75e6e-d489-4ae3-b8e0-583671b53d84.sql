-- Add type column to distinguish waiter calls from payment calls
ALTER TABLE public.table_calls ADD COLUMN type text NOT NULL DEFAULT 'waiter';

-- Add comment for clarity
COMMENT ON COLUMN public.table_calls.type IS 'Type of call: waiter or payment';