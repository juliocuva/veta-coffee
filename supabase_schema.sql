-- =========================================================================
-- ESQUEMA INICIAL DE BASE DE DATOS - BECOFFEE.PRO (MÓDULO DE FIDELIZACIÓN)
-- Ejecuta este código en el SQL Editor de tu panel de Supabase.
-- =========================================================================

-- 1. Tabla de pedidos (orders)
-- (Si ya tienes una tabla de pedidos, asegúrate de que tenga columnas similares a estas)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    roaster_id UUID NOT NULL, -- El ID del tostador (vendedor)
    customer_phone TEXT NOT NULL, -- El celular del cliente sirve como su ID principal (para WhatsApp)
    customer_name TEXT,
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, COMPLETED, CANCELLED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS (Row Level Security) para orders (Básico, ajustar según tu autenticación)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- 2. Tabla de Configuración de Fidelización por Tostador (roaster_settings)
CREATE TABLE IF NOT EXISTS public.roaster_settings (
    roaster_id UUID PRIMARY KEY, -- Mismo ID de la tabla de usuarios/tostadores
    loyalty_program_enabled BOOLEAN DEFAULT false NOT NULL,
    loyalty_orders_required INTEGER DEFAULT 10 NOT NULL,
    loyalty_reward_name TEXT DEFAULT '1 Bolsa de 250g Gratis' NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.roaster_settings ENABLE ROW LEVEL SECURITY;

-- 3. Tabla de Recompensas Ganadas (loyalty_rewards)
CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    roaster_id UUID NOT NULL,
    customer_phone TEXT NOT NULL,
    reward_type TEXT NOT NULL,
    is_redeemed BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;

-- 4. Habilitar publicación para Supabase Realtime en loyalty_rewards
-- Esto es crucial para que el panel del administrador reciba notificaciones al instante
BEGIN;
  -- Asegúrate de que las publicaciones de realtime existan
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loyalty_rewards;

-- Notas: Recuerda configurar las políticas de seguridad (RLS) apropiadas según tu sistema de usuarios.
