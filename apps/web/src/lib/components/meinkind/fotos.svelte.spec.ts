import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { elternDuerfen, selbstDarf } from '#lib/verwaltung/einwilligung.ts';
import EinwilligungenRechte from './EinwilligungenRechte.svelte';
import ErlaubnisseBearbeiten from './ErlaubnisseBearbeiten.svelte';
import ErlaubnisRaster from '../stammblatt/ErlaubnisRaster.svelte';
import { erlaubnisStand } from '#lib/verwaltung/stammblatt.ts';
import { FOTO_ZUSTIMMUNG } from '#lib/verwaltung/fotoZustimmung.ts';

/*
 * Foto-Zustimmung im Stammblatt (seit 20.12.2026 eine Zustimmung mit
 * Anmerkung): Zeile „Fotos“ mit dem Stand, Dialog mit dem Umfang wie im
 * Elternbrief, ein Schalter, Anmerkung, „Übernehmen“ mit Rückgängig, bei
 * 14–17 beide Seiten als Zeichen.
 */
const STICHTAG = '2026-10-20';
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

function alsEltern(konto: string, kindId: string) {
	demo.rolle = 'eltern';
	demo.kontoId = konto;
	return render(EinwilligungenRechte, {
		kind: kind(kindId),
		stichtag: STICHTAG,
		rechte: elternDuerfen(kind(kindId), STICHTAG),
		istSelbst: false,
		istEltern: true
	});
}

function alsSelbst(kindId: string) {
	demo.rolle = 'jugend';
	demo.kontoId = kindId;
	return render(EinwilligungenRechte, {
		kind: kind(kindId),
		stichtag: STICHTAG,
		rechte: selbstDarf(kind(kindId), STICHTAG),
		istSelbst: true,
		istEltern: false
	});
}

const zeile = () =>
	page.getByRole('listitem').filter({ has: page.getByText('Fotos', { exact: true }) });
const schalter = () => page.getByRole('dialog').getByRole('switch').first();
const anmerkung = () => page.getByRole('dialog').getByRole('textbox', { name: /Anmerkung/ });

describe('Fotos im Stammblatt (Eltern)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('Umfang wie im Brief, ein Schalter, Anmerkung; Übernehmen und Rückgängig (Lena)', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await expect.element(zeile().getByText('Fotos erlaubt', { exact: true })).toBeVisible();

		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von Lena' });
		await expect.element(dialog).toBeVisible();
		for (const u of FOTO_ZUSTIMMUNG.umfang)
			await expect.element(dialog.getByText(u, { exact: true })).toBeVisible();
		expect(dialog.getByRole('switch').elements()).toHaveLength(1);
		await expect
			.element(schalter())
			.toHaveAccessibleName(/^Ja, Lena darf fotografiert und gefilmt werden/);
		await expect.element(schalter()).toBeChecked();
		// Die alten Einzelpunkte und Verzichts-Sätze gibt es nicht mehr.
		expect(dialog.element().textContent).not.toMatch(
			/Pfarrblatt \(ohne Namen\)|konkretes Foto|verzicht/i
		);

		await anmerkung().fill('Bitte keine Fotos im Badegewand.');
		await dialog.getByRole('button', { name: 'Übernehmen' }).click();

		await expect
			.element(zeile().getByText('Fotos erlaubt, mit Anmerkung', { exact: true }))
			.toBeVisible();
		await expect.element(zeile().getByText('„Bitte keine Fotos im Badegewand.“')).toBeVisible();
		const meldung = meldungen.liste.at(-1)!;
		expect(meldung.text).toBe('Foto-Zustimmung gespeichert.');
		expect(meldung.rueckgaengig).toBeDefined();

		meldung.rueckgaengig!();
		await expect.element(zeile().getByText('Fotos erlaubt', { exact: true })).toBeVisible();
	});

	it('Schalter aus: Anmerkung verschwindet, danach „Keine Fotos“ mit Widerruf', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await expect.element(anmerkung()).toBeVisible();
		await schalter().click();
		expect(anmerkung().elements()).toHaveLength(0);
		await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(zeile().getByText('Keine Fotos', { exact: true })).toBeVisible();
		expect(kind('k-lena').einwilligung.fotoSeiten?.eltern?.zugestimmt).toBe(false);
		expect(kind('k-lena').einwilligung.letzterWiderruf?.fotos).toBe(STICHTAG);
	});

	it('noch nichts gewählt (Jonas): „Noch nicht gewählt“, Schalter aus', async () => {
		alsEltern('k-familie-berger', 'k-jonas');
		await expect.element(zeile().getByText('Noch nicht gewählt', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await expect.element(schalter()).not.toBeChecked();
	});

	it('Eltern Mayr bei Sophie (15): Kind- und Eltern-Zeichen, Rahmen grün/gelb', async () => {
		alsEltern('k-familie-mayr', 'k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von Sophie' });
		await expect.element(schalter()).toHaveAccessibleDescription('Sophie: ja, du: ja, gilt: ja');
		const box = () => dialog.element().querySelector('.zustimmung')!;
		expect(box().getAttribute('data-ton')).toBe('gilt');

		kind('k-sophie').einwilligung.fotoSeiten!.selbst!.zugestimmt = false;
		await expect
			.element(schalter())
			.toHaveAccessibleDescription('Sophie: nein, du: ja, gilt: nein');
		expect(box().getAttribute('data-ton')).toBe('gilt-nicht');
		const v = box().querySelector('.vergleich')!;
		expect(v.querySelector('[data-wer="kind"]')?.getAttribute('data-stand')).toBe('nein');
		expect(v.querySelector('[data-wer="eltern"]')?.getAttribute('data-stand')).toBe('ja');
	});
});

