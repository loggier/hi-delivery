import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { insertMock, fromMock } = vi.hoisted(() => ({ insertMock: vi.fn(), fromMock: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: () => ({ from: fromMock }) }));

import { extractClientIp, sanitizeAuditMetadata, writeAuditLog } from '@/lib/audit/audit-log';

describe('sanitizeAuditMetadata', () => {
  it('removes sensitive keys recursively', () => {
    const out = sanitizeAuditMetadata({
      ok: 1,
      password: 'x', passwordConfirmation: 'x', password_hash: 'h', access_token: 't', refreshToken: 't',
      client_secret: 's', apiKey: 'k', Authorization: 'Bearer z',
      nested: { deep: [{ password: 'x', keep: 'v' }], secretValue: 1 },
    });
    expect(out).toEqual({ ok: 1, nested: { deep: [{ keep: 'v' }] } });
    expect(JSON.stringify(out)).not.toMatch(/password|token|secret|Bearer/i);
  });
});

describe('extractClientIp', () => {
  const req = (v?: string) => new Request('http://x', { headers: v ? { 'x-forwarded-for': v } : {} });
  it('takes the first valid value', () => expect(extractClientIp(req('203.0.113.5, 10.0.0.1'))).toBe('203.0.113.5'));
  it('rejects junk and missing', () => {
    expect(extractClientIp(req('<script>'))).toBeNull();
    expect(extractClientIp(req())).toBeNull();
    expect(extractClientIp(null)).toBeNull();
  });
});

describe('writeAuditLog', () => {
  beforeEach(() => {
    insertMock.mockResolvedValue({ error: null });
    fromMock.mockReturnValue({ insert: insertMock });
  });

  it('inserts a sanitized row', async () => {
    const ok = await writeAuditLog({
      actor: { id: 'a1', name: 'Admin', email: 'a@x.com' },
      action: 'user.password_changed_by_admin', targetType: 'rider', targetId: 'r1', targetUserId: 'u1',
      metadata: { password: 'Segura123', note: 'n' },
      request: new Request('http://x', { headers: { 'x-forwarded-for': '198.51.100.7' } }),
    });
    expect(ok).toBe(true);
    expect(fromMock).toHaveBeenCalledWith('audit_logs');
    const row = insertMock.mock.calls[0][0];
    expect(row).toMatchObject({ actor_user_id: 'a1', target_type: 'rider', metadata: { note: 'n' }, ip: '198.51.100.7' });
    expect(JSON.stringify(row)).not.toContain('Segura123');
  });

  it('never throws when the insert fails or rejects', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    insertMock.mockResolvedValueOnce({ error: { code: '42501', message: 'secret detail' } });
    await expect(writeAuditLog({ actor: null, action: 'x' })).resolves.toBe(false);
    insertMock.mockRejectedValueOnce(new Error('boom'));
    await expect(writeAuditLog({ actor: null, action: 'x' })).resolves.toBe(false);
    expect(JSON.stringify(spy.mock.calls)).not.toContain('secret detail');
    spy.mockRestore();
  });
});
