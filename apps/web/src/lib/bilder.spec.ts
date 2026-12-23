import { gzipSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	abzeichenBild,
	aktionsBild,
	albumBild,
	fundBild,
	bereichBilder,
	fundBilder,
	leerBild,
	rezeptBildPfad,
	szeneBild,
	vignetteBild,
	vignetten
} from './bilder';
import { aktionenAm } from './demo/aktionen';
import { BILD_ARTEN } from './demo/rezepte';
import { fundstuecke } from './demo/fundbuero';
import { albenAm } from './demo/galerie';
import { abzeichenKatalog } from './demo/gruppen';

/*
 * Bildwelt (Phase 4): Jede Zuordnung zeigt auf eine vorhandene Datei, die
 * Testdaten haben eigene Bilder, und kein Bild enthält Schrift, fremde
 * Quellen oder eingebettete Rasterbilder (Art Direction §6).
 */
const statisch = join(process.cwd(), 'static');
const gibtEs = (pfad: string) => existsSync(join(statisch, pfad));

describe('Zuordnung der Bilder', () => {
	it('jede Aktion der Testdaten hat ein eigenes Titelbild', () => {
		for (const a of aktionenAm('2026-11-11')) {
			expect(aktionsBild(a.id)).toBe(`bilder/aktionen/${a.id}.svg`);
			expect(gibtEs(aktionsBild(a.id)), a.id).toBe(true);
		}
	});

	it('jedes Album, jedes Abzeichen und jedes Fundstück der Testdaten hat ein Bild', () => {
		for (const a of albenAm('2026-11-11')) expect(albumBild(a.id)).toBe(`bilder/alben/${a.id}.svg`);
		for (const a of abzeichenKatalog)
			expect(abzeichenBild(a.id)).toBe(`bilder/abzeichen/${a.id}.svg`);
		for (const f of fundstuecke) expect(fundBilder as readonly string[]).toContain(f.bild);
	});

	it('Unbekanntes bekommt das Ersatzbild, und auch das gibt es', () => {
		expect(aktionsBild('test-aktion')).toBe('bilder/aktionen/aktion.svg');
		expect(albumBild('neu')).toBe('bilder/alben/album.svg');
		expect(abzeichenBild('neu')).toBe('bilder/abzeichen/frei.svg');
		expect(fundBild(undefined)).toBe('bilder/fundstuecke/sonst.svg');
		expect(fundBild('regenschirm')).toBe('bilder/fundstuecke/sonst.svg');
		for (const pfad of [
			aktionsBild('x'),
			albumBild('x'),
			abzeichenBild('x'),
			fundBild('x'),
			leerBild('lagerfeuer'),
			leerBild('lichtung'),
			leerBild('wegweiser'),
			leerBild('kalender-leer'),
			leerBild('kalender-erledigt'),
			...fundBilder.map((b) => fundBild(b)),
			...Object.values(bereichBilder)
		])
			expect(gibtEs(pfad), pfad).toBe(true);
	});
});

