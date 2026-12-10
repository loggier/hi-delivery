-- Cierra el acceso público a notification_logs.
-- Hallazgo (2026-12-10): anon podía leer todas las columnas (recipient, rendered_body, variables),
-- que incluyen teléfonos y enlaces de registro. Solo el servidor (service_role) debe leer/escribir.
-- Rollback (requiere autorización aparte):
--   GRANT SELECT ON grupohubs.notification_logs TO anon, authenticated;
--   ALTER TABLE grupohubs.notification_logs DISABLE ROW LEVEL SECURITY;

BEGIN;

ALTER TABLE grupohubs.notification_logs ENABLE ROW LEVEL SECURITY;
-- Sin políticas: anon y authenticated no ven ni escriben. service_role omite RLS.

REVOKE ALL ON TABLE grupohubs.notification_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE grupohubs.notification_logs TO service_role;

COMMIT;
