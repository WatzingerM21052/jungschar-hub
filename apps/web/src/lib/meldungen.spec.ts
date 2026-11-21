import { describe, expect, it } from 'vitest';
import {
	AUFBEWAHRUNG_TAGE,
	artIcon,
	artReihenfolge,
	artText,
	artenFuer,
	aufgabeAlsMeldung,
	filtern,
	gelesenSchluessel,
	hatUngelesene,
	istUngelesen,
	relativeZeit,
	zusammenfuehren,
	type GespeicherteMeldung,
	type Meldung
} from './meldungen';
import { formatTag } from './format';
import { icons } from './icons';

/*
 * Glocke (Rework P5, Spez. §4.1): reine Logik. `jetzt` kommt immer von
 * außen, lokale Konstruktoren statt `Z`-Zeiten, damit „gleicher Tag“ in
 * jeder Zeitzone stimmt.
 */
const jetzt = new Date(2026, 10, 9, 12, 0); // Mo., 9. Nov. 2026, 12:00 lokal
const MIN = 60_000;
const TAG = 864e5;
const vor = (ms: number) => new Date(jetzt.getTime() - ms).toISOString();

const gespeichert = (
	id: string,
	an: string[],
	zeit: string,
	von?: string,
	art: Meldung['art'] = 'termin'
): GespeicherteMeldung => ({ id, art, text: `Text ${id}`, pfad: '/kalender', zeit, an, von });

describe('zusammenfuehren', () => {
	it('nimmt gespeicherte nur für die eigenen Kennungen und ohne eigene Auslöser', () => {
		const liste = zusammenfuehren(
			[
				gespeichert('a', ['k-familie-berger'], vor(MIN)),
				gespeichert('b', ['k-sophie'], vor(MIN)),
				gespeichert('c', ['k-familie-huber', 'k-familie-berger'], vor(MIN), 'p-katrin'),
				gespeichert('d', ['k-familie-huber'], vor(MIN), 'p-katrin')
			],
			[],
			['k-familie-berger'],
			jetzt
		);
		expect(liste.map((m) => m.id)).toEqual(['a', 'c']);
		// Für Katrin (Leitung und Elternteil von Ben) zählt ihr eigener Auslöser nicht.
		expect(
			zusammenfuehren(
				[gespeichert('d', ['k-familie-huber'], vor(MIN), 'p-katrin')],
				[],
				['p-katrin', 'k-familie-huber'],
				jetzt
			)
		).toEqual([]);
	});

	it('P9f2b K7: mit `bis` nur bis einschließlich diesem Tag', () => {
		const m = (bis: string) => ({ ...gespeichert('f', ['k-sophie'], vor(MIN)), bis });
		expect(zusammenfuehren([m('2026-11-09')], [], ['k-sophie'], jetzt)).toHaveLength(1);
		expect(zusammenfuehren([m('2026-11-08')], [], ['k-sophie'], jetzt)).toEqual([]);
	});

	it('gibt Meldungen ohne Empfänger- und Auslöserfelder zurück', () => {
		const [m] = zusammenfuehren(
			[gespeichert('a', ['k-sophie'], vor(MIN), 'p-katrin')],
			[],
			['k-sophie'],
			jetzt
		);
		expect(m).toEqual({
			id: 'a',
			art: 'termin',
			text: 'Text a',
			pfad: '/kalender',
			zeit: vor(MIN)
		});
	});

	it('genau 30 Tage bleibt, 30 Tage und 1 Minute fällt weg (auch abgeleitete)', () => {
		expect(AUFBEWAHRUNG_TAGE).toBe(30);
		const liste = zusammenfuehren(
			[
				gespeichert('genau', ['k'], vor(30 * TAG)),
				gespeichert('zu-alt', ['k'], vor(30 * TAG + MIN))
			],
			[
				{ id: 'abg-alt', art: 'info', text: 'x', pfad: '/', zeit: vor(31 * TAG) },
				{ id: 'abg', art: 'info', text: 'x', pfad: '/', zeit: vor(TAG) }
			],
			['k'],
			jetzt
		);
		expect(liste.map((m) => m.id)).toEqual(['abg', 'genau']);
	});

	it('sortiert neueste zuerst, bei gleicher Zeit in Eingabereihenfolge', () => {
		const liste = zusammenfuehren(
			[gespeichert('alt', ['k'], vor(2 * TAG)), gespeichert('gleich1', ['k'], vor(MIN))],
			[
				{ id: 'gleich2', art: 'aufgabe', text: 'x', pfad: '/', zeit: vor(MIN) },
				{ id: 'neu', art: 'aufgabe', text: 'x', pfad: '/', zeit: vor(0) }
			],
			['k'],
			jetzt
		);
		expect(liste.map((m) => m.id)).toEqual(['neu', 'gleich1', 'gleich2', 'alt']);
	});

	it('nimmt gleiche IDs nur einmal (die erste)', () => {
		const liste = zusammenfuehren(
			[gespeichert('x', ['k'], vor(MIN)), gespeichert('x', ['k'], vor(2 * MIN))],
			[{ id: 'x', art: 'info', text: 'später', pfad: '/', zeit: vor(0) }],
			['k'],
			jetzt
		);
		expect(liste).toHaveLength(1);
		expect(liste[0].text).toBe('Text x');
	});
});

