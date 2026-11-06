import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { papierHochladen } from '#lib/demo/papierAktionen.svelte.ts';
import {
	codeEinloesen,
	demo,
	demoZuruecksetzen,
	einladungErneuern
} from '#lib/demo/zustand.svelte.ts';
import PapierNachweise from './PapierNachweise.svelte';

/*
 * Abschnitt „Zustimmungen“ ohne Eltern-Konto (Paket 5b Task 5, Spez. §4.4):
 * Die Liste der Nachweise mit Dateiname sieht nur, wer `papierDarfVerwalten`
 * darf. Sarah (GL Wichtel) hat selbst hochgeladen und ist in der Frist,
 * Lukas leitet dieselbe Gruppe, sieht aber nur die Statuszeilen.
 */
const STICHTAG = '2026-10-20';
const datei = { name: 'noah-gesundheit.pdf', typ: 'application/pdf', groesse: 1000 };
const noah = () => demo.kinder.find((k) => k.id === 'k-noah')!;

describe('PapierNachweise', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, STICHTAG)).not.toBeNull();
	});

	it('Sarah (eigener Upload in der Frist): Statuszeilen, Liste mit Menü und Frist', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await expect.element(page.getByText('Papier, 20.09.2026', { exact: true })).toBeVisible();
		expect(page.getByText('fehlt', { exact: true }).elements()).toHaveLength(2);

		const liste = page.getByRole('region', { name: 'Hochgeladene Erklärungen' });
		await expect.element(liste.getByText('Gesundheitsdaten, 20.09.2026')).toBeVisible();
		await expect.element(liste.getByText('hochgeladen am 20.10.2026 von Sarah')).toBeVisible();
		await expect.element(liste.getByText('noah-gesundheit.pdf')).toBeVisible();
		await expect
			.element(liste.getByText('Du kannst diese Datei bis 26.10.2026 korrigieren.'))
			.toBeVisible();

		await liste
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten, 20.09.2026' })
			.click();
		await expect.element(page.getByRole('button', { name: 'Ersetzen…' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Löschen…' })).toBeVisible();
		// Den Widerruf auf Papier trägt nur die Verwaltung ein.
		expect(
			page
				.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten', exact: true })
				.elements()
		).toHaveLength(0);
	});

	it('Lukas (gleiche Gruppe, fremder Upload): nur Statuszeilen, keine Datei', async () => {
		demo.ichId = 'p-lukas';
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await expect.element(page.getByText('Papier, 20.09.2026', { exact: true })).toBeVisible();
		// Hochladen darf er, nur Sarahs Datei sieht er nicht.
		await expect.element(page.getByRole('button', { name: 'Erklärung hochladen' })).toBeVisible();
		expect(page.getByRole('region', { name: 'Hochgeladene Erklärungen' }).elements()).toHaveLength(
			0
		);
		expect(document.body.textContent).not.toContain('noah-gesundheit.pdf');
		expect(document.body.textContent).not.toContain('hochgeladen am');
		expect(document.querySelector('[aria-label^="Weitere Aktionen"]')).toBeNull();
	});

	it('Sarah nach der Frist: keine Liste mehr', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: '2026-10-27' });
		await expect.element(page.getByText('Papier, 20.09.2026', { exact: true })).toBeVisible();
		expect(document.body.textContent).not.toContain('noah-gesundheit.pdf');
	});

	it('Sarah löscht die eigene Erklärung: Rückfrage, danach fehlt die Zustimmung', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten, 20.09.2026' })
			.click();
		await page.getByRole('button', { name: 'Löschen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung löschen?' });
		await expect
			.element(
				dialog.getByText(
					'Die Erklärung wird gelöscht. Die Zustimmung zu Gesundheitsdaten gilt dann nicht mehr.'
				)
			)
			.toBeVisible();
		await dialog.getByRole('button', { name: 'Löschen' }).click();
		await expect.poll(() => noah().papier).toEqual([]);
		expect(noah().einwilligung.gesundheit).toBeUndefined();
		await expect
			.element(page.getByText('Papier, 20.09.2026', { exact: true }))
			.not.toBeInTheDocument();
	});

	it('älteren Beleg löschen (Nachtrag aus Task 5): die Zustimmung bleibt, eigener Satz', async () => {
		const neuer = { name: 'noah-gesundheit-neu.pdf', typ: 'application/pdf', groesse: 1000 };
		expect(papierHochladen('k-noah', 'gesundheit', '2026-10-01', neuer, STICHTAG)).not.toBeNull();
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten, 20.09.2026' })
			.click();
		await page.getByRole('button', { name: 'Löschen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung löschen?' });
		await expect
			.element(
				dialog.getByText(
					'Die Erklärung wird gelöscht. Die Zustimmung zu Gesundheitsdaten bleibt, sie stützt sich auf eine neuere Erklärung.'
				)
			)
			.toBeVisible();
		await dialog.getByRole('button', { name: 'Löschen' }).click();
		await expect.poll(() => noah().papier?.length).toBe(1);
		await expect.element(page.getByText('Papier, 01.10.2026', { exact: true })).toBeVisible();
	});

	it('Admin trägt einen Widerruf auf Papier ein: Status mit „widerrufen am“', async () => {
		demo.ichId = 'p-johanna';
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten', exact: true })
			.click();
		await page.getByRole('button', { name: 'Widerruf auf Papier eintragen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Widerruf zu Gesundheitsdaten eintragen?' });
		await dialog.getByRole('button', { name: 'Widerruf eintragen' }).click();
		await expect
			.element(page.getByText('Papier, 20.09.2026 · widerrufen am 20.10.2026', { exact: true }))
			.toBeVisible();
		expect(noah().einwilligung.gesundheit?.widerrufenAm).toBe(STICHTAG);
		// Ohne Eltern-Konto sieht die Verwaltung den Nachweis weiter, Fristen gelten für sie nicht.
		expect(document.body.textContent).toContain('noah-gesundheit.pdf');
		expect(document.body.textContent).not.toContain('korrigieren');
	});
});

