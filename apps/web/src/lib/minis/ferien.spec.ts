import { describe, expect, it } from 'vitest';
import type { Dienstwoche } from './dienstwochen';
import {
	abfrageOffen,
	abfrageStand,
	abfrageStandText,
	abfrageTage,
	abfrageWochenIm,
	darfErinnern,
	familieGeantwortet,
	ferienLuecke,
	ferienSonntage,
	ferienLueckeText,
	ferienBisher,
	ferienFehler,
	ferienTage,
	ferienWocheText,
	ferienWochen,
	fristFehler,
	fristVorschlag,
	istFerienwoche,
	ooeFerien,
	ooeFerienImSchuljahr,
	schuljahrVon,
	tagPunkt,
	type Ferien,
	type FerienAbfrage
} from './ferien';

// Die hinterlegten Ferien an einem Stichtag im Schuljahr 2026/27.
const OOE_FERIEN = ooeFerien('2026-11-22');

/*
 * P9f2b §2: Ferienwochen (mindestens 4 von 7 Tagen), Ferien-Abfrage an die
 * Familien. Geprüft wird mit eigenen Test-Ferien, nicht mit den echten Daten.
 * 20.12. und 27.12.2026 sowie 3.1. und 14.2.2027 sind Sonntage.
 */
const W: Ferien = { id: 'w', name: 'Weihnachtsferien', von: '2026-12-24', bis: '2027-01-06' };
const S: Ferien = { id: 's', name: 'Semesterferien', von: '2027-02-15', bis: '2027-02-20' };

describe('Ferienwochen (P9f2b §2.1)', () => {
	it('Grenze 3/4 Tage und Jahreswechsel', () => {
		expect(ferienTage([W], '2026-12-20')).toBe(3); // 24.–26.12.
		expect(istFerienwoche([W], '2026-12-20')).toBe(false);
		expect(ferienTage([W], '2026-12-27')).toBe(7);
		expect(ferienTage([W], '2027-01-03')).toBe(4); // 3.–6.1.
		expect(istFerienwoche([W], '2027-01-03')).toBe(true);
		expect(istFerienwoche([{ ...S, von: '2027-02-17' }], '2027-02-14')).toBe(true); // Mi–Sa
		expect(istFerienwoche([{ ...S, von: '2027-02-18' }], '2027-02-14')).toBe(false); // Do–Sa
	});
	it('überlappende Zeiträume zählen jeden Tag einmal', () => {
		const autonom: Ferien = { id: 'x', name: 'Schulautonom', von: '2027-02-19', bis: '2027-02-20' };
		expect(ferienTage([{ ...S, von: '2027-02-18' }, autonom], '2027-02-14')).toBe(3);
	});
	it('Ferienwochen im Zeitraum, Nummer ab Ferienbeginn, Text', () => {
		const r = ferienWochen([W, S], '2026-12-13', '2027-02-28');
		expect(r.map((w) => w.beginn)).toEqual(['2026-12-27', '2027-01-03', '2027-02-14']);
		expect(r.map((w) => w.nummer)).toEqual([1, 2, 1]);
		expect(r[0]).toMatchObject({ ferienId: 'w', name: 'Weihnachtsferien' });
		expect(ferienWocheText(r[1])).toBe('Weihnachtsferien · 2. Woche (3.1.–9.1.)');
		expect(ferienWochen([W], '2027-01-03', '2027-01-31').map((w) => w.nummer)).toEqual([2]);
		expect(ferienWocheText({ beginn: '2027-01-03', ferienId: '', name: 'Ferien', nummer: 0 })).toBe(
			'Ferien (3.1.–9.1.)'
		);
		expect(tagPunkt('2026-11-27')).toBe('27.11.');
	});
	it('Eingabe der Leitung prüfen', () => {
		expect(ferienFehler({ name: ' ', von: '2027-02-15', bis: '2027-02-20' })).toBe(
			'Bitte einen Namen eingeben.'
		);
		expect(ferienFehler({ name: 'x'.repeat(41), von: '2027-02-15', bis: '2027-02-20' })).toBe(
			'Höchstens 40 Zeichen.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '', bis: '2027-02-20' })).toBe(
			'Bitte Beginn und Ende wählen.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-21', bis: '2027-02-20' })).toBe(
			'Das Ende liegt vor dem Beginn.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-20', bis: '2027-02-20' })).toBeNull();
	});
	it('die hinterlegte Tabelle ist gültig (ohne die Daten selbst zu prüfen)', () => {
		const ids = OOE_FERIEN.map((f) => f.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const f of OOE_FERIEN) expect(ferienFehler(f)).toBeNull();
		const sortiert = [...OOE_FERIEN].sort((a, b) => a.von.localeCompare(b.von));
		expect(OOE_FERIEN).toEqual(sortiert);
		// 2027/28 ist noch nicht offiziell veröffentlicht (Stand 21.11.2026), siehe Kommentar.
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2026'))).toBe(
			true
		);
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2027'))).toBe(
			true
		);
	});
});