describe('Gelesen, Arten und Filter', () => {
	const liste: Meldung[] = [
		{ id: 'a', art: 'termin', text: 'a', pfad: '/', zeit: vor(0) },
		{ id: 'b', art: 'aufgabe', text: 'b', pfad: '/', zeit: vor(MIN) },
		{ id: 'c', art: 'termin', text: 'c', pfad: '/', zeit: vor(2 * MIN) },
		{ id: 'd', art: 'anfrage', text: 'd', pfad: '/', zeit: vor(3 * MIN) }
	];

	it('istUngelesen und hatUngelesene', () => {
		expect(istUngelesen(liste[0], [])).toBe(true);
		expect(istUngelesen(liste[0], ['a'])).toBe(false);
		expect(hatUngelesene(liste, ['a', 'b', 'c'])).toBe(true);
		expect(hatUngelesene(liste, ['a', 'b', 'c', 'd'])).toBe(false);
		expect(hatUngelesene([], [])).toBe(false);
	});

	it('artenFuer: nur vorkommende Arten in fester Reihenfolge', () => {
		expect(artReihenfolge).toEqual(['aufgabe', 'info', 'termin', 'minis', 'anfrage']);
		expect(artenFuer(liste)).toEqual(['aufgabe', 'termin', 'anfrage']);
		expect(artenFuer([])).toEqual([]);
	});

	it('filtern nach Ungelesen, Art und beidem', () => {
		const ids = (l: Meldung[]) => l.map((m) => m.id);
		expect(ids(filtern(liste, ['a'], false, null))).toEqual(['a', 'b', 'c', 'd']);
		expect(ids(filtern(liste, ['a'], true, null))).toEqual(['b', 'c', 'd']);
		expect(ids(filtern(liste, ['a'], false, 'termin'))).toEqual(['a', 'c']);
		expect(ids(filtern(liste, ['a'], true, 'termin'))).toEqual(['c']);
		expect(ids(filtern(liste, ['a', 'c'], true, 'termin'))).toEqual([]);
	});
});

