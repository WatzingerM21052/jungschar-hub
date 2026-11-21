import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Kontrast der Datumsmarken (D1, Spez. §2.2): Jede Paarung aus Fläche und
 * Schrift braucht mindestens 4,5:1 nach WCAG 2.x. Die Werte kommen direkt aus
 * `tokens.css` (Block `:root`), `var(--…)` wird aufgelöst.
 */
const css = readFileSync(join(process.cwd(), 'src', 'lib', 'design', 'tokens.css'), 'utf-8');
const wurzel = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));

const tokens = new Map<string, string>();
for (const [, name, wert] of wurzel.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
	tokens.set(name, wert.trim());
}

/** Löst `var(--x)` bis zum Hex-Wert auf. */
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

function luminanz(hex: string): number {
	const [r, g, b] = [1, 3, 5]
		.map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
		.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function kontrast(a: string, b: string): number {
	const [hell, dunkel] = [luminanz(a), luminanz(b)].sort((x, y) => y - x);
	return (hell + 0.05) / (dunkel + 0.05);
}

/** Fläche und Schrift je Ton der Datumsmarke. */
const paarungen: [ton: string, flaeche: string, schrift: string][] = [
	['neutral', '--zweit-flaeche', '--zweit-text'],
	['violett', '--liturgie-violett-hell', '--liturgie-violett-hell-text'],
	['gruen', '--liturgie-gruen-hell', '--liturgie-gruen-hell-text'],
	['rot', '--liturgie-rot-hell', '--liturgie-rot-hell-text'],
	['weiss', '--liturgie-weiss-hell', '--liturgie-weiss-text']
];

describe('Kontraste der Datumsmarken (D1)', () => {
	it('rechnet wie WCAG: Schwarz auf Weiß 21:1', () => {
		expect(kontrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
	});

	it.each(paarungen)('%s: Schrift auf der Fläche mindestens 4,5:1', (_ton, flaeche, schrift) => {
		expect(kontrast(farbe(flaeche), farbe(schrift))).toBeGreaterThanOrEqual(4.5);
	});

	it('neuer Abstand zwischen Karten: 24 px', () => {
		expect(tokens.get('--abstand-karten')).toBe('24px');
	});
});

/* P9f2c Teil B: Teamfarben, Wochenband, Gold. */
const teams = ['--team-1', '--team-2', '--team-3', '--team-4', '--team-ohne'];

describe('Teamfarben der Minis (P9f2c Teil B)', () => {
	it.each(teams.flatMap((t) => [t, `${t}-hell`]))(
		'%s: weiße Initiale ≥ 4,5:1, gegen die leere Bandzelle ≥ 3:1',
		(t) => {
			expect(kontrast(farbe(t), '#ffffff')).toBeGreaterThanOrEqual(4.5);
			expect(kontrast(farbe(t), farbe('--band-leer'))).toBeGreaterThanOrEqual(3);
		}
	);
	it('Abwesenheit im Band: ≥ 3:1 gegen Weiß und gegen die leere Zelle', () => {
		expect(kontrast(farbe('--band-abwesend'), '#ffffff')).toBeGreaterThanOrEqual(3);
		expect(kontrast(farbe('--band-abwesend'), farbe('--band-leer'))).toBeGreaterThanOrEqual(3);
	});
	it('Gold (Ring Obermini, Rand Neulinge): ≥ 3:1 gegen Weiß', () => {
		expect(kontrast(farbe('--obermini-gold'), '#ffffff')).toBeGreaterThanOrEqual(3);
	});
});
