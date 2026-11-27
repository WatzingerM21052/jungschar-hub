import { describe, expect, it } from 'vitest';
import {
	darfUebernehmen,
	dientBei,
	ferienHinweise,
	ferienHinweisText,
	ferienLast,
	ersatzMeldungen,
	gottesdiensteDerWoche,
	teamNummern,
	teamReihenfolge,
	teamsBilden,
	teamZielGroesse,
	kannMelden,
	kurzfristig,
	verhindertInWoche,
	vorschlag,
	wochenBeginn,
	wochenEnde,
	wochenHinweise,
	zielGroesse,
	type Dienstwoche,
	type Gottesdienst,
	type Mini,
	type Vertretung
} from './dienstwochen';

/*
 * Rework P9: Dienstwochen (Sonntag bis Samstag), Vorschlag mit mindestens 5 je
 * Woche inklusive Oberminis, Geschwister gemeinsam, Vertretung je Gottesdienst.
 */
const mini = (id: string, extra: Partial<Mini> = {}): Mini => ({
	id,
	name: id,
	obermini: false,
	...extra
});
/** 12 Minis: zwei Oberminis, ein Geschwisterpaar (m3, m4). */
const zwoelf: Mini[] = [
	mini('m1', { obermini: true }),
	mini('m2', { obermini: true }),
	mini('m3', { familie: 'f-a' }),
	mini('m4', { familie: 'f-a' }),
	...['m5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12'].map((id) => mini(id))
];
const sonntag = '2026-11-15';

describe('Dienstwoche: Sonntag bis Samstag', () => {
	it('beginnt am Sonntag und endet am Samstag', () => {
		expect(wochenBeginn('2026-11-15')).toBe('2026-11-15');
		expect(wochenBeginn('2026-11-18T09:30')).toBe('2026-11-15');
		expect(wochenBeginn('2026-11-21')).toBe('2026-11-15');
		expect(wochenBeginn('2026-11-22')).toBe('2026-11-22');
		expect(wochenEnde('2026-11-15')).toBe('2026-11-21');
	});

	it('ordnet der Woche ihre Gottesdienste zu, zeitlich geordnet', () => {
		const g: Gottesdienst[] = [
			{ id: 'g-mi', start: '2026-11-18T18:00', titel: 'Abendmesse' },
			{ id: 'g-so', start: '2026-11-15T09:30', titel: 'Pfarrgottesdienst' },
			{ id: 'g-naechste', start: '2026-11-22T09:30', titel: 'Christkönig' }
		];
		expect(gottesdiensteDerWoche(g, sonntag).map((x) => x.id)).toEqual(['g-so', 'g-mi']);
	});
});

