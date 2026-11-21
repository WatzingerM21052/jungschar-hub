import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	GLAS_DECKKRAFT,
	HIMMEL,
	TAGESZEITEN,
	kontextZeile,
	tageszeitJetzt,
	tageszeitVon,
	type Tageszeit
} from './tageszeit';

/* P9f2c Teil B: Himmel nach lokaler Tageszeit, Landschaft bleibt gleich. */
describe('Tageszeit aus der Uhrzeit', () => {
	it.each<[number, number, Tageszeit]>([
		[0, 0, 'nacht'],
		[4, 59, 'nacht'],
		[5, 0, 'morgen'],
		[8, 59, 'morgen'],
		[9, 0, 'vormittag'],
		[11, 59, 'vormittag'],
		[12, 0, 'nachmittag'],
		[16, 59, 'nachmittag'],
		[17, 0, 'abend'],
		[20, 59, 'abend'],
		[21, 0, 'nacht'],
		[23, 59, 'nacht']
	])('%i:%i Uhr ist %s', (stunde, minute, erwartet) => {
		expect(tageszeitVon(stunde, minute)).toBe(erwartet);
	});

	it('liest die lokale Zeit eines Datums', () => {
		expect(tageszeitJetzt(new Date(2026, 10, 22, 7, 30))).toBe('morgen');
		expect(tageszeitJetzt(new Date(2026, 10, 22, 22, 30))).toBe('nacht');
	});

	it('hat für jede Tageszeit einen Himmel', () => {
		expect(Object.keys(HIMMEL).sort()).toEqual([...TAGESZEITEN].sort());
		for (const t of TAGESZEITEN) {
			const stopps = HIMMEL[t].himmel.map(([o]) => o);
			expect(stopps[0]).toBe(0);
			expect(stopps.at(-1)).toBe(1);
			expect([...stopps].sort((a, b) => a - b)).toEqual(stopps);
		}
	});
});

/*
 * Lesbarkeit (harte Regel): Inhalt steht auf hellen, fast deckenden Flächen
 * (`--glas`). Auch über dem dunkelsten Ton der Szene jeder Tageszeit (Nacht)
 * bleiben Schrift, leise Schrift und Akzent mindestens 4,5:1.
 */
const css = readFileSync(join(process.cwd(), 'src', 'lib', 'design', 'tokens.css'), 'utf-8');
const wurzel = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
const tokens = new Map<string, string>();
for (const [, name, wert] of wurzel.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
	tokens.set(name, wert.trim());
}
function farbe(name: string): string {
	let wert = tokens.get(name);
	for (let i = 0; wert && i < 10; i++) {
		const verweis = /^var\((--[\w-]+)\)$/.exec(wert);
		if (!verweis) break;
		wert = tokens.get(verweis[1]);
	}
	if (!wert || !/^#[0-9a-f]{6}$/i.test(wert)) throw new Error(`${name}: kein Hex-Wert (${wert})`);
	return wert;
}
const kanaele = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luminanz(hex: string): number {
	const [r, g, b] = kanaele(hex)
		.map((c) => c / 255)
		.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function kontrast(a: string, b: string): number {
	const [hell, dunkel] = [luminanz(a), luminanz(b)].sort((x, y) => y - x);
	return (hell + 0.05) / (dunkel + 0.05);
}
/** Weiß mit `deckkraft` über `grund`. */
function glasUeber(grund: string, deckkraft: number): string {
	return (
		'#' +
		kanaele(grund)
			.map((c) =>
				Math.round(255 * deckkraft + c * (1 - deckkraft))
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

describe('Glasflächen sind in jeder Tageszeit lesbar (WCAG AA)', () => {
	it('die Deckkraft im Token passt zur geprüften', () => {
		expect(css).toContain(`--glas: rgba(255, 255, 255, ${GLAS_DECKKRAFT})`);
	});
	const faelle = TAGESZEITEN.flatMap((t) =>
		['--text', '--text-leise', '--akzent'].map((schrift) => [t, schrift] as const)
	);
	it.each(faelle)('%s: %s auf Glas über dem dunkelsten Ton ≥ 4,5:1', (t, schrift) => {
		const flaeche = glasUeber(HIMMEL[t].dunkelster, GLAS_DECKKRAFT);
		expect(kontrast(farbe(schrift), flaeche)).toBeGreaterThanOrEqual(4.5);
	});
	it('der dunkelste Ton ist wirklich der dunkelste der Szene', () => {
		for (const t of TAGESZEITEN) {
			const h = HIMMEL[t];
			const alle = [...h.himmel.map(([, f]) => f), ...Object.values(h.land)];
			const min = Math.min(...alle.map(luminanz));
			expect(luminanz(h.dunkelster)).toBeCloseTo(min, 6);
		}
	});
});

describe('Kontextzeile im Kopf', () => {
	const gd = (start: string) => ({ start, titel: 'Pfarrgottesdienst' });
	const so = (h: number, m: number) => new Date(2026, 10, 22, h, m);
	const gottesdienste = [gd('2026-11-22T09:30'), gd('2026-11-25T19:00')];

	it('während des Gottesdienstes (eine Stunde ab Beginn): „Gottesdienst läuft“', () => {
		expect(kontextZeile(so(9, 40), gottesdienste)).toBe('Sonntag, 9:40 · Gottesdienst läuft');
		expect(kontextZeile(so(9, 30), gottesdienste)).toBe('Sonntag, 9:30 · Gottesdienst läuft');
	});
	it('bis drei Stunden vorher: wie lange noch, in Viertelstunden', () => {
		expect(kontextZeile(so(7, 45), gottesdienste)).toBe(
			'Sonntag, 7:45 · in 1¾ Std. Gottesdienst'
		);
		expect(kontextZeile(so(8, 30), gottesdienste)).toBe('Sonntag, 8:30 · in 1 Std. Gottesdienst');
		expect(kontextZeile(so(8, 0), gottesdienste)).toBe('Sonntag, 8:00 · in 1½ Std. Gottesdienst');
		expect(kontextZeile(so(9, 10), gottesdienste)).toBe('Sonntag, 9:10 · in 20 Min. Gottesdienst');
	});
	it('sonst keine Zeile', () => {
		expect(kontextZeile(so(6, 0), gottesdienste)).toBeNull();
		expect(kontextZeile(so(10, 31), gottesdienste)).toBeNull();
		expect(kontextZeile(so(15, 0), [])).toBeNull();
	});
	it('nimmt den nächsten passenden Gottesdienst, unabhängig von der Reihenfolge', () => {
		const zwei = [gd('2026-11-22T18:30'), gd('2026-11-22T09:30')];
		expect(kontextZeile(so(17, 0), zwei)).toBe('Sonntag, 17:00 · in 1½ Std. Gottesdienst');
	});
});
