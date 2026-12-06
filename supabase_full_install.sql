-- =========================================================================
-- INSTALACIÓN COMPLETA DE BASE DE DATOS - VETA COFFEE (beCOFFEE.pro)
-- Copia y pega todo este archivo en el SQL Editor de tu nuevo Supabase
-- (Proyecto: smkcrzphjvoufntabsez) y dale clic a "RUN".
-- =========================================================================

-- 1. Tabla de Tostadores / Perfiles (roasters)
CREATE TABLE IF NOT EXISTS public.roasters (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    description TEXT DEFAULT '',
    logo_url TEXT,
    theme_palette TEXT DEFAULT 'default',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.roasters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de roasters" ON public.roasters;
CREATE POLICY "Lectura publica de roasters" ON public.roasters FOR SELECT USING (true);

DROP POLICY IF EXISTS "Creacion de roasters por usuario" ON public.roasters;
CREATE POLICY "Creacion de roasters por usuario" ON public.roasters FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Actualizacion de roasters por dueno" ON public.roasters;
CREATE POLICY "Actualizacion de roasters por dueno" ON public.roasters FOR UPDATE USING (auth.uid() = user_id);

-- 2. Tabla de Productos / Variedades (products)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    roaster_id UUID REFERENCES public.roasters(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    lot TEXT,
    roast_date TEXT,
    variety TEXT NOT NULL,
    process TEXT NOT NULL,
    region TEXT,
    altitude TEXT,
    notes TEXT DEFAULT 'Notas por definir',
    price_12 NUMERIC DEFAULT 0,
    price_250 NUMERIC DEFAULT 0,
    price_340 NUMERIC DEFAULT 0,
    price_500 NUMERIC DEFAULT 0,
    price_2500 NUMERIC DEFAULT 0,
    inventory_kg NUMERIC DEFAULT 0,
    is_offer BOOLEAN DEFAULT false,
    offer_discount NUMERIC DEFAULT 0,
    is_hidden BOOLEAN DEFAULT false NOT NULL,
    image_url TEXT,
    product_type TEXT DEFAULT 'RETAIL' NOT NULL, -- 'RETAIL', 'BULK', 'WHITELABEL'
    price_per_kg NUMERIC DEFAULT 0 NOT NULL,
    min_weight_kg INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de products" ON public.products;
CREATE POLICY "Lectura publica de products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Gestion de products por autenticados" ON public.products;
CREATE POLICY "Gestion de products por autenticados" ON public.products FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 3. Tabla de Configuración de Módulos y Fidelización (roaster_settings)
CREATE TABLE IF NOT EXISTS public.roaster_settings (
    roaster_id UUID REFERENCES public.roasters(id) ON DELETE CASCADE PRIMARY KEY,
    loyalty_program_enabled BOOLEAN DEFAULT false NOT NULL,
    loyalty_orders_required INTEGER DEFAULT 10 NOT NULL,
    loyalty_reward_name TEXT DEFAULT '1 Bolsa de 250g Gratis' NOT NULL,
    b2b_enabled BOOLEAN DEFAULT false NOT NULL,
    bulk_enabled BOOLEAN DEFAULT false NOT NULL,
    whitelabel_enabled BOOLEAN DEFAULT false NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.roaster_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso total a roaster_settings" ON public.roaster_settings;
CREATE POLICY "Acceso total a roaster_settings" ON public.roaster_settings FOR ALL USING (true) WITH CHECK (true);

-- 4. Tabla de Pedidos (orders)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    roaster_id UUID REFERENCES public.roasters(id) ON DELETE CASCADE NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_name TEXT,
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso publico a orders" ON public.orders;
CREATE POLICY "Acceso publico a orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

-- 5. Tabla de Recompensas de Fidelización (loyalty_rewards)
CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    roaster_id UUID REFERENCES public.roasters(id) ON DELETE CASCADE NOT NULL,
    customer_phone TEXT NOT NULL,
    reward_type TEXT NOT NULL,
    is_redeemed BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso publico a loyalty_rewards" ON public.loyalty_rewards;
CREATE POLICY "Acceso publico a loyalty_rewards" ON public.loyalty_rewards FOR ALL USING (true) WITH CHECK (true);

-- 6. Storage Bucket para Imágenes de Productos y Logos (product-images)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Imagenes publicas" ON storage.objects;
CREATE POLICY "Imagenes publicas" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Subida de imagenes" ON storage.objects;
CREATE POLICY "Subida de imagenes" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Actualizacion de imagenes" ON storage.objects;
CREATE POLICY "Actualizacion de imagenes" ON storage.objects FOR UPDATE USING (bucket_id = 'product-images');

-- 7. Habilitar Realtime para Productos y Recompensas
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END
$$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loyalty_rewards;

-- 8. Recargar caché de esquema
NOTIFY pgrst, 'reload schema';
