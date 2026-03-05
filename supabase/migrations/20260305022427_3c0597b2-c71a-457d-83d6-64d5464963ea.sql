ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS printer_paper_width integer NOT NULL DEFAULT 48,
  ADD COLUMN IF NOT EXISTS printer_copies integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS printer_footer text NOT NULL DEFAULT 'Obrigado pela preferencia!';