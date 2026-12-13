import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Anschlagbrett from './Anschlagbrett.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Paket 4 (30.11.): Anschlagbrett im Leitungsraum. Höchstens drei Zettel,
 * die Info der Füchse führt in die Liste mit dem Filter „Infos“, „Alles am
 * Brett“ zu /neuigkeiten.
 */
const heute = new Date().toISOString().slice(0, 10);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Anschlagbrett', () => {
	it('zeigt höchstens drei Zettel, die Info führt aufgeklappt in die Infos', async () => {
		render(Anschlagbrett, { heute });
		await expect.element(page.getByRole('heading', { name: 'Am Anschlagbrett' })).toBeVisible();
		const zettel = document.querySelectorAll('.zettel');
		expect(zettel.length).toBeGreaterThan(0);
		expect(zettel.length).toBeLessThanOrEqual(3);
		await expect.element(page.getByText('Laternen für das Martinsfest')).toBeVisible();
		const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
		expect(hrefs.some((h) => h.endsWith('/neuigkeiten?filter=infos#i-1'))).toBe(true);
		expect(hrefs.some((h) => h.endsWith('/neuigkeiten'))).toBe(true);
	});

	it('ohne Neuigkeiten steht ein freundlicher Leer-Satz', async () => {
		demo.infos.length = 0;
		render(Anschlagbrett, { heute: '2099-01-01' });
		await expect.element(page.getByText('Gerade hängt nichts Neues am Brett.')).toBeVisible();
	});
});
