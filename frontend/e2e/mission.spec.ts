import { expect, test } from '@playwright/test';
import { DEMO_USER, loginAs, mockApi } from './helpers';

const MISSION = {
  mission: {
    id: 12,
    status: 'en_cours',
    client_id: DEMO_USER.id,
    provider_id: 99,
    demand: { title: 'Courses de la semaine', type: 'course' },
    offer: { price: 25000 },
    payment: { id: 5, status: 'sequestre', status_label: 'Fonds séquestrés', amount: 30000, currency: 'XOF' },
  },
  counterpart: 'livreur-koffi-2210',
};

function mockMission(page: import('@playwright/test').Page, messageStatus = 201, messageBody: unknown = { message: { id: 1, body: 'ok', was_filtered: false, created_at: '2026-12-08T10:00:00Z', user_id: DEMO_USER.id, author_alias: DEMO_USER.public_alias } }) {
  return mockApi(page, {
    'GET /missions/12': MISSION,
    'GET /missions/12/messages': { messages: [
      { id: 1, body: 'La course est prévue demain ?', was_filtered: false, created_at: '2026-12-08T09:00:00Z', user_id: DEMO_USER.id, author_alias: 'client-alias-4821' },
      { id: 2, body: 'Oui, passage à 10h.', was_filtered: false, created_at: '2026-12-08T09:05:00Z', user_id: 99, author_alias: 'livreur-koffi-2210' },
    ] },
    'GET /missions/12/steps': { steps: [] },
    'POST /missions/12/messages': { __status: messageStatus, ...(messageBody as object) },
  });
}

test.describe('Mission — suivi, paiement, chat', () => {
  test('affiche la mission, le paiement séquestré et le chat', async ({ page }) => {
    await loginAs(page);
    await mockMission(page);
    await page.goto('/missions/12');

    await expect(page.getByRole('heading', { name: 'Courses de la semaine' })).toBeVisible();
    await expect(page.getByText('livreur-koffi-2210', { exact: true })).toBeVisible();
    await expect(page.getByText('30 000 XOF')).toBeVisible();
    await expect(page.getByText('Fonds séquestrés')).toBeVisible();
    await expect(page.getByText('La course est prévue demain ?')).toBeVisible();
    // Rappel confidentialité affiché.
    await expect(page.getByText('Les coordonnées sont interdites et automatiquement masquées.')).toBeVisible();
  })

  test('un message de coordonnées est refusé (422) et l\'erreur s\'affiche', async ({ page }) => {
    await loginAs(page);
    await mockMission(page, 422, { message: 'Message refusé : la plateforme interdit tout échange de coordonnées.' });
    await page.goto('/missions/12');

    await page.getByPlaceholder('Votre message…').fill('Mon numéro est le 07 90 12 34 56');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.getByText('Message refusé')).toBeVisible();
  })

  test('le client peut saisir le code de remise quand le paiement est séquestré', async ({ page }) => {
    await loginAs(page);
    await mockMission(page);
    await page.goto('/missions/12');

    await expect(page.getByPlaceholder('Code remise')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Valider la livraison' })).toBeVisible();
  })
})
