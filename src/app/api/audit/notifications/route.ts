import { requireAdminOperationSession } from '@/lib/auth/admin-session';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
  auditAuthError,
  auditJson,
  cursorFilter,
  decodeCursor,
  encodeCursor,
  maskRecipient,
  parseDate,
  parseEnum,
  parseKey,
  parseLimit,
  redactFreeText,
} from '@/lib/audit/query';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

// Nunca se selecciona rendered_body, variables ni provider_response.
const SAFE_COLUMNS = 'id, template_key, channel, status, recipient, error_message, rendered_subject, created_at';

interface NotificationRow {
  id: string;
  template_key: string;
  channel: string;
  status: string;
  recipient: string | null;
  error_message: string | null;
  rendered_subject: string | null;
  created_at: string;
}

export async function GET(request: Request) {
  try {
    const admin = await requireAdminOperationSession();
    if (admin.roleId !== 'role-admin') return auditJson({ error: 'Forbidden' }, 403);
  } catch (error) {
    return auditAuthError(error);
  }

  const params = new URL(request.url).searchParams;
  const channel = parseEnum(params.get('channel'), NOTIFICATION_CHANNELS);
  const status = parseEnum(params.get('status'), NOTIFICATION_STATUSES);
  const templateKey = parseKey(params.get('template_key'));
  const from = parseDate(params.get('from'));
  const to = parseDate(params.get('to'), true);
  const cursor = decodeCursor(params.get('cursor'));
  if ([channel, status, templateKey, from, to, cursor].includes('invalid')) {
    return auditJson({ error: 'Invalid filters' }, 400);
  }
  const limit = parseLimit(params.get('limit'));

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase.from('notification_logs').select(SAFE_COLUMNS);
    if (channel) query = query.eq('channel', channel as string);
    if (status) query = query.eq('status', status as string);
    if (templateKey) query = query.eq('template_key', templateKey as string);
    if (from) query = query.gte('created_at', from as string);
    if (to) query = query.lte('created_at', to as string);
    if (cursor && cursor !== 'invalid') query = query.or(cursorFilter(cursor));

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit + 1);
    if (error) return auditJson({ error: 'Unable to load notifications' }, 503);

    const rows = (data ?? []) as unknown as NotificationRow[];
    const page = rows.slice(0, limit);
    return auditJson({
      items: page.map((row) => ({
        id: row.id,
        template_key: row.template_key,
        channel: row.channel,
        status: row.status,
        recipient: maskRecipient(row.recipient),
        error_message: redactFreeText(row.error_message),
        rendered_subject: redactFreeText(row.rendered_subject),
        created_at: row.created_at,
      })),
      nextCursor: rows.length > limit && page.length ? encodeCursor(page[page.length - 1]) : null,
    });
  } catch {
    return auditJson({ error: 'Unable to load notifications' }, 503);
  }
}
