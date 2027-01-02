import { describe, expect, it } from 'vitest';
import type { TextStueck } from '../rezepte/pdfZeilen';
import { vergleichen, wochenordnungLesen, type Wochenordnung } from './wochenordnung';

/* Aufbau wie im PDF der Pfarre, alle Namen sind erfunden. */
const t = (x: number, y: number, str: string, h = 17, width = str.length * 8): TextStueck => ({
	...{ str, width, height: str.trim() ? h : 0 },
	transform: [h, 0, 0, h, x, y]
});
/** „P“ groß, „FARRGOTTESDIENST“ klein wie bei Kapitälchen. */
const kapital = (x: number, y: number, ...worte: string[]) => {
	const teile: TextStueck[] = [];
	for (const w of worte) {
		teile.push(t(x, y, w[0], 17, 8), t(x + 8, y, w.slice(1), 13.6, 60), t(x + 68, y, ' ', 0, 3));
		x += 71;
	}
	return teile;
};
const kopf = (text: string) => [t(28, 660, text, 14)];
const tag = (y: number, name: string, datum: string) => [
	t(39, y, name, 11),
	t(34, y - 15, datum, 11)
];
const zeit = (y: number, uhr: string) => [t(115, y, uhr, 17, 39), t(154, y, ' ', 0, 3)];
const NEUJAHR = [
	...kopf('53./01.Woche: 28. Dezember 2026 – 03. Jänner 2027'),
	...tag(624, 'Donnerstag', '31. Dez. 2026'),
	...[...zeit(606, '16.00'), ...kapital(157, 606, 'JAHRESSCHLUSSANDACHT')],
	t(310, 606, '(Wtgdl. Erna Beispiel)', 10),
	...[t(512, 606, '18.30', 11), t(508, 592, 'Treffen', 11)],
	...[t(114, 592, '→', 11), t(132, 592, 'Fam. Muster f. + Oma Anna Muster', 11)],
	// Hier steht im echten Blatt noch das alte Jahr.
	...tag(435, 'Samstag', '02. Jän. 2026'),
	...[t(115, 405, 'KEIN', 17, 33), ...kapital(151, 405, 'GOTTESDIENST')],
	...tag(363, 'Sonntag', '03. Jän. 2026'),
	...[...zeit(354, '09.30'), ...kapital(157, 354, 'PFARRGOTTESDIENST')],
	...[...zeit(320, '15.00'), t(157, 320, '–', 17, 8), t(165, 320, ' ', 0, 3)],
	...[t(169, 320, '18.00', 17, 39), t(208, 320, ' ', 0, 3)],
	...kapital(211, 320, 'EUCHARISTISCHE', 'ANBETUNG'),
	t(25, 213, 'Das Pfarrbüro ist geschlossen.', 11)
];