describe('Ferien-Abfrage (P9f2b §2.2)', () => {
	const a = (mehr: Partial<FerienAbfrage> = {}): FerienAbfrage => ({
		id: 'fa1',
		wochen: ['2027-02-14'],
		frist: '2026-11-27',
		gestartet: '2026-11-20T10:00',
		antworten: [],
		...mehr
	});
	it('Frist: Vorschlag heute + 7, mindestens morgen, vor dem ersten Plan-Sonntag', () => {
		expect(fristVorschlag('2026-11-20', '2027-01-10')).toBe('2026-11-27');
		expect(fristVorschlag('2026-11-20', '2026-11-24')).toBe('2026-11-23');
		expect(fristVorschlag('2026-11-20', '2026-11-21')).toBeUndefined();
		expect(fristFehler('', '2026-11-20', '2027-01-10')).toBe('Bitte ein Datum wählen.');
		expect(fristFehler('2026-11-20', '2026-11-20', '2027-01-10')).toBe(
			'Die Frist muss frühestens morgen sein.'
		);
		expect(fristFehler('2027-01-10', '2026-11-20', '2027-01-10')).toBe(
			'Die Frist muss vor dem ersten Plan-Sonntag liegen.'
		);
		expect(fristFehler('2026-11-27', '2026-11-20', '2027-01-10')).toBeNull();
	});
	it('offen bis einschließlich Frist, nicht nach „beenden“', () => {
		expect(abfrageOffen(a(), '2026-11-27')).toBe(true);
		expect(abfrageOffen(a(), '2026-11-28')).toBe(false);
		expect(abfrageOffen(a({ beendet: '2026-11-21T08:00' }), '2026-11-21')).toBe(false);
	});
	it('Stand je Familie: geantwortet erst, wenn alle ihre Minis geantwortet haben (Review W2)', () => {
		const antwort = (miniId: string) => ({
			familie: 'x',
			miniId,
			wochen: [],
			am: '2026-11-21T10:00'
		});
		const x = a({ antworten: [antwort('k-a'), antwort('k-b'), antwort('k-c'), antwort('k-z')] });
		const familien = new Map([
			['f1', ['k-a']],
			['f2', ['k-b', 'k-c']],
			['f3', ['k-d', 'k-e']],
			['f4', ['k-f']]
		]);
		// f3: nur eines von zwei Kindern hat geantwortet → offen.
		x.antworten.push(antwort('k-d'));
		expect(abfrageStand(x, familien)).toEqual({
			geantwortet: ['f1', 'f2'],
			offen: ['f3', 'f4']
		});
		expect(familieGeantwortet(x, ['k-d', 'k-e'])).toBe(false);
		expect(familieGeantwortet(x, ['k-b', 'k-c'])).toBe(true);
		expect(familieGeantwortet(x, [])).toBe(false);
		expect(abfrageStandText(8, 12)).toBe('8 von 12 Familien haben geantwortet');
		expect(abfrageStandText(1, 12)).toBe('1 von 12 Familien hat geantwortet');
		expect(abfrageStandText(1, 1)).toBe('1 von 1 Familie hat geantwortet');
		expect(darfErinnern(x, '2026-11-21')).toBe(true);
		expect(darfErinnern({ ...x, erinnert: '2026-11-21' }, '2026-11-21')).toBe(false);
		expect(darfErinnern(x, '2026-11-28')).toBe(false); // Frist vorbei
	});
	it('Ferienwochen bisher: veröffentlichte Wochen im Zeitraum, ohne Wochen für alle', () => {
		const w = (beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}): Dienstwoche => ({
			id: `dw-${beginn}`,
			beginn,
			minis,
			veroeffentlicht: true,
			...mehr
		});
		const wochen = [
			w('2026-12-27', ['k-a', 'k-b']),
			w('2027-01-03', ['k-a'], { veroeffentlicht: false }),
			w('2027-01-10', ['k-b']),
			w('2027-02-14', [], { alle: true }),
			w('2025-12-28', ['k-b'])
		];
		const z = ferienBisher(wochen, [W, S], '2026-01-01', '2027-03-01');
		expect(z.get('k-a')).toBe(1);
		expect(z.get('k-b')).toBe(1);
	});
});

