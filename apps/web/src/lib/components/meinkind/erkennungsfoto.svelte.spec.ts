import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen, erkennungSetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import { elternDuerfen, selbstDarf } from '#lib/verwaltung/einwilligung.ts';
import EinwilligungenRechte from './EinwilligungenRechte.svelte';

/*
 * D5 (Spez. 2026-11-17 §1, §4): Karte „Foto zum Erkennen“ im Stammblatt.
 * Schalter aus → kein Datei-Feld; Foto wählen → Vorschau; Widerruf mit
 * Rückfrage löscht; bei 14–17 erst mit beiden Seiten. Das Testbild entsteht
 * im Test mit einem Canvas.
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

async function testbild(): Promise<File> {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 480;
	const ctx = canvas.getContext('2d')!;
	ctx.fillStyle = 'teal';
	ctx.fillRect(0, 0, 640, 480);
	ctx.fillStyle = 'gold';
	ctx.beginPath();
	ctx.arc(320, 240, 120, 0, Math.PI * 2);
	ctx.fill();
	const blob = await new Promise<Blob>((fertig) => canvas.toBlob((b) => fertig(b!), 'image/png'));
	return new File([blob], 'testbild.png', { type: 'image/png' });
}

const schalter = () => page.getByRole('switch', { name: /Foto zum Erkennen erlauben/ });
const dateiFeld = () => page.getByLabelText(/^Foto (wählen|ändern)$/);
const vorschau = (vorname: string) => page.getByRole('img', { name: `Foto von ${vorname}` });

describe('Foto zum Erkennen: Eltern unter 14 (Lena)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('Schalter aus: kein Datei-Feld; an: Foto wählen, Vorschau, ändern und löschen', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await expect.element(page.getByRole('heading', { name: 'Foto zum Erkennen' })).toBeVisible();
		await expect.element(schalter()).not.toBeChecked();
		expect(dateiFeld().elements()).toHaveLength(0);

		await schalter().click();
		await expect.element(schalter()).toBeChecked();
		await expect.element(page.getByLabelText('Foto wählen')).toBeInTheDocument();

		await userEvent.upload(page.getByLabelText('Foto wählen'), await testbild());
		await expect.element(vorschau('Lena')).toBeVisible();
		expect(kind('k-lena').erkennungsFoto?.bild.startsWith('data:image/jpeg;base64,')).toBe(true);
		await expect.element(page.getByLabelText('Foto ändern')).toBeInTheDocument();

		await page.getByRole('button', { name: 'Foto löschen' }).click();
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
		expect(vorschau('Lena').elements()).toHaveLength(0);
		// Die Einwilligung bleibt, ein neues Foto lässt sich wählen.
		await expect.element(schalter()).toBeChecked();
		await expect.element(page.getByLabelText('Foto wählen')).toBeInTheDocument();
	});

	it('Widerruf nur mit Rückfrage; Abbrechen lässt alles, Zurückziehen löscht das Foto', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await schalter().click();
		await userEvent.upload(page.getByLabelText('Foto wählen'), await testbild());
		await expect.element(vorschau('Lena')).toBeVisible();

		await schalter().click();
		const dialog = page.getByRole('dialog', { name: 'Einwilligung zurückziehen?' });
		await expect.element(dialog.getByText('Das Foto wird gelöscht.')).toBeVisible();
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		await expect.element(schalter()).toBeChecked();
		expect(kind('k-lena').erkennungsFoto).toBeDefined();

		await schalter().click();
		await dialog.getByRole('button', { name: 'Zurückziehen' }).click();
		await expect.element(schalter()).not.toBeChecked();
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
		expect(kind('k-lena').einwilligung.erkennung).toBeUndefined();
		expect(dateiFeld().elements()).toHaveLength(0);
		expect(vorschau('Lena').elements()).toHaveLength(0);
	});

	it('eine Textdatei wird nicht gespeichert', async () => {
		alsEltern('k-familie-berger', 'k-lena');
		await schalter().click();
		await userEvent.upload(
			page.getByLabelText('Foto wählen'),
			new File(['hallo'], 'notiz.txt', { type: 'text/plain' })
		);
		await expect
			.poll(() => meldungen.liste.map((m) => m.text))
			.toContain('Bitte ein Foto wählen (JPEG, PNG oder ähnlich).');
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
	});
});

describe('Foto zum Erkennen: 14–17 (Sophie) nur mit beiden', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
	});

	it('nur die Eltern eingeschaltet: Hinweis, kein Datei-Feld', async () => {
		alsEltern('k-familie-mayr', 'k-sophie');
		await schalter().click();
		await expect.element(schalter()).toBeChecked();
		await expect.element(page.getByText(/Sophie hat noch nicht eingeschaltet./)).toBeVisible();
		expect(dateiFeld().elements()).toHaveLength(0);
	});

	it('beide eingeschaltet: Sophie kann ein Foto wählen', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(erkennungSetzen('k-sophie', 'eltern', true, STICHTAG)).toBe(true);
		alsSelbst('k-sophie');
		await expect.element(page.getByText(/Deine Eltern haben schon eingeschaltet./)).toBeVisible();
		expect(dateiFeld().elements()).toHaveLength(0);
		await schalter().click();
		await userEvent.upload(page.getByLabelText('Foto wählen'), await testbild());
		await expect.element(vorschau('Sophie')).toBeVisible();
	});
});

describe('Foto zum Erkennen: wer die Karte nicht sieht', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Eltern eines Mitglieds ab 18 mit eigenem Konto (Elias): keine Karte', async () => {
		alsEltern('k-familie-pichler', 'k-elias');
		await expect.element(page.getByRole('heading', { name: 'Einwilligungen' })).toBeVisible();
		expect(page.getByRole('heading', { name: 'Foto zum Erkennen' }).elements()).toHaveLength(0);
	});
});
