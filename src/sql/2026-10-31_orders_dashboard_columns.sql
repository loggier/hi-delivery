-- Columnas de pedidos que requieren los dashboards (forward-only, sin DROP ni DELETE).
-- Todas nullable, sin default y sin NOT NULL: no modifican filas existentes.

ALTER TABLE grupohubs.orders ADD COLUMN IF NOT EXISTS delivery_failure_reason TEXT;
ALTER TABLE grupohubs.orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE grupohubs.orders ADD COLUMN IF NOT EXISTS expected_delivery_at TIMESTAMPTZ;

-- cancelled_by: el CHECK sólo se agrega si la columna es nueva. Así no falla
-- si ya existiera con valores fuera de la lista.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'grupohubs'
      AND table_name = 'orders'
      AND column_name = 'cancelled_by'
  ) THEN
    ALTER TABLE grupohubs.orders ADD COLUMN cancelled_by TEXT;
    ALTER TABLE grupohubs.orders
      ADD CONSTRAINT orders_cancelled_by_check
      CHECK (cancelled_by IN ('negocio', 'repartidor', 'cliente', 'admin', 'sistema'));
  END IF;
END
$$;
