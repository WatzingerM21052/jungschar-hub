import type { Page } from '@playwright/test';
import { startGruppenstunden } from '../lib/demo/gruppenstunden';
import { START_REZEPTE } from '../lib/demo/rezepte';
import { startRituale } from '../lib/demo/rituale';
import { spiele } from '../lib/demo/spiele';
import { startSpielgeschichten } from '../lib/demo/spielgeschichten';
import { direktAls, expect, test } from '../lib/e2e-hilfen';

/*
 * Eine Vorlage, eine Seite (24.12.): Von jeder Sorte die längsten Einträge als
 * echtes PDF, schwarz-weiß und bunt. Papier ist überall gleich, darum nur am PC.
 */
const laengste = (liste: readonly { id: string }[], n = 12) =>
	[...liste]
		.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)
		.slice(0, n)
		.map((x) => x.id);

const seiten = async (page: Page) =>
	(
		(await page.pdf({ preferCSSPageSize: true, printBackground: true }))
			.toString('latin1')
			.match(/\/Type\s*\/Page\b(?!s)/g) ?? []
	).length;

const SORTEN = [
	['/spiele', laengste(spiele)],
	['/rituale', laengste(startRituale)],
	['/gruppenstunden', laengste(startGruppenstunden)],
	['/spielgeschichten', laengste(startSpielgeschichten)],
	['/leitung/rezepte', laengste(START_REZEPTE)]
] as const;

for (const farbe of ['sw', 'bunt'])
	for (const [pfad, ids] of SORTEN)
		test(`Druck ${farbe}: ${pfad} passt auf eine Seite`, async ({ page }, info) => {
			test.skip(info.project.name !== 'pc', 'Papier ist am Handy gleich');
			test.setTimeout(90_000);
			await page.addInitScript(
				(f) => localStorage.setItem('jh.druck', JSON.stringify({ farbe: f, stunde: 'ablauf' })),
				farbe
			);
			await direktAls(page, 'leitung', pfad);
			const zuLang: string[] = [];
			for (const id of ids) {
				await page.goto(`${pfad}/${id}`);
				await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
				await page.evaluate(() => document.fonts.ready);
				const n = await seiten(page);
				if (n !== 1) zuLang.push(`${id}: ${n}`);
			}
			expect(zuLang).toEqual([]);
		});

/* Elternbriefe: der Lagerbrief mit Packliste darf den Abschnitt auf Seite 2 haben. */
test('Druck: Elternbriefe bleiben kurz', async ({ page }, info) => {
	test.skip(info.project.name !== 'pc', 'Papier ist am Handy gleich');
	await direktAls(page, 'leitung', '/leitung/elternbriefe');
	const gezaehlt: Record<string, number> = {};
	for (const id of ['b-elternabend', 'b-jahr', 'b-lager']) {
		await page.goto(`/leitung/elternbriefe/${id}`);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await page.evaluate(() => document.fonts.ready);
		gezaehlt[id] = await seiten(page);
	}
	expect(gezaehlt).toEqual({ 'b-elternabend': 1, 'b-jahr': 1, 'b-lager': 2 });
});
