import { beforeEach, describe, expect, it, vi } from 'vitest';

const { verifyMock, freshMock, fromMock } = vi.hoisted(() => ({ verifyMock: vi.fn(), freshMock: vi.fn(), fromMock: vi.fn() }));

vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: () => ({ from: fromMock }) }));
vi.mock('@/lib/rider-token-freshness', () => ({ checkRiderTokenFreshness: freshMock }));
vi.mock('@/lib/rider-location-token', () => ({
  verifyRiderLocationRefreshToken: verifyMock,
  createRiderLocationToken: () => 'access',
  createRiderOrdersToken: () => 'orders',
  RIDER_ORDERS_TOKEN_TTL_SECONDS: 3600,
  TOKEN_TTL_SECONDS: 3600,
}));

import { POST } from '@/app/api/rider-auth/refresh/route';

const req = () => new Request('http://x', { method: 'POST', body: JSON.stringify({ refreshToken: 't', deviceId: 'd' }) });

describe('rider refresh after password change', () => {
  beforeEach(() => {
    verifyMock.mockReturnValue({ riderId: 'r1', deviceId: 'd', issuedAt: 100 });
    const q: any = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: { id: 'r1', status: 'active' }, error: null })) };
    fromMock.mockReturnValue(q);
  });

  it('returns 401 for tokens issued before password_changed_at', async () => {
    freshMock.mockResolvedValue('stale');
    const res = await POST(req());
    expect(res.status).toBe(401);
    expect(JSON.stringify(await res.json())).not.toContain('access');
  });

  it('issues tokens when fresh', async () => {
    freshMock.mockResolvedValue('fresh');
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect((await res.json()).accessToken).toBe('access');
  });

  it('503 when freshness cannot be checked', async () => {
    freshMock.mockResolvedValue('error');
    expect((await POST(req())).status).toBe(503);
  });
});
