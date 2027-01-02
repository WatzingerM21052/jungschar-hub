import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import AnmeldeListe from './AnmeldeListe.svelte';

/* Wer war bei der Aktion da (Entscheidung 0038), gegen eine nachgestellte API. */
const kind = (id: string, wartet = false) => ({
	kind: id,
	vorname: id,
	nachname: 'Test',
	wartet,
	da: false,
	gruppen: ['Igel']
});
let gesendet: [string, unknown][];
let daStatus: number;
beforeEach(() => {
	demoZuruecksetzen();
	gesendet = [];
	daStatus = 200;
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.stubGlobal('fetch', async (adresse: string, init?: RequestInit) => {
		const pfad = new URL(adresse, location.href).pathname;
		if (pfad === '/api/aktionen/liste')
			return Response.json({ zahl: 3, kinder: [kind('Ida'), kind('Jan'), kind('Kim', true)] });
		const d = JSON.parse(String(init?.body));
		gesendet.push([pfad, d]);
		if (pfad === '/api/aktionen/da' && daStatus !== 200)
			return Response.json({ fehler: 'nicht-gefunden' }, { status: daStatus });
		return Response.json({ geaendert: d.kinder });
	});
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});
const zeigen = (tag: string) => {
	vi.setSystemTime(new Date(`${tag}T12:00`));
	const aktion = aktionVon('herbstausflug')!;
	return render(AnmeldeListe, { aktion: { ...aktion, beginn: '2026-11-07T09:00' } });
};

describe('Anmeldeliste', () => {
	it('vor der Aktion kann man nur abmelden', async () => {
		await zeigen('2026-11-06');
		await expect.element(page.getByRole('button', { name: 'Ida Test abmelden' })).toBeVisible();
		expect(page.getByRole('checkbox').elements()).toHaveLength(0);
	});

	it('am Tag hakt man ab, „Alle da“ lässt die Warteliste aus, dann gibt es ein Abzeichen', async () => {
		await zeigen('2026-11-07');
		await page.getByRole('checkbox', { name: /^Ida Test/ }).click();
		await expect.element(page.getByText('1 von 3 da')).toBeVisible();
		await page.getByRole('button', { name: 'Alle da' }).click();
		await expect.element(page.getByText('2 von 3 da')).toBeVisible();
		await expect
			.poll(() => gesendet.map(([, d]) => d))
			.toEqual([
				{ aktion: 'herbstausflug', kinder: ['Ida'], da: true },
				{ aktion: 'herbstausflug', kinder: ['Jan'], da: true }
			]);

		const art = demo.abzeichenKatalog.find((a) => !a.geloescht)!;
		await page.getByRole('button', { name: 'Abzeichen vergeben' }).click();
		const ja = page.getByRole('button', { name: 'An 2 Kinder vergeben' });
		await ja.click();
		await expect.element(page.getByText('Bitte wähle ein Abzeichen.')).toBeVisible();
		await page.getByRole('combobox', { name: 'Für alle, die da waren' }).click();
		await page
			.getByRole('option', { name: art.titel.replaceAll('\u00ad', ''), exact: true })
			.click();
		await ja.click();
		await expect
			.poll(() => gesendet.at(-1))
			.toEqual([
				'/api/abzeichen/vergeben',
				{ abzeichen: art.id, kinder: ['Ida', 'Jan'], datum: '2026-11-07' }
			]);
	});

	it('klappt es nicht, steht wieder der Stand vom Server da', async () => {
		daStatus = 404;
		await zeigen('2026-11-07');
		const ida = page.getByRole('checkbox', { name: /^Ida Test/ });
		await ida.click();
		await expect.poll(() => gesendet.length).toBe(1);
		await expect.element(ida).not.toBeChecked();
	});
});