describe('Regeln für alle Bilder (Art Direction §6)', () => {
	const dateien = ['bilder'].flatMap((ordner) =>
		readdirSync(join(statisch, ordner), { recursive: true, encoding: 'utf-8' })
			.filter((d) => d.endsWith('.svg'))
			.map((d) => join(ordner, d))
	);

	it('findet die Serie', () => {
		expect(dateien.length).toBeGreaterThanOrEqual(24);
	});

	it.each(dateien)('%s: keine Schrift, nichts Eingebettetes, keine fremden Adressen', (datei) => {
		const svg = readFileSync(join(statisch, datei), 'utf-8');
		expect(svg).not.toMatch(/<text|<tspan|<image|<foreignObject|<script|<style/);
		// Nur der SVG-Namensraum, sonst keine Adresse.
		expect(svg.replaceAll('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|data:/);
		// Klein genug fürs Handy: gezählt wird, was übers Netz geht (gepackt).
		expect(gzipSync(svg).length).toBeLessThan(25_000);
	});
});

/*
 * D2 Vignetten (Designbild §4.2, Spez. §6): strenger als die ältere Serie.
 * Nur Farben der Palette `F` aus tools/bildwelt/bilder.mjs, Linien 1,2 bis 3
 * mit runden Enden, Gelb genau ein Motivteil. Die ältere Serie (Abzeichen,
 * Titelbilder) nutzt noch Zwischentöne und wird hier nicht geprüft.
 */
const GELB = '#fdc638';
const palette = new Set([
	...['#e6f4f5', '#f3f7f6', '#fbf3e0'],
	...['#cfe6e6', '#a9cfd1'],
	...['#7fb5ad', '#4f928c', '#2f6f6a'],
	...['#1f5a58', '#0b4a50'],
	...['#d9e4b0', '#b9d6a8', '#9cc48c', '#7fae72', '#5f9458'],
	...['#f1e7d2', '#e3d2ae', '#cdb07a'],
	...['#a17d49', '#7f5f33', '#6e5226', '#4d3a1c'],
	...[GELB, '#d9952f', '#b8312f'],
	...['#fbfdfc', '#eaf4f4', '#d3ecee']
]);

/** Elemente außerhalb von `<defs>`, die Gelb tragen, direkt oder über einen gelben Verlauf. */
function gelbeTeile(svg: string) {
	const verlaeufe = [
		...svg.matchAll(/<(linear|radial)Gradient id="([^"]+)"[\s\S]*?<\/\1Gradient>/g)
	]
		.filter((m) => m[0].includes(GELB))
		.map((m) => m[2]);
	const elemente = svg.replace(/<defs>[\s\S]*?<\/defs>/, '').match(/<[a-z]+\b[^>]*>/g) ?? [];
	return elemente.filter(
		(e) => e.includes(GELB) || verlaeufe.some((id) => e.includes(`url(#${id})`))
	).length;
}

describe('Vignetten (D2)', () => {
	const ordner = join(statisch, 'bilder', 'vignetten');
	const namen = readdirSync(ordner)
		.filter((d) => d.endsWith('.svg'))
		.map((d) => d.replace(/\.svg$/, ''));
	/*
	 * Abweichung von „Gelb genau einmal“ (Spez. §6): Flamme und Lichthof sind
	 * ein Motivteil, aber zwei Elemente. Darum dürfen Lagerfeuer und Leuchter
	 * zwei gelbe Elemente haben, alle anderen höchstens eines.
	 */
	const flammeMitLichthof = new Set(['lagerfeuer', 'leuchter']);

	it('Liste in lib/bilder.ts und Ordner stimmen genau überein', () => {
		expect([...namen].sort()).toEqual([...vignetten].sort());
		for (const name of vignetten) expect(vignetteBild(name)).toBe(`bilder/vignetten/${name}.svg`);
	});

	it.each(namen)('%s: 160 × 160, freigestellt, nur Palettenfarben, Gelb einmal', (name) => {
		const svg = readFileSync(join(ordner, `${name}.svg`), 'utf-8');
		expect(svg).toMatch(/viewBox="0 0 160 160"/);
		// Dekoration: kein Titel, keine Rolle, kein Hintergrund über die ganze Fläche.
		expect(svg).not.toMatch(/<title|role=|<rect width="160"/);
		for (const farbe of svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [])
			expect(palette.has(farbe.toLowerCase()), farbe).toBe(true);
		expect(gelbeTeile(svg)).toBeLessThanOrEqual(flammeMitLichthof.has(name) ? 2 : 1);
	});

	it.each(namen)('%s: Linien 1,2 bis 3 stark, Pfade mit runden Enden', (name) => {
		const svg = readFileSync(join(ordner, `${name}.svg`), 'utf-8');
		// Manche Motive haben gar keine Linie.
		expect(svg).toContain('<svg');
		for (const element of svg.match(/<[a-z]+\b[^>]*\sstroke="#[^>]*>/g) ?? []) {
			const staerke = Number(/stroke-width="([\d.]+)"/.exec(element)?.[1]);
			expect(staerke, element).toBeGreaterThanOrEqual(1.2);
			expect(staerke, element).toBeLessThanOrEqual(3);
			if (element.startsWith('<path')) expect(element, element).toContain('stroke-linecap="round"');
		}
	});
});

describe('Szene Kirchweg (D2)', () => {
	it.each([
		['kirchweg', '0 0 1312 300'],
		['kirchweg-schmal', '0 0 390 96']
	] as const)('%s: Maß, slice, nur Palettenfarben', (name, viewBox) => {
		expect(szeneBild(name)).toBe(`bilder/szenen/${name}.svg`);
		expect(gibtEs(szeneBild(name))).toBe(true);
		const svg = readFileSync(join(statisch, szeneBild(name)), 'utf-8');
		expect(svg).toContain(`viewBox="${viewBox}"`);
		expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
		for (const farbe of svg.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [])
			expect(palette.has(farbe.toLowerCase()), farbe).toBe(true);
	});
});

describe('Rezeptbilder (E2c)', () => {
	const ordner = join(statisch, 'bilder', 'rezepte');
	const namen = readdirSync(ordner)
		.filter((d) => d.endsWith('.svg'))
		.map((d) => d.replace(/\.svg$/, ''));

	it('je Bildart genau ein Bild', () => {
		expect([...namen].sort()).toEqual([...BILD_ARTEN].sort());
		for (const art of BILD_ARTEN) expect(gibtEs(rezeptBildPfad(art)), art).toBe(true);
	});

	it.each(namen)('%s: 16:10, nur Palettenfarben, wenig Gelb', (name) => {
		const svg = readFileSync(join(ordner, `${name}.svg`), 'utf-8');
		expect(svg).toMatch(/viewBox="0 0 320 200"/);
		const farben = [...svg.matchAll(/#[0-9a-f]{6}/gi)].map((m) => m[0].toLowerCase());
		for (const f of farben) expect(palette.has(f), `${name}: ${f}`).toBe(true);
		expect(gelbeTeile(svg)).toBeLessThanOrEqual(1);
	});
});
