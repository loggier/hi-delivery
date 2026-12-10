-- Auditoría de acciones administrativas + invalidación de tokens de repartidor al cambiar contraseña.
-- Forward-only y aditiva: crea una tabla nueva y una columna nullable. No modifica datos existentes.
-- La columna nueva users.password_changed_at NO se agrega al GRANT SELECT por columnas de anon
-- (20261103020000), así que anon no puede leerla.
-- Rollback (una línea, requiere autorización aparte):
--   DROP TABLE grupohubs.audit_logs; ALTER TABLE grupohubs.users DROP COLUMN password_changed_at;

BEGIN;

CREATE TABLE IF NOT EXISTS grupohubs.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  actor_user_id text,
  actor_name text,
  actor_email text,
  action text NOT NULL,
  target_type text,
  target_id text,
  target_user_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip text
);

COMMENT ON TABLE grupohubs.audit_logs IS
  'Bitácora append-only de acciones administrativas. Solo service role. metadata nunca debe contener contraseñas, hashes ni tokens.';

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON grupohubs.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON grupohubs.audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_target_idx ON grupohubs.audit_logs (target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON grupohubs.audit_logs (actor_user_id, created_at DESC);

ALTER TABLE grupohubs.audit_logs ENABLE ROW LEVEL SECURITY;
-- Sin políticas: anon y authenticated no ven ni escriben. service_role omite RLS.

REVOKE ALL ON TABLE grupohubs.audit_logs FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON TABLE grupohubs.audit_logs TO service_role;

-- Defensa en profundidad: aunque se concedan UPDATE/DELETE/TRUNCATE por error, fallan.
CREATE OR REPLACE FUNCTION grupohubs.audit_logs_block_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs es append-only';
END;
$$;

DROP TRIGGER IF EXISTS audit_logs_no_update_delete ON grupohubs.audit_logs;
CREATE TRIGGER audit_logs_no_update_delete
  BEFORE UPDATE OR DELETE ON grupohubs.audit_logs
  FOR EACH ROW EXECUTE FUNCTION grupohubs.audit_logs_block_mutation();

DROP TRIGGER IF EXISTS audit_logs_no_truncate ON grupohubs.audit_logs;
CREATE TRIGGER audit_logs_no_truncate
  BEFORE TRUNCATE ON grupohubs.audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION grupohubs.audit_logs_block_mutation();

-- Tokens de repartidor emitidos antes de esta fecha se consideran inválidos (lo valida el backend).
ALTER TABLE grupohubs.users ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;
-- Sin GRANT a anon: su SELECT en users es por columnas y esta no está incluida.

COMMIT;
