import { describe, expect, it } from 'vitest';
import { passBlaetter, type PassAbzeichen } from '#lib/pass/blaetter.ts';
import {
	himmelAnordnen,
	PAUSE,
	STERNBILDER,
	STERNE_PRO_BILD,
	sternbilderFuer,
	ZELLE
} from '#lib/pass/sternbilder.ts';

function viele(n: number): PassAbzeichen[] {
	const start = Date.UTC(2020, 8, 1);
	const spanne = Date.UTC(2026, 10, 1) - start;
	return Array.from({ length: n }, (_, i) => ({
		id: `a-${i}`,
		titel: `Erlebnis ${i}`,
		datum: new Date(start + Math.floor((spanne * i) / n)).toISOString().slice(0, 10),
		wofuer: ''
	}));
}

describe('Sternbilder', () => {
	it('jedes Sternbild hat acht Sterne, gültige Linien, alle Sterne verbunden, Punkte im Feld', () => {
		const ids = new Set<string>();
		for (const s of STERNBILDER) {
			expect(ids.has(s.id), s.id).toBe(false);
			ids.add(s.id);
			expect(s.punkte, s.id).toHaveLength(STERNE_PRO_BILD);
			const verbunden = new Set<number>();
			for (const [a, b] of s.linien) {
				expect(a).not.toBe(b);
				expect(s.punkte[a] && s.punkte[b], s.id).toBeTruthy();
				verbunden.add(a).add(b);
			}
			expect(verbunden.size, s.id).toBe(STERNE_PRO_BILD);
			for (const [x, y] of s.punkte) {
				expect(x >= 0 && x <= 100 && y >= 0 && y <= 100, s.id).toBe(true);
			}
		}
		expect(STERNBILDER.filter((s) => s.familie === 'tierkreis')).toHaveLength(12);
	});

	it('Wahl ist fest je Kind, nie zweimal dasselbe nebeneinander, Anlass zählt', () => {
		const blaetter = passBlaetter(viele(400), STERNE_PRO_BILD, '2026-12-12');
		const a = sternbilderFuer(blaetter, 'Lena');
		expect(sternbilderFuer(blaetter, 'Lena').map((s) => s.id)).toEqual(a.map((s) => s.id));
		for (let i = 1; i < a.length; i++) expect(a[i].id).not.toBe(a[i - 1].id);
		expect(new Set(a.map((s) => s.id)).size).toBeGreaterThan(40);
		expect(STERNBILDER.length).toBeGreaterThanOrEqual(150);
		const martin = passBlaetter(
			[{ id: 'martinsfest', titel: 'Martinsfest', datum: '2026-11-11', wofuer: '' }],
			STERNE_PRO_BILD,
			'2026-12-12'
		);
		const treffer = ['A', 'B', 'C', 'D', 'E', 'F'].filter(
			(n) => sternbilderFuer(martin, n)[0].id === 'laterne'
		);
		expect(treffer.length).toBeGreaterThan(2);
	});

	it('pro Jahr jedes Sternbild einmal, dann neue Runde ohne die letzten fünf', () => {
		// Ein Jahr mit mehr als zwei Runden: 2026/27 bis heute.
		const n = STERNBILDER.length * 2 + 40;
		const liste: PassAbzeichen[] = Array.from({ length: n * STERNE_PRO_BILD }, (_, i) => ({
			id: `x-${i}`,
			titel: 'Erlebnis',
			datum: `2026-${String(9 + Math.floor((i / (n * STERNE_PRO_BILD)) * 3)).padStart(2, '0')}-15`,
			wofuer: ''
		}));
		const blaetter = passBlaetter(liste, STERNE_PRO_BILD, '2026-12-12');
		const ids = sternbilderFuer(blaetter, 'Runde').map((s) => s.id);
		const runde1 = ids.slice(0, STERNBILDER.length);
		const runde2 = ids.slice(STERNBILDER.length, STERNBILDER.length * 2);
		expect(new Set(runde1).size).toBe(STERNBILDER.length);
		expect(new Set(runde2).size).toBe(STERNBILDER.length);
		const ende = new Set(runde1.slice(-PAUSE));
		for (const id of runde2.slice(0, PAUSE)) expect(ende.has(id)).toBe(false);
		// Andere Kinder bekommen eine andere Reihenfolge.
		expect(
			sternbilderFuer(blaetter, 'Andere')
				.map((s) => s.id)
				.slice(0, 10)
		).not.toEqual(ids.slice(0, 10));
	});

	it('Anordnung: aktuelles Jahr links oben, absteigend, gleich große Zellen ohne Überlappung', () => {
		const blaetter = passBlaetter(viele(300), STERNE_PRO_BILD, '2026-12-12');
		const h = himmelAnordnen(blaetter);
		expect(h.jahre.map((j) => j.jahr)).toEqual(
			[...new Set(blaetter.map((b) => b.jahr))].sort((x, y) => y - x)
		);
		expect(h.jahre[0].x).toBe(0);
		expect(h.jahre[0].y).toBe(0);
		// Wenige Sternbilder je Jahr: die Jahre stehen in mehreren Zeilen, nicht in einem Band.
		expect(new Set(h.jahre.map((j) => j.y)).size).toBeGreaterThan(1);
		const belegt = new Set(h.zellen.map((z) => `${z.x}/${z.y}`));
		expect(belegt.size).toBe(blaetter.length);
		// Innerhalb eines Jahres in zeitlicher Folge: Zeile für Zeile.
		const jahr = h.jahre[1];
		const imJahr = h.zellen.filter((z) => blaetter[z.index].jahr === jahr.jahr);
		for (let i = 1; i < imJahr.length; i++) {
			const a = imJahr[i - 1];
			const b = imJahr[i];
			expect(b.y > a.y || (b.y === a.y && b.x === a.x + ZELLE.breite)).toBe(true);
		}
	});

	it('ein Abzeichen: ein einziges Sternbild; 100 000: schnell und endlich', () => {
		const eins = himmelAnordnen(
			passBlaetter(
				[{ id: 'rallye', titel: 'Rallye', datum: '2026-10-01', wofuer: '' }],
				STERNE_PRO_BILD,
				'2026-12-12'
			)
		);
		expect(eins.zellen).toHaveLength(1);
		expect(eins.breite).toBe(ZELLE.breite);
		const start = performance.now();
		const blaetter = passBlaetter(viele(100_000), STERNE_PRO_BILD, '2026-12-12');
		const h = himmelAnordnen(blaetter);
		sternbilderFuer(blaetter, 'Viel');
		expect(performance.now() - start).toBeLessThan(3000);
		expect(Number.isFinite(h.breite) && Number.isFinite(h.hoehe)).toBe(true);
		// Kein Jahr und kein Himmel wird ein endloses Band: Breite und Höhe wachsen beide mit.
		for (const j of h.jahre) expect(j.breite / j.hoehe).toBeLessThan(4);
		expect(h.breite / h.hoehe).toBeLessThan(5);
	});
});
