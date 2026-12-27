import { gzipSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	abzeichenBild,
	aktionsBild,
	aktionsMotive,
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
		const bilder = aktionenAm('2026-11-11').map((a) => aktionsBild(a.motiv));
		expect(new Set(bilder).size).toBe(bilder.length);
		expect(bilder).not.toContain(aktionsBild());
	});

	it('jedes wählbare Titelbild gibt es, und jedes nur einmal', () => {
		for (const m of aktionsMotive) expect(gibtEs(aktionsBild(m.id)), m.id).toBe(true);
		expect(new Set(aktionsMotive.map((m) => m.datei)).size).toBe(aktionsMotive.length);
		expect(new Set(aktionsMotive.map((m) => m.name)).size).toBe(aktionsMotive.length);
	});

	it('jedes Album, jedes Abzeichen und jedes Fundstück der Testdaten hat ein Bild', () => {
		for (const a of albenAm('2026-11-11')) expect(albumBild(a)).toBe(`bilder/alben/${a.id}.svg`);
		for (const a of abzeichenKatalog)
			expect(abzeichenBild(a.id)).toBe(`bilder/abzeichen/${a.id}.svg`);
		for (const f of fundstuecke) expect(fundBilder as readonly string[]).toContain(f.bild);
	});

	it('Unbekanntes bekommt das Ersatzbild, und auch das gibt es', () => {
		expect(aktionsBild(undefined)).toBe('bilder/aktionen/aktion.svg');
		expect(albumBild({ id: 'neu' })).toBe('bilder/alben/album.svg');
		expect(albumBild({ id: 'erntedank', bild: 'fest' })).toBe(aktionsBild('fest'));
		expect(abzeichenBild('neu')).toBe('bilder/abzeichen/frei.svg');
		expect(fundBild(undefined)).toBe('bilder/fundstuecke/sonst.svg');
		expect(fundBild('regenschirm')).toBe('bilder/fundstuecke/sonst.svg');
		for (const pfad of [
			aktionsBild(),
			albumBild({ id: 'x' }),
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
 * D2 Vignetten (Designbild §4.2). Die feste Farbliste, die Linienstärken und
 * „Gelb nur einmal“ galten für die schlichte erste Fassung. Seit der
 * Feinzeichnung (23.12.) haben die Bilder Zwischentöne und feine Linien;
 * geprüft bleiben Maß, freigestellter Hintergrund und die Regeln oben.
 */
describe('Vignetten (D2)', () => {
	const ordner = join(statisch, 'bilder', 'vignetten');
	const namen = readdirSync(ordner)
		.filter((d) => d.endsWith('.svg'))
		.map((d) => d.replace(/\.svg$/, ''));
	it('Liste in lib/bilder.ts und Ordner stimmen genau überein', () => {
		expect([...namen].sort()).toEqual([...vignetten].sort());
		for (const name of vignetten) expect(vignetteBild(name)).toBe(`bilder/vignetten/${name}.svg`);
	});

	it.each(namen)('%s: 160 × 160, freigestellt', (name) => {
		const svg = readFileSync(join(ordner, `${name}.svg`), 'utf-8');
		expect(svg).toMatch(/viewBox="0 0 160 160"/);
		// Dekoration: kein Titel, keine Rolle, kein Hintergrund über die ganze Fläche.
		expect(svg).not.toMatch(/<title|role=|<rect width="160"/);
	});
});

describe('Szene Kirchweg (D2)', () => {
	it.each([
		['kirchweg', '0 0 1312 300'],
		['kirchweg-schmal', '0 0 390 96']
	] as const)('%s: Maß und slice', (name, viewBox) => {
		expect(szeneBild(name)).toBe(`bilder/szenen/${name}.svg`);
		expect(gibtEs(szeneBild(name))).toBe(true);
		const svg = readFileSync(join(statisch, szeneBild(name)), 'utf-8');
		expect(svg).toContain(`viewBox="${viewBox}"`);
		expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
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

	it.each(namen)('%s: 16:10', (name) => {
		const svg = readFileSync(join(ordner, `${name}.svg`), 'utf-8');
		expect(svg).toMatch(/viewBox="0 0 320 200"/);
	});
});