describe('Fotos im Stammblatt (Jugendliche, 14–17)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('Sophie: Ich-Form, gespeichert wird die eigene Seite', async () => {
		alsSelbst('k-sophie');
		await expect.element(zeile().getByText(/Es gilt, wenn du und deine Eltern/)).toBeVisible();
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von dir' });
		await expect
			.element(schalter())
			.toHaveAccessibleName(/^Ja, ich darf fotografiert und gefilmt werden/);
		await expect.element(schalter()).toHaveAccessibleDescription('Eltern: ja, du: ja, gilt: ja');
		await schalter().click();
		await expect
			.element(schalter())
			.toHaveAccessibleDescription('Eltern: ja, du: nein, gilt: nein');
		// Beide Seiten neutral: Ich habe nein gewählt, nichts ist uneinig getönt.
		expect(dialog.element().querySelector('.zustimmung')?.hasAttribute('data-ton')).toBe(false);
		await dialog.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(zeile().getByText('Keine Fotos', { exact: true })).toBeVisible();
		expect(kind('k-sophie').einwilligung.fotoSeiten?.eltern?.zugestimmt).toBe(true);
		expect(kind('k-sophie').einwilligung.fotoSeiten?.selbst?.zugestimmt).toBe(false);
	});

	it('fehlt die Seite der Eltern ganz: „Deine Eltern haben noch nicht gewählt“', async () => {
		kind('k-sophie').einwilligung.fotoSeiten = {
			selbst: kind('k-sophie').einwilligung.fotoSeiten!.selbst
		};
		alsSelbst('k-sophie');
		await page.getByRole('button', { name: 'Fotos ändern' }).click();
		await expect
			.element(page.getByRole('dialog').getByText('Deine Eltern haben noch nicht gewählt.'))
			.toBeVisible();
		const dialog = page.getByRole('dialog').element();
		expect(dialog.querySelector('.fehlt [data-wer="eltern"]')?.getAttribute('data-stand')).toBe(
			'offen'
		);
		// Ich stimme zu, die Eltern fehlen: gilt noch nicht, gelb.
		expect(dialog.querySelector('.zustimmung')?.getAttribute('data-ton')).toBe('gilt-nicht');
		await expect
			.element(zeile().getByText('Noch nicht gewählt', { exact: true }))
			.toBeInTheDocument();
	});

	it('Elias (19, ohne Eltern-Konto) bei Eltern Pichler (nur informiert): kein Ändern', async () => {
		alsEltern('k-familie-pichler', 'k-elias');
		await expect.element(zeile()).toBeVisible();
		expect(page.getByRole('button', { name: 'Fotos ändern' }).elements()).toHaveLength(0);
	});
});

describe('Erlaubnisse ohne „Fotos“ (Spez. D2 §3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('der Dialog „Erlaubnisse“ hat sechs Erlaubnisse, keine davon „Fotos“', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(ErlaubnisseBearbeiten, { kind: kind('k-lena'), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erlaubnisse bearbeiten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erlaubnisse für Lena' });
		await expect.element(dialog.getByRole('listitem').nth(5)).toBeVisible();
		expect(dialog.getByRole('listitem').elements()).toHaveLength(6);
		expect(dialog.element().textContent).not.toContain('Fotos');
	});
});

describe('Kette 11: Erlaubnisse der Leitung ohne „Fotos“ (Review M-3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Raster mit sechs Kacheln, Zähler ergeben sechs', async () => {
		render(ErlaubnisRaster, { kind: kind('k-ben') });
		await expect.element(page.getByRole('listitem').nth(5)).toBeVisible();
		expect(page.getByRole('listitem').elements()).toHaveLength(6);
		expect(document.body.textContent).not.toContain('Fotos');
		const z = erlaubnisStand(kind('k-ben').erlaubnisse);
		expect(z.ja + z.nein + z.offen).toBe(6);
	});
});
