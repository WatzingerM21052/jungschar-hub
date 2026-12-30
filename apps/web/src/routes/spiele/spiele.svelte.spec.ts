import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { MERK_SCHLUESSEL, merklisteLeeren } from '#lib/spiele/merkliste.svelte.ts';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { waehle } from '#lib/klappwahl-test.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { weiter, zumTeil } from '#lib/teile-test.ts';
import Seite from './+page.svelte';

/*
 * „Überrasch mich“ (User 28.11.): Der Würfel zieht ein Spiel aus den
 * aktuellen Treffern, markiert es, fokussiert seinen Link zur Detailseite
 * (Paket 4) und sagt es an.
 */
describe('Spielesammlung: Überrasch mich', () => {
	it('markiert genau ein Spiel, fokussiert seinen Link und sagt es an', async () => {
		await render(Seite);
		await page.getByRole('button', { name: 'Überrasch mich' }).click();
		await expect
			.poll(() => document.querySelectorAll('.karte.gezogen').length, { timeout: 3000 })
			.toBe(1);
		const karte = document.querySelector<HTMLElement>('.karte.gezogen')!;
		const titel = karte.querySelector('h2')!.textContent!.trim();
		const link = karte.querySelector<HTMLAnchorElement>('h2 a')!;
		expect(document.activeElement).toBe(link);
		expect(link.getAttribute('href')).toMatch(
			new RegExp(`/spiele/${karte.id.replace('spiel-', '')}$`)
		);
		await expect.poll(() => document.body.textContent).toContain(`Wie wär’s mit „${titel}“?`);
	});

	it('zieht nie zweimal hintereinander dasselbe', async () => {
		await render(Seite);
		const knopf = page.getByRole('button', { name: 'Überrasch mich' });
		let vorher = '';
		for (let n = 0; n < 4; n++) {
			await knopf.click();
			await expect
				.poll(() => document.querySelector('.karte.gezogen h2')?.textContent ?? '', {
					timeout: 3000
				})
				.not.toBe(vorher);
			vorher = document.querySelector('.karte.gezogen h2')!.textContent!;
		}
	});
});

