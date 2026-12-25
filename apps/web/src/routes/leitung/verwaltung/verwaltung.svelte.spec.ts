import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Zugriffsschutz der Verwaltung (Paket 5a Task 4): Eine GL sieht nur „Kein
 * Zugriff“. Als Komponententest, weil `page.goto` im E2E die Anmeldung auf
 * Elternteil zurücksetzen würde.
 */
describe('Verwaltung: Zugriff', () => {
	beforeEach(() => demoZuruecksetzen());

	it('GL (Katrin) sieht nur „Kein Zugriff“, keine Teile und keine Aktionen', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';

		await render(Seite, {} as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Verwaltung');
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		await expect
			.element(page.getByText('Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin.'))
			.toBeVisible();
		expect(document.querySelector('[role="radiogroup"]')).toBeNull();
		expect(page.getByRole('button', { name: 'Gruppe anlegen' }).elements()).toHaveLength(0);
	});

	it('Verantwortliche (Theresa) sieht die Teile und „Gruppe anlegen“', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';

		await render(Seite, {} as never);

		await expect.element(page.getByRole('radio', { name: 'Gruppen' })).toBeChecked();
		await expect.element(page.getByRole('radio', { name: 'Anfragen (1)' })).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Gruppe anlegen' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Kein Zugriff');
	});

	it('der Hauptknopf im Kopf passt zum Teil, das Protokoll steht im ⋯-Menü', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
		await render(Seite, {} as never);

		await page.getByRole('radio', { name: 'Leitung' }).click();
		expect(page.getByRole('button', { name: 'Gruppe anlegen' }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'Person hinzufügen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Person hinzufügen' });
		// Leer absenden: Meldung am Feld, Fokus im Feld.
		await dialog.getByRole('button', { name: 'Hinzufügen' }).click();
		await expect.element(dialog.getByText('Bitte gib einen Namen ein.')).toBeVisible();
		expect(document.activeElement?.getAttribute('aria-invalid')).toBe('true');
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();

		await page.getByRole('radio', { name: 'Papierkorb' }).click();
		expect(page.getByRole('button', { name: 'Person hinzufügen' }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'Weitere Aktionen: Verwaltung' }).click();
		await expect.element(page.getByRole('button', { name: 'Protokoll ansehen' })).toBeVisible();
	});

	it('jede Gruppe ist ein Link zur Gruppenseite (Wunschliste 30.11.)', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';

		await render(Seite, {} as never);

		const link = page.getByRole('link', { name: 'Wichtel', exact: true });
		await expect.element(link).toBeVisible();
		expect(link.element().getAttribute('href')).toMatch(/\/leitung\/gruppe\?gruppe=wichtel$/);
		// Das ⋯-Menü bleibt eigener Knopf.
		await expect
			.element(page.getByRole('button', { name: 'Weitere Aktionen: Gruppe Wichtel' }))
			.toBeVisible();
	});
});

/*
 * Anfragen und Papierkorb (Paket 5a Task 5): Was nur der Admin darf, sehen
 * Verantwortliche als Satz statt als Knopf.
 */
describe('Verwaltung: Anfragen und Papierkorb nach Rolle', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.aufloesungen = [
			{
				id: 'a-test',
				gruppeId: 'fuechse',
				wahl: { art: 'verschieben', zielGruppe: 'adler' },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-20'
			}
		];
	});

	it('Theresa: „Wartet auf den Admin.“, kein „Bestätigen“; Papierkorb ohne Wiederherstellen', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, {} as never);
		await page.getByRole('radio', { name: 'Anfragen (2)' }).click();

		await expect.element(page.getByText('Katrin möchte Füchse auflösen')).toBeVisible();
		await expect.element(page.getByText(/Kinder\s*zu\s*Adler/)).toBeVisible();
		await expect.element(page.getByText('Wartet auf den Admin.')).toBeVisible();
		expect(page.getByRole('button', { name: /^Bestätigen/ }).elements()).toHaveLength(0);
		// Max zuerst: überfällig, mit Marke und abgelaufener Frist.
		await expect.element(page.getByText('seit über 2 Wochen offen')).toBeVisible();

		await page.getByRole('radio', { name: 'Papierkorb' }).click();
		await expect
			.element(page.getByText('Gelöschtes bleibt 30 Tage hier und ist danach endgültig weg.'))
			.toBeVisible();
		// Design-Runde B2 (L-48): der Satz steht im ⓘ.
		await page.getByRole('button', { name: 'Was heißt „Papierkorb“?' }).click();
		await expect
			.element(page.getByRole('dialog').getByText(/Wiederherstellen kann nur der Admin./))
			.toBeVisible();
	});

	it('Johanna (Admin): „Bestätigen“ nennt die Folgen', async () => {
		demo.ichId = 'p-johanna';
		await render(Seite, {} as never);
		await page.getByRole('radio', { name: 'Anfragen (2)' }).click();
		await page.getByRole('button', { name: 'Bestätigen: Füchse auflösen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Gruppe Füchse auflösen?' });
		await expect
			.element(
				dialog.getByText(
					/^Die Gruppe Füchse wird aufgelöst\. .* zu Adler\. Die Leitung der neuen Gruppe nimmt sie an\.$/
				)
			)
			.toBeVisible();
		await expect
			.element(dialog.getByText('Kinder, die auch in einer anderen Gruppe sind, bleiben dort.'))
			.toBeVisible();
	});
});
