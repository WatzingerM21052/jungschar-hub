import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import ElternInformiert from './ElternInformiert.svelte';

/*
 * „Eltern informiert halten“ (Paket 5d): Elias (19, eigenes Konto) koppelt
 * seine Eltern freiwillig. In den Startdaten ist Familie Pichler schon
 * gekoppelt (Pass sichtbar, Anmerkungen erlaubt, mit Anmerkung).
 */
const STICHTAG = '2026-10-20';
const elias = () => demo.kinder.find((k) => k.id === 'k-elias')!;
const pichler = () => elias().infoEltern!.find((k) => k.kontoId === 'k-familie-pichler');

describe('ElternInformiert (Mitglied Elias)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
	});

	it('Dialog: Termine immer dabei, Auswahl landet in der Einladung, der Link steht da', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });

		await page.getByRole('button', { name: 'Link für die Eltern erstellen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Link für die Eltern erstellen' });
		await expect
			.element(
				dialog.getByText(
					'Deine Eltern sehen nur, was du hier auswählst. Du kannst das jederzeit ändern oder die Kopplung lösen.'
				)
			)
			.toBeVisible();
		const termine = dialog.getByRole('switch', { name: /^Termine und Aktionen/ });
		await expect.element(termine).toBeChecked();
		await expect.element(termine).toBeDisabled();
		await expect.element(dialog.getByText('immer dabei')).toBeVisible();
		await expect
			.element(
				dialog.getByText(
					'Deine Eltern können eine kurze Notiz für dich und die Leitung hinterlassen.'
				)
			)
			.toBeVisible();
		await expect.element(dialog.getByRole('switch', { name: 'Abenteuer-Pass' })).not.toBeChecked();

		await dialog.getByRole('switch', { name: 'Abenteuer-Pass' }).click();
		await dialog.getByRole('button', { name: 'Link erstellen' }).click();

		const einladung = demo.einladungen.find((e) => e.kindId === 'k-elias' && e.art === 'info');
		expect(einladung?.info).toEqual({
			sicht: { pass: true, notfallkarte: false },
			anmerkenErlaubt: false
		});
		const link = page.getByRole('textbox', { name: 'Einladungs-Link für die Eltern' });
		await expect.element(link).toBeVisible();
		expect((link.element() as HTMLInputElement).value).toMatch(
			new RegExp(`/einladung/${einladung!.code}$`)
		);
		await expect
			.element(
				page.getByText('Mit diesem Link sehen deine Eltern: Termine und Aktionen, Abenteuer-Pass.')
			)
			.toBeVisible();
	});

	it('ⓘ erklärt den Abschnitt', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Was heißt „Eltern informiert halten“?' }).click();
		await expect
			.element(
				page.getByText(
					'Deine Eltern können sehen, wann du bei Terminen und Aktionen dabei bist. Du entscheidest, was sie noch sehen.'
				)
			)
			.toBeVisible();
	});

	it('Liste: Familie, seit, Marken und Anmerkung', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });
		const eintrag = page.getByRole('listitem').filter({ hasText: 'Familie Pichler' });
		await expect.element(eintrag.getByText('seit 01.09.2026')).toBeVisible();
		for (const m of ['Termine und Aktionen', 'Abenteuer-Pass', 'Anmerkungen erlaubt'])
			await expect.element(eintrag.getByText(m, { exact: true })).toBeVisible();
		expect(eintrag.getByText('Notfallkarte', { exact: true }).elements()).toHaveLength(0);
		await expect
			.element(eintrag.getByText('Bitte bei Ausflügen an die Sonnencreme denken.'))
			.toBeVisible();
	});

	it('Ändern…: gleicher Dialog ohne Link, Anmerkungen aus löscht die Anmerkung', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Weitere Aktionen: Familie Pichler' }).click();
		await page.getByRole('button', { name: 'Ändern…' }).click();

		const dialog = page.getByRole('dialog', { name: 'Was sieht Familie Pichler?' });
		await expect.element(dialog.getByRole('switch', { name: 'Abenteuer-Pass' })).toBeChecked();
		await dialog.getByRole('switch', { name: 'Notfallkarte (nur ansehen)' }).click();
		await dialog.getByRole('switch', { name: /^Anmerkungen erlauben/ }).click();
		await expect
			.element(dialog.getByText('Die vorhandene Anmerkung wird dabei gelöscht.'))
			.toBeVisible();
		await dialog.getByRole('button', { name: 'Speichern' }).click();

		expect(pichler()).toMatchObject({
			sicht: { pass: true, notfallkarte: true },
			anmerkenErlaubt: false
		});
		expect(pichler()!.anmerkung).toBeUndefined();
		// Ändern erzeugt keinen Link.
		expect(demo.einladungen.some((e) => e.kindId === 'k-elias' && e.art === 'info')).toBe(false);
		await expect
			.element(page.getByText('Bitte bei Ausflügen an die Sonnencreme denken.'))
			.not.toBeInTheDocument();
	});

	it('Anmerkung löschen…: mit Rückfrage, die Kopplung bleibt', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Weitere Aktionen: Familie Pichler' }).click();
		await page.getByRole('button', { name: 'Anmerkung löschen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Anmerkung löschen?' });
		await dialog.getByRole('button', { name: 'Löschen' }).click();
		expect(pichler()?.anmerkung).toBeUndefined();
		expect(pichler()?.anmerkenErlaubt).toBe(true);
	});

	it('Kopplung lösen…: Rückfrage „Familie Pichler sieht danach nichts mehr von dir.“', async () => {
		render(ElternInformiert, { kind: elias(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Weitere Aktionen: Familie Pichler' }).click();
		await page.getByRole('button', { name: 'Kopplung lösen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Kopplung lösen?' });
		await expect
			.element(
				dialog.getByText('Familie Pichler sieht danach nichts mehr von dir.', { exact: true })
			)
			.toBeVisible();
		await dialog.getByRole('button', { name: 'Kopplung lösen' }).click();
		expect(elias().infoEltern).toEqual([]);
		await expect.element(page.getByText('seit 01.09.2026')).not.toBeInTheDocument();
	});
});
