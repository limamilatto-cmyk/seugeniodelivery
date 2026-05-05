-- Create a table for lunch products (sizes/prices)
CREATE TABLE public.store_lunch_products (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_lunch_products ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view active lunch products"
ON public.store_lunch_products FOR SELECT
USING (is_active = true);

CREATE POLICY "Store owners can manage lunch products"
ON public.store_lunch_products FOR ALL
USING (auth.uid() IN (
    SELECT owner_id FROM public.stores WHERE id = store_id
));

-- Trigger for updated_at
CREATE TRIGGER update_store_lunch_products_updated_at
BEFORE UPDATE ON public.store_lunch_products
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();