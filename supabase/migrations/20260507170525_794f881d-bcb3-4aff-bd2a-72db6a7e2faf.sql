-- Add print_role column to store_categories if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'store_categories' AND COLUMN_NAME = 'print_role') THEN
        ALTER TABLE public.store_categories ADD COLUMN print_role TEXT DEFAULT 'kitchen';
    END IF;
END $$;

-- Update any null print_role values to 'kitchen' as default
UPDATE public.store_categories SET print_role = 'kitchen' WHERE print_role IS NULL;
UPDATE public.store_products SET print_role = 'kitchen' WHERE print_role IS NULL;

-- Ensure RLS allows access to these columns (usually implicit, but good to check)
-- No changes needed for RLS as they are column additions to existing tables
