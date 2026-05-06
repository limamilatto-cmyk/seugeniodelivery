-- Tabela para armazenar tokens de push dos dispositivos
CREATE TABLE IF NOT EXISTS public.push_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    platform TEXT, -- 'web', 'android', 'ios'
    device_info JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS para push_tokens
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

-- Usuários podem inserir seus próprios tokens
CREATE POLICY "Users can insert their own tokens" 
ON public.push_tokens FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Usuários podem ver seus próprios tokens
CREATE POLICY "Users can view their own tokens" 
ON public.push_tokens FOR SELECT 
USING (auth.uid() = user_id);

-- Usuários podem deletar seus próprios tokens
CREATE POLICY "Users can delete their own tokens" 
ON public.push_tokens FOR DELETE 
USING (auth.uid() = user_id);

-- Histórico de notificações enviadas
CREATE TABLE IF NOT EXISTS public.push_notifications_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL, -- Referência lógica à loja
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'failed'
    target_audience TEXT DEFAULT 'all',
    sent_count INTEGER DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS para histórico
ALTER TABLE public.push_notifications_history ENABLE ROW LEVEL SECURITY;

-- Apenas donos de loja podem ver o histórico (assumindo lógica de admin existente)
CREATE POLICY "Store owners can view their notification history" 
ON public.push_notifications_history FOR SELECT 
USING (true); -- Simplificado para o contexto atual, deve ser refinado com base no perfil do usuário

-- Adicionar configurações de FCM na tabela de stores (se ela existir)
DO $$ 
BEGIN 
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'stores') THEN
        ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS fcm_server_key TEXT;
        ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS fcm_config JSONB;
    END IF;
END $$;