describe('Wochenordnung lesen', () => {
	it('Termine, Dauer und „kein Gottesdienst“, auch mit falschem Jahr um Neujahr', () => {
		expect(wochenordnungLesen(NEUJAHR)).toEqual({
			...{ von: '2026-12-28', bis: '2027-01-03', keine: ['2027-01-02'] },
			termine: [
				{ start: '2026-12-31T16:00', titel: 'Jahresschlussandacht', messe: true },
				{ start: '2027-01-03T09:30', titel: 'Pfarrgottesdienst', messe: true },
				{
					...{ start: '2027-01-03T15:00', ende: '2027-01-03T18:00' },
					...{ titel: 'Eucharistische Anbetung', messe: false }
				}
			]
		});
	});

	it('übernimmt keine Namen und nichts aus der rechten Spalte', () => {
		const text = JSON.stringify(wochenordnungLesen(NEUJAHR));
		for (const wort of ['Muster', 'Beispiel', 'Treffen', '18:30']) expect(text).not.toContain(wort);
	});

	it('eine Jahreszahl in der Kopfzeile reicht, der Treffpunkt fällt weg', () => {
		const blatt = wochenordnungLesen([
			...kopf('52.Woche: 21. Dezember – 27. Dezember 2026'),
			...tag(573, 'Donnerstag', '24. Dez. 2026'),
			...[...zeit(534, '16.00'), ...kapital(157, 534, 'KRIPPENFEIER')],
			...[t(228, 534, '- ', 17, 8), ...kapital(236, 534, 'TREFFPUNKT', 'BEIM')]
		]);
		expect(blatt?.termine).toEqual([
			{ start: '2026-12-24T16:00', titel: 'Krippenfeier', messe: false }
		]);
	});

	it('Uhrzeit, Titel und Leitung als ein einziges Stück', () => {
		const blatt = wochenordnungLesen([
			...kopf('1.Woche: 04. Jänner – 10. Jänner 2027'),
			...tag(600, 'Samstag', '09. Jän. 2027'),
			t(115, 590, '15.00 – 18.00 Anbetung (Wtgdl. Erna Beispiel)'),
			t(115, 560, '19.00 Vorabendgottesdienst (Diakon'),
			t(400, 560, 'Max Muster)')
		]);
		expect(blatt?.termine).toEqual([
			{
				...{ start: '2027-01-09T15:00', ende: '2027-01-09T18:00' },
				...{ titel: 'Anbetung', messe: false }
			},
			{ start: '2027-01-09T19:00', titel: 'Vorabendgottesdienst', messe: true }
		]);
	});

	it.each([
		['ohne Kopfzeile', NEUJAHR.slice(1)],
		[
			'Wochentag passt nicht zum Datum',
			NEUJAHR.map((s) => (s.str === 'Sonntag' ? { ...s, str: 'Montag' } : s))
		],
		[
			'Datum außerhalb der Woche',
			NEUJAHR.map((s) => ({ ...s, str: s.str.replace('03. Jän.', '13. Jän.') }))
		],
		[
			'Uhrzeit ohne Titel',
			[
				...kopf('1.Woche: 04. Jänner – 10. Jänner 2027'),
				...tag(600, 'Sonntag', '10. Jän. 2027'),
				...zeit(590, '09.30')
			]
		],
		['ein anderes PDF', [t(50, 700, 'Rezept für Palatschinken')]]
	])('%s: lieber nichts als etwas Falsches', (_, stuecke) => {
		expect(wochenordnungLesen(stuecke)).toBeNull();
	});
});

describe('mit dem Kalender vergleichen', () => {
	const v = (start: string, titel = 'Messe', messe = true) => ({ start, titel, messe });
	const blatt = (termine: Wochenordnung['termine'], keine: string[] = []): Wochenordnung => ({
		...{ von: '', bis: '', termine, keine }
	});
	const JETZT = '2027-01-08T10:00';
	const SO = '2027-01-10';

	it('schon eingetragen, andere Uhrzeit, neu und vorbei', () => {
		const e = vergleichen(
			[
				blatt([
					v('2027-01-06T09:00'),
					v('2027-01-09T19:00'),
					v(`${SO}T09:30`),
					v('2027-01-11T19:00')
				])
			],
			[
				{ id: 'a', start: '2027-01-09T19:00', titel: 'Vorabend' },
				{ id: 'b', start: `${SO}T10:00`, titel: 'Messe' }
			],
			JETZT
		);
		expect(e.zeilen.map((z) => [z.start, z.stand, z.bisher?.id])).toEqual([
			['2027-01-09T19:00', 'da', 'a'],
			[`${SO}T09:30`, 'zeit', 'b'],
			['2027-01-11T19:00', 'neu', undefined]
		]);
		expect(e.faelltAus).toEqual([]);
	});

	it('zwei Messen am selben Tag: nichts wird verschoben', () => {
		const e = vergleichen(
			[blatt([v(`${SO}T08:00`), v(`${SO}T09:30`)])],
			[{ id: 'b', start: `${SO}T10:00`, titel: 'Messe' }],
			JETZT
		);
		expect(e.zeilen.map((z) => z.stand)).toEqual(['neu', 'neu']);
	});

	it('„kein Gottesdienst“ meldet den eingetragenen, bei doppelten Tagen gilt das neuere Blatt', () => {
		const e = vergleichen(
			[blatt([v(`${SO}T09:30`)], ['2027-01-09']), blatt([v(`${SO}T08:00`)])],
			[{ id: 'a', start: '2027-01-09T19:00', titel: 'Vorabend' }],
			JETZT
		);
		expect(e.zeilen.map((z) => z.start)).toEqual([`${SO}T09:30`]);
		expect(e.faelltAus.map((x) => x.id)).toEqual(['a']);
	});
});
