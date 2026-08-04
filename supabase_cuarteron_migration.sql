-- Agregar columna de precio para presentacion de 2500g (cuarterón) en los productos
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS price_2500 numeric;
