-- Create a table for lunch options management
CREATE TABLE public.store_lunch_options (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('acompanhamento', 'carne', 'salada')),
    name TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_lunch_options ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view active lunch options"
ON public.store_lunch_options FOR SELECT
USING (is_active = true);

CREATE POLICY "Store owners can manage lunch options"
ON public.store_lunch_options FOR ALL
USING (auth.uid() IN (
    SELECT owner_id FROM public.stores WHERE id = store_id
));

-- Trigger for updated_at
CREATE TRIGGER update_store_lunch_options_updated_at
BEFORE UPDATE ON public.store_lunch_options
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();