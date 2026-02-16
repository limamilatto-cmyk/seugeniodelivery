-- Add printer preference columns to stores table
ALTER TABLE public.stores 
ADD COLUMN IF NOT EXISTS printer_name TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS auto_print BOOLEAN DEFAULT false;