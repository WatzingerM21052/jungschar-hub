import { afterEach, describe, expect, it, vi } from 'vitest';
import { echtErlaubt } from '../demo/freieSeiten';
import { demo, ohnePersonen } from '../demo/zustand.svelte';
import { geraet } from './art';
import { INHALTE, REGELN } from './sammlungen';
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
		for (const k of Object.keys(REGELN).filter((x) => !INHALTE.includes(x))) {
			const w = z[k];
			expect(w === null || w === undefined || Object.keys(w as object).length === 0, k).toBe(true);
		}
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
		const fetch = vi.spyOn(globalThis, 'fetch');
		geraet.echt = true;
		await expect(holen(0)).rejects.toThrow('kein-zutritt');
		await expect(senden(1, [])).rejects.toThrow('kein-zutritt');
		await expect(leeren()).rejects.toThrow('kein-zutritt');
		expect(fetch).not.toHaveBeenCalled();
	});

	it('öffnet nur Seiten ohne Testpersonen', () => {
		for (const ja of ['/', '/konto', '/konto/einladen', '/spiele/[id]', '/datenschutz', null])
			expect(echtErlaubt(ja), String(ja)).toBe(true);
		for (const nein of ['/leitung', '/kalender', '/mehr/kinder', '/einloggen', '/muster'])
			expect(echtErlaubt(nein), nein).toBe(false);
	});
});