describe('Ferien-Abfrage: Gottesdienste in den Ferien (Fix-Runde Block 2)', () => {
	const O: Ferien = { id: 'o', name: 'Osterferien', von: '2027-03-20', bis: '2027-03-29' };
	const P: Ferien = { id: 'p', name: 'Pfingstferien', von: '2027-05-15', bis: '2027-05-17' };
	it('Ostersonntag/-montag und Pfingstsonntag/-montag kommen dazu, nur mit den Ferientagen', () => {
		const wochen = abfrageWochenIm([S, O, P], [], '2027-02-07', '2027-05-29');
		expect(wochen.map((w) => w.beginn)).toEqual([
			'2027-02-14',
			'2027-03-21',
			'2027-03-28',
			'2027-05-16'
		]);
		const ostern = wochen[2];
		expect(ostern).toMatchObject({
			ferienId: 'o',
			nummer: 0,
			von: '2027-03-28',
			bis: '2027-03-29'
		});
		expect(ferienWocheText(ostern)).toBe('Osterferien · 28.3.–29.3.');
		expect(abfrageTage(ostern)).toEqual({ von: '2027-03-28', bis: '2027-03-29' });
		// P9f2c: auch volle Ferienwochen tragen nur die Ferientage ein (Mo–Sa), der Sonntag ist ein Häkchen.
		expect(abfrageTage(wochen[0])).toEqual({ von: '2027-02-15', bis: '2027-02-20' });
		expect(ferienWocheText(wochen[0])).toBe('Semesterferien · 1. Woche (15.2.–20.2.)');
		expect(ferienWocheText(wochen[3])).toBe('Pfingstferien · 16.5.–17.5.');
	});
	it('Sonntage vor bzw. nach Mo–Sa-Ferien bleiben draußen (Spez.)', () => {
		// Semesterferien Mo–Sa: 14.2. ist Ferienwoche (6 Tage), der 21.2. nicht.
		expect(abfrageWochenIm([S], [], '2027-02-14', '2027-02-27').map((w) => w.beginn)).toEqual([
			'2027-02-14'
		]);
	});
	it('ein Gottesdienst unter der Woche in den Ferien zählt (Christmette 24.12.)', () => {
		// 20.12.–26.12.2026: nur 3 Ferientage, aber Gottesdienste am 24. und 25.12.
		const wochen = abfrageWochenIm([W], ['2026-12-24', '2026-12-25'], '2026-12-20', '2026-12-26');
		expect(wochen).toEqual([
			{
				beginn: '2026-12-20',
				ferienId: 'w',
				name: 'Weihnachtsferien',
				nummer: 0,
				von: '2026-12-24',
				bis: '2026-12-26'
			}
		]);
		expect(abfrageWochenIm([W], ['2026-12-22'], '2026-12-20', '2026-12-26')).toEqual([]);
	});
});

describe('Ferien nicht hinterlegt (Review W3)', () => {
	it('Lücke ab dem Tag nach den letzten hinterlegten Ferien', () => {
		expect(ferienLuecke([W, S], '2027-01-10', '2027-02-27')).toBe('2027-02-21');
		expect(ferienLuecke([W, S], '2027-01-10', '2027-02-20')).toBeUndefined();
		expect(ferienLuecke(OOE_FERIEN, '2028-08-27', '2028-12-25')).toBe('2028-09-11');
		expect(ferienLuecke([], '2027-01-10', '2027-02-27')).toBe('2027-01-10');
		expect(ferienLueckeText('2027-09-13')).toBe('Ab 13.9.2027 sind noch keine Ferien hinterlegt.');
	});
});