describe('Zielgröße: 5, der Rest der Reihe nach als Sechste', () => {
	it('mit 23 Minis haben drei von vier Wochen 6', () => {
		expect([0, 1, 2, 3, 4].map((n) => zielGroesse(23, n))).toEqual([6, 6, 6, 5, 6]);
	});
	it('teilbar durch 5: immer 5; unter 5: alle', () => {
		expect([0, 1, 2].map((n) => zielGroesse(10, n))).toEqual([5, 5, 5]);
		expect(zielGroesse(4, 0)).toBe(4);
	});
	it('je Team: 14 auf 2 Teams zu 7, 17 auf 3 Teams zu 6, 6, 5', () => {
		expect([0, 1].map((t) => teamZielGroesse(14, 2, t))).toEqual([7, 7]);
		expect([0, 1, 2].map((t) => teamZielGroesse(17, 3, t))).toEqual([6, 6, 5]);
		expect(teamZielGroesse(3, 0, 0)).toBe(3);
	});
	it('größer als geplant: Geschwister nur nennen, wenn welche dabei sind', () => {
		const sieben = ['m1', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10'];
		expect(wochenHinweise({ minis: sieben }, zwoelf, 6)).toEqual(['mehr-als-geplant']);
	});
});

describe('Vorschlag', () => {
	const v = vorschlag({ minis: zwoelf, ab: '2026-11-17', wochen: 13 });

	it('liefert 13 unveröffentlichte Wochen ab der laufenden, je am Sonntag', () => {
		expect(v.wochen).toHaveLength(13);
		expect(v.wochen[0].beginn).toBe(sonntag);
		expect(v.wochen[1].beginn).toBe('2026-11-22');
		expect(v.wochen.every((w) => !w.veroeffentlicht)).toBe(true);
		expect(v.wochen.every((w) => new Date(w.beginn + 'T12:00').getDay() === 0)).toBe(true);
	});

	it('teilt mindestens 5 ein, mit Obermini, ohne Hinweise', () => {
		for (const w of v.wochen) {
			expect(w.minis.length).toBeGreaterThanOrEqual(5);
			expect(w.minis.some((id) => id === 'm1' || id === 'm2')).toBe(true);
			expect(new Set(w.minis).size).toBe(w.minis.length);
		}
		expect(v.hinweise).toEqual({});
	});

	it('bildet feste Teams für den Plan, die sich Woche für Woche abwechseln', () => {
		expect(v.teams).toHaveLength(2);
		expect(v.teams.map((t) => t.length)).toEqual([6, 6]);
		expect(new Set(v.teams.flat()).size).toBe(12);
		// Jedes Team hat einen Obermini.
		for (const t of v.teams) expect(t.some((id) => id === 'm1' || id === 'm2')).toBe(true);
		v.wochen.forEach((w, n) => expect(w.minis).toEqual(v.teams[n % 2]));
	});

	it('23 Minis: vier Teams, drei davon mit einer sechsten Person', () => {
		const viele = Array.from({ length: 23 }, (_, n) => mini(`x${n}`, { obermini: n < 4 }));
		expect(
			teamsBilden(viele)
				.map((t) => t.length)
				.sort()
		).toEqual([5, 6, 6, 6]);
	});

	it('Minis in Vorbereitung: zusätzlich zu den 5, im Team der Geschwister, sonst reihum', () => {
		const mitNeuen = [
			...zwoelf,
			mini('n1', { inVorbereitung: true, familie: 'f-a' }),
			mini('n2', { inVorbereitung: true }),
			mini('n3', { inVorbereitung: true })
		];
		const teams = teamsBilden(mitNeuen);
		const fix = (t: string[]) => t.filter((id) => !id.startsWith('n'));
		// Die fixen Teams bleiben, wie sie ohne die Neuen wären.
		expect(teams.map(fix)).toEqual(teamsBilden(zwoelf));
		// n1 beim Geschwisterpaar m3/m4, die anderen zwei reihum.
		expect(teams.find((t) => t.includes('m3'))).toContain('n1');
		expect(teams.every((t) => t.some((id) => id === 'n2' || id === 'n3'))).toBe(true);
		// Bei der Mindestgröße zählen sie nicht mit.
		expect(wochenHinweise({ minis: ['m1', 'm5', 'm6', 'm7', 'n2'] }, mitNeuen)).toEqual([
			'zu-wenige'
		]);
	});

	it('lässt Geschwister immer gemeinsam dienen', () => {
		for (const w of v.wochen) expect(w.minis.includes('m3')).toBe(w.minis.includes('m4'));
	});

	it('verteilt gerecht: niemand ist deutlich öfter dran als andere', () => {
		const anzahl = (id: string) => v.wochen.filter((w) => w.minis.includes(id)).length;
		const ohneOber = zwoelf.filter((m) => !m.obermini).map((m) => anzahl(m.id));
		expect(Math.max(...ohneOber) - Math.min(...ohneOber)).toBeLessThanOrEqual(2);
		// Oberminis wechseln sich ab.
		expect(Math.abs(anzahl('m1') - anzahl('m2'))).toBeLessThanOrEqual(1);
	});

	it('teilt niemanden in einer Woche ein, in der er nicht kann', () => {
		const mitUrlaub = vorschlag({
			minis: zwoelf,
			ab: sonntag,
			wochen: 4,
			zeitraeume: [{ miniId: 'm5', von: '2026-11-20', bis: '2026-11-24' }]
		});
		expect(mitUrlaub.wochen[0].minis).not.toContain('m5');
		expect(mitUrlaub.wochen[1].minis).not.toContain('m5');
		expect(mitUrlaub.wochen.slice(2).some((w) => w.minis.includes('m5'))).toBe(true);
		expect(
			verhindertInWoche([{ miniId: 'm5', von: '2026-11-21', bis: '2026-11-21' }], 'm5', sonntag)
		).toBe(true);
	});

	it('schließt an bestehende Wochen an und ändert sie nicht', () => {
		const bisher: Dienstwoche[] = [
			{
				id: 'dw-alt',
				beginn: sonntag,
				minis: ['m1', 'm5', 'm6', 'm7', 'm8'],
				veroeffentlicht: true
			}
		];
		const kopie = structuredClone(bisher);
		const neu = vorschlag({ minis: zwoelf, bisher, ab: sonntag, wochen: 2 });
		expect(bisher).toEqual(kopie);
		expect(neu.wochen[0].beginn).toBe('2026-11-22');
		// Wer gerade dran war, kommt nicht gleich wieder (außer der Obermini-Regel wegen).
		for (const id of ['m5', 'm6', 'm7', 'm8']) expect(neu.wochen[0].minis).not.toContain(id);
		expect(neu.wochen[0].minis).toContain('m2');
	});

	it('P9f1: mit `zaehlung` zählt, wer wirklich da war, statt der Wochen', () => {
		// Laut Wochen waren m5–m8 gerade dran; abgehakt waren sie aber kaum da.
		const bisher: Dienstwoche[] = [
			{
				id: 'dw-alt',
				beginn: sonntag,
				minis: ['m1', 'm5', 'm6', 'm7', 'm8'],
				veroeffentlicht: true
			}
		];
		const zaehlung = new Map(zwoelf.map((m) => [m.id, 3]));
		for (const id of ['m5', 'm6', 'm7', 'm8']) zaehlung.set(id, 0);
		const mit = teamsBilden(zwoelf, bisher, zaehlung);
		// Wer am wenigsten gedient hat, kommt ins Team, das zuerst dran ist.
		for (const id of ['m5', 'm6', 'm7', 'm8']) expect(mit[0]).toContain(id);
		// Ohne `zaehlung` wie bisher: Sie waren laut Plan gerade dran, also hinten.
		const ohne = teamsBilden(zwoelf, bisher);
		for (const id of ['m5', 'm6', 'm7', 'm8']) expect(ohne[0]).not.toContain(id);
		// `vorschlag` reicht die Zählung durch.
		expect(vorschlag({ minis: zwoelf, bisher, ab: sonntag, wochen: 2, zaehlung }).teams).toEqual(
			mit
		);
	});

	it('Woche für alle (z. B. Weihnachten): keine Einteilung, kein Hinweis, zählt nicht als Einsatz', () => {
		const mit = vorschlag({ minis: zwoelf, ab: sonntag, wochen: 3, alleWochen: ['2026-11-25'] });
		expect(mit.wochen[1]).toMatchObject({ beginn: '2026-11-22', minis: [], alle: true });
		expect(mit.hinweise).toEqual({});
		// Die Woche danach setzt die Reihe fort, als hätte es die Woche für alle nicht gegeben.
		const ohne = vorschlag({ minis: zwoelf, ab: sonntag, wochen: 2 });
		expect(mit.wochen[2].minis).toEqual(ohne.wochen[1].minis);
	});

	it('weist hin, statt zu sperren: zu wenige, kein Obermini, Geschwister sprengen die Größe', () => {
		const wenige = [mini('a'), mini('b'), mini('c')];
		expect(vorschlag({ minis: wenige, ab: sonntag, wochen: 1 }).hinweise).toEqual({});
		expect(wochenHinweise({ minis: ['m5', 'm6'] }, zwoelf)).toEqual(['zu-wenige', 'kein-obermini']);
		expect(
			wochenHinweise({ minis: ['m1', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'] }, zwoelf, 6)
		).toEqual(['groesser-als-geplant']);
		// Ohne Oberminis in der Gruppe gibt es keinen Obermini-Hinweis.
		expect(wochenHinweise({ minis: ['a', 'b', 'c'] }, wenige)).toEqual([]);
	});
});

describe('Vertretung je Gottesdienst', () => {
	const woche: Dienstwoche = {
		id: 'dw-1',
		beginn: sonntag,
		minis: ['m1', 'm3', 'm4', 'm5', 'm6'],
		veroeffentlicht: true
	};
	const so: Gottesdienst = { id: 'g-so', start: '2026-11-15T09:30', titel: 'Pfarrgottesdienst' };
	const mi: Gottesdienst = { id: 'g-mi', start: '2026-11-18T18:00', titel: 'Abendmesse' };
	const offen: Vertretung = {
		id: 'v1',
		dienstwocheId: 'dw-1',
		gottesdienstId: 'g-mi',
		von: 'm5',
		bestaetigt: false
	};

	it('melden geht bis zum Beginn, unter 24 Stunden gilt als kurzfristig', () => {
		expect(kannMelden(mi, '2026-11-18T17:59')).toBe(true);
		expect(kannMelden(mi, '2026-11-18T18:00')).toBe(false);
		expect(kurzfristig(mi, '2026-11-18T08:00')).toBe(true);
		expect(kurzfristig(mi, '2026-11-16T08:00')).toBe(false);
	});

	it('der Plan ändert sich erst mit der Bestätigung, und nur für diesen Gottesdienst', () => {
		const wartet = { ...offen, uebernimmt: 'm9' };
		expect(dientBei(woche, 'g-mi', [wartet])).toEqual(woche.minis);
		const bestaetigt = { ...wartet, bestaetigt: true };
		expect(dientBei(woche, 'g-mi', [bestaetigt])).toEqual(['m1', 'm3', 'm4', 'm6', 'm9']);
		expect(dientBei(woche, 'g-so', [bestaetigt])).toEqual(woche.minis);
	});

	it('übernehmen darf nur, wer frei ist und nicht selbst betroffen', () => {
		const basis = { vertretung: offen, woche, gottesdienst: mi, vertretungen: [offen] };
		expect(darfUebernehmen({ ...basis, miniId: 'm9' })).toBe(true);
		expect(darfUebernehmen({ ...basis, miniId: 'm5' })).toBe(false); // selbst gemeldet
		expect(darfUebernehmen({ ...basis, miniId: 'm6' })).toBe(false); // dient schon
		expect(
			darfUebernehmen({
				...basis,
				miniId: 'm9',
				zeitraeume: [{ miniId: 'm9', von: '2026-11-18', bis: '2026-11-18' }]
			})
		).toBe(false);
		const vergeben = { ...offen, uebernimmt: 'm10' };
		expect(
			darfUebernehmen({ ...basis, vertretung: vergeben, vertretungen: [vergeben], miniId: 'm9' })
		).toBe(false);
	});

	it('ein Zeitraum „kann nicht“ erzeugt Ersatz-Meldungen nur für betroffene, künftige, veröffentlichte Dienste', () => {
		const entwurf: Dienstwoche = {
			...woche,
			id: 'dw-2',
			beginn: '2026-11-22',
			veroeffentlicht: false
		};
		const spaeter: Gottesdienst = { id: 'g-22', start: '2026-11-22T09:30', titel: 'Christkönig' };
		const eingabe = {
			zeitraum: { miniId: 'm5', von: '2026-11-15', bis: '2026-11-22' },
			wochen: [woche, entwurf],
			gottesdienste: [so, mi, spaeter],
			vertretungen: [] as Vertretung[],
			jetzt: '2026-11-15T12:00'
		};
		const neu = ersatzMeldungen(eingabe);
		// Der Sonntag ist schon vorbei, die Woche danach noch nicht veröffentlicht.
		expect(neu.map((v) => v.gottesdienstId)).toEqual(['g-mi']);
		expect(neu[0]).toMatchObject({ von: 'm5', bestaetigt: false, automatisch: true });
		// Keine doppelte Meldung, und niemand, der nicht eingeteilt ist.
		expect(ersatzMeldungen({ ...eingabe, vertretungen: neu })).toEqual([]);
		expect(
			ersatzMeldungen({
				...eingabe,
				zeitraum: { miniId: 'm9', von: '2026-11-15', bis: '2026-11-22' }
			})
		).toEqual([]);
	});
});

describe('teamNummern (P9f2b §0b.2)', () => {
	const w = (id: string, beginn: string, minis: string[], alle = false): Dienstwoche => ({
		id,
		beginn,
		minis,
		veroeffentlicht: true,
		...(alle ? { alle } : {})
	});
	it('gleiche Minis-Menge, gleiche Nummer, in der Reihenfolge des ersten Auftretens', () => {
		const n = teamNummern([
			w('c', '2026-11-29', ['b', 'a']),
			w('a', '2026-11-15', ['a', 'b']),
			w('b', '2026-11-22', ['c', 'd'])
		]);
		expect([...n.entries()].sort()).toEqual([
			['a', 1],
			['b', 2],
			['c', 1]
		]);
	});
	it('Wochen für alle bekommen keine Nummer', () => {
		const n = teamNummern([w('a', '2026-11-15', ['a']), w('x', '2026-11-22', [], true)]);
		expect(n.has('x')).toBe(false);
		expect(n.get('a')).toBe(1);
	});
	it('P9f2c Review: eingefrorene Nummern sind vergeben, neue Teams zählen dahinter', () => {
		const n = teamNummern([
			{ ...w('a', '2026-11-15', ['a']), team: 1 },
			{ ...w('b', '2026-11-22', ['b']), team: 2 },
			w('c', '2026-11-29', ['x', 'y']),
			w('d', '2026-12-06', ['a'])
		]);
		expect(n.get('c')).toBe(3);
		// Gleiche Menge wie ein eingefrorenes Team: dessen Nummer.
		expect(n.get('d')).toBe(1);
	});
	it('P9f2c Review: leere Woche zählt auch eingefroren nicht als Team', () => {
		const n = teamNummern([{ ...w('a', '2026-11-15', []), team: 3 }]);
		expect(n.has('a')).toBe(false);
	});
});

describe('P9f2b: gerechte Reihenfolge in den Ferien', () => {
	const teams = [['a'], ['b'], ['c']];
	const wochen = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
	it('ohne Ferienwochen und mit nur einem Team bleibt die Reihenfolge', () => {
		expect(teamReihenfolge({ teams, wochen, ferienWochen: new Set() })).toEqual([0, 1, 2]);
		expect(teamReihenfolge({ teams: [['a']], wochen, ferienWochen: new Set(['w2']) })).toEqual([0]);
	});
	it('nur eine Ferienwoche: das Team mit den wenigsten bisherigen Ferienwochen ist dran', () => {
		const bisher = new Map([
			['a', 2],
			['b', 2],
			['c', 0]
		]);
		// nur Drehungen: c (Index 2) kommt auf Platz 1 → Startteam b
		expect(
			teamReihenfolge({ teams, wochen, ferienWochen: new Set(['w2']), ferienBisher: bisher })
		).toEqual([1, 2, 0]);
	});
	it('Gleichstand: die bisherige Reihenfolge', () => {
		const bisher = new Map([
			['a', 1],
			['b', 1],
			['c', 1]
		]);
		expect(
			teamReihenfolge({ teams, wochen, ferienWochen: new Set(['w2']), ferienBisher: bisher })
		).toEqual([0, 1, 2]);
	});
	it('Sommerferien am Ende: wer bisher mehr hatte, bekommt die kleinere Last', () => {
		// Wochen 4–8 liegen auf den Plätzen 0, 1, 2, 0, 1 → Last 2, 2, 1.
		const bisher = new Map([
			['a', 3],
			['b', 0],
			['c', 0]
		]);
		const sommer = new Set(['w4', 'w5', 'w6', 'w7', 'w8']);
		expect(teamReihenfolge({ teams, wochen, ferienWochen: sommer, ferienBisher: bisher })).toEqual([
			1, 2, 0
		]);
	});
	it('5 Teams: nur Drehungen, der Wechsel bleibt', () => {
		const fuenf = [['a'], ['b'], ['c'], ['d'], ['e']];
		const bisher = new Map([
			['a', 5],
			['b', 0],
			['c', 5],
			['d', 0],
			['e', 5]
		]);
		const r = teamReihenfolge({
			teams: fuenf,
			wochen: ['w1', 'w2', 'w3', 'w4', 'w5'],
			ferienWochen: new Set(['w1', 'w3']),
			ferienBisher: bisher
		});
		expect(r).toEqual([1, 2, 3, 4, 0]); // ein Tausch wie [1, 0, 3, 2, 4] bräche den Wechsel
	});
	it('Last je Team im Entwurf, Wochen für alle zählen nicht, Hinweis über dem fairen Anteil', () => {
		const w = [
			{ id: 'dw-1', beginn: '2027-02-07' },
			{ id: 'dw-2', beginn: '2027-02-14' },
			{ id: 'dw-3', beginn: '2027-02-21', alle: true },
			{ id: 'dw-4', beginn: '2027-02-28' }
		];
		const ferien = new Set(['2027-02-14', '2027-02-21', '2027-02-28']);
		const last = ferienLast({ 'dw-1': 0, 'dw-2': 1, 'dw-4': 1 }, w, ferien, 2);
		expect(last).toEqual([0, 2]);
		expect(ferienHinweise(last)).toEqual([{ team: 1, ferien: 2, von: 2 }]);
		expect(ferienHinweise([2, 2])).toEqual([]);
		expect(ferienHinweise([3, 1])).toEqual([{ team: 0, ferien: 3, von: 4 }]);
		expect(ferienHinweisText({ team: 1, ferien: 3, von: 4 })).toBe(
			'Team 2 hat 3 von 4 Ferienwochen'
		);
	});
	it('vorschlag ordnet die Teams nach den Ferien; eine Woche für alle zählt nicht', () => {
		const minis = Array.from({ length: 10 }, (_, i) => ({
			id: `m${i}`,
			name: `M${i}`,
			obermini: false
		}));
		const ohne = vorschlag({ minis, ab: '2027-02-07', wochen: 4 });
		const [t0, t1] = ohne.teams;
		const bisher = new Map(t1.map((id) => [id, 3]));
		const ferien = new Set(['2027-02-14']); // Woche 2: ohne Ferien wäre Team 2 dran
		const mit = vorschlag({
			minis,
			ab: '2027-02-07',
			wochen: 4,
			ferienWochen: ferien,
			ferienBisher: bisher
		});
		expect(mit.teams).toEqual([t1, t0]);
		expect(mit.wochen[1].minis).toEqual(t0);
		const alle = vorschlag({
			minis,
			ab: '2027-02-07',
			wochen: 4,
			alleWochen: ['2027-02-14'],
			ferienWochen: ferien,
			ferienBisher: bisher
		});
		expect(alle.teams).toEqual([t0, t1]);
	});
});
