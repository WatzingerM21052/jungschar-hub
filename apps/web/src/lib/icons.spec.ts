import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Suchtest (Rework P1, Spez. §4): In `routes/**` und `lib/components/**`
 * stehen keine Emoji und keine Zeichen → › ‹ ← ✓ ⋯ × ✕ als sichtbare
 * UI-Zeichen mehr, dafür gibt es `Icon.svelte`. Ausgenommen sind Kommentare
 * und der Hilfetext für Gruppensymbole (Gruppensymbole sind Nutzerdaten).
 */
const wurzel = join(process.cwd(), 'src');
const ordner = ['routes', join('lib', 'components')];

function svelteDateien(pfad: string): string[] {
	return readdirSync(pfad, { withFileTypes: true }).flatMap((e) => {
		const voll = join(pfad, e.name);
		if (e.isDirectory()) return svelteDateien(voll);
		return e.name.endsWith('.svelte') ? [voll] : [];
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

function funde(muster: RegExp): string[] {
	return dateien.flatMap((datei) => {
		let text = ohneKommentare(readFileSync(datei, 'utf-8'));
		for (const e of erlaubt) text = text.replaceAll(e, '');
		return text
			.split('\n')
			.map((zeile, i) => ({ zeile, nr: i + 1 }))
			.filter(({ zeile }) => muster.test(zeile))
			.map(({ zeile, nr }) => `${relative(wurzel, datei)}:${nr}: ${zeile.trim()}`);
	});
}

const dateien = ordner.flatMap((o) => svelteDateien(join(wurzel, o)));

describe('UI-Zeichen sind Icons (Rework P1)', () => {
	it('findet die Svelte-Dateien', () => {
		expect(dateien.length).toBeGreaterThan(50);
	});

	it('keine Emoji außerhalb von Kommentaren und Hilfetexten', () => {
		expect(funde(emoji)).toEqual([]);
	});

	it('keine Zeichen → › ‹ ← ✓ ⋯ × ✕ außerhalb von Kommentaren', () => {
		expect(funde(zeichen)).toEqual([]);
	});

	it('Kommentare zählen nicht, Links mit https:// bleiben', () => {
		const text = ohneKommentare('a <!-- → --> b /* ✓ */ c // ⋯\nhttps://x.at ←');
		expect(text).not.toMatch(/[→✓⋯]/u);
		expect(text).toContain('https://x.at ←');
	});
});