describe('Ferien-Abfrage: Sonntag davor/danach (P9f2c, Issue #145 Punkt 5)', () => {
	const sonntage = ['2027-02-07', '2027-02-14', '2027-02-21', '2027-02-28'];
	it('Mo–Sa-Ferien: Sonntag davor und danach, wenn dort ein Gottesdienst ist', () => {
		const wochen = abfrageWochenIm([S], sonntage, '2027-02-07', '2027-02-27');
		expect(ferienSonntage([S], wochen, sonntage)).toEqual([
			{ ferienId: 's', name: 'Semesterferien', davor: '2027-02-14', danach: '2027-02-21' }
		]);
	});
	it('ohne Gottesdienst an dem Sonntag kein Häkchen', () => {
		const wochen = abfrageWochenIm([S], [], '2027-02-07', '2027-02-27');
		expect(ferienSonntage([S], wochen, ['2027-02-21'])).toEqual([
			{ ferienId: 's', name: 'Semesterferien', danach: '2027-02-21' }
		]);
		expect(ferienSonntage([S], wochen, [])).toEqual([]);
	});
	it('ein Sonntag in den Ferien (Sa–So-Ferien) bekommt kein Häkchen, er gehört zur Ferienwoche', () => {
		// Sommer Sa 10.7.–So 12.9.2027: 11.7. und 12.9. sind Ferientage; davor 4.7., danach 19.9.
		const Sommer: Ferien = { id: 'so', name: 'Sommerferien', von: '2027-07-10', bis: '2027-09-12' };
		const tage = ['2027-07-04', '2027-07-11', '2027-09-12', '2027-09-19'];
		const wochen = abfrageWochenIm([Sommer], tage, '2027-07-04', '2027-09-18');
		expect(ferienSonntage([Sommer], wochen, tage)).toEqual([
			{ ferienId: 'so', name: 'Sommerferien', davor: '2027-07-04', danach: '2027-09-19' }
		]);
		// Liegt der Sonntag davor in anderen Ferien, fehlt das Häkchen.
		const vorher: Ferien = { id: 'v', name: 'Schulautonom', von: '2027-07-04', bis: '2027-07-04' };
		expect(ferienSonntage([Sommer, vorher], wochen, tage)[0].davor).toBeUndefined();
	});
	it('nur für Ferien mit gefragter Woche; schon in einer gefragten Woche enthalten: kein Häkchen', () => {
		expect(ferienSonntage([S], [], sonntage)).toEqual([]);
		// Teilwoche mit dem Sonntag selbst (Ostersonntag in den Ferien): dort kein „davor“.
		const O: Ferien = { id: 'o', name: 'Osterferien', von: '2027-03-20', bis: '2027-03-29' };
		const tage = ['2027-03-14', '2027-03-21', '2027-03-28', '2027-04-04'];
		const wochen = abfrageWochenIm([O], tage, '2027-03-14', '2027-04-03');
		expect(ferienSonntage([O], wochen, tage)).toEqual([
			{ ferienId: 'o', name: 'Osterferien', davor: '2027-03-14', danach: '2027-04-04' }
		]);
	});
});

/*
 * Vom BMB veröffentlicht (abgerufen 21.11.2026), Oberösterreich:
 * ferientermine_25_26 und ferientermine_26_27. Die Rechnung muss sie genau
 * treffen.
 */
const VEROEFFENTLICHT: Record<number, [string, string][]> = {
	2025: [
		['2025-10-27', '2025-10-31'],
		['2025-12-24', '2026-01-06'],
		['2026-02-16', '2026-02-21'],
		['2026-03-28', '2026-04-06'],
		['2026-05-23', '2026-05-25'],
		['2026-07-11', '2026-09-13']
	],
	2026: [
		['2026-10-27', '2026-10-31'],
		['2026-12-24', '2027-01-06'],
		['2027-02-15', '2027-02-20'],
		['2027-03-20', '2027-03-29'],
		['2027-05-15', '2027-05-17'],
		['2027-07-10', '2027-09-12']
	]
};

describe('OÖ-Ferien nach dem Schulzeitgesetz (jedes Jahr von selbst)', () => {
	it.each([2025, 2026])('trifft das veröffentlichte Schuljahr %i genau', (j) => {
		expect(ooeFerienImSchuljahr(j).map((f) => [f.von, f.bis])).toEqual(VEROEFFENTLICHT[j]);
	});
	it('2027/28 wie in den Ferienkalendern angekündigt', () => {
		expect(ooeFerienImSchuljahr(2027).map((f) => [f.name, f.von, f.bis])).toEqual([
			['Herbstferien', '2027-10-27', '2027-10-31'],
			['Weihnachtsferien', '2027-12-24', '2028-01-06'],
			['Semesterferien', '2028-02-21', '2028-02-26'],
			['Osterferien', '2028-04-08', '2028-04-17'],
			['Pfingstferien', '2028-06-03', '2028-06-05'],
			['Sommerferien', '2028-07-08', '2028-09-10']
		]);
	});
	it('voriges, laufendes und nächstes Schuljahr, ab 1. September weiter', () => {
		expect(schuljahrVon('2027-08-31')).toBe(2026);
		expect(schuljahrVon('2027-09-01')).toBe(2027);
		const ids = (heute: string) => ooeFerien(heute).map((f) => f.id);
		expect(ids('2026-11-22')[0]).toBe('ooe-2025-26-herbst');
		expect(ids('2026-11-22').at(-1)).toBe('ooe-2027-28-sommer');
		expect(ids('2030-10-01').at(-1)).toBe('ooe-2031-32-sommer');
		// Jedes Jahr gültig: Ferien liegen nicht verkehrt und folgen aufeinander.
		for (let j = 2025; j <= 2060; j++) {
			const liste = ooeFerienImSchuljahr(j);
			for (const f of liste) expect(ferienFehler(f), f.id).toBeNull();
			for (let i = 1; i < liste.length; i++) expect(liste[i].von > liste[i - 1].bis).toBe(true);
		}
	});
});
