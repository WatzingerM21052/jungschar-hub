/**
 * Kirchenjahr für den Minis-Plan (Rework P9c, Spez. §3): reine Logik ohne
 * Zustand. Jede Dienstwoche bekommt die Zeit ihres Sonntags, eine Ausgabe des
 * Plans ihren Titel aus den Zeiten ihrer Wochen.
 *
 * Grenzen nach dem römischen Kalender in Österreich (Erscheinung des Herrn
 * bleibt am 6.1.):
 * - Advent: 1. Adventsonntag (Sonntag zwischen 27.11. und 3.12.) bis 23.12.
 * - Weihnachtszeit: 24.12. bis einschließlich Taufe des Herrn (Sonntag nach
 *   dem 6.1.; ist der 6.1. ein Sonntag, der 13.1.).
 * - Fastenzeit: Aschermittwoch (Ostern − 46) bis Karsamstag.
 * - Osterzeit: Ostersonntag bis Samstag vor Pfingsten.
 * - Pfingsten: nur der Pfingstsonntag (Ostern + 49). Ab Pfingstmontag ist
 *   wieder Zeit im Jahreskreis (die Pfingstoktav gibt es seit 1969 nicht mehr).
 * - Sonst Zeit im Jahreskreis.
 */
import { tagPlus } from './dienstwochen';

export type Zeit = 'advent' | 'weihnachten' | 'jahreskreis' | 'fastenzeit' | 'ostern' | 'pfingsten';
export type LiturgischeFarbe = 'violett' | 'weiss' | 'gruen' | 'rot';

export const zeitName: Record<Zeit, string> = {
	advent: 'Advent',
	weihnachten: 'Weihnachtszeit',
	jahreskreis: 'Zeit im Jahreskreis',
	fastenzeit: 'Fastenzeit',
	ostern: 'Osterzeit',
	pfingsten: 'Pfingsten'
};

export const zeitKurz: Record<Zeit, string> = {
	advent: 'Advent',
	weihnachten: 'Weihnachten',
	jahreskreis: 'Jahreskreis',
	fastenzeit: 'Fastenzeit',
	ostern: 'Ostern',
	pfingsten: 'Pfingsten'
};

/** Rosa (Gaudete/Laetare) und Rot an Einzeltagen bleiben weg: Die Woche zeigt die Zeit. */
export const zeitFarbe: Record<Zeit, LiturgischeFarbe> = {
	advent: 'violett',
	weihnachten: 'weiss',
	jahreskreis: 'gruen',
	fastenzeit: 'violett',
	ostern: 'weiss',
	pfingsten: 'rot'
};

const zwei = (n: number) => String(n).padStart(2, '0');
const tag = (j: number, m: number, t: number) => `${j}-${zwei(m)}-${zwei(t)}`;
/** Wochentag (0 = Sonntag), ohne Zeitzonen-Falle. */
const wochentag = (iso: string) => new Date(`${iso}T12:00`).getDay();

/** Ostersonntag im gregorianischen Kalender (Meeus/Jones/Butcher), ISO-Tag. */
export function ostersonntag(jahr: number): string {
	const a = jahr % 19;
	const b = Math.floor(jahr / 100);
	const c = jahr % 100;
	const d = Math.floor(b / 4);
	const e = b % 4;
	const f = Math.floor((b + 8) / 25);
	const g = Math.floor((b - f + 1) / 3);
	const h = (19 * a + b - d - g + 15) % 30;
	const i = Math.floor(c / 4);
	const k = c % 4;
	const l = (32 + 2 * e + 2 * i - h - k) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const monat = Math.floor((h + l - 7 * m + 114) / 31);
	const t = ((h + l - 7 * m + 114) % 31) + 1;
	return tag(jahr, monat, t);
}

/** 1. Adventsonntag: der Sonntag zwischen 27.11. und 3.12. */
function ersterAdvent(jahr: number): string {
	const start = tag(jahr, 11, 27);
	return tagPlus(start, (7 - wochentag(start)) % 7);
}

