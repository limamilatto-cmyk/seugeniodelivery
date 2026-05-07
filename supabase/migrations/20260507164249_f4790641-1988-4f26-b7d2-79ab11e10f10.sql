-- Tabela para gerenciar múltiplas impressoras
CREATE TABLE IF NOT EXISTS public.store_printers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    device_name TEXT NOT NULL, -- Nome no Windows/Sistema
    type TEXT NOT NULL DEFAULT 'pos', -- 'pos' (ESC/POS) ou 'system' (Driver)
    role TEXT NOT NULL DEFAULT 'all', -- 'all' (Tudo), 'kitchen' (Cozinha), 'bar' (Bar/Bebidas)
    paper_width TEXT DEFAULT '80',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.store_printers ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
CREATE POLICY "Users can manage their store printers" 
ON public.store_printers 
FOR ALL 
USING (EXISTS (
    SELECT 1 FROM public.stores s 
    WHERE s.id = store_printers.store_id 
    AND s.owner_id = auth.uid()
));

-- Adicionar categoria de impressão aos produtos
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'store_products' AND COLUMN_NAME = 'print_role') THEN
        ALTER TABLE public.store_products ADD COLUMN print_role TEXT DEFAULT 'kitchen';
    END IF;
END $$;

-- Trigger para atualizar timestamps
CREATE TRIGGER update_store_printers_updated_at
BEFORE UPDATE ON public.store_printers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();