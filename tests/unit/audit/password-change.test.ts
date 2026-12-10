import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { cookieGet, updateMock, isMock, neqMock, fromMock, auditMock, contactsMock, noticeMock } = vi.hoisted(() => ({
  cookieGet: vi.fn(), updateMock: vi.fn(), isMock: vi.fn(), neqMock: vi.fn(), fromMock: vi.fn(),
  auditMock: vi.fn(), contactsMock: vi.fn(), noticeMock: vi.fn(),
}));

vi.mock('next/headers', () => ({ cookies: async () => ({ get: cookieGet }) }));
vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: () => ({ from: fromMock }) }));
vi.mock('@/lib/audit/audit-log', () => ({ writeAuditLog: auditMock }));
vi.mock('@/lib/password-reset', () => ({ getResetContactsForUser: contactsMock, sendPasswordChangedNotice: noticeMock }));

import { hashSessionToken } from '@/lib/auth/admin-session';
import { afterAdminPasswordChange, passwordUpdateFields } from '@/lib/audit/password-change';

const actor = { id: 'admin-1', roleId: 'role-admin', status: 'ACTIVE', name: 'Admin', email: 'a@x.com' };
const request = new Request('http://x');

describe('password change effects', () => {
  beforeEach(() => {
    const q: any = {};
    q.eq = vi.fn(() => q); q.is = isMock.mockImplementation(() => q); q.neq = neqMock.mockImplementation(() => q);
    q.then = (resolve: (v: unknown) => void) => resolve({ error: null });
    updateMock.mockReturnValue(q);
    fromMock.mockReturnValue({ update: updateMock });
    contactsMock.mockResolvedValue({ name: 'Ana', email: 'ana@x.com', whatsappRecipient: '+5212345678' });
    noticeMock.mockResolvedValue(undefined);
  });

  it('passwordUpdateFields sets hash and password_changed_at', () => {
    const f = passwordUpdateFields('h');
    expect(f.password).toBe('h');
    expect(Date.parse(f.password_changed_at)).not.toBeNaN();
  });

  it('revokes active sessions, audits and notifies without any password', async () => {
    await afterAdminPasswordChange({ actor, targetType: 'rider', targetId: 'r1', targetUserId: 'u1', request });
    expect(fromMock).toHaveBeenCalledWith('admin_web_sessions');
    expect(updateMock).toHaveBeenCalledWith({ revoked_at: expect.any(String) });
    expect(isMock).toHaveBeenCalledWith('revoked_at', null);
    expect(neqMock).not.toHaveBeenCalled();
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({
      action: 'user.password_changed_by_admin', targetType: 'rider', targetUserId: 'u1',
      metadata: { sessions_revoked: true, self_change: false },
    }));
    expect(contactsMock).toHaveBeenCalledWith('u1', 'rider');
    expect(JSON.stringify(noticeMock.mock.calls)).not.toMatch(/password"|Segura/);
  });

  it('keeps the current session when the admin changes their own password', async () => {
    cookieGet.mockReturnValue({ value: 'raw-token' });
    await afterAdminPasswordChange({ actor, targetType: 'user', targetId: 'admin-1', targetUserId: 'admin-1', request });
    expect(neqMock).toHaveBeenCalledWith('token_hash', hashSessionToken('raw-token'));
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ metadata: { sessions_revoked: true, self_change: true } }));
    expect(contactsMock).toHaveBeenCalledWith('admin-1', 'web');
  });

  it('does not throw if the notice fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    noticeMock.mockRejectedValueOnce(new Error('down'));
    await expect(afterAdminPasswordChange({ actor, targetType: 'business', targetId: 'b', targetUserId: 'u', request })).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
