import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { requireMock, fromMock, hashMock, sameOriginMock, afterChangeMock, auditMock } = vi.hoisted(() => ({
  requireMock: vi.fn(), fromMock: vi.fn(), hashMock: vi.fn(), sameOriginMock: vi.fn(),
  afterChangeMock: vi.fn(), auditMock: vi.fn(),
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
vi.mock('@/lib/audit/audit-log', () => ({ writeAuditLog: auditMock }));
vi.mock('@/lib/auth-utils', () => ({ hashPassword: hashMock }));
vi.mock('@/lib/security/same-origin', () => ({ isSameOriginRequest: sameOriginMock }));
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ from: fromMock }) }));

import { AdminSessionError } from '@/lib/auth/admin-session';
import { PATCH } from '@/app/api/users/[id]/route';

let role: any;
let current: any;
let updated: any;
const updateMock = vi.fn();

function select(result: () => unknown) {
  const q: any = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => result()) };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  return q;
}
function setup() {
  fromMock.mockImplementation((table: string) => {
    if (table === 'roles') return select(() => role);
    const q = select(() => current);
    q.update = updateMock;
    return q;
  });
  const chain: any = { eq: vi.fn(), select: vi.fn(), single: vi.fn(async () => updated) };
  chain.eq.mockReturnValue(chain); chain.select.mockReturnValue(chain);
  updateMock.mockReturnValue(chain);
}
const ctx = (id = 'u1') => ({ params: Promise.resolve({ id }) });
const BODY = { name: 'Ana Lopez', email: 'ana@x.com', role_id: 'role-owner', status: 'ACTIVE' };
const patch = (body: unknown) => new Request('http://localhost/api/users/u1', { method: 'PATCH', body: JSON.stringify(body) });

describe('PATCH /api/users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireMock.mockResolvedValue({ id: 'admin', roleId: 'role-admin' });
    sameOriginMock.mockReturnValue(true);
    hashMock.mockResolvedValue('hashed-secret');
    role = { data: { id: 'role-owner' }, error: null };
    current = { data: { id: 'u1', role_id: 'role-admin', status: 'ACTIVE' }, error: null };
    updated = { data: { id: 'u1', name: 'Ana Lopez', password: 'leak' }, error: null };
    setup();
  });

  it('returns 401 without session and does not touch the database', async () => {
    requireMock.mockRejectedValue(new AdminSessionError('x', 401));
    const res = await PATCH(patch(BODY), ctx());
    expect(res.status).toBe(401);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 403 for non-admin sessions', async () => {
    requireMock.mockRejectedValue(new AdminSessionError('x', 403));
    const res = await PATCH(patch(BODY), ctx());
    expect(res.status).toBe(403);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 403 for cross-origin requests', async () => {
    sameOriginMock.mockReturnValue(false);
    const res = await PATCH(patch(BODY), ctx());
    expect(res.status).toBe(403);
    expect(requireMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 400 when the role does not exist', async () => {
    role = { data: null, error: null };
    const res = await PATCH(patch({ ...BODY, role_id: 'role-fake' }), ctx());
    expect(res.status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 400 when the admin deactivates their own account', async () => {
    current = { data: { id: 'admin', role_id: 'role-admin', status: 'ACTIVE' }, error: null };
    role = { data: { id: 'role-admin' }, error: null };
    const res = await PATCH(patch({ ...BODY, role_id: 'role-admin', status: 'INACTIVE' }), ctx('admin'));
    expect(res.status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 400 when the admin changes their own role', async () => {
    current = { data: { id: 'admin', role_id: 'role-admin', status: 'ACTIVE' }, error: null };
    const res = await PATCH(patch(BODY), ctx('admin'));
    expect(res.status).toBe(400);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('updates, audits role and status changes and never leaks or logs the password', async () => {
    const res = await PATCH(patch({ ...BODY, status: 'INACTIVE', password: 'Segura123', passwordConfirmation: 'Segura123' }), ctx());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(JSON.stringify(await res.json())).not.toMatch(/password|leak/i);
    const actions = auditMock.mock.calls.map(([arg]) => arg.action);
    expect(actions).toEqual(['user.role_changed', 'user.status_changed']);
    expect(auditMock.mock.calls[0][0].metadata).toEqual({ previous_role_id: 'role-admin', new_role_id: 'role-owner' });
    expect(auditMock.mock.calls[1][0].metadata).toEqual({ previous_status: 'ACTIVE', new_status: 'INACTIVE' });
    expect(JSON.stringify(auditMock.mock.calls)).not.toMatch(/Segura123|hashed-secret/);
    expect(afterChangeMock).toHaveBeenCalledTimes(1);
  });

  it('does not expose Supabase error messages', async () => {
    updated = { data: null, error: { code: '23505', message: 'duplicate key users_email_key secret-detail' } };
    const res = await PATCH(patch(BODY), ctx());
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/duplicate|secret-detail/);
  });
});
