import { describe, expect, it } from 'vitest';
import { startGruppenstunden } from './gruppenstunden';
import {
	MATERIAL_KATALOG,
	START_KISTE,
	begriffeIn,
	dingName,
	eigenesDing,
	materialStatus
} from './materialkiste';
import { startRituale } from './rituale';
import { spiele } from './spiele';
import { startSpielgeschichten } from './spielgeschichtenDaten';

/*
 * Materialkiste (Block D, 15.12.): Der Katalog ordnet freie Materialzeilen
 * Begriffen zu. Ganze Wörter, keine Wortteile; Zeilen ohne Begriff bleiben
 * ohne Kennzeichen.
 */
describe('Materialkatalog', () => {
	it('hat eindeutige IDs und Wörter, die Startkiste nur Katalog-IDs', () => {
		const ids = MATERIAL_KATALOG.map((b) => b.id);
		expect(new Set(ids).size).toBe(ids.length);
		const woerter = MATERIAL_KATALOG.flatMap((b) => b.woerter);
		expect(new Set(woerter).size).toBe(woerter.length);
		for (const id of START_KISTE) expect(ids).toContain(id);
	});

	it.each([
		['Drei Wäscheklammern pro Kind', ['waescheklammer']],
		['Ein weicher Ball, später zwei oder drei', ['ball']],
		['Papier und Stifte', ['stifte', 'papier']],
		['Erste-Hilfe-Tasche', ['erste-hilfe']],
		['Vier Teelichter oder LED-Kerzen je Kind', ['led', 'kerze']],
		['Straßenkreide', ['kreide']],
		['Wachsmalkreiden oder Farben', ['farben']]
	])('„%s“ → %j', (zeile, erwartet) => {
		expect(begriffeIn(zeile).sort()).toEqual([...erwartet].sort());
	});

	it.each([
		'Luftballons',
		'Trinkwasser',
		'Vorbereitete Sätze über die Leiter',
		'Tischdecke und Kerzen',
		'je zwei gleiche Blätter von acht Baumarten',
		'Schwungtuch',
		'Sesselkreis'
	])('„%s“ trifft keine falschen Begriffe', (zeile) => {
		const b = begriffeIn(zeile);
		expect(b).not.toContain('ball');
		expect(b).not.toContain('tuch');
		expect(b).not.toContain('decke');
		expect(b).not.toContain('papier');
	});

	it('erkennt einen guten Teil der echten Materialzeilen', () => {
		const zeilen = new Set([
			...spiele.flatMap((s) => s.material),
			...startGruppenstunden.flatMap((g) => g.material),
			...startSpielgeschichten.flatMap((g) => g.material),
			...startRituale.flatMap((r) => r.material)
		]);
		const erkannt = [...zeilen].filter((z) => begriffeIn(z).length > 0).length;
		// Viel Material ist Einmal-Bastelzeug oder Essen, darum kein Ziel von 100 %.
		expect(erkannt / zeilen.size).toBeGreaterThan(0.4);
	});
});

describe('Materialstatus', () => {
	const kiste = ['ball', 'papier', 'kerze'];
	it('haben, fehlt und unbekannt', () => {
		expect(materialStatus('Ein weicher Ball', kiste).art).toBe('haben');
		expect(materialStatus('Papier und Stifte', kiste)).toEqual({ art: 'fehlt', fehlt: ['stifte'] });
		expect(materialStatus('Trinkwasser', kiste).art).toBe('unbekannt');
	});
	it('„oder“: eins reicht', () => {
		expect(materialStatus('Eine Kerze (oder LED-Kerze)', kiste).art).toBe('haben');
		expect(materialStatus('Taschenlampen oder Knicklichter', kiste).art).toBe('fehlt');
	});
	it('eigene Dinge der Kiste zählen als ganzes Wort', () => {
		const mit = [...kiste, eigenesDing('Schatzkarte')];
		expect(dingName(eigenesDing('Schatzkarte'))).toBe('Schatzkarte');
		expect(materialStatus('Eine Schatzkarte je Gruppe', mit).art).toBe('haben');
		expect(materialStatus('Schatzkarten in drei Stücken', mit).art).toBe('unbekannt');
	});
});
