import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiHolen } from '../testraum/verbindung';
import {
	ansicht,
	ansichtAus,
	ansichtBeimLaden,
	ansichtMerken,
	nichtInAnsicht
} from './elternansicht';

const FUECHSE = { id: 'g füchse', name: 'Füchse' };
const A = { gruppe: FUECHSE, gruppen: [FUECHSE], zurueck: '/leitung?x=1' };
afterEach(() => {
	ansicht.jetzt = null;
	vi.unstubAllGlobals();
});

describe('Elternansicht (Entscheidung 0031)', () => {
	it('liest nur Brauchbares aus dem Speicher', () => {
		expect(ansichtAus(JSON.stringify(A))).toEqual(A);
		for (const t of [null, '', 'null', '{', '{}', '{"gruppe":{"id":1}}'])
			expect(ansichtAus(t)).toBeNull();
	});
	it('„Beenden“ führt nie aus der App hinaus', () => {
		for (const zurueck of [
			'//boese.example',
			'/\\boese.example',
			'https://boese.example',
			undefined
		])
			expect(ansichtAus(JSON.stringify({ ...A, zurueck }))?.zurueck).toBe('/');
	});
	it('jede Anfrage sagt dem Server, dass die Ansicht läuft', async () => {
		const holen = vi.fn<typeof fetch>(async () => new Response('{}'));
		vi.stubGlobal('fetch', holen);
		await apiHolen('/kinder', { headers: { 'Content-Type': 'application/json' } });
		expect(holen.mock.calls[0][1]?.headers).toEqual({ 'Content-Type': 'application/json' });
		ansicht.jetzt = A;
		await apiHolen('/kinder', { headers: { 'Content-Type': 'application/json' } });
		expect(holen.mock.calls[1][1]?.headers).toEqual({
			'Content-Type': 'application/json',
			'X-Elternansicht': 'g%20f%C3%BCchse'
		});
	});
	it('keine Anfrage geht an der Hülle vorbei', () => {
		const dateien = import.meta.glob<string>('/src/**/*.{ts,svelte}', {
			query: '?raw',
			import: 'default',
			eager: true
		});
		const vorbei = Object.entries(dateien)
			.filter(([p, t]) => !/\.(spec|e2e)\.ts$/.test(p) && /fetch\(\s*`?\$\{API\}/.test(t))
			.map(([p]) => p);
		// Der Service Worker holt nur Nachrichten für das eigene Konto, auch wenn eine Ansicht offen ist.
		expect(vorbei).toEqual(['/src/lib/testraum/verbindung.ts', '/src/service-worker/index.ts']);
	});
	it('Einloggen beendet die Ansicht, auch eine liegen gebliebene', () => {
		const merker = new Map<string, string>();
		vi.stubGlobal('sessionStorage', {
			getItem: (k: string) => merker.get(k) ?? null,
			setItem: (k: string, v: string) => merker.set(k, v),
			removeItem: (k: string) => merker.delete(k)
		});
		ansichtMerken(A);
		expect(ansichtBeimLaden(true, '/neuigkeiten')).toEqual(A);
		for (const [echt, pfad] of [
			[true, '/einloggen'],
			[true, '/einladung'],
			[true, '/neues-passwort/'],
			[false, '/']
		] as const) {
			ansichtMerken(A);
			expect(ansichtBeimLaden(echt, pfad)).toBeNull();
			expect(merker.size).toBe(0);
		}
	});
	it('das eigene Konto ist in der Ansicht zu', () => {
		expect(nichtInAnsicht('/konto')).toBe(false);
		ansicht.jetzt = A;
		expect(nichtInAnsicht('/konto')).toBe(true);
		expect(nichtInAnsicht('/konto/einladen?x')).toBe(true);
		expect(nichtInAnsicht('/neuigkeiten')).toBe(false);
	});
});
