import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { requireMock, sameOriginMock } = vi.hoisted(() => ({ requireMock: vi.fn(), sameOriginMock: vi.fn() }));
vi.mock('@/lib/auth/admin-session', () => {
  class AdminSessionError extends Error {
    constructor(message: string, public status: number) { super(message); this.name = 'AdminSessionError'; }
  }
  return { AdminSessionError, requireAdminOperationSession: requireMock };
});
vi.mock('@/lib/security/same-origin', () => ({ isSameOriginRequest: sameOriginMock }));

import { AdminSessionError } from '@/lib/auth/admin-session';
import { guardAdminRequest, isGuardResponse } from '@/lib/auth/admin-api-guard';

describe('guardAdminRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireMock.mockResolvedValue({ id: 'a', roleId: 'role-admin' });
    sameOriginMock.mockReturnValue(true);
  });

  it('rejects cross-origin POST with 403', async () => {
    sameOriginMock.mockReturnValue(false);
    const r = await guardAdminRequest(new Request('http://x/api', { method: 'POST' }));
    expect(isGuardResponse(r) && r.status).toBe(403);
  });
  it('returns 401 and 403 from the session', async () => {
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 401));
    const a = await guardAdminRequest(new Request('http://x/api', { method: 'GET' }));
    expect(isGuardResponse(a) && a.status).toBe(401);
    requireMock.mockRejectedValueOnce(new AdminSessionError('x', 403));
    const b = await guardAdminRequest(new Request('http://x/api', { method: 'DELETE' }));
    expect(isGuardResponse(b) && b.status).toBe(403);
  });
  it('lets GET skip the origin check and returns the admin', async () => {
    sameOriginMock.mockReturnValue(false);
    const r = await guardAdminRequest(new Request('http://x/api', { method: 'GET' }));
    expect(isGuardResponse(r)).toBe(false);
  });
});
