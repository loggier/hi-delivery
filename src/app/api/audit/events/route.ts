import { requireAdminOperationSession } from '@/lib/auth/admin-session';
import { sanitizeAuditMetadata } from '@/lib/audit/audit-log';
import {
  auditAuthError,
  auditJson,
  cursorFilter,
  decodeCursor,
  encodeCursor,
  parseDate,
  parseKey,
  parseLimit,
} from '@/lib/audit/query';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const COLUMNS =
  'id, created_at, actor_user_id, actor_name, actor_email, action, target_type, target_id, target_user_id, metadata, ip';

interface AuditRow {
  id: string;
  created_at: string;
  metadata: unknown;
  [key: string]: unknown;
}

export async function GET(request: Request) {
  try {
    const admin = await requireAdminOperationSession();
    if (admin.roleId !== 'role-admin') return auditJson({ error: 'Forbidden' }, 403);
  } catch (error) {
    return auditAuthError(error);
  }

  const params = new URL(request.url).searchParams;
  const action = parseKey(params.get('action'));
  const targetType = parseKey(params.get('target_type'));
  const from = parseDate(params.get('from'));
  const to = parseDate(params.get('to'), true);
  const cursor = decodeCursor(params.get('cursor'));
  if ([action, targetType, from, to, cursor].includes('invalid')) {
    return auditJson({ error: 'Invalid filters' }, 400);
  }
  const limit = parseLimit(params.get('limit'));

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase.from('audit_logs').select(COLUMNS);
    if (action) query = query.eq('action', action as string);
    if (targetType) query = query.eq('target_type', targetType as string);
    if (from) query = query.gte('created_at', from as string);
    if (to) query = query.lte('created_at', to as string);
    if (cursor && cursor !== 'invalid') query = query.or(cursorFilter(cursor));

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit + 1);
    if (error) return auditJson({ error: 'Unable to load audit events' }, 503);

    const rows = (data ?? []) as unknown as AuditRow[];
    const page = rows.slice(0, limit);
    return auditJson({
      items: page.map((row) => ({ ...row, metadata: sanitizeAuditMetadata(row.metadata ?? {}) })),
      nextCursor: rows.length > limit && page.length ? encodeCursor(page[page.length - 1]) : null,
    });
  } catch {
    return auditJson({ error: 'Unable to load audit events' }, 503);
  }
}