describe('Spielesammlung: Lesezeichen (Entwurfsrunde 30.11.)', () => {
	beforeEach(() => merklisteLeeren());

	it('merkt ein Spiel am Gerät und „Gemerkt“ zeigt nur gemerkte', async () => {
		await render(Seite);
		const merken = page.getByRole('button', { name: 'Obstsalat merken' });
		await expect.element(merken).toHaveAttribute('aria-pressed', 'false');
		await merken.click();
		await expect.element(merken).toHaveAttribute('aria-pressed', 'true');
		expect(JSON.parse(localStorage.getItem(MERK_SCHLUESSEL)!)).toEqual(['obstsalat']);

		await page.getByRole('button', { name: /^Gemerkt/ }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('1 Spiel');
		await expect.element(page.getByRole('link', { name: 'Obstsalat' })).toBeVisible();
	});

	it('ohne Gemerktes erklärt die Liste, wie man merkt', async () => {
		await render(Seite);
		await page.getByRole('button', { name: /^Gemerkt/ }).click();
		await expect.element(page.getByText('Noch nichts gemerkt')).toBeVisible();
	});
});

/*
 * Nacht-Durchsicht 6.12. (Regel „jede Größe passt“): 24 Spiele je Seite,
 * Blättern darunter, jeder Filter beginnt wieder auf Seite 1.
 */
describe('Spielesammlung: Blättern', () => {
	beforeEach(() => merklisteLeeren());

	it('zeigt 24 Spiele je Seite und springt bei einer Suche auf Seite 1', async () => {
		await render(Seite);
		expect(document.querySelectorAll('.spiele > li')).toHaveLength(24);
		const erste = document.querySelector('.spiele h2')!.textContent;
		await page.getByRole('button', { name: /nächste Seite/i }).click();
		await expect.poll(() => document.querySelector('.spiele h2')!.textContent).not.toBe(erste);
		await page.getByPlaceholder('Spiel suchen …').fill('Obstsalat');
		await expect.poll(() => document.querySelectorAll('.spiele > li').length).toBe(1);
		expect(document.querySelector('nav.blaettern')).toBeNull();
	});
});

describe('Design „Karteikarten“ (User 6.12.)', () => {
	beforeEach(() => designsZuruecksetzen());
	afterEach(() => designsZuruecksetzen());

	it('Karten mit Reiter nach Ort, ohne Stimmungsbild', async () => {
		designSetzen('spiele', 'kartei');
		await render(Seite);
		await expect.poll(() => document.querySelector('ul.spiele.kartei')).not.toBeNull();
		const reiter = [...document.querySelectorAll('.kartei .reiter')].map(
			(r) => r.textContent ?? ''
		);
		expect(reiter.length).toBeGreaterThan(0);
		expect(reiter.every((t) => /^(Drinnen|Draußen|Überall|Abends)/.test(t))).toBe(true);
		expect(document.querySelector('.kartei .bild')).toBeNull();
	});
});

describe('Spielesammlung: Klassiker je Ort (12.12.)', () => {
	it('Filter „Hofkirchner Klassiker“ zeigt nur Klassiker, mit Band', async () => {
		await render(Seite);
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		await waehle(page.getByRole('combobox', { name: 'Klassiker' }), 'Hofkirchner Klassiker');
		await expect
			.poll(() => document.querySelector('.anzahl')?.textContent?.trim())
			.toBe('12 Spiele');
		const karten = [...document.querySelectorAll('.karte')];
		expect(karten.length).toBeGreaterThan(0);
		for (const k of karten) expect(k.textContent).toContain('Hofkirchner Klassiker');
	});
});

describe('Spiel anlegen im neuen Dialogstil (14.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('Ort als Kachel, Dauer mit −/+, Hinweise zugeklappt; leere Zahl fällt zurück', async () => {
		await render(Seite);
		await page.getByRole('button', { name: 'Spiel anlegen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neues Spiel' });
		await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Zublinzeln');
		await dialog.getByRole('textbox', { name: 'So geht’s' }).fill('Paare hinter Sesseln.');
		await weiter();
		await dialog.getByRole('radio', { name: 'Draußen' }).click();
		await dialog.getByRole('button', { name: 'Mehr: Dauer in Minuten' }).click();
		await dialog.getByRole('spinbutton', { name: 'Alter bis' }).fill('');
		await weiter();
		// Hinweise und Varianten sind bei einem neuen Spiel zugeklappt.
		expect(document.querySelector('dialog[open] details.weitere')).toHaveProperty('open', false);
		await weiter();
		await expect
			.element(dialog.getByRole('link', { name: 'Zublinzeln', includeHidden: true }))
			.toBeInTheDocument();
		await dialog.getByRole('button', { name: 'Anlegen' }).click();
		await expect.poll(() => demo.spiele[0]?.titel).toBe('Zublinzeln');
		const neu = demo.spiele[0];
		expect(neu.ort).toBe('draussen');
		expect(neu.dauer).toBe(20);
		expect(neu.alterBis).toBe(12);
	});

	it('Bearbeiten klappt Hinweise auf, wenn das Spiel welche hat', async () => {
		const spiel = demo.spiele.find((s) => s.achtung?.length)!;
		await render(Seite);
		await page.getByRole('button', { name: `Weitere Aktionen: ${spiel.titel}` }).click();
		await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
		const dialog = page.getByRole('dialog', { name: 'Spiel bearbeiten' });
		await zumTeil('Material und Bild');
		await expect
			.element(dialog.getByRole('textbox', { name: /^Darauf achten/ }))
			.toHaveValue(spiel.achtung!.join('\n'));
	});
});
