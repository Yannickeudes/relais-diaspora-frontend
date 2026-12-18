import { defineConfig, devices } from '@playwright/test';

/**
 * Tests E2E de la PWA. L'API est mockée via page.route : la suite vérifie
 * le comportement de l'interface sans dépendre du backend.
 * Pour un test réel de bout en bout, lancer la stack Docker et mettre
 * E2E_LIVE=1 (les specs mockées restent valides ; ajouter alors des specs live).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 7'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
