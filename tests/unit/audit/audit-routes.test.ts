import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { requireMock, fromMock, selectMock, orMock, limitMock, eqMock } = vi.hoisted(() => ({
  requireMock: vi.fn(), fromMock: vi.fn(), selectMock: vi.fn(), orMock: vi.fn(), limitMock: vi.fn(), eqMock: vi.fn(),
}));

vi.mock('@/lib/auth/admin-session', () => {
  class AdminSessionError extends Error {
    constructor(message: string, public status: number) { super(message); }
  }
  return { AdminSessionError, requireAdminOperationSession: requireMock };
});
vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: () => ({ from: fromMock }) }));

import { AdminSessionError } from '@/lib/auth/admin-session';
import { GET as getNotifications } from '@/app/api/audit/notifications/route';
import { GET as getEvents } from '@/app/api/audit/events/route';

let rows: any[];
const url = (path: string, qs = '') => new Request(`http://localhost/api/audit/${path}${qs}`);

describe('audit read routes', () => {
  beforeEach(() => {
    requireMock.mockResolvedValue({ id: 'a', roleId: 'role-admin' });
    const q: any = {};
    for (const m of ['gte', 'lte', 'order']) q[m] = vi.fn(() => q);
    q.eq = eqMock.mockImplementation(() => q);
    q.or = orMock.mockImplementation(() => q);
    q.limit = limitMock.mockImplementation(async () => ({ data: rows, error: null }));
    selectMock.mockReturnValue(q);
    fromMock.mockReturnValue({ select: selectMock });
    rows = [];
  });

  it.each([['notifications', getNotifications], ['events', getEvents]] as const)('%s: 401 and 403', async (path, handler) => {
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 401));
    expect((await handler(url(path))).status).toBe(401);
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 403));
    expect((await handler(url(path))).status).toBe(403);
    requireMock.mockResolvedValueOnce({ id: 'u', roleId: 'owen-business' });
    expect((await handler(url(path))).status).toBe(403);
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('notifications: never selects bodies/variables, masks recipient, no-store', async () => {
    rows = [{
      id: '11111111-1111-1111-1111-111111111111', template_key: 'password.changed', channel: 'email', status: 'failed',
      recipient: 'ana@example.com', error_message: 'fallo para +5212345678 y ana@example.com', rendered_subject: 'Hola',
      created_at: '2026-12-10T10:00:00Z', rendered_body: 'SECRETO', variables: { code: '123456' },
    }];
    const res = await getNotifications(url('notifications', '?channel=email&limit=500'));
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    const selected = selectMock.mock.calls[0][0] as string;
    expect(selected).not.toMatch(/rendered_body|variables|provider_response/);
    expect(limitMock).toHaveBeenCalledWith(101);
    const text = JSON.stringify(await res.json());
    expect(text).toContain('a***@example.com');
    expect(text).not.toContain('ana@example.com');
    expect(text).not.toContain('5212345678');
  });

  it('rejects invalid filters and cursors', async () => {
    expect((await getNotifications(url('notifications', '?channel=fax'))).status).toBe(400);
    expect((await getNotifications(url('notifications', '?cursor=%25%25'))).status).toBe(400);
    expect((await getEvents(url('events', '?action=a%20b;drop'))).status).toBe(400);
    expect((await getEvents(url('events', '?from=nope'))).status).toBe(400);
  });

  it('paginates with a cursor', async () => {
    rows = Array.from({ length: 3 }, (_, i) => ({
      id: `0000000${i}-0000-0000-0000-000000000000`, template_key: 'k', channel: 'push', status: 'sent',
      recipient: '', error_message: null, rendered_subject: null, created_at: `2026-12-10T10:00:0${i}Z`,
    }));
    const res = await getNotifications(url('notifications', '?limit=2'));
    const body = await res.json();
    expect(body.items).toHaveLength(2);
    expect(body.nextCursor).toBeTruthy();
    await getNotifications(url('notifications', `?cursor=${body.nextCursor}`));
    expect(orMock).toHaveBeenCalled();
  });

  it('events: strips sensitive metadata', async () => {
    rows = [{
      id: '11111111-1111-1111-1111-111111111111', created_at: '2026-12-10T10:00:00Z', actor_user_id: 'a', actor_name: 'Admin',
      actor_email: 'a@x.com', action: 'user.password_changed_by_admin', target_type: 'rider', target_id: 'r', target_user_id: 'u',
      metadata: { sessions_revoked: true, password_hash: 'zzz', nested: { token: 'ttt' } }, ip: '198.51.100.7',
    }];
    const res = await getEvents(url('events', '?action=user.password_changed_by_admin&target_type=rider'));
    const text = JSON.stringify(await res.json());
    expect(text).toContain('sessions_revoked');
    expect(text).not.toMatch(/zzz|ttt|password_hash/);
    expect(eqMock).toHaveBeenCalledWith('target_type', 'rider');
  });
});
