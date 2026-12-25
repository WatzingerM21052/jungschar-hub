import { afterEach, describe, expect, it, vi } from 'vitest';
import { demo, ohnePersonen } from '../demo/zustand.svelte';
import { geraet } from './art';
import { BETRIEB_SAMMLUNGEN as AM_SERVER } from '../../../../api/src/sammlungen';
import { BETRIEB_SAMMLUNGEN, INHALTE, REGELN } from './sammlungen';
import { holen, leeren, senden } from './verbindung';

afterEach(() => {
	geraet.echt = false;
	vi.restoreAllMocks();
});

describe('Echtes Konto (Entscheidung 0014)', () => {
	it('bekommt nur Inhalte, sonst ist alles leer', () => {
		const voll = demo as Record<string, unknown>;
		const z = ohnePersonen(demo) as Record<string, unknown>;
		for (const k of INHALTE) {
			expect(REGELN[k], k).toBeDefined();
			expect(z[k], k).toEqual(voll[k]);
		}
		for (const k of Object.keys(REGELN).filter(
			(x) => !INHALTE.includes(x) && x !== 'materialkiste'
		)) {
			const w = z[k];
			expect(w === null || w === undefined || Object.keys(w as object).length === 0, k).toBe(true);
		}
		expect(z.materialkiste).toEqual({ pfarre: [] });
		expect([z.ichId, z.kontoId, z.rolle]).toEqual(['', null, 'eltern']);
	});

	it('Inhalte nennen keine Testperson', () => {
		const z = demo;
		const text = JSON.stringify(INHALTE.map((k) => (z as Record<string, unknown>)[k]));
		for (const p of [...z.personen, ...z.konten]) {
			// Einzelne Vornamen kommen auch in Geschichten vor (Maria und Josef).
			if (p.name.includes(' ')) expect(text).not.toContain(p.name);
			expect(text).not.toContain(`"${p.id}"`);
		}
		for (const k of z.kinder) expect(text).not.toContain(`${k.vorname} ${k.nachname}`);
	});

	it('spricht nie mit dem Testraum', async () => {
		const fetch = vi
			.spyOn(globalThis, 'fetch')
			.mockImplementation(async () => Response.json({ stand: 1, epoche: 1, saetze: [] }));
		geraet.echt = true;
		await holen(0);
		await senden(1, []);
		await expect(leeren()).rejects.toThrow('kein-zutritt');
		expect(fetch).toHaveBeenCalledTimes(2);
		for (const [url] of fetch.mock.calls) expect(String(url)).toContain('/api/inhalte');
	});

	it('speichert dieselben Sammlungen, die der Server annimmt, und keine Personen', () => {
		expect(['_info', ...BETRIEB_SAMMLUNGEN].sort()).toEqual([...AM_SERVER].sort());
		for (const k of BETRIEB_SAMMLUNGEN) expect(REGELN[k], k).toBeDefined();
		for (const k of ['kinder', 'personen', 'konten', 'gruppen', 'anwesenheit', 'protokoll'])
			expect(BETRIEB_SAMMLUNGEN).not.toContain(k);
	});
});
