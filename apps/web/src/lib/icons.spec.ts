import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Suchtest (Rework P1, Spez. §4): In `routes/**` und `lib/components/**`
 * stehen keine Emoji und keine Zeichen → › ‹ ← ✓ ⋯ × ✕ als sichtbare
 * UI-Zeichen mehr, dafür gibt es `Icon.svelte`. Ausgenommen sind Kommentare
 * und der Hilfetext für Gruppensymbole (Gruppensymbole sind Nutzerdaten).
 *
 * Dazu die TS-Module unter `lib/**` (ohne Tests), weil sie UI-Daten liefern,
 * z. B. `erlaubnisKatalog` in `verwaltung/stammblatt.ts`: dort nur Emoji.
 * Die Zeichen bleiben in TS erlaubt, denn dort sind sie Sprache, etwa
 * „hat 6× …“ im Protokoll oder „⋯-Menü“ im Wortschatz (Spez. §3). Ausgenommen
 * sind die Gruppensymbole der Testdaten (`symbol: '🦊'` in `lib/demo/**`).
 */
const wurzel = join(process.cwd(), 'src');
const ordner = ['routes', join('lib', 'components')];

function dateienMit(pfad: string, passt: (name: string) => boolean): string[] {
	return readdirSync(pfad, { withFileTypes: true }).flatMap((e) => {
		const voll = join(pfad, e.name);
		if (e.isDirectory()) return dateienMit(voll, passt);
		return passt(e.name) ? [voll] : [];
	});
}

/** Kommentare entfernen, Zeilen bleiben erhalten (für die Zeilennummer im Fehler). */
function ohneKommentare(text: string): string {
	const leeren = (s: string) => s.replace(/[^\n]/g, ' ');
	return (
		text
			.replace(/<!--[\s\S]*?-->/g, leeren)
			.replace(/\/\*[\s\S]*?\*\//g, leeren)
			// `//` nur am Zeilenanfang oder nach Leerraum, damit `https://` bleibt.
			.replace(
				/(^|\s)\/\/[^\n]*/g,
				(treffer, vor: string) => vor + leeren(treffer.slice(vor.length))
			)
	);
}

/** Erlaubte Stellen mit Emoji (Platzhalter- und Hilfetexte für Nutzerdaten). */
const erlaubt = ['Ein Emoji, zum Beispiel 🦊'];

const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2B50}]/u;
const zeichen = /[→›‹←✓⋯×✕]/u;

/** Gruppensymbole in den Testdaten sind Nutzerdaten, keine UI-Icons. */
const gruppensymbol = /symbol: '[^']*'/g;

function funde(muster: RegExp, liste: string[]): string[] {
	return liste.flatMap((datei) => {
		let text = ohneKommentare(readFileSync(datei, 'utf-8'));
		for (const e of erlaubt) text = text.replaceAll(e, '');
		if (datei.includes(join('lib', 'demo'))) text = text.replace(gruppensymbol, '');
		return text
			.split('\n')
			.map((zeile, i) => ({ zeile, nr: i + 1 }))
			.filter(({ zeile }) => muster.test(zeile))
			.map(({ zeile, nr }) => `${relative(wurzel, datei)}:${nr}: ${zeile.trim()}`);
	});
}

const dateien = ordner.flatMap((o) => dateienMit(join(wurzel, o), (n) => n.endsWith('.svelte')));
const tsModule = dateienMit(
	join(wurzel, 'lib'),
	(n) => n.endsWith('.ts') && !/\.(spec|test|e2e)\.ts$/.test(n)
);

describe('UI-Zeichen sind Icons (Rework P1)', () => {
	it('findet die Svelte-Dateien', () => {
		expect(dateien.length).toBeGreaterThan(50);
		expect(tsModule.some((d) => d.endsWith(join('verwaltung', 'stammblatt.ts')))).toBe(true);
	});

	it('keine Emoji außerhalb von Kommentaren und Hilfetexten', () => {
		expect(funde(emoji, dateien)).toEqual([]);
	});

	it('keine Emoji in TS-Modulen unter lib/ (UI-Daten), außer Gruppensymbolen', () => {
		expect(funde(emoji, tsModule)).toEqual([]);
	});

	it('keine Zeichen → › ‹ ← ✓ ⋯ × ✕ außerhalb von Kommentaren', () => {
		expect(funde(zeichen, dateien)).toEqual([]);
	});

	it('Kommentare zählen nicht, Links mit https:// bleiben', () => {
		const text = ohneKommentare('a <!-- → --> b /* ✓ */ c // ⋯\nhttps://x.at ←');
		expect(text).not.toMatch(/[→✓⋯]/u);
		expect(text).toContain('https://x.at ←');
	});
});
