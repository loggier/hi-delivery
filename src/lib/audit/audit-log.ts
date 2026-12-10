import 'server-only';

import { isIP } from 'node:net';

import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export interface AuditActor {
  id: string;
  name?: string | null;
  email?: string | null;
}

export interface AuditLogInput {
  actor: AuditActor | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  targetUserId?: string | null;
  metadata?: Record<string, unknown> | null;
  request?: Request | null;
}

const BLOCKED_KEY = /pass(word|wd|phrase)|hash|token|secret|authorization|cookie|api[-_]?key|credential|otp|(reset|verification)[-_]?code/i;
const MAX_DEPTH = 6;
const MAX_STRING = 500;

/** Quita recursivamente cualquier clave sensible. Nunca devuelve contraseñas, hashes, tokens ni secretos. */
export function sanitizeAuditMetadata(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value === 'string') return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (depth >= MAX_DEPTH) return '[truncado]';
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitizeAuditMetadata(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (BLOCKED_KEY.test(key)) continue;
      out[key] = sanitizeAuditMetadata(val, depth + 1);
    }
    return out;
  }
  return null;
}

/** IP del cliente: primer valor de x-forwarded-for, solo si es una IP válida (máx. 45 caracteres). */
export function extractClientIp(request?: Request | null): string | null {
  const raw = request?.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!raw || raw.length > 45) return null;
  return isIP(raw) ? raw : null;
}

/** Registra un evento en audit_logs. Best-effort: nunca lanza ni bloquea la operación principal. */
export async function writeAuditLog(input: AuditLogInput): Promise<boolean> {
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from('audit_logs').insert({
      actor_user_id: input.actor?.id ?? null,
      actor_name: input.actor?.name ?? null,
      actor_email: input.actor?.email ?? null,
      action: input.action,
      target_type: input.targetType ?? null,
      target_id: input.targetId ?? null,
      target_user_id: input.targetUserId ?? null,
      metadata: sanitizeAuditMetadata(input.metadata ?? {}),
      ip: extractClientIp(input.request),
    });
    if (error) {
      console.error('Audit log write failed', { action: input.action, code: error.code });
      return false;
    }
    return true;
  } catch {
    console.error('Audit log write failed', { action: input.action });
    return false;
  }
}
