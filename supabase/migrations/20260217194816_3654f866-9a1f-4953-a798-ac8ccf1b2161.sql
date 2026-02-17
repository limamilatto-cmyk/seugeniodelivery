
-- Add PIX key and QR code fields to stores
ALTER TABLE public.stores ADD COLUMN pix_key text DEFAULT NULL;
ALTER TABLE public.stores ADD COLUMN pix_qrcode_url text DEFAULT NULL;