describe('PapierHochladen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
	});

	it('falsche Datei: Fehler am Feld, nichts hochgeladen', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erklärung hochladen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung hochladen' });
		await expect
			.element(dialog.getByText('Testversion: Die Datei selbst wird nicht gespeichert.'))
			.toBeVisible();
		await dialog.getByRole('radio', { name: 'Fotos' }).click();
		await dialog.getByLabelText('Datum der Unterschrift').fill('2026-10-01');
		await userEvent.upload(
			dialog.getByLabelText('Datei'),
			new File(['hallo'], 'notiz.txt', { type: 'text/plain' })
		);
		await dialog.getByRole('button', { name: 'Hochladen' }).click();

		const feld = dialog.getByLabelText('Datei');
		await expect.element(feld).toHaveAttribute('aria-invalid', 'true');
		await expect
			.element(dialog.getByText('Bitte ein PDF oder Foto (JPG, PNG, HEIC) wählen.'))
			.toBeVisible();
		await expect.element(dialog).toBeVisible();
		expect(noah().papier).toBeUndefined();
	});

	it('Fotos (D2): ohne den ersten Punkt Fehler am Feld, nichts hochgeladen; Unterpunkte gesperrt', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erklärung hochladen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung hochladen' });
		await dialog.getByRole('radio', { name: 'Fotos' }).click();
		await expect
			.element(dialog.getByRole('group', { name: 'Was ist auf dem Papier angekreuzt?' }))
			.toBeVisible();
		await expect
			.element(dialog.getByRole('switch', { name: /^Fotos im Pfarrblatt/ }))
			.toBeDisabled();
		await dialog.getByLabelText('Datum der Unterschrift').fill('2026-10-01');
		await userEvent.upload(dialog.getByLabelText('Datei'), new File(['x'], 'fotos.pdf'));
		await dialog.getByRole('button', { name: 'Hochladen' }).click();
		await expect
			.element(dialog.getByText('Bitte mindestens den ersten Punkt ankreuzen.', { exact: false }))
			.toBeVisible();
		expect(noah().papier).toBeUndefined();
	});

	it('HEIC ohne Typ aus dem Browser zählt nach der Endung, die Zustimmung gilt sofort', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erklärung hochladen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung hochladen' });
		await dialog.getByRole('radio', { name: 'Fotos' }).click();
		// Design-Runde D2: angehakt wird, was auf dem Papier steht.
		await dialog.getByRole('switch', { name: /^Darf bei Aktionen/ }).click();
		await dialog.getByRole('switch', { name: /^Fotos in der Galerie für Familien/ }).click();
		await dialog.getByLabelText('Datum der Unterschrift').fill('2026-10-01');
		await userEvent.upload(dialog.getByLabelText('Datei'), new File(['x'], 'foto.HEIC'));
		await dialog.getByRole('button', { name: 'Hochladen' }).click();

		await expect
			.element(page.getByText('Papier, 01.10.2026 · Galerie', { exact: true }))
			.toBeVisible();
		expect(noah().papier?.[0]).toMatchObject({
			art: 'fotos',
			dateiTyp: 'image/heic',
			fotoPunkte: ['F1', 'F2']
		});
		expect(noah().einwilligung.fotoSeiten?.eltern).toMatchObject({
			am: '2026-10-01',
			herkunft: 'papier'
		});
	});
});

/*
 * Gesamt-Review Paket 5b F2: Nach dem Eltern-Beitritt ersetzt Papier keine
 * Zustimmung mehr. Sarah (GL, eigener Upload in der Frist) kann nichts mehr
 * hochladen oder ersetzen.
 */
