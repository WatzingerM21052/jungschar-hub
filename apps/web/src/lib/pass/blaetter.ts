/**
 * Abenteuer-Pass in Blättern (Pass-Rework 12.12.): Heft, Aufnähertuch und
 * Album zeigen die Abzeichen je Jungscharjahr auf Blättern zu wenigen Plätzen.
 * Hier steckt nur die Aufteilung, damit alle drei Ansichten mit 0 bis
 * 100 000 Abzeichen gleich funktionieren (Regel „jede Größe passt“): Gezeichnet
 * wird immer nur ein Blatt, Jahr, Blatt und Suche führen überall hin.
 *
 * Bewusst ohne Zähler (Brief §11.4): Es gibt keine Gesamtzahl, nur Jahre und
 * Blätter innerhalb eines Jahres.
 */

import { jahreszeit, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

export type PassAbzeichen = {
	id: string;
	titel: string;
	/** Wann das Abzeichen vergeben wurde (ISO-Tag). */
	datum: string;
	/** Kurzer Erinnerungssatz, z. B. „Beim Sternsingen dabei“. */
	wofuer: string;
	/** Längere Beschreibung aus dem Katalog (für den Dialog). */
	beschreibung?: string;
	/** Bild des Aufnähers, sonst nach id. */
	motiv?: string;
};

/** Wessen Pass: Vorname, Farbe des Kindes und Gruppen als Text („Füchse + Minis“). */
export type PassKind = { vorname: string; farbe: string; gruppen: string };

/** Deutscher Genitiv: „Lenas“, aber „Jonas’“ (Name endet auf s, ß, x, z). */
export const wessenVon = (name: string) => (/[sßxz]$/i.test(name) ? `${name}’` : `${name}s`);

export type PassBlatt = {
	/** Startjahr des Jungscharjahrs (September), z. B. 2025 für 2025/26. */
	jahr: number;
	/** Blatt innerhalb des Jahres, ab 0. */
	nr: number;
	/** Wie viele Blätter das Jahr hat. */
	imJahr: number;
	abzeichen: PassAbzeichen[];
	/** Ein freier Platz „noch frei“ am Ende (nur auf dem neuesten Blatt, wenn Platz ist). */
	frei: boolean;
};

/** Jungscharjahr eines Tages: ab 1. September zählt das neue Jahr. */
export function jungscharjahr(iso: string): number {
	const jahr = Number(iso.slice(0, 4));
	return Number(iso.slice(5, 7)) >= 9 ? jahr : jahr - 1;
}

/** „2025/26“ */
export function jahrText(jahr: number): string {
	return `${jahr}/${String((jahr + 1) % 100).padStart(2, '0')}`;
}

/** Ohne weiches Trennzeichen (für Vorlesen, Suche und Überschriften). */
export const ohneTrenner = (text: string) => text.replaceAll('­', '');

const aelterZuerst = (a: PassAbzeichen, b: PassAbzeichen) =>
	a.datum.localeCompare(b.datum) || a.titel.localeCompare(b.titel, 'de');

/**
 * Teilt die Abzeichen in Blätter: ältestes zuerst, je Jungscharjahr neue
 * Blätter zu höchstens `proBlatt` Plätzen. Liegt das aktuelle Jahr nach dem
 * letzten Abzeichen (oder gibt es keines), steht am Ende ein leeres Blatt
 * dieses Jahres mit dem freien Platz.
 */
export function passBlaetter(
	abzeichen: readonly PassAbzeichen[],
	proBlatt: number,
	heute: string,
	{ frei = true }: { frei?: boolean } = {}
): PassBlatt[] {
	const plaetze = Math.max(1, Math.floor(proBlatt));
	const nachJahr = new Map<number, PassAbzeichen[]>();
	for (const a of [...abzeichen].sort(aelterZuerst)) {
		const j = jungscharjahr(a.datum);
		const liste = nachJahr.get(j);
		if (liste) liste.push(a);
		else nachJahr.set(j, [a]);
	}
	const blaetter: PassBlatt[] = [];
	for (const [jahr, liste] of nachJahr) {
		const imJahr = Math.ceil(liste.length / plaetze);
		for (let nr = 0; nr < imJahr; nr++) {
			blaetter.push({
				jahr,
				nr,
				imJahr,
				abzeichen: liste.slice(nr * plaetze, (nr + 1) * plaetze),
				frei: false
			});
		}
	}
	// Gefiltert gibt es keinen freien Platz: er gehört zum ganzen Pass.
	if (!frei) return blaetter;
	const jetzt = jungscharjahr(heute);
	const letztes = blaetter.at(-1);
	if (!letztes || letztes.jahr < jetzt) {
		blaetter.push({ jahr: jetzt, nr: 0, imJahr: 1, abzeichen: [], frei: true });
	} else if (letztes.abzeichen.length < plaetze) {
		letztes.frei = true;
	}
	return blaetter;
}

/** Index des Blatts, auf dem das Abzeichen steht (sonst -1). */
export function blattMit(blaetter: readonly PassBlatt[], id: string): number {
	return blaetter.findIndex((b) => b.abzeichen.some((a) => a.id === id));
}

/** Erstes Blatt eines Jungscharjahrs (sonst -1). */
export function erstesBlatt(blaetter: readonly PassBlatt[], jahr: number): number {
	return blaetter.findIndex((b) => b.jahr === jahr);
}

/** Alle Jungscharjahre der Blätter, ältestes zuerst. */
export function passJahre(blaetter: readonly PassBlatt[]): number[] {
	return [...new Set(blaetter.map((b) => b.jahr))];
}

/**
 * Höchstens `n` Jahre rund um das offene (jede Größe passt, auch nach 100
 * Jahren): Lesezeichen und Jahresbänder zeigen nur dieses Fenster, alle Jahre
 * bleiben über die Jahr-Auswahl der Leiste erreichbar.
 */
export function jahresFenster(
	jahre: readonly number[],
	offen: number | undefined,
	n: number
): number[] {
	if (jahre.length <= n) return [...jahre];
	const pos = Math.max(0, offen === undefined ? jahre.length - 1 : jahre.indexOf(offen));
	const start = Math.min(Math.max(0, pos - Math.floor(n / 2)), jahre.length - n);
	return jahre.slice(start, start + n);
}

const datumLang = new Intl.DateTimeFormat('de-AT', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
/** „26. September 2026“ */
export const tagLang = (iso: string) => datumLang.format(new Date(iso + 'T12:00'));

const MONATE = ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'];
/** Stempel-Datum „26 SEP 2026“ */
export function stempelDatum(iso: string): string {
	return `${iso.slice(8, 10)} ${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

/**
 * Einträge für die Abzeichen-Suche (Auswahlfeld): je Abzeichen „Titel ·
 * Datum“, nach Jungscharjahren gruppiert, neueste zuerst.
 */
export function suchEintraege(
	abzeichen: readonly PassAbzeichen[]
): { id: string; wert: string; gruppe: string }[] {
	return [...abzeichen]
		.sort((a, b) => aelterZuerst(b, a))
		.map((a) => ({
			id: a.id,
			wert: `${ohneTrenner(a.titel)} · ${tagLang(a.datum)}`,
			gruppe: `Jungscharjahr ${jahrText(jungscharjahr(a.datum))}`
		}));
}

/** Abzeichen aus den letzten 30 Tagen tragen „Neu“ (User 28.11.). */
export const NEU_TAGE = 30;
export function neuAb(jetzt: Date): string {
	const d = new Date(jetzt);
	d.setDate(d.getDate() - NEU_TAGE);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Leicht unterschiedliche Neigung je Platz, damit es wie aufgenäht wirkt. */
export function neigung(i: number): number {
	return [-4, 3, -2, 5, -3, 2, -5, 4][i % 8];
}

/*
 * Filter (User 8.12. und 12.12.): Jungscharjahr, Jahreszeit und Monat, in allen
 * Pass-Ansichten gleich. Wahlmöglichkeiten, bei denen nichts herauskäme, sind
 * gesperrt; so führt ein Filter nie ins Leere.
 */
export type PassFilter = {
	jahr: number | null;
	zeit: Jahreszeit | null;
	/** Monat, 0 = Jänner. */
	monat: number | null;
};
export const OHNE_FILTER: PassFilter = { jahr: null, zeit: null, monat: null };
export const istGefiltert = (f: PassFilter) =>
	f.jahr !== null || f.zeit !== null || f.monat !== null;

/** Monat (0 = Jänner) eines ISO-Tags. */
export const monatVon = (iso: string) => Number(iso.slice(5, 7)) - 1;
/** Jahreszeit eines ISO-Tags. */
export const zeitVon = (iso: string) => jahreszeit(monatVon(iso));

export function passtZu(a: PassAbzeichen, f: PassFilter): boolean {
	return (
		(f.jahr === null || jungscharjahr(a.datum) === f.jahr) &&
		(f.zeit === null || zeitVon(a.datum) === f.zeit) &&
		(f.monat === null || monatVon(a.datum) === f.monat)
	);
}

export function filtern(abzeichen: readonly PassAbzeichen[], f: PassFilter): PassAbzeichen[] {
	return istGefiltert(f) ? abzeichen.filter((a) => passtZu(a, f)) : [...abzeichen];
}

/** Jahreszeiten in der gewohnten Reihenfolge (User 12.12., nicht nach Jungscharjahr). */
export const ZEITEN_JAHR: Jahreszeit[] = ['fruehling', 'sommer', 'herbst', 'winter'];
/** Monate in Kalenderfolge, Jänner bis Dezember (wie die Jahreszeiten). */
export const MONATE_JAHR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/**
 * Was sich noch wählen lässt: je Filter die Werte, die zusammen mit den
 * anderen gesetzten Filtern mindestens ein Abzeichen ergeben.
 */
export function filterMoeglich(
	abzeichen: readonly PassAbzeichen[],
	f: PassFilter
): { jahre: number[]; zeiten: Set<Jahreszeit>; monate: Set<number> } {
	const jahre = new Set<number>();
	const zeiten = new Set<Jahreszeit>();
	const monate = new Set<number>();
	for (const a of abzeichen) {
		if (passtZu(a, { ...f, jahr: null })) jahre.add(jungscharjahr(a.datum));
		if (passtZu(a, { ...f, zeit: null })) zeiten.add(zeitVon(a.datum));
		if (passtZu(a, { ...f, monat: null })) monate.add(monatVon(a.datum));
	}
	return { jahre: [...jahre].sort((x, y) => y - x), zeiten, monate };
}
