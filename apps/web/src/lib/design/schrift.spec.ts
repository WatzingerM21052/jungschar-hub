import { describe, expect, it } from 'vitest';

/*
 * Schrift-Regeln (Design-Audit H-TYP-01 und H-TYP-03): Geladen sind nur die
 * Schnitte 400, 500 und 700, anderes erfindet der Browser. Unter 12 px ist
 * Schrift für Kinder und ältere Eltern zu klein. Ausgenommen sind Zeichnungen
 * und verkleinerte Vorschauen, dort ist die Schrift Teil des Bildes.
 */
const DATEIEN = import.meta.glob<string>('/src/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});
const BILDER =
	/(ThemeVorschau|DesignSkizze|ZusagenRing|FeedbackBriefkasten|FeedbackVordrucke|Jahreswechsel|FundZettel)\.svelte$/;

function stile(): [string, string][] {
	return Object.entries(DATEIEN).flatMap(([pfad, text]) => {
		const i = text.lastIndexOf('<style');
		return i < 0 ? [] : [[pfad, text.slice(i)] as [string, string]];
	});
}

describe('Schrift', () => {
	it('verwendet nur geladene Gewichte', () => {
		const falsch = stile().filter(([, css]) =>
			/font-weight:\s*(100|200|300|600|650|800|900)\b/.test(css)
		);
		expect(falsch.map(([pfad]) => pfad)).toEqual([]);
	});
	it('ist außerhalb von Zeichnungen nie kleiner als 12 px', () => {
		const klein = stile().flatMap(([pfad, css]) => {
			if (BILDER.test(pfad) || DATEIEN[pfad].includes('<text')) return [];
			return [...css.matchAll(/font-size:\s*([\d.]+)(px|rem)/g)]
				.filter((m) => Number(m[1]) * (m[2] === 'rem' ? 16 : 1) < 12)
				.map((m) => `${pfad}: ${m[0]}`);
		});
		expect(klein).toEqual([]);
	});
});
