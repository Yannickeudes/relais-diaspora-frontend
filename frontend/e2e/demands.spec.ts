import { expect, test } from '@playwright/test';
import { loginAs, mockApi } from './helpers';

const DEMANDS = {
  demands: {
    data: [
      {
        id: 1, type: 'course', title: 'Courses de la semaine',
        description: 'Provisions pour la maisonnée : riz, huile, savon.',
        budget_max: 30000, city: 'Lomé', deadline: '2026-12-08', status: 'ouverte',
      },
      {
        id: 2, type: 'service', title: 'Démarches administratives',
        description: 'Renouvellement de documents.',
        budget_max: 15000, city: 'Cotonou', deadline: null, status: 'ouverte',
      },
    ],
  },
};

test.describe('Demandes', () => {
  test('affiche la liste des demandes ouvertes', async ({ page }) => {
    await loginAs(page);
    await mockApi(page, { 'GET /demands': DEMANDS });
    await page.goto('/demands');

    await expect(page.getByRole('heading', { name: 'Demandes ouvertes' })).toBeVisible();
    await expect(page.getByText('Courses de la semaine')).toBeVisible();
    await expect(page.getByText('30 000 FCFA')).toBeVisible();
    await expect(page.getByText('Démarches administratives')).toBeVisible();
  })

  test('le filtre par type est proposé', async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      'GET /demands': DEMANDS,
      'GET /demands?type=service': DEMANDS,
    });
    await page.goto('/demands');

    await expect(page.getByRole('button', { name: 'Course' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Construction' })).toBeVisible();
    await page.getByRole('button', { name: 'Service' }).click();
    await expect(page).toHaveURL(/demands/);
  })

  test('état vide quand aucune demande', async ({ page }) => {
    await loginAs(page);
    await mockApi(page, { 'GET /demands': { demands: { data: [] } } });
    await page.goto('/demands');
    await expect(page.getByText('Aucune demande ouverte.')).toBeVisible();
  })
})
