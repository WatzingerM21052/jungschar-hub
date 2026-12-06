import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_SCHRIFTEN } from '#lib/darstellung/schriften.ts';
import { THEMES, THEME_IDS } from '#lib/darstellung/themes.svelte.ts';

/*
 * Themes-Editor (6.12.): Jedes Theme muss lesbar bleiben. Die Werte kommen
 * direkt aus `tokens.css` (Wald, Block `:root, [data-theme]`) und den
 * Theme-Blöcken in `themes.css`; `var(--…)` wird im Theme aufgelöst, wie
 * es der Browser am Element mit `data-theme` tut. Regeln nach WCAG 2.x:
 * Schrift ≥ 4,5:1, Gruppen-/Teamfarben als Punkt oder Rand ≥ 3:1.
 */
const lesen = (datei: string) =>
	readFileSync(join(process.cwd(), 'src', 'lib', 'design', datei), 'utf-8').replace(
		/\/\*[\s\S]*?\*\//g,
		''
	);
const tokensCss = lesen('tokens.css');
const themesCss = lesen('themes.css');
const startJs = readFileSync(join(process.cwd(), 'static', 'theme-start.js'), 'utf-8');

function block(css: string, kopf: string): Map<string, string> {
	const start = css.indexOf(kopf);
	if (start < 0) throw new Error(`Block fehlt: ${kopf}`);
	const auf = css.indexOf('{', start);
	const inhalt = css.slice(auf + 1, css.indexOf('}', auf));
	const werte = new Map<string, string>();
	for (const [, name, wert] of inhalt.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
		werte.set(name, wert.trim().replace(/\s+/g, ' '));
	return werte;
}

const wald = block(tokensCss, ':root,\n[data-theme] {');

/** Kirchenjahr je Zeit: der Block, der `data-kirchenzeit` enthält. */
function zeitBlock(zeit: string): Map<string, string> {
	const re = new RegExp(`\\[data-kirchenzeit='${zeit}'\\][^{]*\\{([^}]*)\\}`);
	const treffer = re.exec(themesCss);
	if (!treffer) throw new Error(`Zeit fehlt: ${zeit}`);
	return block(`x{${treffer[1]}}`, 'x');
}

function werteVon(id: string, zeit?: string): Map<string, string> {
	const werte = new Map(wald);
	if (id !== 'wald')
		for (const [k, v] of block(themesCss, `[data-theme='${id}'] {`)) werte.set(k, v);
	if (zeit) for (const [k, v] of zeitBlock(zeit)) werte.set(k, v);
	return werte;
}

function farbe(werte: Map<string, string>, name: string): string {
	let wert = werte.get(name);
	for (let i = 0; wert && i < 10; i++) {
		const verweis = /^var\((--[\w-]+)(?:,[^)]*)?\)$/.exec(wert);
		if (!verweis) break;
		wert = werte.get(verweis[1]);
	}
	if (!wert || !/^#[0-9a-f]{6}$/i.test(wert)) throw new Error(`${name}: kein Hex-Wert (${wert})`);
	return wert;
}

function luminanz(hex: string): number {
	const [r, g, b] = [1, 3, 5]
		.map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
		.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const kontrast = (a: string, b: string) => {
	const [hell, dunkel] = [luminanz(a), luminanz(b)].sort((x, y) => y - x);
	return (hell + 0.05) / (dunkel + 0.05);
};

/** Schrift auf Fläche, ≥ 4,5:1. */
const SCHRIFT: [schrift: string, flaeche: string][] = [
	['--text', '--flaeche'],
	['--text', '--hintergrund'],
	['--text-leise', '--flaeche'],
	['--text-leise', '--hintergrund'],
	['--akzent', '--flaeche'],
	['--akzent', '--hintergrund'],
	['--akzent-text', '--akzent'],
	['--akzent-text', '--akzent-dunkel'],
	['--farbe-petrol-900', '--akzent-hell'],
	['--zweit-text', '--zweit-flaeche'],
	['--zweit-text', '--flaeche'],
	['--warnung', '--flaeche'],
	['--warnung', '--warnung-flaeche'],
	['--erfolg', '--flaeche'],
	['--hinweis-text', '--hinweis-flaeche'],
	['--navigation-text', '--navigation'],
	['--navigation-leise', '--navigation'],
	['--leiste-text', '--leiste'],
	['--leiste-leise', '--leiste'],
	['--leiste-stark', '--leiste'],
	['--leiste-marke', '--leiste'],
	['--leiste-aktiv-text', '--leiste-aktiv'],
	['--liturgie-gruen-hell-text', '--liturgie-gruen-hell']
];

/** Punkte und Ränder, ≥ 3:1 gegen Fläche und Grund. */
const MARKEN = [
	'--gruppe-fuechse',
	'--gruppe-wichtel',
	'--gruppe-adler',
	'--gruppe-minis',
	'--gruppe-pfarre',
	'--gruppe-aktion',
	'--gruppe-sonst',
	'--team-1',
	'--team-2',
	'--team-3',
	'--team-4'
];

const faelle: [name: string, id: string, zeit?: string][] = [
	...THEME_IDS.map((id): [string, string] => [id, id]),
	...['advent', 'weihnachten', 'pfingsten'].map((z): [string, string, string] => [
		`kirchenjahr (${z})`,
		'kirchenjahr',
		z
	])
];

describe('Themes: Kontraste', () => {
	describe.each(faelle)('%s', (_name, id, zeit) => {
		const werte = werteVon(id, zeit);

		it.each(SCHRIFT)('%s auf %s mindestens 4,5:1', (schrift, flaeche) => {
			expect(kontrast(farbe(werte, schrift), farbe(werte, flaeche))).toBeGreaterThanOrEqual(4.5);
		});

		it.each(MARKEN)('%s mindestens 3:1 gegen Fläche und Grund', (marke) => {
			expect(kontrast(farbe(werte, marke), farbe(werte, '--flaeche'))).toBeGreaterThanOrEqual(3);
			expect(kontrast(farbe(werte, marke), farbe(werte, '--hintergrund'))).toBeGreaterThanOrEqual(
				3
			);
		});
	});
});

describe('Themes: Liste und Dateien passen zusammen', () => {
	it('jedes Theme außer Wald hat einen Block in themes.css', () => {
		for (const id of THEME_IDS.filter((t) => t !== 'wald'))
			expect(themesCss).toContain(`[data-theme='${id}'] {`);
	});

	it('theme-start.js kennt genau dieselben Themes', () => {
		const liste = /var THEMES = \[([^\]]+)\]/.exec(startJs)![1];
		expect(liste.match(/'([a-z]+)'/g)!.map((s) => s.slice(1, -1))).toEqual([...THEME_IDS]);
	});

	it('Leistenfarbe der Liste ist die Leiste des Themes', () => {
		for (const t of THEMES)
			expect(farbe(werteVon(t.id), '--leiste').toLowerCase()).toBe(t.leiste.toLowerCase());
	});

	it('jede Schrift der Themes wird selbst ausgeliefert', () => {
		const geladen = new Set<string>([...THEME_SCHRIFTEN, 'DM Sans', 'DM Serif Display']);
		for (const [, liste] of themesCss.matchAll(/--schrift-[a-z]+:\s*'([^']+)'/g))
			expect(geladen.has(liste), liste).toBe(true);
	});

	it('Erkennungszeichen gelten für .karte und .theme-karte', () => {
		expect(themesCss.match(/:is\(\.karte, \.theme-karte\)/g)).toHaveLength(2);
	});

	it('keine Schrift von fremden Servern', () => {
		expect(themesCss + tokensCss).not.toMatch(/fonts\.googleapis|fonts\.gstatic|@import/);
	});
});
