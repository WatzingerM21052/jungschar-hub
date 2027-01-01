import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import KindProtokollEcht from './KindProtokollEcht.svelte';
import KindProtokollFamilie from './KindProtokollFamilie.svelte';

/* Kind-Protokoll freigeben und ansehen (Entscheidung 0027), mit nachgestelltem Server. */
let konten: { id: string; name: string; seit: number | null }[];
let gesetzt: unknown[];
beforeEach(() => {
	gesetzt = [];
	konten = [
		{ id: 'm', name: 'Eva', seit: null },
		{ id: 'v', name: 'Karl', seit: null }
	];
	vi.stubGlobal('fetch', async (url: string, o?: RequestInit) => {
		const d = JSON.parse(String(o?.body)) as { konten?: string[]; nach?: unknown };
		if (url.endsWith('/freigabe/stand')) return Response.json({ konten });
		if (url.endsWith('/freigabe')) {
			gesetzt.push(d.konten);
			konten = konten.map((k) => ({ ...k, seit: d.konten!.includes(k.id) ? 1 : null }));
			return Response.json({ ok: true });
		}
		const zeile = {
			id: d.nach ? 'b' : 'a',
			am: Date.now() - 1000,
			wer: '',
			aktion: d.nach ? 'kind-angelegt' : 'notfallkarte-geoeffnet',
			kind: 'k',
			gruppe: '',
			ziel: '',
			aktionId: '',
			werName: 'Gerda',
			kindName: 'Ida Echt',
			gruppeName: null,
			zielName: null
		};
		return Response.json({
			name: 'Ida Echt',
			eintraege: [zeile],
			weiter: d.nach ? null : { am: 5, id: 'a' }
		});
	});
});
afterEach(() => vi.unstubAllGlobals());

it('freigeben, einzelne Konten abwählen und alles zurücknehmen', async () => {
	await render(KindProtokollEcht, { kindId: 'k', vorname: 'Ida', onpdf: async () => undefined });
	const dialog = page.getByRole('dialog');
	await page.getByRole('button', { name: 'Für die Familie freigeben' }).click();
	await dialog.getByRole('checkbox', { name: 'Karl' }).click();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await page.getByRole('button', { name: 'Für die Familie freigegeben' }).click();
	await expect.element(dialog.getByRole('checkbox', { name: 'Karl' })).not.toBeChecked();
	await dialog.getByRole('checkbox', { name: 'Eva' }).click();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect
		.element(page.getByRole('button', { name: 'Für die Familie freigeben' }))
		.toBeVisible();
	expect(gesetzt).toEqual([['m'], []]);
});

it('ohne Konto der Familie gibt es nur das PDF', async () => {
	konten = [];
	const onpdf = vi.fn(async () => undefined);
	await render(KindProtokollEcht, { kindId: 'k', vorname: 'Ida', onpdf });
	await page.getByRole('button', { name: 'PDF' }).click();
	expect(onpdf).toHaveBeenCalledOnce();
	expect(page.getByRole('button', { name: /Familie/ }).query()).toBeNull();
});

it('die Familie liest die Einträge und lädt ältere nach', async () => {
	await render(KindProtokollFamilie, { kindId: 'k' });
	await expect
		.element(page.getByText('Gerda hat die Notfallkarte von Ida Echt geöffnet.'))
		.toBeVisible();
	await page.getByRole('button', { name: 'Ältere Einträge zeigen' }).click();
	await expect.element(page.getByText('Gerda hat Ida Echt angelegt.')).toBeVisible();
	expect(page.getByRole('button', { name: 'Ältere Einträge zeigen' }).query()).toBeNull();
});
