-- Agregar columna de precio para presentación Drip 12g en los productos
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS price_12 NUMERIC DEFAULT 0;

NOTIFY pgrst, 'reload schema';
