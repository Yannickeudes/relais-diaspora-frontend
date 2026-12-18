import { describe, it, expect } from 'vitest';

describe('session helpers', () => {
  it('stocke et relit le token', async () => {
    const { setSession, getToken, getUser, clearSession } = await import('./session');
    setSession('tok', { id: 1, name: 'A', email: 'a@b.c', role: 'client', status: 'active', public_alias: 'a-1' });
    expect(getToken()).toBe('tok');
    expect(getUser()?.public_alias).toBe('a-1');
    clearSession();
    expect(getToken()).toBeNull();
  });
});
