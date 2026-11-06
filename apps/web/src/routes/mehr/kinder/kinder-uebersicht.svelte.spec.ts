import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Übersicht „Meine Kinder“ (Paket 4, Follow-up G aus der Task-3-Review): Ist
 * ein Kind volljährig mit eigenem Konto, dürfen die Eltern dort gar nichts
 * mehr (Spez. §4.3) — die Karte zeigt „Entscheidet selbst“ statt dem
 * irreführenden „✓ Alles aktuell“.
 */
describe('Übersicht „Meine Kinder“', () => {
	beforeEach(() => demoZuruecksetzen());

	it('volljähriges Mitglied mit eigenem Konto: „Entscheidet selbst“ statt „Alles aktuell“', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		jonas.selbst = 'k-jonas';
		jonas.geburtsdatum = '2007-01-01'; // volljährig am Stichtag

		await render(Seite, {} as never);

		const karte = [...document.querySelectorAll('a.karte')].find((a) =>
			a.textContent?.includes('Jonas Berger')
		);
		expect(karte?.textContent).toContain('Entscheidet selbst');
		expect(karte?.textContent).not.toContain('Alles aktuell');
	});

	it('normales Kind ohne eigenes Konto: weiterhin „Alles aktuell“ (mit Haken) möglich', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		lena.bestaetigtAm = '2026-09-01'; // „Daten aktuell“ nicht fällig.

		await render(Seite, {} as never);

		const karte = [...document.querySelectorAll('a.karte')].find((a) =>
			a.textContent?.includes('Lena Berger')
		);
		expect(karte?.textContent).toContain('Alles aktuell');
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
		// Elias ist kein eigenes Kind: keine Karte zum vollen Stammblatt.
		const eigene = [...document.querySelectorAll('a.karte')].filter((a) => !abschnitt?.contains(a));
		expect(eigene.some((a) => a.textContent?.includes('Elias'))).toBe(false);
		expect(eigene.some((a) => a.textContent?.includes('Emma'))).toBe(true);
	});

	it('Familie Berger ist nicht gekoppelt: kein Abschnitt', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		await render(Seite, {} as never);
		expect(document.querySelector('section.informiert')).toBeNull();
	});
});
