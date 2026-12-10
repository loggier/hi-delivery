import { describe, expect, it, vi } from 'vitest';

import { checkRiderTokenFreshness, isTokenOlderThanPasswordChange } from '@/lib/rider-token-freshness';

const CHANGED = '2026-12-10T12:00:00.000Z';
const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);

describe('isTokenOlderThanPasswordChange', () => {
  it('accepts everything when password_changed_at is null', () => {
    expect(isTokenOlderThanPasswordChange(undefined, null)).toBe(false);
    expect(isTokenOlderThanPasswordChange(1, null)).toBe(false);
  });
  it('rejects tokens issued before the change or without iat', () => {
    expect(isTokenOlderThanPasswordChange(sec(CHANGED) - 10, CHANGED)).toBe(true);
    expect(isTokenOlderThanPasswordChange(undefined, CHANGED)).toBe(true);
  });
  it('accepts tokens issued at or after the change', () => {
    expect(isTokenOlderThanPasswordChange(sec(CHANGED), CHANGED)).toBe(false);
    expect(isTokenOlderThanPasswordChange(sec(CHANGED) + 5, CHANGED)).toBe(false);
  });
});

function client(rider: unknown, user: unknown, userError: unknown = null) {
  const make = (result: unknown) => {
    const q: any = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => result) };
    return q;
  };
  return { from: (t: string) => (t === 'riders' ? make({ data: rider, error: null }) : make({ data: user, error: userError })) } as any;
}

describe('checkRiderTokenFreshness', () => {
  it('stale when the token predates the change', async () => {
    expect(await checkRiderTokenFreshness(client({ user_id: 'u' }, { password_changed_at: CHANGED }), 'r', sec(CHANGED) - 60)).toBe('stale');
  });
  it('fresh when never changed or issued afterwards', async () => {
    expect(await checkRiderTokenFreshness(client({ user_id: 'u' }, { password_changed_at: null }), 'r', 1)).toBe('fresh');
    expect(await checkRiderTokenFreshness(client({ user_id: 'u' }, { password_changed_at: CHANGED }), 'r', sec(CHANGED) + 1)).toBe('fresh');
  });
  it('error on database failure', async () => {
    expect(await checkRiderTokenFreshness(client({ user_id: 'u' }, null, { message: 'x' }), 'r', 1)).toBe('error');
  });
});