describe('relativeZeit', () => {
	const lokal = (...t: [number, number, number, number, number]) => new Date(...t).toISOString();

	it('gerade eben unter einer Minute (auch knapp in der Zukunft)', () => {
		expect(relativeZeit(vor(0), jetzt)).toBe('gerade eben');
		expect(relativeZeit(vor(59_000), jetzt)).toBe('gerade eben');
		expect(relativeZeit(vor(-5_000), jetzt)).toBe('gerade eben');
	});

	it('Minuten unter einer Stunde', () => {
		expect(relativeZeit(vor(MIN), jetzt)).toBe('vor 1 Min.');
		expect(relativeZeit(vor(5 * MIN), jetzt)).toBe('vor 5 Min.');
		expect(relativeZeit(vor(59 * MIN), jetzt)).toBe('vor 59 Min.');
	});

	it('Stunden am selben Kalendertag', () => {
		expect(relativeZeit(vor(60 * MIN), jetzt)).toBe('vor 1 Std.');
		expect(relativeZeit(lokal(2026, 10, 9, 0, 5), jetzt)).toBe('vor 11 Std.');
	});

	it('gestern am Vortag, auch kurz vor Mitternacht', () => {
		expect(relativeZeit(lokal(2026, 10, 8, 23, 50), jetzt)).toBe('gestern');
		expect(relativeZeit(lokal(2026, 10, 8, 0, 1), jetzt)).toBe('gestern');
		// Kurz nach Mitternacht: weniger als eine Stunde, trotzdem Minuten.
		const frueh = new Date(2026, 10, 9, 0, 20);
		expect(relativeZeit(lokal(2026, 10, 8, 23, 50), frueh)).toBe('vor 30 Min.');
		expect(relativeZeit(lokal(2026, 10, 8, 22, 0), frueh)).toBe('gestern');
	});

	it('sonst der Tag wie formatTag', () => {
		const alt = lokal(2026, 10, 3, 10, 0);
		expect(relativeZeit(alt, jetzt)).toBe(formatTag(alt));
		expect(relativeZeit(alt, jetzt)).toMatch(/^Di\., 3\. Nov/);
	});
});

describe('Icons der Glocke (Spez. §3.3)', () => {
	it('Glocke und die fünf Arten haben verschiedene Glyphen, jede Art ihr Icon', () => {
		const namen = ['bell' as const, ...artReihenfolge.map((a) => artIcon[a])];
		const glyphen = namen.map((n) => JSON.stringify(icons[n]));
		expect(new Set(glyphen).size).toBe(namen.length);
		for (const art of artReihenfolge) expect(artText[art]).toBeTruthy();
		// Termine: neutrales Kalender-Icon, nicht „abgesagt“ (Review Klein 7).
		expect(artIcon.termin).toBe('calendar-days');
	});
});

describe('aufgabeAlsMeldung und Anzahl (Review W2)', () => {
	const mit = (text: string) =>
		aufgabeAlsMeldung({ id: 'anwesenheit', text, pfad: '/leitung/gruppe' }, 'aufgabe', vor(0));

	it('ID ohne Text, die Anzahl kommt aus dem Text', () => {
		expect(mit('Anwesenheit für 3 Gruppenstunden eintragen')).toEqual({
			id: 'aufgabe:anwesenheit',
			art: 'aufgabe',
			text: 'Anwesenheit für 3 Gruppenstunden eintragen',
			pfad: '/leitung/gruppe',
			zeit: vor(0),
			anzahl: 3
		});
		expect(mit('Notfallkarte von Jonas ausfüllen').anzahl).toBeUndefined();
	});

	it('gelesen mit Anzahl: sinkt sie, bleibt es gelesen; steigt sie, wieder ungelesen', () => {
		const drei = mit('Anwesenheit für 3 Gruppenstunden eintragen');
		expect(gelesenSchluessel(drei)).toBe('aufgabe:anwesenheit@3');
		const gelesen = [gelesenSchluessel(drei)];
		expect(istUngelesen(drei, gelesen)).toBe(false);
		expect(istUngelesen(mit('Anwesenheit für 2 Gruppenstunden eintragen'), gelesen)).toBe(false);
		expect(istUngelesen(mit('Anwesenheit für 4 Gruppenstunden eintragen'), gelesen)).toBe(true);
		expect(istUngelesen(drei, [])).toBe(true);
	});

	it('ohne Anzahl gilt die ID', () => {
		const m = mit('Notfallkarte von Jonas ausfüllen');
		expect(gelesenSchluessel(m)).toBe('aufgabe:anwesenheit');
		expect(istUngelesen(m, ['aufgabe:anwesenheit'])).toBe(false);
	});
});
