import type { Page } from '@playwright/test';

export const DEMO_USER = {
  id: 1,
  name: 'Client Démo',
  email: 'client@demo.relais',
  role: 'client' as const,
  status: 'active',
  public_alias: 'client-alias-4821',
};

/** Connecte l'utilisateur factice avant tout chargement de page. */
export async function loginAs(page: Page, user = DEMO_USER) {
  await page.addInitScript(([token, u]) => {
    localStorage.setItem('rd_token', token as string);
    localStorage.setItem('rd_user', JSON.stringify(u));
  }, ['e2e-token', user]);
}

/**
 * Mock générique de l'API : routes explicites d'abord, sinon 404 JSON.
 * Usage : await mockApi(page, { 'GET /demands': {...} })
 */
export async function mockApi(page: Page, routes: Record<string, unknown>) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace('/api/v1', '')}${url.search}`;
    const baseKey = `${route.request().method()} ${url.pathname.replace('/api/v1', '')}`;

    const body = routes[key] ?? routes[baseKey];
    if (body === undefined) {
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"not found"}' });
      return;
    }
    const status = (body as { __status?: number }).__status ?? 200;
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}
