import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Übersicht „Meine Kinder“: je Kind ein Jungschar-Ausweis (Entwurf 6.12.,
 * „Kombi C4 + C5“). Follow-up G aus der Task-3-Review bleibt: Ist ein Kind
 * volljährig mit eigenem Konto, dürfen die Eltern dort gar nichts mehr
 * (Spez. §4.3) — der Ausweis zeigt „Entscheidet selbst“ statt der Stempel.
 */
const ausweis = (name: string) =>
	[...document.querySelectorAll<HTMLElement>('article.ausweis')].find(
		(a) => a.querySelector('h2')?.textContent === name
	);

describe('Übersicht „Meine Kinder“', () => {
	beforeEach(() => demoZuruecksetzen());

	it('volljähriges Mitglied mit eigenem Konto: „Entscheidet selbst“ statt Stempeln', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		jonas.selbst = 'k-jonas';
		jonas.geburtsdatum = '2007-01-01'; // volljährig am Stichtag

		await render(Seite, {} as never);

		const a = ausweis('Jonas Berger')!;
		expect(a.textContent).toContain('Entscheidet selbst');
		expect(a.querySelectorAll('.stempel li')).toHaveLength(0);
	});

	it('Lena: drei grüne Stempel, Jonas: roter Stempel führt zur Notfallkarte', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		demo.kinder.find((k) => k.id === 'k-lena')!.bestaetigtAm = '2026-09-01';

		await render(Seite, {} as never);

		const lena = ausweis('Lena Berger')!;
		expect([...lena.querySelectorAll('.stempel li')].map((l) => l.textContent?.trim())).toEqual([
			'Stammblatt: erledigt',
			'Notfallkarte: erledigt',
			'Einwilligungen: erledigt'
		]);
		expect(lena.querySelector('.stempel')?.getAttribute('aria-label')).toBe(
			'Stempel, alles erledigt'
		);

		const jonas = ausweis('Jonas Berger')!;
		const link = [...jonas.querySelectorAll<HTMLAnchorElement>('.stempel a.marke')].find((l) =>
			l.textContent?.includes('Notfallkarte ausfüllen')
		);
		expect(link?.getAttribute('href')).toMatch(/\/mehr\/kinder\/k-jonas#notfall$/);
		expect(link?.classList.contains('dringend')).toBe(true);
	});

	it('„Jungschar seit“ und „Minis seit“ getrennt (User 6.12.)', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';

		await render(Seite, {} as never);

		const felder = (name: string) =>
			[...ausweis(name)!.querySelectorAll('.felder > div')].map((d) =>
				[d.querySelector('dt')?.textContent, d.querySelector('dd')?.textContent].join(': ')
			);
		// Jonas ist bei den Füchsen (seit Sep. 2026) und seit April Mini.
		expect(felder('Jonas Berger')).toEqual(
			expect.arrayContaining(['Jungschar seit: Sep. 2026', 'Minis seit: Apr. 2026'])
		);
		// Lena ist nur bei den Füchsen: kein „Minis seit“.
		const lena = felder('Lena Berger');
		expect(lena).toContain('Jungschar seit: Sep. 2025');
		expect(lena.some((f) => f.startsWith('Minis seit'))).toBe(false);
	});

	it('immer fünf Pass-Plätze: ab dem sechsten Abzeichen „+n“ auf dem letzten Platz', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const katalog = demo.abzeichenKatalog.slice(0, 1);
		demo.abzeichen['k-lena'] = Array.from({ length: 12 }, (_, i) => ({
			id: katalog[0].id,
			datum: `2026-10-${String(i + 1).padStart(2, '0')}`
		})) as (typeof demo.abzeichen)[string];

		await render(Seite, {} as never);

		const pass = ausweis('Lena Berger')!.querySelector('.pass ul')!;
		expect(pass.children).toHaveLength(5);
		expect(pass.querySelectorAll('img')).toHaveLength(4);
		const mehr = pass.querySelector('a.mehr')!;
		expect(mehr.textContent).toBe('+8');
		expect(mehr.getAttribute('aria-label')).toBe('8 weitere Abzeichen im Abenteuer-Pass');
	});
});

/*
 * Paket 5d: Gekoppelte Eltern sehen unter den eigenen Kindern „Ihr werdet
 * informiert“. Die Karte führt nur zur lesenden Sicht, nie zum Stammblatt.
 */
describe('Übersicht „Meine Kinder“: Ihr werdet informiert', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Familie Pichler: Emma als eigenes Kind, Elias unter „Ihr werdet informiert“', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-pichler';

		await render(Seite, {} as never);

		const abschnitt = document.querySelector('section.informiert');
		expect(abschnitt?.querySelector('h2')?.textContent).toBe('Ihr werdet informiert');
		const karte = [...(abschnitt?.querySelectorAll('a.karte') ?? [])];
		expect(karte).toHaveLength(1);
		expect(karte[0].textContent).toContain('Elias Pichler');
		expect(karte[0].getAttribute('href')).toMatch(/\/mehr\/kinder\/info\/k-elias$/);
		// Elias ist kein eigenes Kind: kein Ausweis mit vollem Stammblatt.
		expect(ausweis('Elias Pichler')).toBeUndefined();
		expect(ausweis('Emma Pichler')).toBeDefined();
	});

	it('Familie Berger ist nicht gekoppelt: kein Abschnitt', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		await render(Seite, {} as never);
		expect(document.querySelector('section.informiert')).toBeNull();
	});
});

describe('Designs für „Meine Kinder“ (User 6.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
	});
	afterEach(() => designsZuruecksetzen());

	it('A „Familienmappe“: je Kind eine Mappe, offene Sache oben, Kachel „Weiteres Kind“', async () => {
		designSetzen('kinder', 'mappe');
		await render(Seite, {} as never);
		await expect.poll(() => document.querySelectorAll('article.mappe').length).toBe(2);
		expect(document.querySelector('article.ausweis')).toBeNull();
		expect(document.querySelector('.hinweis')?.textContent).toMatch(
			/1\s+Sache offen:\s+Notfallkarte für Jonas/
		);
		await expect.element(page.getByRole('link', { name: /Weiteres Kind/ })).toBeVisible();
	});

	it('B „Erst das Wichtige“: Aufgabe mit Link ins Stammblatt, Kinder als Liste', async () => {
		designSetzen('kinder', 'wichtig');
		await render(Seite, {} as never);
		await expect.element(page.getByRole('heading', { name: 'Was gerade ansteht' })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /^Erledigen.*Notfallkarte für Jonas/ }))
			.toHaveAttribute('href', expect.stringMatching(/k-jonas#notfall$/));
		await expect.element(page.getByRole('link', { name: /^Lena Berger/ })).toBeVisible();
	});

	it('C1 „Ausweis klassisch“: Ausweis ohne Pass-Reihe', async () => {
		designSetzen('kinder', 'original');
		await render(Seite, {} as never);
		await expect.poll(() => document.querySelectorAll('article.ausweis.original').length).toBe(2);
		expect(document.querySelector('article.ausweis.original .pass')).not.toBeNull();
		expect(
			getComputedStyle(document.querySelector('article.ausweis.original .pass')!).display
		).toBe('none');
	});
});
