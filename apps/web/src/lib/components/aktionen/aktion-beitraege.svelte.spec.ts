import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionAlsEingabe, aktionAusEingabe } from '#lib/aktionEingabe.ts';
import { zugesagt } from '#lib/aktionBeitraege.ts';
import { meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
import { beitraegeVon, beitragAendern } from '#lib/demo/aktionBeitraege.svelte.ts';
import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import AktionBeitraege from './AktionBeitraege.svelte';

/* Mitbringliste (Entscheidung 0049) im Testbereich. */
const ID = 'sternsingen-2027';
const aktion = () => aktionVon(ID)!;
const da = (ding: string) => zugesagt(beitraegeVon(ID), ding);

beforeEach(() => {
	demoZuruecksetzen();
	demo.aktionen = demo.aktionen.map((a) => ({ ...a, ende: '2099-01-05T17:00' }));
	anmelden('eltern');
	const kind = meineAnmeldungen(ID).find((k) => k.stand === 'nicht');
	if (kind) demo.aktionAnmeldungen.push({ aktionId: ID, kindId: kind.id, am: '2026-11-01' });
});

describe('Mitbringliste', () => {
	it('zusagen, mehr, weniger, nie über den Bedarf', async () => {
		render(AktionBeitraege, { aktion: aktion() });
		await page.getByRole('button', { name: 'Ich bringe: Topf Suppe für mittags' }).click();
		await expect.element(page.getByText('Noch 1 gesucht')).toBeVisible();
		const mehr = page.getByRole('button', { name: 'Mehr: Topf Suppe für mittags' });
		await mehr.click();
		await expect.element(page.getByText('Alles da')).toBeVisible();
		await expect.element(mehr).toBeDisabled();
		expect(await beitragAendern(ID, 'ding-suppe', 1)).toMatch(/schneller/);
		await page.getByRole('button', { name: 'Weniger: Topf Suppe für mittags' }).click();
		await expect.poll(() => da('ding-suppe')).toBe(1);
	});

	it('ohne Anmeldung kein Knopf, nur der Hinweis', async () => {
		demo.aktionAnmeldungen = [];
		demo.termine = demo.termine.filter((t) => t.aktionId !== ID);
		render(AktionBeitraege, { aktion: aktion() });
		await expect.element(page.getByText('Nach der Anmeldung könnt ihr zusagen.')).toBeVisible();
		await expect.element(page.getByRole('button', { name: /Ich bringe/ })).not.toBeInTheDocument();
	});

	it('die Leitung ergänzt, sieht Namen, und Bearbeiten der Aktion behält die Liste', async () => {
		await beitragAendern(ID, 'ding-kekse', 1);
		anmelden('leitung');
		const s = await render(AktionBeitraege, { aktion: aktion(), leitung: true });
		const kind = demo.kinder.find((k) => k.id === demo.aktionBeitraege[0].kindId)!;
		await expect.element(page.getByText(new RegExp(`gesucht · ${kind.vorname}`))).toBeVisible();
		await page.getByRole('button', { name: 'Dazu' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText('Was soll jemand mitbringen?')).toBeVisible();
		await dialog.getByRole('textbox', { name: /Was/ }).fill('Kuchen');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => aktion().beitraege?.at(-1)?.was).toBe('Kuchen');
		await s.rerender({ aktion: aktion(), leitung: true });
		await expect.element(page.getByText('Kuchen', { exact: true })).toBeVisible();
		expect(aktionAusEingabe(aktionAlsEingabe(aktion())).beitraege).toEqual(aktion().beitraege);
	});
});
