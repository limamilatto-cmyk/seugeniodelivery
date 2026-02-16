
ALTER TABLE public.stores
ADD COLUMN menu_font TEXT NOT NULL DEFAULT 'default',
ADD COLUMN menu_border_radius TEXT NOT NULL DEFAULT 'medium',
ADD COLUMN menu_button_style TEXT NOT NULL DEFAULT 'filled';
