import { describe, expect, it } from 'vitest';
import { TAGESZEITEN } from '#lib/tageszeit.ts';
import { farbenFuer, formen, seeGlanz } from './huegelland.ts';

describe('Hügelland (Landschaft Startseite/Einloggen)', () => {
	it('alle Formen sind gültige Pfade ohne NaN', () => {
		const pfade = JSON.stringify(formen);
		expect(pfade).not.toMatch(/NaN|undefined|Infinity/);
		expect(seeGlanz(300)).toMatch(/^M/);
	});

	it.each(TAGESZEITEN)('%s: alle Farben sind Hex-Farben', (zeit) => {
		const f = farbenFuer(zeit);
		for (const [name, wert] of Object.entries(f)) {
			if (typeof wert === 'string') expect(wert, name).toMatch(/^#[0-9a-f]{6}$/i);
		}
		for (const ton of f.himmel) expect(ton).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it('nur nachts gibt es Mond und volle Sterne, das Feuer brennt abends und nachts', () => {
		expect(TAGESZEITEN.filter((z) => farbenFuer(z).mond)).toEqual(['nacht']);
		expect(TAGESZEITEN.filter((z) => farbenFuer(z).feuer > 0)).toEqual(['abend', 'nacht']);
	});
});
