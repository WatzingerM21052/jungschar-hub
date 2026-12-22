import { describe, expect, it } from 'vitest';
import { TAGESZEITEN, leuchtdichte } from '#lib/tageszeit.ts';
import { SEITENHIMMEL, gestirnYHandy, seitenhimmelStil } from './seitenhimmel.ts';

/* Schrift aus tokens.css: --farbe-tinte (Text) und --farbe-text-2 (leise Schrift). */
const TEXT = '#15282a';
const LEISE = '#4e6567';
const kontrast = (a: string, b: string) => {
	const [h, d] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => y - x);
	return (h + 0.05) / (d + 0.05);
};

describe('Seitenhimmel (Tageszeit überall, 12.12.)', () => {
	it.each(TAGESZEITEN)('%s: jede Stufe trägt Schrift und leise Schrift (≥ 4,5:1)', (zeit) => {
		const h = SEITENHIMMEL[zeit];
		for (const ton of [h.oben, h.mitte, h.unten]) {
			expect(kontrast(TEXT, ton), ton).toBeGreaterThanOrEqual(4.5);
			expect(kontrast(LEISE, ton), ton).toBeGreaterThanOrEqual(4.5);
		}
	});
	it('Gestirn liegt am Handy im sichtbaren Ausschnitt (x 510 bis 930)', () => {
		for (const zeit of TAGESZEITEN) {
			expect(SEITENHIMMEL[zeit].xHandy).toBeGreaterThan(540);
			expect(SEITENHIMMEL[zeit].xHandy).toBeLessThan(900);
		}
	});
	it('Am Handy steht ein hohes Gestirn neben dem Titel, ein tiefes bleibt am Horizont', () => {
		expect(gestirnYHandy(120)).toBe(78);
		expect(gestirnYHandy(330)).toBe(330);
		expect(seitenhimmelStil('nacht', false)).toContain('--sh-y-handy: 78px');
	});
	it('Dunkel ist immer die tiefe Nacht, Stil enthält alle Eigenschaften', () => {
		expect(seitenhimmelStil('vormittag', true)).toContain('--sh-oben: #0a1530');
		expect(seitenhimmelStil('morgen', false)).toContain('--sh-x-handy: 590px');
	});
});
