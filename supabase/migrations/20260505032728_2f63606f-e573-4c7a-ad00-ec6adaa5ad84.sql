-- Create a table for lunch selection limits
CREATE TABLE public.store_lunch_settings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('acompanhamento', 'carne', 'salada')),
    max_items INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(store_id, category)
);

-- Enable RLS
ALTER TABLE public.store_lunch_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view lunch settings"
ON public.store_lunch_settings FOR SELECT
USING (true);

CREATE POLICY "Store owners can manage lunch settings"
ON public.store_lunch_settings FOR ALL
USING (auth.uid() IN (
    SELECT owner_id FROM public.stores WHERE id = store_id
));

-- Trigger for updated_at
CREATE TRIGGER update_store_lunch_settings_updated_at
BEFORE UPDATE ON public.store_lunch_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings for existing stores (optional, but good for UX)
INSERT INTO public.store_lunch_settings (store_id, category, max_items)
SELECT id, 'carne', 1 FROM public.stores
ON CONFLICT DO NOTHING;

INSERT INTO public.store_lunch_settings (store_id, category, max_items)
SELECT id, 'acompanhamento', 3 FROM public.stores
ON CONFLICT DO NOTHING;

INSERT INTO public.store_lunch_settings (store_id, category, max_items)
SELECT id, 'salada', 2 FROM public.stores
ON CONFLICT DO NOTHING;