/** Taufe des Herrn: der erste Sonntag nach dem 6.1. (ist der 6.1. ein Sonntag, der 13.1.). */
function taufeDesHerrn(jahr: number): string {
	const epiphanie = tag(jahr, 1, 6);
	return tagPlus(epiphanie, 7 - wochentag(epiphanie));
}

/** Die Zeit des Kirchenjahrs an diesem Tag (ISO-Tag). */
export function zeitAm(iso: string): Zeit {
	const t = iso.slice(0, 10);
	const jahr = Number(t.slice(0, 4));
	if (t <= taufeDesHerrn(jahr)) return 'weihnachten';
	if (t >= tag(jahr, 12, 24)) return 'weihnachten';
	if (t >= ersterAdvent(jahr)) return 'advent';
	const ostern = ostersonntag(jahr);
	const pfingsten = tagPlus(ostern, 49);
	if (t >= tagPlus(ostern, -46) && t < ostern) return 'fastenzeit';
	if (t >= ostern && t < pfingsten) return 'ostern';
	if (t === pfingsten) return 'pfingsten';
	return 'jahreskreis';
}

/** Die Zeit einer Dienstwoche: die ihres Sonntags (`beginn`). */
export const zeitDerWoche = (beginn: string): Zeit => zeitAm(beginn);

/**
 * Die Zeiten innerhalb einer Woche (Sonntag bis Samstag) mit ihren Tagen, in
 * zeitlicher Reihenfolge (P9c2, E-P9c2-1): Summe immer 7. Wechselt die Zeit
 * in der Woche (z. B. Advent → Weihnachtszeit am 24.12.), stehen zwei Einträge da.
 */
export function zeitenDerWoche(beginn: string): { zeit: Zeit; tage: number }[] {
	const teile: { zeit: Zeit; tage: number }[] = [];
	for (let i = 0; i < 7; i++) {
		const zeit = zeitAm(tagPlus(beginn, i));
		const letzter = teile.at(-1);
		if (letzter?.zeit === zeit) letzter.tage++;
		else teile.push({ zeit, tage: 1 });
	}
	return teile;
}

/**
 * Die Zeiten, die den Titel tragen, in zeitlicher Reihenfolge: nur Zeiten
 * mit mindestens 2 Wochen; außer dem Jahreskreis die zwei mit den meisten
 * Wochen (Gleichstand: die frühere). Leer heißt: Zeit im Jahreskreis.
 */
function titelZeiten(beginnTage: readonly string[]): Zeit[] {
	const zaehlung = new Map<Zeit, { anzahl: number; erste: number }>();
	[...beginnTage].sort().forEach((b, n) => {
		const z = zeitDerWoche(b);
		const da = zaehlung.get(z);
		if (da) da.anzahl++;
		else zaehlung.set(z, { anzahl: 1, erste: n });
	});
	return [...zaehlung]
		.filter(([z, { anzahl }]) => z !== 'jahreskreis' && anzahl >= 2)
		.sort(([, a], [, b]) => b.anzahl - a.anzahl || a.erste - b.erste)
		.slice(0, 2)
		.sort(([, a], [, b]) => a.erste - b.erste)
		.map(([z]) => z);
}

/** Der automatische Titel einer Ausgabe aus den Sonntagen ihrer Wochen. */
export function ausgabeTitel(beginnTage: readonly string[]): string {
	const zeiten = titelZeiten(beginnTage);
	if (zeiten.length === 0) return zeitName.jahreskreis;
	if (zeiten.length === 1) return zeitName[zeiten[0]];
	return zeiten.map((z) => zeitKurz[z]).join(' & ');
}

/** Die erste Zeit des Titels (Farbe und Motiv des Titelblatts). */
export function leitendeZeit(beginnTage: readonly string[]): Zeit {
	return titelZeiten(beginnTage)[0] ?? 'jahreskreis';
}
