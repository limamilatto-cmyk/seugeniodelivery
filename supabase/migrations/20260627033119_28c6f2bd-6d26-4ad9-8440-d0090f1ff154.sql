
ALTER TABLE public.store_printers
  ADD COLUMN IF NOT EXISTS connection_type text NOT NULL DEFAULT 'usb',
  ADD COLUMN IF NOT EXISTS host text,
  ADD COLUMN IF NOT EXISTS port integer DEFAULT 9100,
  ADD COLUMN IF NOT EXISTS copies integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS auto_cut boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS open_drawer boolean NOT NULL DEFAULT false;
