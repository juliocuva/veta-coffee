-- =========================================================================
-- MIGRACIÓN DE BASE DE DATOS - MÓDULO B2B (GRANEL Y MARCA BLANCA)
-- Ejecuta este código en el SQL Editor de tu panel de Supabase.
-- =========================================================================

-- 1. Agregar configuración B2B a la tabla de ajustes del tostador
ALTER TABLE public.roaster_settings
ADD COLUMN IF NOT EXISTS b2b_enabled BOOLEAN DEFAULT false NOT NULL;

-- 2. Agregar soporte para tipos de productos y venta por kilos
-- Valores esperados para product_type: 'RETAIL', 'BULK', 'WHITELABEL'
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS product_type TEXT DEFAULT 'RETAIL' NOT NULL,
ADD COLUMN IF NOT EXISTS price_per_kg DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
ADD COLUMN IF NOT EXISTS min_weight_kg INTEGER DEFAULT 1 NOT NULL;

-- Nota: Los productos ya existentes asumirán product_type = 'RETAIL' y min_weight_kg = 1 por defecto.
