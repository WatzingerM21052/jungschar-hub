import { describe, expect, it } from 'vitest';
import type { PassAbzeichen } from './blaetter';
import { ALLE_JAHRE, imZeitraum, passJahre, passSeiten, zusammengefasst } from './druck';

const ARTEN = ['sternsingen', 'lager-1', 'rallye', 'tierpark', 'martinsfest'];
/** `n` Einträge über die Jahre, Arten der Reihe nach; `arten` verschiedene Abzeichen. */
function viele(n: number, arten = ARTEN.length): PassAbzeichen[] {
	return Array.from({ length: n }, (_, i) => {
		const art = arten <= ARTEN.length ? ARTEN[i % arten] : `art-${i % arten}`;
		const runde = Math.floor(i / arten);
		return {
			id: runde ? `${art}~${runde}` : art,
			titel: art,
			datum: `${2010 + (i % 16)}-${String((i % 12) + 1).padStart(2, '0')}-1${i % 10}`,
			wofuer: ''
		};
	});
}
const eintraege = (s: ReturnType<typeof passSeiten>) =>
	s.flatMap((x) =>
		x.art === 'weg'
			? x.stationen.map((a) => a.id)
			: x.art === 'raster'
				? x.bloecke.flat().flatMap((z) => (z.art === 'eintrag' ? [z.id] : []))
				: []
	);

describe('Abenteuer-Pass drucken (H8)', () => {
	it.each([
		[0, 1],
		[1, 1],
		[3, 1],
		[4, 2],
		[12, 4]
	])('schön groß: %i Einträge auf %i Seiten, nichts fehlt', (n, seiten) => {
		const s = passSeiten(viele(n), 'gross');
		expect(s).toHaveLength(seiten);
		expect(new Set(eintraege(s)).size).toBe(n);
	});

	it.each([13, 60, 500, 10_000])('schön groß: %i Einträge vollständig in der Übersicht', (n) => {
		const s = passSeiten(viele(n), 'gross');
		expect(new Set(eintraege(s)).size).toBe(n);
		expect(s.length).toBeLessThanOrEqual(Math.ceil((n + 20) / 42) + 1);
		for (const x of s)
			if (x.art === 'raster') {
				expect(x.bloecke.length).toBeLessThanOrEqual(x.spalten);
				for (const b of x.bloecke) {
					expect(b.length).toBeLessThanOrEqual(x.zeilen);
					// Keine Jahreszahl allein unten in der Spalte.
					expect(b.at(-1)?.art).toBe('eintrag');
				}
			}
	});

	it.each([0, 1, 12, 60, 61, 500, 10_000])('eine Seite: %i Einträge bleiben ein Blatt', (n) => {
		expect(passSeiten(viele(n), 'eine-seite')).toHaveLength(1);
	});

	it('eine Seite: bis 60 einzeln, darüber gleiche zusammen, die Summe stimmt', () => {
		expect(eintraege(passSeiten(viele(60), 'eine-seite'))).toHaveLength(60);
		expect(eintraege(passSeiten(viele(500), 'eine-seite'))).toHaveLength(5);
		const g = zusammengefasst(viele(500));
		expect(g.reduce((s, e) => s + e.zahl, 0)).toBe(500);
		expect(g[0].zeile).toMatch(/^100-mal, 2010 bis 2025$/);
	});

	it('eine Seite: sehr viele verschiedene Abzeichen nennen den Rest mit Zahl', () => {
		const [s] = passSeiten(viele(500, 250), 'eine-seite');
		expect(s.art).toBe('raster');
		if (s.art !== 'raster') return;
		expect(s.bloecke.flat()).toHaveLength(149);
		expect(Math.max(...s.bloecke.map((b) => b.length))).toBeLessThanOrEqual(s.zeilen);
		expect(s.rest).toBe('und 101 weitere Abzeichen, zusammen 202-mal');
	});

	it('Zeitraum: Jungscharjahr ab September, ältestes zuerst, laufendes immer wählbar', () => {
		const liste = [
			{ id: 'b', titel: 'B', datum: '2026-09-26', wofuer: '' },
			{ id: 'a', titel: 'A', datum: '2026-08-31', wofuer: '' },
			{ id: 'c', titel: 'C', datum: '2025-10-01', wofuer: '' }
		];
		expect(passJahre(liste, '2027-10-01')).toEqual(['2027/28', '2026/27', '2025/26']);
		expect(imZeitraum(liste, '2025/26').map((a) => a.id)).toEqual(['c', 'a']);
		expect(imZeitraum(liste, ALLE_JAHRE).map((a) => a.id)).toEqual(['c', 'a', 'b']);
	});
});
