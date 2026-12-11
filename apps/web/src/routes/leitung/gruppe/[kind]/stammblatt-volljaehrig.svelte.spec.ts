import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/**
 * Notfallkarte sichtbar machen: am Handy ein geschlossenes `<details>`, am PC
 * (`fest`) immer offen. Hier unabhängig vom Breakpoint, damit der Test nicht
 * von der Reihenfolge der `viewport`-Aufrufe im selben Browser-Tab abhängt.
 */
function notfallkarteOeffnen() {
	const details = document.getElementById('notfall');
	if (details instanceof HTMLDetailsElement && !details.open) details.open = true;
}

/*
 * Stammblatt eines volljährigen Mitglieds mit eigenem Konto (Paket 4,
 * Follow-up E/F aus der Task-3-Review): Elias hat kein Elternkonto mehr, das
 * zählt — die Leitung schreibt „Elias hat …“ statt „Die Eltern haben …“, und
 * die Kopf-Marke zählt nur sichtbare Vorschläge (eine Allergie ohne gültige
 * Einwilligung bleibt unsichtbar und zählt nicht mit). Admin, weil Elias nur
 * in den Minis (Sondergruppe) ist, keine Verwaltungsgruppe einer GL.
 */
describe('Stammblatt: volljähriges Mitglied (Elias) ohne Elternkonto', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.ichId = 'p-johanna';
		await page.viewport(1440, 900);
	});

	it('„Elias hat noch nicht … eingewilligt“ statt „Die Eltern haben …“', async () => {
		const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
		elias.einwilligung.gesundheit = undefined;

		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		notfallkarteOeffnen();

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Elias Pichler');
		await expect
			.element(page.getByText(/Elias hat noch nicht in Gesundheitsdaten eingewilligt\./))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Die Eltern haben');
	});

	it('„Elias hat die Einwilligung … widerrufen“, wenn der Widerruf schon wirksam ist', async () => {
		const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
		elias.einwilligung.gesundheit = {
			am: '2026-09-01',
			widerrufenAm: '2026-09-15',
			wirksamAb: '2026-09-16'
		};

		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		notfallkarteOeffnen();

		await expect
			.element(page.getByText(/Elias hat die Einwilligung in Gesundheitsdaten widerrufen\./))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Die Eltern haben');
	});

	it('„Elias hat widerrufen. Sichtbar bis …“ bei laufendem Widerruf', async () => {
		const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
		elias.einwilligung.gesundheit = {
			am: '2026-09-01',
			widerrufenAm: '2026-10-10',
			// Nach dem Ende des Prüffensters (12.12.), sonst läuft der Widerruf ab dem
			// echten 01.11. nicht mehr (docs/entwicklung.md: Testdaten folgen dem echten Datum).
			wirksamAb: '2026-12-14'
		};

		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		notfallkarteOeffnen();

		await expect.element(page.getByText(/^Elias hat widerrufen\.\s+Sichtbar bis/)).toBeVisible();
		expect(document.body.textContent).not.toContain('Die Eltern haben');
	});

	it('Kopf-Marke zählt nur sichtbare Vorschläge (keine Allergie ohne Einwilligung)', async () => {
		const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
		elias.einwilligung.gesundheit = undefined;
		elias.vorschlaege = [
			{
				id: 'v-allergie',
				aenderung: { bereich: 'allergie', allergen: 'C', hinzufuegen: true },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-10',
				vorher: false
			},
			{
				id: 'v-erlaubnis',
				aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-10',
				vorher: true
			}
		];

		await render(Seite, { data: { kindId: 'k-elias' } } as never);

		await expect.element(page.getByText('1 Vorschlag offen')).toBeVisible();
		expect(document.body.textContent).not.toContain('2 Vorschläge offen');
	});
});

/*
 * Paket 5d: Die Anmerkung gekoppelter Eltern steht im Stammblatt der Leitung,
 * nur lesend, mit „von Familie …“ und Datum. Nie die Kopplung selbst.
 */
describe('Stammblatt: Anmerkung der Eltern (Elias)', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.ichId = 'p-johanna';
		await page.viewport(1440, 900);
	});

	it('zeigt „von Familie Pichler, 15.09.2026“ und den Text', async () => {
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		const abschnitt = page.getByRole('region', { name: 'Anmerkung der Eltern' });
		await expect.element(abschnitt.getByText('von Familie Pichler, 15.09.2026')).toBeVisible();
		await expect
			.element(abschnitt.getByText('Bitte bei Ausflügen an die Sonnencreme denken.'))
			.toBeVisible();
		expect(abschnitt.element().querySelector('button, textarea, input')).toBeNull();
		expect(document.body.textContent).not.toContain('Anmerkungen erlaubt');
	});

	it('ohne Anmerkung: kein Abschnitt', async () => {
		demo.kinder.find((k) => k.id === 'k-elias')!.infoEltern![0].anmerkung = undefined;
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Elias Pichler');
		expect(document.getElementById('anmerkung-eltern')).toBeNull();
	});
});
