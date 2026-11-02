import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Gottesdienst } from '#lib/demo/minis.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import Seite from './+page.svelte';

/*
 * Design-Runde D1 (Spez. §3, Zustandsketten 5 und 6): Vergangene Dienste stehen
 * eingeklappt und ohne Knöpfe unten, Tauschgesuche zu vergangenen Gottesdiensten
 * fehlen in der Tauschbörse. Die Gottesdienste liegen relativ zum Stichtag
 * (gestern, heute, morgen), damit die Tests nicht am echten Datum hängen.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const gd = (id: string, tag: string, titel: string, mini: string): Gottesdienst => ({
	id,
	start: `${tag}T09:30`,
	titel,
	dienste: [
		{ rolle: 'Leuchter', mini },
		{ rolle: 'Kreuz', mini: 'Mia' }
	]
});

function eigenerPlan() {
	demo.dienstplan = [
		gd('g-gestern', tagPlus(heute, -1), 'Gottesdienst gestern', 'Jonas'),
		gd('g-heute', `${heute}`, 'Gottesdienst heute', 'Jonas'),
		gd('g-morgen', tagPlus(heute, 1), 'Gottesdienst morgen', 'Jonas')
	];
	demo.tausch = [
		{ id: 't-alt', gottesdienstId: 'g-gestern', rolle: 'Kreuz', von: 'Mia' },
		{ id: 't-neu', gottesdienstId: 'g-morgen', rolle: 'Kreuz', von: 'Mia' }
	];
}

describe('Minis: vergangene Dienste und Tauschbörse', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		eigenerPlan();
	});

	it('Kette 5: Eltern, Dienst gestern und morgen: morgen mit Knöpfen, gestern eingeklappt ohne Knöpfe', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Dienste von Jonas' })).toBeChecked();
		// Kommend: heute (selber Tag zählt noch) und morgen, je mit beiden Knöpfen.
		await expect.element(page.getByRole('heading', { name: 'Gottesdienst morgen' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Zusagen' }).elements()).toHaveLength(2);
		expect(page.getByRole('button', { name: 'Tausch anfragen' }).elements()).toHaveLength(2);

		const vergangen = document.querySelector('details')!;
		expect(vergangen.open).toBe(false);
		expect(vergangen.querySelector('summary')!.textContent).toBe('Vergangen (1)');
		expect(vergangen.textContent).toContain('Gottesdienst gestern');
		// Ohne Aktions-Knöpfe; der Dienst-Chip öffnet nur seine Erklärung (Design-Runde B2).
		const aktionsKnoepfe = [...vergangen.querySelectorAll('button')].filter(
			(b) => !b.hasAttribute('aria-haspopup')
		);
		expect(aktionsKnoepfe).toHaveLength(0);
		// Gestern steht nur im eingeklappten Bereich.
		const oben = [...document.querySelectorAll('ul.liste > li')].filter(
			(li) => !li.closest('details')
		);
		expect(oben.map((li) => li.textContent).join(' ')).not.toContain('Gottesdienst gestern');
	});

	it('Kette 6: Tauschgesuch zu vergangenem Gottesdienst nicht sichtbar, Daten unverändert', async () => {
		anmelden('eltern');
		await render(Seite);
		const reiter = page.getByRole('radio', { name: /^Tausch/ });
		await expect.element(reiter).toHaveAccessibleName('Tausch (1)');
		await reiter.click();
		expect(
			page.getByRole('heading', { name: 'Mia sucht eine Vertretung' }).elements()
		).toHaveLength(1);
		expect(document.body.textContent).toContain('Gottesdienst morgen');
		expect(document.body.textContent).not.toContain('Gottesdienst gestern');
		expect(demo.tausch.map((t) => t.id)).toEqual(['t-alt', 't-neu']);
	});

	it('nur Vergangenes: kein „Zusagen“, Hinweis auf keine kommenden Dienste', async () => {
		anmelden('eltern');
		demo.dienstplan = demo.dienstplan.filter((g) => g.id === 'g-gestern');
		await render(Seite);
		await expect.element(page.getByText('Keine kommenden Dienste')).toBeVisible();
		expect(page.getByRole('button', { name: 'Zusagen' }).elements()).toHaveLength(0);
		expect(document.querySelector('details summary')!.textContent).toBe('Vergangen (1)');
	});
});

describe('Minis: Name des Reiters', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Eltern mit mehreren Mini-Kindern: „Dienste unserer Kinder“ mit den Diensten beider', async () => {
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen.push('minis');
		demo.dienstplan = [
			gd('g-a', tagPlus(heute, 1), 'Gottesdienst Jonas', 'Jonas'),
			gd('g-b', tagPlus(heute, 2), 'Gottesdienst Lena', 'Lena')
		];
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Dienste unserer Kinder' })).toBeChecked();
		await expect.element(page.getByRole('heading', { name: 'Gottesdienst Lena' })).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Gottesdienst Jonas' })).toBeVisible();
	});

	it('Jugendliche: „Meine Dienste“', async () => {
		anmelden('jugend');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Meine Dienste' })).toBeChecked();
	});
});

describe('Minis: mehrere eigene Mini-Kinder (Review D1)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen.push('minis');
		demo.dienstplan = [
			gd('g-a', tagPlus(heute, 1), 'Gottesdienst Jonas', 'Jonas'),
			gd('g-b', tagPlus(heute, 2), 'Gottesdienst Lena', 'Lena')
		];
		demo.tausch = [
			{ id: 't-jonas', gottesdienstId: 'g-a', rolle: 'Leuchter', von: 'Jonas' },
			{ id: 't-mia', gottesdienstId: 'g-b', rolle: 'Kreuz', von: 'Mia' }
		];
	});

	it('Aktionen je Dienst mit dem Kind des Dienstes', async () => {
		demo.tausch = [];
		await render(Seite);
		const karteLena = page.getByRole('listitem').filter({ hasText: 'Gottesdienst Lena' });
		await karteLena.getByRole('button', { name: 'Zusagen' }).click();
		expect(demo.zugesagt).toEqual(['g-b:Leuchter:Lena']);
	});

	it('Tauschbörse: Gesuche eigener Kinder nicht übernehmbar, Auswahl, wer übernimmt', async () => {
		await render(Seite);
		const reiter = page.getByRole('radio', { name: /^Tausch/ });
		await expect.element(reiter).toHaveAccessibleName('Tausch (1)');
		await reiter.click();
		expect(document.body.textContent).not.toContain('Jonas sucht eine Vertretung');
		await expect
			.element(page.getByRole('heading', { name: 'Mia sucht eine Vertretung' }))
			.toBeVisible();
		// Vorbelegt mit dem ersten Mini-Kind (Lena), Jonas wählt man aus.
		await expect.element(page.getByRole('button', { name: 'Lena kann übernehmen' })).toBeVisible();
		await page.getByLabelText('Wer übernimmt?').selectOptions('Jonas');
		await page.getByRole('button', { name: 'Jonas kann übernehmen' }).click();
		expect(demo.tausch.find((t) => t.id === 't-mia')!.uebernimmt).toBe('Jonas');
		await expect.element(page.getByText(/Danke! Jonas hat sich gemeldet\./)).toBeVisible();
	});
});
