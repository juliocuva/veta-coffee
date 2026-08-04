-- Migración para separar el B2B en Café Verde/Granel y Marca Blanca
ALTER TABLE roaster_settings
ADD COLUMN bulk_enabled BOOLEAN DEFAULT false,
ADD COLUMN whitelabel_enabled BOOLEAN DEFAULT false;

-- Opcional: Si querías mantener lo que ya estaba activo en B2B para los dos nuevos
UPDATE roaster_settings
SET bulk_enabled = b2b_enabled,
    whitelabel_enabled = b2b_enabled
WHERE b2b_enabled = true;
