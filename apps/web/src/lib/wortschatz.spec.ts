import { describe, expect, it } from 'vitest';
import { handyNavigation, pcNavigation } from './navigation';
import { wortschatz, zuPruefen, type Begriff, type BegriffSchluessel } from './wortschatz';

/**
 * Sätze zählen (Design-Runde B2, Spez. §1.1): Satzende ist ein Punkt,
 * Ausrufe- oder Fragezeichen vor Leerraum bzw. am Textende. Abkürzungen wie
 * „z. B.“ oder „bzw.“ beenden keinen Satz und werden vorher entfernt.
 */
const ABKUERZUNGEN = /\b(z\. ?B\.|d\. ?h\.|u\. ?a\.|bzw\.|usw\.|ca\.|v\. ?a\.|inkl\.|evtl\.)/g;
function saetze(text: string): number {
	return (
		text
			.replace(ABKUERZUNGEN, '')
			.trim()
			.match(/[.!?](\s|$)/g) ?? []
	).length;
}

const eintraege = Object.entries(wortschatz) as [BegriffSchluessel, Begriff][];

describe('Wortschatz', () => {
	it('zählt Sätze ohne Abkürzungen', () => {
		expect(saetze('Ein Satz. Noch einer!')).toBe(2);
		expect(saetze('Zum Beispiel z. B. eine Rallye bzw. ein Ausflug.')).toBe(1);
		expect(saetze('Ohne Punkt')).toBe(0);
	});

	it('jeder Eintrag hat einen nicht leeren Namen', () => {
		for (const [schluessel, begriff] of eintraege) {
			expect(begriff.name.trim(), schluessel).not.toBe('');
		}
	});

	it('jede Erklärung hat einen bis drei Sätze', () => {
		for (const [schluessel, begriff] of eintraege) {
			if (begriff.erklaerung === undefined) continue;
			const n = saetze(begriff.erklaerung);
			expect(n, `${schluessel}: ${begriff.erklaerung}`).toBeGreaterThanOrEqual(1);
			expect(n, `${schluessel}: ${begriff.erklaerung}`).toBeLessThanOrEqual(3);
		}
	});

	it('keine Erklärung verspricht „wird protokolliert“', () => {
		for (const [schluessel, begriff] of eintraege) {
			expect(begriff.erklaerung ?? '', schluessel).not.toMatch(/protokolliert/i);
		}
	});

	it('zuPruefen liefert genau die Einträge mit pruefen: true', () => {
		const erwartet = eintraege.filter(([, b]) => b.pruefen === true).map(([s]) => s);
		expect(erwartet.length).toBeGreaterThan(0);
		expect(zuPruefen().map((e) => e.schluessel)).toEqual(erwartet);
		for (const { schluessel, begriff } of zuPruefen()) {
			expect(begriff).toBe(wortschatz[schluessel]);
		}
	});

	it('Handy und PC nennen Start und Aktionen gleich, aus dem Wortschatz', () => {
		const pc = pcNavigation.flatMap((g) => g.eintraege);
		for (const id of ['start', 'aktionen'] as const) {
			const handy = handyNavigation.find((e) => e.id === id)?.label;
			expect(handy).toBe(wortschatz[id].name);
			expect(pc.find((e) => e.id === id)?.label).toBe(handy);
		}
	});
});
