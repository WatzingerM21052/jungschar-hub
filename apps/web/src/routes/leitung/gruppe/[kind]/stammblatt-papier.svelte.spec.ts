import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Stammblatt ohne Eltern-Konto (Paket 5b Task 5, Spez. §4.4): Marke mit ⓘ,
 * Bearbeiten für die GL der Gruppe und die Verwaltung, Abschnitt
 * „Zustimmungen“, und das Ein-/Ausschalten nur für den Admin.
 */
const noah = () => demo.kinder.find((k) => k.id === 'k-noah')!;
const bearbeitenKnoepfe = () =>
	page.getByRole('button', { name: /^(Stammdaten|Erlaubnisse) bearbeiten$/ }).elements();

describe('Stammblatt ohne Eltern-Konto', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('Sarah (GL Wichtel): Marke mit Erklärung, Bearbeiten, Zustimmungen, kein Umschalten', async () => {
		demo.ichId = 'p-sarah';
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Noah Steiner');
		await expect.element(page.getByText('Ohne Eltern-Konto', { exact: true })).toBeVisible();

		const info = page.getByRole('button', { name: 'Was heißt „Ohne Eltern-Konto“?' });
		await expect.element(info).toHaveAttribute('aria-expanded', 'false');
		await info.click();
		await expect
			.element(
				page.getByText(
					'Die Erziehungsberechtigten haben kein Konto. Die Gruppenleitung pflegt das Stammblatt, Zustimmungen kommen als unterschriebene Erklärung.'
				)
			)
			.toBeVisible();

		await expect
			.element(page.getByRole('button', { name: 'Stammdaten bearbeiten' }))
			.toBeInTheDocument();
		// Am Handy ist der Abschnitt zum Aufklappen.
		await page.getByText('Zustimmungen', { exact: true }).click();
		await expect.element(page.getByRole('button', { name: 'Erklärung hochladen' })).toBeVisible();

		await page.getByRole('button', { name: 'Weitere Aktionen: Noah' }).click();
		await expect
			.element(page.getByRole('button', { name: 'Nicht mehr dabei melden' }))
			.toBeVisible();
		expect(page.getByRole('button', { name: /^Ohne Eltern-Konto/ }).elements()).toHaveLength(0);
	});

	it('Sarah ohne Recht „Stammblatt“: keine Bearbeiten-Knöpfe, kein Hochladen', async () => {
		demo.ichId = 'p-sarah';
		demo.personen.find((p) => p.id === 'p-sarah')!.eingeschraenkt = ['stammblatt'];
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Noah Steiner');
		expect(bearbeitenKnoepfe()).toHaveLength(0);
		expect(page.getByRole('button', { name: 'Erklärung hochladen' }).elements()).toHaveLength(0);
	});

	it('Notfallkarte ohne Erklärung zu Gesundheitsdaten: Hinweis statt Bearbeiten', async () => {
		demo.ichId = 'p-sarah';
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await page.getByText('Notfallkarte', { exact: true }).click();
		await expect
			.element(page.getByText('Erst die Erklärung zu Gesundheitsdaten hochladen.'))
			.toBeVisible();
		expect(page.getByRole('button', { name: 'Notfallkarte bearbeiten' }).elements()).toHaveLength(
			0
		);
	});

	it('Theresa (Verantwortliche) bearbeitet, schaltet aber nicht um', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect
			.element(page.getByRole('button', { name: 'Stammdaten bearbeiten' }))
			.toBeInTheDocument();
		await page.getByRole('button', { name: 'Weitere Aktionen: Noah' }).click();
		await expect.element(page.getByRole('button', { name: 'Löschen…' })).toBeVisible();
		expect(page.getByRole('button', { name: /^Ohne Eltern-Konto/ }).elements()).toHaveLength(0);
	});

	it('Admin schaltet aus: Rückfrage, danach keine Marke und keine Bearbeiten-Knöpfe', async () => {
		demo.ichId = 'p-johanna';
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect
			.element(page.getByRole('button', { name: 'Stammdaten bearbeiten' }))
			.toBeInTheDocument();
		await page.getByRole('button', { name: 'Weitere Aktionen: Noah' }).click();
		await page.getByRole('button', { name: 'Ohne Eltern-Konto ausschalten…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Ohne Eltern-Konto ausschalten?' });
		await expect
			.element(
				dialog.getByText(
					'Die Gruppenleitung kann das Stammblatt dann nicht mehr bearbeiten. Hochgeladene Erklärungen bleiben.'
				)
			)
			.toBeVisible();
		await dialog.getByRole('button', { name: 'Ausschalten' }).click();
		await expect.poll(() => noah().ohneElternKonto).toBeUndefined();
		await expect
			.element(page.getByText('Ohne Eltern-Konto', { exact: true }))
			.not.toBeInTheDocument();
		expect(bearbeitenKnoepfe()).toHaveLength(0);

		// Wieder einschalten, mit der Rückfrage aus dem Brief.
		await page.getByRole('button', { name: 'Weitere Aktionen: Noah' }).click();
		await page.getByRole('button', { name: 'Ohne Eltern-Konto einschalten…' }).click();
		const ein = page.getByRole('dialog', { name: 'Ohne Eltern-Konto einschalten?' });
		await expect
			.element(
				ein.getByText(
					'Die Gruppenleitung pflegt dann das Stammblatt von Noah, Zustimmungen kommen als unterschriebene Erklärung.'
				)
			)
			.toBeVisible();
		await ein.getByRole('button', { name: 'Einschalten' }).click();
		await expect.poll(() => noah().ohneElternKonto).toBeDefined();
	});

	it('Admin bei einem Kind mit Eltern-Konto (Lena): kein „einschalten…“', async () => {
		demo.ichId = 'p-johanna';
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Lena' }).click();
		await expect.element(page.getByRole('button', { name: 'Löschen…' })).toBeVisible();
		expect(page.getByRole('button', { name: /^Ohne Eltern-Konto/ }).elements()).toHaveLength(0);
		expect(page.getByText('Zustimmungen', { exact: true }).elements()).toHaveLength(0);
	});
});
