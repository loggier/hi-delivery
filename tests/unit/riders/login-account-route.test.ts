import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { requireMock, fromMock, hashMock, sameOriginMock, afterChangeMock } = vi.hoisted(() => ({
  requireMock: vi.fn(), fromMock: vi.fn(), hashMock: vi.fn(), sameOriginMock: vi.fn(), afterChangeMock: vi.fn(),
}));

vi.mock('@/lib/auth/admin-session', () => {
  class AdminSessionError extends Error {
    constructor(message: string, public status: number) { super(message); this.name = 'AdminSessionError'; }
  }
  return { AdminSessionError, requireAdminOperationSession: requireMock };
});
vi.mock('@/lib/audit/password-change', () => ({
  afterAdminPasswordChange: afterChangeMock,
  passwordUpdateFields: (hash: string) => ({ password: hash, password_changed_at: 'NOW' }),
}));
vi.mock('@/lib/auth-utils', () => ({ hashPassword: hashMock }));
vi.mock('@/lib/security/same-origin', () => ({ isSameOriginRequest: sameOriginMock }));
vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: () => ({ from: fromMock }) }));

import { AdminSessionError } from '@/lib/auth/admin-session';
import { GET, PATCH } from '@/app/api/riders/[id]/login-account/route';

let rider: any;
let user: any;
const updateEq = vi.fn();
const updateMock = vi.fn();

function select(result: () => unknown) {
  const q: any = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => result()) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  return q;
}
function setup() {
  const usersQuery = select(() => user);
  usersQuery.update = updateMock;
  fromMock.mockImplementation((table: string) => (table === 'riders' ? select(() => rider) : usersQuery));
}
const ctx = (id = 'rider-1') => ({ params: Promise.resolve({ id }) });
const patch = (body: unknown) => new Request('http://localhost/api/riders/rider-1/login-account', {
  method: 'PATCH', body: typeof body === 'string' ? body : JSON.stringify(body),
});
const VALID = { password: 'Segura123', passwordConfirmation: 'Segura123' };

describe('/api/riders/[id]/login-account', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireMock.mockResolvedValue({ id: 'admin', roleId: 'role-admin' });
    sameOriginMock.mockReturnValue(true);
    hashMock.mockResolvedValue('hashed-secret');
    updateEq.mockResolvedValue({ error: null });
    updateMock.mockReturnValue({ eq: updateEq });
    rider = { data: { user_id: 'u1', first_name: 'Ana', last_name: 'Lopez', phone_e164: '+5212345678' }, error: null };
    user = { data: { id: 'u1', name: 'Ana', email: 'ana@x.com', status: 'ACTIVE', password: 'leak' }, error: null };
    setup();
  });

  it('GET returns account data without password and with no-store', async () => {
    const res = await GET(new Request('http://localhost'), ctx());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    const text = JSON.stringify(await res.json());
    expect(text).toContain('ana@x.com');
    expect(text).toContain('+5212345678');
    expect(text).not.toMatch(/password|leak/i);
  });

  it('GET returns 401 without session and 403 for non-admin role', async () => {
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 401));
    expect((await GET(new Request('http://localhost'), ctx())).status).toBe(401);
    requireMock.mockResolvedValueOnce({ id: 'u', roleId: 'owen-business' });
    expect((await GET(new Request('http://localhost'), ctx())).status).toBe(403);
  });

  it('GET returns 404 when rider has no user_id', async () => {
    rider = { data: { user_id: null }, error: null }; setup();
    expect((await GET(new Request('http://localhost'), ctx())).status).toBe(404);
  });

  it('GET rejects invalid id', async () => {
    expect((await GET(new Request('http://localhost'), ctx('x'.repeat(200)))).status).toBe(400);
  });

  it('PATCH rejects cross-origin requests', async () => {
    sameOriginMock.mockReturnValue(false);
    expect((await PATCH(patch(VALID), ctx())).status).toBe(403);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it.each([
    ['extra field', { ...VALID, role: 'x' }],
    ['mismatch', { password: 'Segura123', passwordConfirmation: 'Otra1234' }],
    ['weak', { password: 'abcdefgh', passwordConfirmation: 'abcdefgh' }],
    ['non-string', { password: 1, passwordConfirmation: 1 }],
  ])('PATCH rejects %s', async (_l, body) => {
    expect((await PATCH(patch(body), ctx())).status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('PATCH rejects invalid JSON', async () => {
    expect((await PATCH(patch('{nope'), ctx())).status).toBe(400);
  });

  it('PATCH denies non-admin and unauthenticated', async () => {
    requireMock.mockResolvedValueOnce({ id: 'u', roleId: 'role-rider' });
    expect((await PATCH(patch(VALID), ctx())).status).toBe(403);
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 401));
    expect((await PATCH(patch(VALID), ctx())).status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('PATCH returns 404 when rider has no account', async () => {
    rider = { data: { user_id: null }, error: null }; setup();
    expect((await PATCH(patch(VALID), ctx())).status).toBe(404);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('PATCH hashes and stores the password without echoing it', async () => {
    const res = await PATCH(patch(VALID), ctx());
    expect(res.status).toBe(200);
    expect(hashMock).toHaveBeenCalledWith('Segura123');
    expect(updateMock).toHaveBeenCalledWith({ password: 'hashed-secret', password_changed_at: 'NOW' });
    expect(afterChangeMock).toHaveBeenCalledWith(expect.objectContaining({
      actor: expect.objectContaining({ id: 'admin' }), targetType: 'rider', targetId: 'rider-1', targetUserId: 'u1',
    }));
    expect(JSON.stringify(afterChangeMock.mock.calls)).not.toContain('Segura123');
    expect(updateEq).toHaveBeenCalledWith('id', 'u1');
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('Segura123');
    expect(text).not.toContain('hashed-secret');
  });
});
