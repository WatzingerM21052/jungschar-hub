import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Fahrten from './Fahrten.svelte';

/* Fahrgemeinschaften (Entscheidung 0050) im Testbereich. */
const ID = 'sternsingen-2027';
beforeEach(() => {
	demoZuruecksetzen();
	demo.aktionen = demo.aktionen.map((a) => ({ ...a, ende: '2099-01-05T17:00' }));
	anmelden('eltern');
	const kind = meineAnmeldungen(ID)[0];
	demo.aktionAnmeldungen = [{ aktionId: ID, kindId: kind.id, am: '2026-11-01' }];
});

describe('Fahrgemeinschaft', () => {
	it('anbieten, ändern und löschen', async () => {
		render(Fahrten, { aktionId: ID });
		await page.getByRole('button', { name: 'Platz anbieten' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText(/Damit man sich ausmachen kann/)).toBeVisible();
		await dialog.getByRole('textbox', { name: /Telefon/ }).fill('0660 1234567');
		await dialog.getByRole('textbox', { name: /Dein Name/ }).fill('Eva');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(page.getByText('Eva nimmt 1 mit')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Platz anbieten' }))
			.not.toBeInTheDocument();
		await page.getByRole('button', { name: /Dein Eintrag/ }).click();
		await page.getByRole('button', { name: 'Löschen' }).click();
		await expect.element(page.getByText('Eva nimmt 1 mit')).not.toBeInTheDocument();
	});

	it('andere Familien bekommen die Nummer zum Anrufen', async () => {
		demo.aktionFahrten = [
			{
				aktionId: ID,
				kindId: 'fremd',
				art: 'suche',
				plaetze: 2,
				name: 'Jo',
				ort: '',
				telefon: '0660 9'
			}
		];
		render(Fahrten, { aktionId: ID });
		await expect.element(page.getByText('Jo sucht 2 Plätze')).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Jo anrufen: 0660 9' }))
			.toHaveAttribute('href', 'tel:06609');
	});

	it('ohne Anmeldung und für die Leitung gibt es nichts zu sehen', async () => {
		demo.aktionAnmeldungen = [];
		demo.termine = demo.termine.filter((t) => t.aktionId !== ID);
		const s = await render(Fahrten, { aktionId: ID });
		await expect.element(page.getByText('Fahrgemeinschaft')).not.toBeInTheDocument();
		await s.unmount();
		anmelden('leitung');
		render(Fahrten, { aktionId: ID });
		await expect.element(page.getByText('Fahrgemeinschaft')).not.toBeInTheDocument();
	});
});
