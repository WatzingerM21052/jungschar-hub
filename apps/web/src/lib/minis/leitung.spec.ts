import { describe, expect, it } from 'vitest';
import {
	startAusgaben,
	startDienstwochen,
	startVertretungen,
	type PlanGottesdienst
} from '../demo/minis';
import type { Dienstwoche, Vertretung } from './dienstwochen';
import { wochenDerAusgabe } from './katalog';
import {
	bitteErledigen,
	dieseWoche,
	dranSatz,
	erledigenSchluessel,
	erledigenStart,
	lageSatz,
	minisDerWoche,
	naechsteWochen,
	planEnde,
	monatJahrKurz,
	tagKurz,
	teamsImPlan,
	wannDran,
	wochenGeplant,
	wochenKurz,
	wochenStatus,
	wochenStatusText,
	zahlWort,
	minisStand
} from './leitung';

const g = (id: string, start: string, titel = 'Pfarrgottesdienst'): PlanGottesdienst => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche'
});
const w = (beginn: string, minis: string[], extra: Partial<Dienstwoche> = {}): Dienstwoche => ({
	id: `dw-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true,
	...extra
});
const v = (id: string, extra: Partial<Vertretung> = {}): Vertretung => ({
	id,
	dienstwocheId: 'dw-2026-12-13',
	gottesdienstId: 'g1',
	von: 'k-a',
	bestaetigt: false,
	...extra
});

describe('Satz im Kopf (D4, Spez. §1)', () => {
	it('Zahlwörter bis zwölf, darüber Ziffern', () => {
		expect(zahlWort(1)).toBe('eine');
		expect(zahlWort(2)).toBe('zwei');
		expect(zahlWort(12)).toBe('zwölf');
		expect(zahlWort(13)).toBe('13');
	});

	it('offen, eine Sache, erledigt', () => {
		expect(lageSatz(2)).toBe('Zwei Dinge warten auf euch.');
		expect(lageSatz(1)).toBe('Eine Sache wartet auf euch.');
		expect(lageSatz(0)).toBe('Alles erledigt.');
		expect(lageSatz(14)).toBe('14 Dinge warten auf euch.');
	});

	it('mit Plan-Ende: Samstag der letzten veröffentlichten Woche', () => {
		const wochen = [
			w('2026-12-27', []),
			w('2026-12-20', []),
			w('2027-01-03', [], { veroeffentlicht: false })
		];
		const ende = planEnde(wochen, '2026-11-17');
		expect(ende).toBe('2027-01-02');
		expect(lageSatz(0, ende)).toBe('Alles erledigt. Der Plan reicht bis 2. Jänner.');
	});

	it('ohne Plan oder mit vergangenem Plan kein Plan-Ende', () => {
		expect(planEnde([], '2026-11-17')).toBeUndefined();
		expect(planEnde([w('2026-10-11', [])], '2026-11-17')).toBeUndefined();
	});

	it('Startdaten: an jedem Stichtag „Zwei Dinge …“ bis 9. Jänner', () => {
		for (const heute of ['2026-10-13', '2026-11-17', '2026-12-12'])
			expect(lageSatz(startVertretungen.length, planEnde(startDienstwochen, heute))).toBe(
				'Zwei Dinge warten auf euch. Der Plan reicht bis 9. Jänner.'
			);
	});
});

describe('Bitte erledigen (Spez. §2.2)', () => {
	const gd = [
		g('g1', '2026-12-20T09:30'),
		g('g2', '2026-12-13T09:30'),
		g('g3', '2026-12-20T09:30')
	];

	it('beide Listen in einer, nach Datum; bei gleichem Beginn zuerst, was wartet', () => {
		const wartet = v('w1', { gottesdienstId: 'g3', uebernimmt: 'k-b' });
		const ohne1 = v('o1', { gottesdienstId: 'g1' });
		const ohne2 = v('o2', { gottesdienstId: 'g2' });
		const liste = bitteErledigen([wartet], [ohne1, ohne2], gd);
		expect(liste.map((e) => [erledigenSchluessel(e), e.art])).toEqual([
			['o2', 'ohne'],
			['w1', 'wartet'],
			['o1', 'ohne']
		]);
		expect(liste[0]).toMatchObject({ gottesdienst: { id: 'g2' } });
	});

	it('P9f1: „Wer war da?“ steht mit in der Liste, nach Datum', () => {
		const ohne = v('o1', { gottesdienstId: 'g1' });
		const vorbei = g('g0', '2026-12-06T09:30');
		const liste = bitteErledigen([], [ohne], gd, [
			{ woche: w('2026-12-06', ['k-a']), gottesdienst: vorbei }
		]);
		expect(liste.map((e) => [erledigenSchluessel(e), e.art])).toEqual([
			['werwarda-g0', 'werWarDa'],
			['o1', 'ohne']
		]);
	});

	it('P9f2a: Meldungen zu Extra-Diensten nach Datum, Schlüssel je Termin und Mini', () => {
		const ohne = v('o1', { gottesdienstId: 'g1' });
		const hochzeit = { id: 't1', start: '2026-12-19T14:00', titel: 'Hochzeit', ort: 'Pfarrkirche' };
		const liste = bitteErledigen(
			[],
			[ohne],
			gd,
			[],
			[{ terminId: 't1', miniId: 'k-a', extraArt: 'hochzeit', gottesdienst: hochzeit }]
		);
		expect(liste.map((e) => [erledigenSchluessel(e), e.art])).toEqual([
			['extra-t1-k-a', 'extra'],
			['o1', 'ohne']
		]);
	});

	it('Nachtrag F2/F7: „kann doch nicht“ nach Datum, eigener Schlüssel neben einer neuen Meldung', () => {
		const ohne = v('o1', { gottesdienstId: 'g1' });
		const begraebnis = {
			id: 't2',
			start: '2026-12-15T14:00',
			titel: 'Begräbnis',
			ort: 'Pfarrkirche'
		};
		const sache = {
			terminId: 't2',
			miniId: 'k-a',
			extraArt: 'begraebnis' as const,
			gottesdienst: begraebnis
		};
		const liste = bitteErledigen([], [ohne], gd, [], [sache], [sache]);
		expect(liste.map((e) => [erledigenSchluessel(e), e.art])).toEqual([
			['extra-t2-k-a', 'extra'],
			['absprung-t2-k-a', 'extraAbsprung'],
			['o1', 'ohne']
		]);
	});

	it('ohne Gottesdienst im Kalender fällt eine Sache weg', () => {
		expect(bitteErledigen([v('w1', { gottesdienstId: 'weg' })], [], gd)).toEqual([]);
	});

	it('„13. Dez.“ mit Punkt, „März“ ohne', () => {
		expect(tagKurz('2026-12-13T09:30')).toBe('13. Dez.');
		expect(tagKurz('2027-03-07')).toBe('7. März');
		expect(tagKurz('2027-01-03')).toBe('3. Jän.');
	});

	it('„Sept. 2023“: Monat kurz und Jahr (P9f2b T0g)', () => {
		expect(monatJahrKurz('2023-09-10')).toBe('Sept. 2023');
		expect(monatJahrKurz('2027-03-07')).toBe('März 2027');
	});
});

describe('Wochen (Spez. §2.1 und §2.3)', () => {
	const wochen = [
		w('2026-11-15', ['k-a']),
		w('2026-11-22', ['k-b']),
		w('2026-11-29', ['k-c']),
		w('2026-12-06', ['k-d']),
		w('2026-12-13', ['k-e']),
		w('2026-12-20', [], { veroeffentlicht: false })
	];

	it('diese Woche: Sonntag bis Samstag um heute', () => {
		expect(dieseWoche(wochen, '2026-11-17')?.beginn).toBe('2026-11-15');
		expect(dieseWoche(wochen, '2026-11-21')?.beginn).toBe('2026-11-15');
		expect(dieseWoche(wochen, '2026-11-22')?.beginn).toBe('2026-11-22');
		expect(dieseWoche(wochen, '2026-12-22')).toBeUndefined();
	});

	it('die nächsten drei veröffentlichten Wochen ab der kommenden', () => {
		expect(naechsteWochen(wochen, '2026-11-17').map((x) => x.beginn)).toEqual([
			'2026-11-22',
			'2026-11-29',
			'2026-12-06'
		]);
		expect(naechsteWochen(wochen, '2026-12-08').map((x) => x.beginn)).toEqual(['2026-12-13']);
	});

	it('Status: vollständig, n Minis fehlen (verschiedene Minis), Woche für alle', () => {
		const woche = w('2026-12-13', ['k-a', 'k-b']);
		expect(wochenStatus(woche, [])).toEqual({ art: 'vollstaendig' });
		const offen = [
			v('o1', { von: 'k-a', gottesdienstId: 'g1' }),
			v('o2', { von: 'k-a', gottesdienstId: 'g2' }),
			v('o3', { von: 'k-b', dienstwocheId: 'andere' })
		];
		expect(wochenStatus(woche, offen)).toEqual({ art: 'fehlt', anzahl: 1 });
		expect(wochenStatusText(wochenStatus(woche, offen))).toBe('1 Mini fehlt');
		expect(wochenStatusText({ art: 'fehlt', anzahl: 2 })).toBe('2 Minis fehlen');
		expect(wochenStatusText(wochenStatus(woche, []))).toBe('vollständig');
		expect(wochenStatusText(wochenStatus(w('2026-12-20', [], { alle: true }), offen))).toBe(
			'Woche für alle'
		);
	});

	it('Minis der Woche mit bestätigten Vertretungen', () => {
		const woche = w('2026-12-13', ['k-a', 'k-b']);
		const gd = [g('g1', '2026-12-13T09:30')];
		const bestaetigt = v('b', { von: 'k-a', uebernimmt: 'k-z', bestaetigt: true });
		const wartet = v('x', { von: 'k-b', uebernimmt: 'k-y' });
		// Wer nur bei einem von mehreren Gottesdiensten fehlt, dient trotzdem in der Woche.
		expect(minisDerWoche(woche, gd, [bestaetigt, wartet])).toEqual(['k-b', 'k-z']);
		expect(minisDerWoche(woche, [], [bestaetigt])).toEqual(['k-a', 'k-b']);
	});
});

describe('Auf einen Blick (Spez. §2.4)', () => {
	it('Teams: Wochen mit gemeinsamen Minis gehören zu einem Team', () => {
		expect(
			teamsImPlan([
				w('2026-11-01', ['a', 'b']),
				w('2026-11-08', ['c', 'd']),
				w('2026-11-15', ['a']), // a ohne b (Zeitraum)
				w('2026-11-22', ['d', 'c']),
				w('2026-11-29', [], { alle: true }),
				w('2026-12-06', [])
			])
		).toBe(2);
		expect(teamsImPlan([])).toBe(0);
	});

	it('Startdaten: der aktuelle Plan hat mindestens zwei Teams', () => {
		const c = startAusgaben.find((a) => a.beginn === '2026-10-11')!;
		expect(teamsImPlan(wochenDerAusgabe(c, startDienstwochen))).toBeGreaterThanOrEqual(2);
	});

	it('Wochen geplant: veröffentlichte, die heute noch laufen oder kommen', () => {
		const wochen = [
			w('2026-11-08', []),
			w('2026-11-15', []),
			w('2026-11-22', []),
			w('2026-11-29', [], { veroeffentlicht: false })
		];
		expect(wochenGeplant(wochen, '2026-11-17')).toBe(2);
		expect(wochenGeplant(wochen, '2026-11-14')).toBe(3);
	});

	it('Startdaten: am 13.10. 13 Wochen, am 12.12. 5 Wochen', () => {
		expect(wochenGeplant(startDienstwochen, '2026-10-13')).toBe(13);
		expect(wochenGeplant(startDienstwochen, '2026-12-12')).toBe(5);
	});
});

describe('P9f1: Wann ist … dran?', () => {
	const w = (id: string, beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}) =>
		({ id, beginn, minis, veroeffentlicht: true, ...mehr }) as Dienstwoche;
	const wochen = [
		w('alt', '2026-11-08', ['k-elias']),
		w('jetzt', '2026-11-15', ['k-elias']),
		w('fremd', '2026-11-22', ['k-theo']),
		w('alle', '2026-11-29', [], { alle: true }),
		w('entwurf', '2026-12-06', ['k-elias'], { veroeffentlicht: false }),
		w('vertretung', '2026-12-13', ['k-hannah'])
	];
	const vertretungen: Vertretung[] = [
		{
			id: 'v1',
			dienstwocheId: 'vertretung',
			gottesdienstId: 'g1',
			von: 'k-hannah',
			uebernimmt: 'k-elias',
			bestaetigt: true
		},
		{
			id: 'v2',
			dienstwocheId: 'fremd',
			gottesdienstId: 'g2',
			von: 'k-theo',
			uebernimmt: 'k-elias',
			bestaetigt: false
		}
	];

	it('laufende und künftige Wochen, für alle und bestätigte Vertretung; kein Entwurf, nichts Vergangenes', () => {
		const r = wannDran('k-elias', wochen, vertretungen, '2026-11-18');
		expect(r.map((x) => x.woche.id)).toEqual(['jetzt', 'alle', 'vertretung']);
		expect(r.map((x) => x.alle)).toEqual([false, true, false]);
	});

	it('Zeitraum kurz und Satz', () => {
		expect(wochenKurz('2026-11-22')).toBe('22.–28. Nov.');
		expect(wochenKurz('2026-11-29')).toBe('29. Nov. – 5. Dez.');
		expect(dranSatz('Elias', 4)).toBe('Elias ist 4× dran');
		expect(dranSatz('Elias', 0)).toBe('Elias ist im Plan nicht mehr dran.');
	});
});

describe('P9f2b: Gewand in „Bitte erledigen“', () => {
	const gd1 = { id: 'g1', start: '2026-11-22T09:30', titel: 'Sonntagsmesse', ort: 'Pfarrkirche' };
	const v: Vertretung = {
		id: 'v1',
		dienstwocheId: 'dw',
		gottesdienstId: 'g1',
		von: 'k-a',
		uebernimmt: 'k-b',
		bestaetigt: false
	};
	it('nach dem Tag der Meldung einsortiert, mit Schlüssel und Beginn', () => {
		const liste = bitteErledigen(
			[v],
			[],
			[gd1],
			[],
			[],
			[],
			[{ meldungId: 'gw1', miniId: 'k-elias', am: '2026-11-20T10:00', groesse: '140' }]
		);
		expect(liste.map((e) => e.art)).toEqual(['gewand', 'wartet']);
		expect(erledigenSchluessel(liste[0])).toBe('gewand-gw1');
		expect(erledigenStart(liste[0])).toBe('2026-11-20T10:00');
		expect(erledigenStart(liste[1])).toBe('2026-11-22T09:30');
	});
});

describe('P9f2b: Abschied in „Bitte erledigen“', () => {
	const gd1 = { id: 'g1', start: '2026-11-20T10:00', titel: 'Sonntagsmesse', ort: 'Pfarrkirche' };
	const v: Vertretung = {
		id: 'v1',
		dienstwocheId: 'dw',
		gottesdienstId: 'g1',
		von: 'k-a',
		uebernimmt: 'k-b',
		bestaetigt: false
	};
	const abschied = {
		abschiedId: 'a1',
		miniId: 'k-elias',
		am: '2026-11-20T10:00',
		ab: '2026-12-06',
		nachfragen: false
	};
	it('eigene Art mit Schlüssel, Beginn `am`, bei gleichem Beginn nach „wartet“', () => {
		const allein = bitteErledigen([], [], [], [], [], [], [], [abschied]);
		expect(allein).toEqual([{ art: 'abschied', ...abschied }]);
		expect(erledigenStart(allein[0])).toBe('2026-11-20T10:00');
		expect(erledigenSchluessel(allein[0])).toBe('abschied-a1');
		const beide = bitteErledigen([v], [], [gd1], [], [], [], [], [abschied]);
		expect(beide.map((e) => e.art)).toEqual(['wartet', 'abschied']);
	});
});

describe('minisStand (Entscheidung 28.11.)', () => {
	const g = { id: 'g', start: '2026-11-22T09:30', titel: 'Messe', ort: 'Kirche' };
	const v = (id: string) => ({ id, gottesdienstId: 'g', von: 'k-a' }) as unknown as Vertretung;
	it('Gesamtzahl, dahinter die gesuchten Vertretungen', () => {
		expect(minisStand([])).toBe('Alles erledigt');
		const wartet = { art: 'wartet' as const, vertretung: v('1'), gottesdienst: g };
		const ohne = { art: 'ohne' as const, vertretung: v('2'), gottesdienst: g };
		expect(minisStand([wartet])).toBe('1 zu erledigen');
		expect(minisStand([wartet, ohne])).toBe('2 zu erledigen · 1 Vertretung gesucht');
		expect(minisStand([ohne, ohne, wartet])).toBe('3 zu erledigen · 2 Vertretungen gesucht');
	});
});
