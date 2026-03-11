-- Fix SECURITY DEFINER view issue on v_safe_store_staff
-- Recreate as SECURITY INVOKER (default, but explicit)
DROP VIEW IF EXISTS v_safe_store_staff;

CREATE VIEW v_safe_store_staff 
WITH (security_invoker = true) AS
SELECT 
  id, store_id, name, cpf, role, is_active,
  created_at, updated_at
FROM store_staff;

GRANT SELECT ON v_safe_store_staff TO authenticated;
