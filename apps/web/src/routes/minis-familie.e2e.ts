import { readFile } from 'node:fs/promises';
import { expect, test } from '../lib/e2e-hilfen';

/**
 * Rework P9e: Grundlagen für Familien. Familie Berger (Jonas) sieht die
 * Dienst-Karte, lädt die Dienste als .ics und findet die Schalter. Läuft an
 * jedem Stichtag 13.10.–12.12.: Der Zustand der Karte wird nicht fest
 * erwartet (davor, läuft oder geschafft), die Woche für alle (20.–26.12.)
 * sorgt an jedem Tag für kommende Dienste. Seit D3 ist die Karte eine Bühne,
 * benannt nach Zeitraum bzw. nächstem Gottesdienst, darum über `.dienstkarte`.
 */

test('Startseite zeigt die Dienst-Karte und führt zu den Minis (P9e)', async ({ page }) => {
	await page.goto('/');
	const karte = page.locator('.dienstkarte').getByRole('region');
	await expect(karte).toBeVisible();
	await karte.getByRole('link', { name: 'Zu den Dienstwochen' }).click();
	await expect(page).toHaveURL(/\/minis$/);
	// P9f2b: In der Woche davor steckt „Vor dem Dienst“ als eigene Region in der Karte.
	await expect(page.locator('.dienstkarte').getByRole('region').first()).toBeVisible();
});

test('„In meinen Kalender“ lädt eine .ics ohne Namen (P9e)', async ({ page }) => {
	await page.goto('/minis');
	const laden = page.waitForEvent('download');
	await page.getByRole('button', { name: 'In meinen Kalender' }).click();
	const datei = await laden;
	expect(datei.suggestedFilename()).toBe('minis-dienste.ics');
	const text = await readFile((await datei.path())!, 'utf8');
	expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
	expect(text).toContain('BEGIN:VEVENT');
	expect(text).toContain('TZID=Europe/Vienna');
	expect(text).toContain('SUMMARY:Ministrieren: ');
	expect(text).not.toContain('Jonas');
	await expect(page.getByText('Datei gespeichert.', { exact: false })).toBeVisible();
});

test('Plan: „Meine Dienste in den Kalender“ steht im Menü (P9e)', async ({ page }) => {
	await page.goto('/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await page.getByRole('button', { name: /^Weitere Aktionen/ }).click();
	await expect(page.getByRole('menuitem', { name: 'Meine Dienste in den Kalender' })).toBeVisible();
});

test('Einstellungen: Minis-Erinnerungen einzeln abschaltbar (P9e)', async ({ page }) => {
	await page.goto('/einstellungen#benachrichtigungen');
	const woche = page.getByRole('switch', { name: /Minis: eine Woche vorher/ });
	const vortag = page.getByRole('switch', { name: /Minis: am Vortag/ });
	await expect(woche).toBeChecked();
	await expect(vortag).toBeChecked();
	await woche.click();
	await expect(woche).not.toBeChecked();
	await expect(vortag).toBeChecked();
	await expect(page.getByRole('switch', { name: /Termine und Gruppenstunden/ })).toBeVisible();
	await expect(page.getByText('Erinnerungen erscheinen derzeit in der Glocke')).toBeVisible();
});