describe('PapierNachweise nach dem Eltern-Beitritt', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, STICHTAG)).not.toBeNull();
		const code = einladungErneuern('k-noah', STICHTAG)!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(codeEinloesen(code, STICHTAG)).toEqual({ art: 'einladung', kindId: 'k-noah' });
		demo.rolle = 'leitung';
	});

	it('Sarah sieht kein „Erklärung hochladen“ und kein „Ersetzen…“', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await expect.element(page.getByText('Papier, 20.09.2026', { exact: true })).toBeVisible();
		expect(page.getByRole('button', { name: 'Erklärung hochladen' }).elements()).toHaveLength(0);
		await page
			.getByRole('region', { name: 'Hochgeladene Erklärungen' })
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten, 20.09.2026' })
			.click();
		await expect.element(page.getByRole('button', { name: 'Löschen…' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Ersetzen…' }).elements()).toHaveLength(0);
	});
});

/*
 * Paket 5d: Ein widerrufener Nachweis bleibt als Beleg stehen, mit Datum und
 * Herkunft des Widerrufs. Die Schutzregel meldet sich schon am Datumsfeld.
 */
describe('Paket 5d: Widerruf beim Dokument und Schutzregel', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, STICHTAG)).not.toBeNull();
		demo.ichId = 'p-johanna';
	});

	it('Widerruf auf Papier eingetragen: „Widerrufen am … (auf Papier)“ beim Dokument', async () => {
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page
			.getByRole('button', { name: 'Weitere Aktionen: Gesundheitsdaten', exact: true })
			.click();
		await page.getByRole('button', { name: 'Widerruf auf Papier eintragen…' }).click();
		await page
			.getByRole('dialog', { name: 'Widerruf zu Gesundheitsdaten eintragen?' })
			.getByRole('button', { name: 'Widerruf eintragen' })
			.click();
		const liste = page.getByRole('region', { name: 'Hochgeladene Erklärungen' });
		await expect
			.element(liste.getByText('Widerrufen am 20.10.2026 (auf Papier)', { exact: true }))
			.toBeVisible();
	});

	it.each([
		['selbst', 'Widerrufen am 21.10.2026 (vom Mitglied selbst)'],
		['eltern', 'Widerrufen am 21.10.2026 (von den Eltern in der App)']
	] as const)('Widerruf %s: eigener Text', async (von, text) => {
		noah().papier![0].widerrufen = { am: '2026-10-21', von };
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		const liste = page.getByRole('region', { name: 'Hochgeladene Erklärungen' });
		await expect.element(liste.getByText(text, { exact: true })).toBeVisible();
	});

	it('Review M-1: eine Foto-Seite ohne Punkte zeigt „Keine Fotos“, nicht „Eingewilligt“', async () => {
		noah().einwilligung.fotoSeiten = { eltern: { am: '2026-10-05', herkunft: 'app', punkte: {} } };
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await expect.element(page.getByText('Keine Fotos, gewählt am 05.10.2026')).toBeVisible();
		expect(document.body.textContent).not.toContain('Eingewilligt am 05.10.2026');
	});

	it('Schutzregel: Erklärung vor dem Widerruf meldet sich am Datumsfeld und lädt nichts hoch', async () => {
		// Fix-Runde I1: Die Regel prüft gegen `letzterWiderruf`, nicht mehr
		// direkt gegen `widerrufenAm` (das eine erneute Zustimmung ersetzen würde).
		noah().einwilligung.letzterWiderruf = { fotos: '2026-10-01' };
		render(PapierNachweise, { kind: noah(), stichtag: STICHTAG });
		await page.getByRole('button', { name: 'Erklärung hochladen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Erklärung hochladen' });
		await dialog.getByRole('radio', { name: 'Fotos' }).click();
		await dialog.getByLabelText('Datum der Unterschrift').fill('2026-09-30');

		const meldung = dialog.getByText(
			'Die Erklärung ist vom 30.09.2026, der Widerruf vom 01.10.2026. Es zählt nur eine Erklärung, die nach dem Widerruf unterschrieben wurde.'
		);
		await expect.element(meldung).toBeVisible();
		await expect
			.element(dialog.getByLabelText('Datum der Unterschrift'))
			.toHaveAttribute('aria-invalid', 'true');

		await userEvent.upload(dialog.getByLabelText('Datei'), new File(['x'], 'fotos.pdf'));
		await dialog.getByRole('button', { name: 'Hochladen' }).click();
		await expect.element(dialog).toBeVisible();
		expect(noah().papier).toHaveLength(1);

		await dialog.getByLabelText('Datum der Unterschrift').fill('2026-10-02');
		await expect.element(meldung).not.toBeInTheDocument();
	});
});
