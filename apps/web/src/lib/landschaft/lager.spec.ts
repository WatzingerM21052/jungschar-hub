import { describe, expect, it } from 'vitest';
import { TAGESZEITEN, leuchtdichte } from '#lib/tageszeit.ts';
import { LAGER, lagerStil } from './lager.ts';

const TEXT = '#15282a';
const kontrast = (a: string, b: string) => {
	const [h, d] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => y - x);
	return (h + 0.05) / (d + 0.05);
};
/* Große Flächen am Seitenende: Schrift, die beim Scrollen darüber liegt, bleibt lesbar. */
const FLAECHEN = ['fern', 'mitte', 'vorne', 'weg', 'zelt'] as const;

describe('Lagerplatz: Farben je Tageszeit (Paket 3, 5.12.)', () => {
	it.each(TAGESZEITEN)('%s: große Flächen tragen Schrift (≥ 4,5:1)', (zeit) => {
		for (const name of FLAECHEN) {
			expect(kontrast(TEXT, LAGER[zeit].land[name]), name).toBeGreaterThanOrEqual(4.5);
		}
	});
	it('Feuer brennt abends und nachts, Glühwürmchen nur nachts', () => {
		expect(TAGESZEITEN.filter((z) => LAGER[z].leuchten)).toEqual(['abend', 'nacht']);
		expect(TAGESZEITEN.filter((z) => LAGER[z].nacht)).toEqual(['nacht']);
	});
	it('Stil-Attribut: nur --l-Eigenschaften mit Hex-Werten', () => {
		for (const teil of lagerStil('abend').split('; '))
			expect(teil).toMatch(/^--l-[a-z0-9-]+: #[0-9a-f]{6}$/);
		expect(lagerStil('nacht')).toContain('--l-zelt-tuer: #ffd98a');
	});
});

describe('Lagerplatz im dunklen Modus', () => {
	it('nimmt nachts die tiefe Palette, Zelttüren bleiben warm', () => {
		const stil = lagerStil('nacht', true);
		expect(stil).toContain('--l-zelt-tuer: #f2c46e');
		expect(stil).not.toContain('--l-fern: #b4bedb');
		// Tagsüber (nur mit fester Uhr möglich) bleibt alles wie im hellen Modus.
		expect(lagerStil('vormittag', true)).toBe(lagerStil('vormittag'));
	});
});
