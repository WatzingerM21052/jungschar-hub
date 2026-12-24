import type { Ansicht } from '#lib/demo/konten.ts';
import { direktAls, expect, test } from '../lib/e2e-hilfen';

/*
 * Bildvergleich (Grafik-Runde 23.12.): Zehn wichtige Seiten müssen aussehen wie
 * beim letzten freigegebenen Stand (`bildvergleich/<handy|pc>/`). Gewollte
 * Änderung: Bilder ansehen, dann neu aufnehmen mit
 *   npx playwright test bildvergleich --update-snapshots
 *
 * Schriften sehen je Betriebssystem anders aus. Die Vorlagen stammen von
 * Windows, deshalb läuft der Vergleich nur dort und nicht in der CI.
 */
test.skip(process.platform !== 'win32', 'Vorlagen stammen von Windows');

const seiten: [string, string, Ansicht, Record<string, string>?][] = [
	['start-hell', '/', 'eltern'],
	['start-nacht', '/', 'eltern', { 'jh.modus': 'dunkel', 'jh.feste-zeit': 'nacht' }],
	['kalender', '/kalender', 'eltern'],
	['aktionen', '/aktionen', 'eltern'],
	['aktion-lager', '/aktionen/lager-2027', 'eltern'],
	['minis', '/minis', 'eltern'],
	['galerie', '/galerie', 'eltern'],
	['spiel', '/spiele/pinguinspiel', 'eltern'],
	['pass', '/mehr/pass', 'eltern'],
	['leitungsraum', '/leitung', 'leitung', { 'jh.design.leitungsraum': 'uebersicht' }]
];

for (const [name, pfad, ansicht, speicher] of seiten)
	test(`${name} sieht aus wie freigegeben`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.addInitScript(
			(werte) => {
				// Szenen und Reihenfolgen sonst bei jedem Laden anders.
				Math.random = () => 0.42;
				for (const [k, v] of Object.entries(werte)) {
					localStorage.setItem(k, v);
					sessionStorage.setItem(k, v);
				}
			},
			{
				'jh.modus': 'hell',
				'jh.feste-zeit': 'vormittag',
				'jh.jahreszeit': 'sommer',
				...speicher
			}
		);
		await direktAls(page, ansicht, pfad);
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		await page.waitForLoadState('networkidle');
		await expect(page).toHaveScreenshot(`${name}.webp`);
	});
