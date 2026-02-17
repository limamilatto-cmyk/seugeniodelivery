-- Add category_id to pizza sizes so each pizza category can have its own sizes
ALTER TABLE public.store_pizza_sizes ADD COLUMN category_id uuid REFERENCES public.store_categories(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX idx_store_pizza_sizes_category ON public.store_pizza_sizes(category_id);
