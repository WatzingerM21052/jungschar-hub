import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo } from '#lib/demo/zustand.svelte.ts';
import { istEigenesBild } from '#lib/eigenesBild.ts';
import { angefangenesAufraeumen } from '#lib/angefangen.ts';
import { zumTeil, weiter } from '#lib/teile-test.ts';
import { geraet } from '#lib/testraum/art.ts';
import GruppenstundeFormular from './gruppenstunden/GruppenstundeFormular.svelte';
import SpielFormular from './spiele/SpielFormular.svelte';
import SpielgeschichteFormular from './spielgeschichten/SpielgeschichteFormular.svelte';

/* Eigene Bilder in der Ideenkiste (Entscheidung 0028), mit nachgestelltem Server. */
let rolle: typeof demo.rolle;
beforeEach(() => {
	angefangenesAufraeumen(true);
	rolle = demo.rolle;
	demo.rolle = 'leitung';
	geraet.echt = true;
	vi.stubGlobal('fetch', async () => new Response('{"ok":true}'));
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
	demo.rolle = rolle;
});

async function bilddatei(): Promise<File> {
	const c = document.createElement('canvas');
	c.width = 300;
	c.height = 200;
	c.getContext('2d')!.fillRect(0, 0, 300, 200);
	const b = await new Promise<Blob>((ja) => c.toBlob((x) => ja(x!), 'image/png'));
	return new File([b], 'bild.png', { type: 'image/png' });
}
const knopf = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
async function hochladen(teil = 'Eckdaten') {
	await zumTeil(teil);
	await knopf('Bild auswählen: Bild').click();
	await userEvent.upload(page.getByLabelText('Bild hochladen'), await bilddatei());
	await expect
		.element(page.getByRole('radio', { name: 'Eigenes Bild' }), { timeout: 10_000 })
		.toBeChecked();
	await knopf('Übernehmen').click();
	await expect.element(knopf('Übernehmen')).not.toBeInTheDocument();
}

describe('Bild einer Idee', () => {
	it('Spiel: eigenes Bild speichern und wieder zur Szene wechseln', async () => {
		const s = demo.spiele[0];
		const { unmount } = await render(SpielFormular, { offen: true, spiel: s });
		await hochladen('Material und Bild');
		await knopf('Speichern').click();
		await expect.poll(() => istEigenesBild(demo.spiele[0].bild)).toBe(true);
		expect(demo.spiele[0].motiv).toBeUndefined();
		await unmount();

		await render(SpielFormular, { offen: true, spiel: demo.spiele[0] });
		await zumTeil('Material und Bild');
		await knopf('Bild auswählen: Bild').click();
		await page.getByRole('radio', { name: 'Karten' }).click();
		await knopf('Übernehmen').click();
		await knopf('Speichern').click();
		await expect.poll(() => demo.spiele[0].motiv).toBe('karten');
		expect(demo.spiele[0].bild).toBeUndefined();
	});

	it('Gruppenstunde und Spielgeschichte nehmen es auch', async () => {
		const g = await render(GruppenstundeFormular, {
			offen: true,
			gruppenstunde: demo.gruppenstunden[0]
		});
		await hochladen();
		await knopf('Speichern').click();
		await expect.poll(() => istEigenesBild(demo.gruppenstunden[0].bild)).toBe(true);
		await g.unmount();

		await render(SpielgeschichteFormular, {
			offen: true,
			spielgeschichte: demo.spielgeschichten[0]
		});
		await hochladen();
		await knopf('Speichern').click();
		await expect.poll(() => istEigenesBild(demo.spielgeschichten[0].bild)).toBe(true);
	});

	it('Testversion: Spiele haben ihre Motive, Stunden nichts zu wählen', async () => {
		geraet.echt = false;
		const g = await render(GruppenstundeFormular, { offen: true });
		await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Probe');
		await weiter();
		await expect
			.element(
				page
					.getByRole('radiogroup', { name: 'Art' })
					.or(page.getByRole('group', { name: 'Art' }))
					.first()
			)
			.toBeVisible();
		await expect.element(knopf('Bild auswählen: Bild')).not.toBeInTheDocument();
		await g.unmount();
		await render(SpielFormular, { offen: true });
		await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Probe');
		await page.getByRole('textbox', { name: 'So geht’s' }).fill('Los.');
		await weiter(2);
		await knopf('Bild auswählen: Bild').click();
		await expect.element(page.getByRole('radio', { name: 'Passend zur Idee' })).toBeChecked();
		await expect.element(page.getByLabelText('Bild hochladen')).not.toBeInTheDocument();
	});
});
