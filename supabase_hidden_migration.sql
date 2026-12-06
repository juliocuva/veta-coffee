-- Agregar columna para ocultar variedades sin eliminarlas
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN DEFAULT false NOT NULL;

NOTIFY pgrst, 'reload schema';
