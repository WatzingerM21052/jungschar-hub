import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_IDS } from '#lib/darstellung/themes.svelte.ts';
import { SAISONEN } from './saison.ts';
import { EIGENE_WELTEN, ebenen, ebenenFuer, lichtFuer, wieseFuer } from './ebenen.ts';

/*
 * Welten je Theme (Themes-Hintergründe 6.12.): Wald bleibt unverändert der
 * Standard, jede eigene Welt hat alle Dateien, Maße und Parallax bleiben gleich.
 */
const datei = (bild: string) => join(process.cwd(), 'static', 'landschaft', bild);

describe('Welten je Theme', () => {
	it('Wald bleibt genau die bisherige Landschaft, ohne Lichtebene', () => {
		expect(ebenenFuer('wald')).toBe(ebenen);
		expect(lichtFuer('wald')).toBeNull();
		expect(wieseFuer('wald').oben).toBe('#b9d6a8');
	});

	it('jedes Theme hat eine eigene Welt, außer Wald und die drei vom 25.12.', () => {
		// Schlicht und Kontrast zeigen keine Landschaft, Sternenlager nutzt die vom Wald.
		const ohne = ['wald', 'schlicht', 'kontrast', 'sternenlager'];
		expect([...EIGENE_WELTEN].sort()).toEqual(THEME_IDS.filter((t) => !ohne.includes(t)).sort());
	});

	it.each([...EIGENE_WELTEN])('%s: alle Dateien da, Wolken geteilt, Maße wie beim Wald', (t) => {
		const welt = ebenenFuer(t);
		welt.forEach((e, i) => {
			const wald = ebenen[i];
			expect(e.id).toBe(wald.id);
			expect({ ...e, bild: wald.bild }).toEqual(wald);
			expect(e.bild).toBe(e.id === 'wolken' ? wald.bild : `${t}/${wald.bild}`);
			expect(existsSync(datei(e.bild)), e.bild).toBe(true);
		});
		expect(existsSync(datei(lichtFuer(t)!))).toBe(true);
	});
});

describe('Welten je Jahreszeit', () => {
	it.each(THEME_IDS)('%s: jede Datei ist da, die Maße bleiben gleich', (t) => {
		for (const saison of SAISONEN)
			ebenenFuer(t, saison).forEach((e, i) => {
				expect(existsSync(datei(e.bild)), e.bild).toBe(true);
				expect({ ...e, bild: ebenen[i].bild }).toEqual(ebenen[i]);
			});
		expect(wieseFuer(t, 'winter').mitte).not.toBe(wieseFuer(t).mitte);
	});
});
