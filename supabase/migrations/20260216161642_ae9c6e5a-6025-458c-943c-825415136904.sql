-- Add menu theme/layout settings to stores table
ALTER TABLE public.stores
ADD COLUMN menu_layout TEXT NOT NULL DEFAULT 'grid',
ADD COLUMN menu_color TEXT NOT NULL DEFAULT 'default';

-- menu_layout: 'grid' | 'list' | 'compact'
-- menu_color: 'default' | 'warm' | 'cool' | 'dark' | 'nature'