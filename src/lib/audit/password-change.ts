import 'server-only';

import { cookies } from 'next/headers';

import { ADMIN_SESSION_COOKIE, hashSessionToken, type AdminOperationUser } from '@/lib/auth/admin-session';
import { getResetContactsForUser, sendPasswordChangedNotice } from '@/lib/password-reset';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from './audit-log';

export type PasswordChangeTargetType = 'rider' | 'business' | 'user';

/** Campos que acompañan siempre al hash en el UPDATE de users. */
export function passwordUpdateFields(passwordHash: string) {
  return { password: passwordHash, password_changed_at: new Date().toISOString() };
}

async function currentSessionHash(): Promise<string | null> {
  try {
    const raw = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
    return raw ? hashSessionToken(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Revoca las sesiones web activas del usuario. Si el admin cambia su propia contraseña se conserva
 * la sesión actual (para no desloguearlo de forma inesperada) y se cierran las demás.
 */
export async function revokeUserWebSessions(userId: string, keepTokenHash?: string | null): Promise<boolean> {
  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from('admin_web_sessions')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('revoked_at', null);
    if (keepTokenHash) query = query.neq('token_hash', keepTokenHash);
    const { error } = await query;
    if (error) {
      console.error('Web session revocation failed', { code: error.code });
      return false;
    }
    return true;
  } catch {
    console.error('Web session revocation failed');
    return false;
  }
}

/**
 * Efectos posteriores a un cambio de contraseña hecho por un admin: revocar sesiones web,
 * registrar auditoría y avisar al usuario. Todo best-effort; nunca incluye la contraseña.
 */
export async function afterAdminPasswordChange(input: {
  actor: AdminOperationUser;
  targetType: PasswordChangeTargetType;
  targetId: string;
  targetUserId: string;
  request: Request;
}): Promise<void> {
  const isSelf = input.actor.id === input.targetUserId;
  const keepHash = isSelf ? await currentSessionHash() : null;
  const sessionsRevoked = await revokeUserWebSessions(input.targetUserId, keepHash);

  await writeAuditLog({
    actor: input.actor,
    action: 'user.password_changed_by_admin',
    targetType: input.targetType,
    targetId: input.targetId,
    targetUserId: input.targetUserId,
    metadata: { sessions_revoked: sessionsRevoked, self_change: isSelf },
    request: input.request,
  });

  try {
    const contacts = await getResetContactsForUser(input.targetUserId, input.targetType === 'rider' ? 'rider' : 'web');
    await sendPasswordChangedNotice({
      recipient: contacts.whatsappRecipient,
      userName: contacts.name,
      userEmail: contacts.email,
    });
  } catch {
    console.error('Password changed notice failed');
  }
}
