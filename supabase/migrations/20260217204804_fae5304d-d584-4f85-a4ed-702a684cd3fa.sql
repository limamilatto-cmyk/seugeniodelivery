ALTER TABLE public.stores ADD COLUMN table_call_waiter boolean NOT NULL DEFAULT true;
ALTER TABLE public.stores ADD COLUMN table_call_payment boolean NOT NULL DEFAULT true;