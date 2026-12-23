import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TESTFAMILIE_ID, testfamilieKinder } from '../demo/testfamilie';
import { demo } from '../demo/zustand.svelte';
import { NUR_GERAET, REGELN } from './sammlungen';
import { pakete } from './verbindung';
import { positionen, zerlegen, zusammensetzen } from './zerlegen';

const klon = (x: unknown) => JSON.parse(JSON.stringify(x ?? null));

describe('Sammlungen', () => {
	it('decken den ganzen Zustand ab: neue Felder brauchen eine Regel', () => {
		expect([...Object.keys(REGELN), ...NUR_GERAET].sort()).toEqual(Object.keys(demo).sort());
	});

	it('sind dieselben wie in der API', () => {
		const quelle = readFileSync('../api/src/sammlungen.ts', 'utf-8');
		const api = [...quelle.matchAll(/^\t'([^']+)'/gm)]
			.map((m) => m[1])
			.filter((n) => n !== '_info');
		expect(api.sort()).toEqual(Object.keys(REGELN).sort());
	});

	it('die Testfamilie (bleibt am Gerät) teilt keine Kennung mit den Testdaten', () => {
		// 23.12.: Theo und Moritz gab es doppelt, darum fehlten zwei Kinder am Server.
		const familie = [TESTFAMILIE_ID, ...testfamilieKinder.map((k) => k.id)];
		const da = new Set([...demo.kinder, ...demo.konten].map((x) => x.id));
		expect(familie.filter((id) => da.has(id))).toEqual([]);
	});

	it.each(Object.keys(REGELN))('%s: Testdaten überstehen Zerlegen und Zusammensetzen', (s) => {
		const wert = (demo as unknown as Record<string, unknown>)[s];
		const teile = zerlegen(s, wert);
		expect(new Set(teile.map((t) => t.id)).size).toBe(teile.length);
		for (const t of teile) {
			expect(t.id).not.toMatch(/undefined|^$/);
			expect(t.j.length).toBeLessThan(64_000);
		}
		const leer = { liste: [], objekt: {}, wert: null }[REGELN[s].form];
		expect(klon(zusammensetzen(s, teile, leer))).toEqual(klon(wert));
	});
});

describe('zerlegen und zusammensetzen', () => {
	it('Fotos bleiben am Gerät, auch wenn der Server eine neue Fassung bringt', () => {
		const kind = { id: 'k', vorname: 'A', erkennungsFoto: { bild: 'data:x', am: '2026-10-14' } };
		const [e] = zerlegen('kinder', [kind]);
		expect(e.j).toBe('{"id":"k","vorname":"A"}');
		expect(zusammensetzen('kinder', [{ id: 'k', j: '{"id":"k","vorname":"B"}' }], [kind])).toEqual([
			{ ...kind, vorname: 'B' }
		]);
	});

	it('auch im Papierkorb steht kein Foto', () => {
		const kind = { id: 'k', erkennungsFoto: { bild: 'data:image/jpeg;base64,A', am: '' } };
		const [e] = zerlegen('papierkorb', [{ id: 'p', kinder: [{ kind }] }]);
		expect(e.j).toBe('{"id":"p","kinder":[{"kind":{"id":"k"}}]}');
	});

	it('Unverändertes bleibt dasselbe Objekt', () => {
		const a = { id: 'a', n: 1 };
		const b = { id: 'b', n: 1 };
		const neu = zusammensetzen(
			'spiele',
			[
				{ id: 'b', j: '{"id":"b","n":2}' },
				{ id: 'a', j: '{"id":"a","n":1}' }
			],
			[a, b]
		) as unknown[];
		expect(neu[1]).toBe(a);
		expect(neu[0]).toEqual({ id: 'b', n: 2 });
	});

	it('doppelte Schlüssel gehen nicht verloren', () => {
		expect(zerlegen('abgesagt', ['x', 'x']).map((e) => e.id)).toEqual(['x', 'x#2']);
	});
});

describe('positionen', () => {
	const pruefen = (alt: (number | undefined)[], aenderungen: number) => {
		const neu = positionen(alt);
		for (let i = 1; i < neu.length; i++) expect(neu[i]).toBeGreaterThan(neu[i - 1]);
		expect(neu.filter((p, i) => p !== alt[i])).toHaveLength(aenderungen);
	};
	it.each([
		['leer', [], 0],
		['neu', [undefined, undefined], 2],
		['unverändert', [1, 2, 3], 0],
		['vorn eingefügt', [undefined, 1, 2, 3], 1],
		['mitten eingefügt', [1, undefined, undefined, 2], 2],
		['hinten angehängt', [1, 2, undefined], 1],
		['letzter nach vorn', [4, 1, 2, 3], 1],
		['erster nach hinten', [2, 3, 4, 1], 1],
		['gleiche Position', [1, 2, 2], 1]
	])('%s', (_, alt, n) => pruefen(alt as (number | undefined)[], n as number));

	it('zählt neu, wenn zwischen zwei Positionen kein Platz mehr ist', () => {
		expect(positionen([1, undefined, 1 + Number.EPSILON])).toEqual([1, 2, 3]);
	});
});

it('pakete: jede Änderung genau einmal, keines zu groß', () => {
	const alle = Array.from({ length: 700 }, (_, i) => ({
		s: 'spiele',
		id: `s${i}`,
		pos: i,
		j: 'x'.repeat(i % 50 === 0 ? 60_000 : 500),
		basis: 0
	}));
	const p = pakete(alle);
	expect(p.flat()).toEqual(alle);
	for (const x of p) {
		expect(x.length).toBeLessThanOrEqual(250);
		expect(JSON.stringify(x).length).toBeLessThan(300_000);
	}
});
