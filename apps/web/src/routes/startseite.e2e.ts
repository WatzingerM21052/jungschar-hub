import { expect, test } from '@playwright/test';

test('Startseite zeigt Titel und Testhinweis', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jungschar-Hub');
	await expect(page.getByText('alle Inhalte sind erfunden')).toBeVisible();
});
