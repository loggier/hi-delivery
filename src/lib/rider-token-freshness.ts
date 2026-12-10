import type { createSupabaseAdminClient } from '@/lib/supabase/admin';

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export type RiderTokenFreshness = 'fresh' | 'stale' | 'error';

/**
 * Compara el `issuedAt` (segundos) de un token de repartidor con `users.password_changed_at`.
 * - password_changed_at nulo: el token se acepta (incluye tokens viejos sin iat).
 * - password_changed_at presente: el token debe traer iat y haber sido emitido en o despues del cambio.
 */
export function isTokenOlderThanPasswordChange(issuedAtSeconds: unknown, passwordChangedAt: string | null | undefined): boolean {
  if (!passwordChangedAt) return false;
  const changedMs = Date.parse(passwordChangedAt);
  if (!Number.isFinite(changedMs)) return false;
  if (typeof issuedAtSeconds !== 'number' || !Number.isFinite(issuedAtSeconds)) return true;
  return issuedAtSeconds * 1000 < Math.floor(changedMs / 1000) * 1000;
}

/** Consulta riders.user_id -> users.password_changed_at y decide si el token sigue vigente. */
export async function checkRiderTokenFreshness(
  supabase: AdminClient,
  riderId: string,
  issuedAtSeconds: unknown,
): Promise<RiderTokenFreshness> {
  const { data: rider, error: riderError } = await supabase
    .from('riders')
    .select('user_id')
    .eq('id', riderId)
    .maybeSingle();
  if (riderError) return 'error';
  if (!rider?.user_id) return 'fresh';

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('password_changed_at')
    .eq('id', rider.user_id)
    .maybeSingle();
  if (userError) return 'error';

  return isTokenOlderThanPasswordChange(issuedAtSeconds, user?.password_changed_at) ? 'stale' : 'fresh';
}
