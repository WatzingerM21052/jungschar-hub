import { describe, expect, it } from 'vitest';
import { TAGESZEITEN, leuchtdichte } from '#lib/tageszeit.ts';
import { DORF, dorfStil } from './dorf.ts';

/* Schrift aus tokens.css: --farbe-tinte (Text) und --farbe-text-2 (leise Schrift). */
const TEXT = '#15282a';
const LEISE = '#4e6567';
const kontrast = (a: string, b: string) => {
	const [h, d] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => y - x);
	return (h + 0.05) / (d + 0.05);
};
/* Große Flächen, auf denen freie Schrift landen kann. Kleine Details (Dächer, Stämme, Türen) nicht. */
const FLAECHEN = [
	'hochalpen',
	'hochalpenLicht',
	'alpen',
	'fernOben',
	'fernUnten',
	'waldFern',
	'mitte',
	'vorne',
	'weg',
	'bau',
	'bauLicht',
	'bauFern'
] as const;

describe('Leitungs-Kulisse: Farben je Tageszeit (Paket 2, 5.12.)', () => {
	it.each(TAGESZEITEN)('%s: Himmel trägt Schrift und leise Schrift (≥ 4,5:1)', (zeit) => {
		for (const ton of DORF[zeit].himmel) {
			expect(kontrast(TEXT, ton), ton).toBeGreaterThanOrEqual(4.5);
			expect(kontrast(LEISE, ton), ton).toBeGreaterThanOrEqual(4.5);
		}
	});
	it.each(TAGESZEITEN)('%s: große Landschaftsflächen tragen Schrift (≥ 4,5:1)', (zeit) => {
		for (const name of FLAECHEN) {
			expect(kontrast(TEXT, DORF[zeit].land[name]), name).toBeGreaterThanOrEqual(4.5);
		}
	});
	it('nur nachts Mond, Fenster leuchten abends und nachts', () => {
		expect(TAGESZEITEN.filter((z) => DORF[z].nacht)).toEqual(['nacht']);
		expect(TAGESZEITEN.filter((z) => DORF[z].leuchten)).toEqual(['abend', 'nacht']);
	});
	it('Stil-Attribut enthält alle Farben als --k-Eigenschaften mit Hex-Werten', () => {
		const stil = dorfStil('nacht');
		expect(stil).toContain('--k-himmel-oben: #e6e9f3');
		expect(stil).toContain('--k-bau-licht: ');
		for (const teil of stil.split('; ')) expect(teil).toMatch(/^--k-[a-z-]+: #[0-9a-f]{6}$/);
	});
});
