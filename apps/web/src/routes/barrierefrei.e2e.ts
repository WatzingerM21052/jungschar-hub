import AxeBuilder from '@axe-core/playwright';
import type { Ansicht } from '#lib/demo/konten.ts';
import { direktAls, expect, test } from '../lib/e2e-hilfen';

/*
 * Automatische Prüfung mit axe-core (Grafik-Runde 23.12.): Kontraste,
 * Beschriftungen, Rollen nach WCAG 2.2 A und AA, auf den wichtigsten Seiten,
 * hell und dunkel. Dazu Schrift in der Farbe ihrer Fläche wie im Dezember beim
 * leeren Druckknopf im Sternenhimmel-Pass. Text direkt auf Bildern und
 * Verläufen kann axe nicht beurteilen, das bleibt Sache der Sichtung.
 */
const seiten: [string, Ansicht, Record<string, string>?][] = [
	['/', 'eltern'],
	['/kalender', 'eltern'],
	['/aktionen', 'eltern'],
	['/aktionen/lager-2027', 'eltern'],
	['/minis', 'eltern'],
	['/galerie', 'eltern'],
	['/fundbuero', 'eltern'],
	['/spiele', 'eltern'],
	['/spiele/pinguinspiel', 'eltern'],
	['/mehr/pass', 'eltern'],
	['/mehr/pass', 'eltern', { 'jh.pass.ansicht': 'sternbild' }],
	['/einstellungen', 'eltern'],
	['/einstellungen#benachrichtigungen', 'eltern'],
	['/einladung', 'eltern'],
	['/neues-passwort', 'eltern'],
	['/einrichten', 'eltern'],
	['/leitung', 'leitung', { 'jh.design.leitungsraum': 'uebersicht' }],
	['/leitung/gruppe', 'leitung'],
	['/leitung/rezepte', 'leitung']
];

/*
 * Hier weicht der Name absichtlich vom sichtbaren Kürzel ab: Initialen im
 * Profilbild, „Sa 12“ im Tagesstreifen und „26/27“ auf den Lesezeichen sind
 * Abkürzungen, der Name sagt sie ausgeschrieben („Samstag, 12. Dezember“).
 */
const KUERZEL = /profilbild|streifen-tag|Jungscharjahr \S+ aufschlagen/;
const erlaubt = (regel: string, html: string) =>
	regel === 'label-content-name-mismatch' && KUERZEL.test(html);

for (const modus of ['hell', 'dunkel'])
	for (const [pfad, ansicht, speicher] of seiten) {
		const zusatz = speicher ? ` (${Object.values(speicher)[0]})` : '';
		test(`${pfad}${zusatz} ist ${modus} ohne Befund`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.addInitScript(
				(werte) => {
					for (const [k, v] of Object.entries(werte)) localStorage.setItem(k, v);
				},
				{ 'jh.modus': modus, ...speicher }
			);
			await direktAls(page, ansicht, pfad);
			await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
			await page.evaluate(() => document.fonts.ready);
			const { violations, incomplete } = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
				// Verkleinerte Theme-Vorschau: reines Bild, für Vorleser ausgeblendet.
				.exclude('.tv-huelle')
				.analyze();
			// Schrift genau in der Farbe der Fläche (leerer Knopf) meldet axe nur als „unklar“.
			const unsichtbar = incomplete.map((v) => ({
				...v,
				nodes: v.nodes.filter((n) => n.any[0]?.data?.messageKey === 'equalRatio')
			}));
			// Kurz und lesbar statt des ganzen axe-Berichts.
			expect(
				[...violations, ...unsichtbar].flatMap((v) =>
					v.nodes
						.filter((n) => !erlaubt(v.id, n.html))
						.map((n) => `${v.id}: ${n.target.join(' ')} – ${n.any[0]?.message ?? v.help}`)
				)
			).toEqual([]);
		});
	}
