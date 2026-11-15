import { describe, expect, it } from 'vitest';
import { handyNavigation, pcKategorien } from './navigation';
import { erlaubnisKatalog } from './verwaltung/stammblatt';
import {
	erlaubnisSatz,
	minisGlossar,
	wortschatz,
	zuPruefen,
	type Begriff,
	type BegriffSchluessel
} from './wortschatz';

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

	it('Erlaubnis-Sätze nennen den Vornamen und passen zum Stand, alle sind zu prüfen', () => {
		for (const { id } of erlaubnisKatalog) {
			for (const stand of ['ja', 'nein', 'offen'] as const) {
				const { titel, text } = erlaubnisSatz(id, 'Lena', stand);
				expect(titel).toBe(erlaubnisKatalog.find((e) => e.id === id)?.label);
				expect(text).toContain('Lena');
				expect(text).not.toMatch(/[{}]/);
				expect(saetze(text)).toBeLessThanOrEqual(3);
			}
		}
		expect(erlaubnisSatz('kleingruppe', 'Lena', 'ja').text).toBe(
			'Lena darf bei Aktionen in einer Kleingruppe ohne Leiter*in unterwegs sein (z. B. Rätselrallye).'
		);
		expect(erlaubnisSatz('rad', 'Jonas', 'nein').text).toMatch(/^Jonas darf nicht /);
		const geprueft = zuPruefen().map((e) => e.schluessel);
		for (const s of [
			'erlaubnisAlleinHeim',
			'erlaubnisPrivatauto',
			'erlaubnisKleingruppe',
			'erlaubnisRad',
			'erlaubnisSchwimmen',
			'erlaubnisErsteHilfe',
			...minisGlossar,
			'hinweisLeitung',
			'rollen',
			'rolleGl',
			'rolleVerantwortlich',
			'rolleAdmin',
			'ursprungsAdmin'
		] as const)
			expect(geprueft).toContain(s);
	});

	it('Minis-Glossar (P9a): Dienstwoche, Team, Obermini, in Vorbereitung, Vertretung', () => {
		expect(minisGlossar.map((s) => wortschatz[s].name)).toEqual([
			'Dienstwoche',
			'Team',
			'Obermini',
			'Minis in Vorbereitung',
			'Vertretung'
		]);
	});

	it('Handy und PC nennen Start und Aktionen gleich, aus dem Wortschatz', () => {
		const pc = pcKategorien('eltern', false, []).flatMap((b) =>
			b.art === 'punkt' ? [b.eintrag] : b.eintraege
		);
		// Rework P2: Aktionen steht am Handy nicht mehr in der Leiste, sondern unter Aktivitäten.
		expect(handyNavigation.find((e) => e.id === 'start')?.label).toBe(wortschatz.start.name);
		for (const id of ['start', 'aktionen'] as const)
			expect(pc.find((e) => e.id === id)?.label).toBe(wortschatz[id].name);
	});
});
