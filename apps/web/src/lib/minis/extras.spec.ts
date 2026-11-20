import { describe, expect, it } from 'vitest';
import {
	EXTRA_BEI,
	anhangKnopf,
	besetzt,
	bestaetigte,
	bestaetigtText,
	darfExtraMelden,
	extraBei,
	extraBereinigt,
	extraTitel,
	extraZaehlliste,
	gemeldete,
	gesuchtText,
	probenStand,
	probenStandText,
	type ExtraDienst
} from './extras';

const x = (mehr: Partial<ExtraDienst> = {}): ExtraDienst => ({
	terminId: 't1',
	art: 'hochzeit',
	gesucht: 2,
	meldungen: [],
	...mehr
});
const t = { id: 't1', start: '2026-11-28T14:00', titel: 'Hochzeit', ort: 'Pfarrkirche' };

describe('Extra-Dienste (P9f2a §1.1)', () => {
	it('Titel aus der Art, bei Sonstiges der eigene Titel', () => {
		expect(extraTitel('begraebnis')).toBe('Begräbnis');
		expect(extraTitel('sonstiges', 'Firmung')).toBe('Firmung');
		expect(extraTitel('sonstiges')).toBe('Extra-Dienst');
	});
	it('bestätigt, gemeldet, besetzt, Text', () => {
		const d = x({
			meldungen: [
				{ miniId: 'a', bestaetigt: true },
				{ miniId: 'b', bestaetigt: false }
			]
		});
		expect(bestaetigte(d)).toEqual(['a']);
		expect(gemeldete(d)).toEqual(['b']);
		expect(besetzt(d)).toBe(false);
		expect(gesuchtText(d)).toBe('noch 1 von 2 gesucht');
		const voll = x({
			meldungen: [
				{ miniId: 'a', bestaetigt: true },
				{ miniId: 'c', bestaetigt: true }
			]
		});
		expect(besetzt(voll)).toBe(true);
		expect(gesuchtText(voll)).toBe('besetzt');
	});
	it('abgelehnt (Nachtrag F5): weder gemeldet noch bestätigt, erneutes Melden geht nicht', () => {
		const d = x({
			meldungen: [
				{ miniId: 'a', bestaetigt: true },
				{ miniId: 'b', bestaetigt: false, abgelehnt: true },
				{ miniId: 'c', bestaetigt: false }
			]
		});
		expect(gemeldete(d)).toEqual(['c']);
		expect(bestaetigte(d)).toEqual(['a']);
		expect(gesuchtText(d)).toBe('noch 1 von 2 gesucht');
		const e = { extra: d, termin: t, miniId: 'b', zeitraeume: [], jetzt: '2026-11-20T10:00' };
		expect(darfExtraMelden(e)).toBe(false);
	});
	it('Notiz und Anhang ab Beginn + 3 Tage nicht mehr lesbar', () => {
		const d = x({
			notiz: 'Bitte 13:45 da sein',
			anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 10 }
		});
		expect(extraBereinigt(d, t, '2026-12-01T13:59').notiz).toBe('Bitte 13:45 da sein');
		const weg = extraBereinigt(d, t, '2026-12-01T14:00');
		expect(weg.notiz).toBeUndefined();
		expect(weg.anhang).toBeUndefined();
		expect(weg.meldungen).toEqual(d.meldungen);
	});
	it('melden: vor Beginn, nicht besetzt, nicht schon gemeldet, nicht verhindert', () => {
		const e = { extra: x(), termin: t, miniId: 'a', zeitraeume: [], jetzt: '2026-11-20T10:00' };
		expect(darfExtraMelden(e)).toBe(true);
		expect(darfExtraMelden({ ...e, jetzt: '2026-11-28T14:00' })).toBe(false);
		expect(
			darfExtraMelden({ ...e, extra: x({ meldungen: [{ miniId: 'a', bestaetigt: false }] }) })
		).toBe(false);
		expect(
			darfExtraMelden({
				...e,
				extra: x({ gesucht: 1, meldungen: [{ miniId: 'z', bestaetigt: true }] })
			})
		).toBe(false);
		expect(
			darfExtraMelden({ ...e, zeitraeume: [{ miniId: 'a', von: '2026-11-27', bis: '2026-11-29' }] })
		).toBe(false);
	});
	it('Anhang-Knopf je Art', () => {
		expect(anhangKnopf('begraebnis')).toBe('Parte ansehen');
		expect(anhangKnopf('hochzeit')).toBe('Anhang ansehen');
	});
	it('Zählliste: nur bestätigte, ohne abgesagte', () => {
		const d = x({
			meldungen: [
				{ miniId: 'a', bestaetigt: true },
				{ miniId: 'b', bestaetigt: false }
			]
		});
		expect(extraZaehlliste([d], [t], [])).toEqual([{ start: t.start, minis: ['a'] }]);
		expect(extraZaehlliste([d], [t], ['t1'])).toEqual([]);
		expect(extraZaehlliste([d], [], [])).toEqual([]);
	});
});

describe('Proben (P9f2a §1.2)', () => {
	it('Stand je Termin', () => {
		const s = probenStand(
			'p1',
			['a', 'b', 'c'],
			[
				{ terminId: 'p1', miniId: 'a', kommt: true },
				{ terminId: 'p1', miniId: 'b', kommt: false },
				{ terminId: 'p2', miniId: 'c', kommt: true }
			]
		);
		expect(s).toEqual({ kommen: ['a'], nicht: ['b'], offen: ['c'] });
		expect(probenStandText(s)).toBe('1 kommt · 1 nicht · 1 offen');
		expect(probenStandText({ kommen: ['a', 'b'], nicht: [], offen: [] })).toBe(
			'2 kommen · 0 nicht · 0 offen'
		);
	});
});

describe('Leitung (P9f2a §3)', () => {
	it('„kann bei der Hochzeit“ / „beim Begräbnis“ je Art', () => {
		expect(EXTRA_BEI).toEqual({
			hochzeit: 'bei der Hochzeit',
			taufe: 'bei der Taufe',
			begraebnis: 'beim Begräbnis',
			andacht: 'bei der Andacht',
			sonstiges: 'beim Extra-Dienst'
		});
	});

	it('extraBei: feste Arten wie EXTRA_BEI, Sonstiges mit eigenem Titel (Gesamt-Review M3)', () => {
		expect(extraBei('hochzeit', 'Hochzeit')).toBe('bei der Hochzeit');
		expect(extraBei('begraebnis', 'Begräbnis', 'dabei')).toBe('beim Begräbnis');
		expect(extraBei('sonstiges', 'Firmung')).toBe('bei: Firmung');
		expect(extraBei('sonstiges', 'Firmung', 'dabei')).toBe('bei „Firmung“');
	});

	it('Stand für die Leitung: „1 von 2 bestätigt“', () => {
		expect(bestaetigtText(x({ meldungen: [{ miniId: 'k-a', bestaetigt: true }] }))).toBe(
			'1 von 2 bestätigt'
		);
		expect(bestaetigtText(x({ meldungen: [{ miniId: 'k-a', bestaetigt: false }] }))).toBe(
			'0 von 2 bestätigt'
		);
	});
});
