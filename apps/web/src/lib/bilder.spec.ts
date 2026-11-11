import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { abzeichenBild, aktionsBild, albumBild, fundBild, fundBilder, leerBild } from './bilder';
import { aktionenAm } from './demo/aktionen';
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
			...fundBilder.map((b) => fundBild(b))
		])
			expect(gibtEs(pfad), pfad).toBe(true);
	});
});

describe('Regeln für alle Bilder (Art Direction §6)', () => {
	const dateien = ['bilder', 'landschaft'].flatMap((ordner) =>
		readdirSync(join(statisch, ordner), { recursive: true, encoding: 'utf-8' })
			.filter((d) => d.endsWith('.svg'))
			.map((d) => join(ordner, d))
	);

	it('findet die Serie', () => {
		expect(dateien.length).toBeGreaterThanOrEqual(29);
	});

	it.each(dateien)('%s: keine Schrift, nichts Eingebettetes, keine fremden Adressen', (datei) => {
		const svg = readFileSync(join(statisch, datei), 'utf-8');
		expect(svg).not.toMatch(/<text|<tspan|<image|<foreignObject|<script|<style/);
		// Nur der SVG-Namensraum, sonst keine Adresse.
		expect(svg.replaceAll('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|data:/);
		// Klein genug fürs Handy.
		expect(svg.length).toBeLessThan(40_000);
	});
});
