import { expect, test } from '@playwright/test';
import { DEMO_USER, mockApi } from './helpers';

test.describe('Authentification', () => {
  test('la page de connexion affiche le formulaire et le rappel démo', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByPlaceholder('E-mail')).toBeVisible();
    await expect(page.getByPlaceholder('Mot de passe')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
    await expect(page.getByText('client@demo.relais')).toBeVisible();
  })

  test('bascule vers le mode OTP', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Code OTP' }).click();
    await expect(page.getByPlaceholder('Code à 6 chiffres')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Recevoir un code' })).toBeVisible();
  })

  test('connexion réussie → redirection vers l\'accueil', async ({ page }) => {
    await mockApi(page, {
      'POST /auth/login': { token: 'e2e-token', user: DEMO_USER },
    });
    await page.goto('/login');
    await page.getByPlaceholder('E-mail').fill('client@demo.relais');
    await page.getByPlaceholder('Mot de passe').fill('Demo2026!');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByText('client-alias-4821')).toBeVisible();
  })

  test('identifiants invalides → message d\'erreur', async ({ page }) => {
    await mockApi(page, {
      'POST /auth/login': { __status: 422, message: 'Identifiants invalides' },
    });
    await page.goto('/login');
    await page.getByPlaceholder('E-mail').fill('client@demo.relais');
    await page.getByPlaceholder('Mot de passe').fill('mauvais');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByText('Identifiants invalides')).toBeVisible();
    await expect(page).toHaveURL('/login');
  })
})
