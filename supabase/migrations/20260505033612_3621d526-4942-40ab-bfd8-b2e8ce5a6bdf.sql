-- Table to link lunch products to specific options
CREATE TABLE public.store_lunch_product_options (
    product_id UUID REFERENCES public.store_lunch_products(id) ON DELETE CASCADE NOT NULL,
    option_id UUID REFERENCES public.store_lunch_options(id) ON DELETE CASCADE NOT NULL,
    PRIMARY KEY (product_id, option_id)
);

-- Enable RLS
ALTER TABLE public.store_lunch_product_options ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can view lunch product options"
ON public.store_lunch_product_options FOR SELECT
USING (true);

CREATE POLICY "Store owners can manage lunch product options"
ON public.store_lunch_product_options FOR ALL
USING (auth.uid() IN (
    SELECT owner_id FROM public.stores s
    JOIN public.store_lunch_products p ON p.store_id = s.id
    WHERE p.id = product_id
));

-- Function to handle existing options (initial setup)
-- If no entries exist for a product, we assume ALL options are visible (backwards compatibility logic will be in UI)
