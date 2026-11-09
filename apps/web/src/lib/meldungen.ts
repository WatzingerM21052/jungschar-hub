/**
 * Meldungen der Glocke (Rework P5, Spez. §4.1): reine Funktionen ohne
 * Zustand. `jetzt` kommt immer von außen, damit alles ohne Uhr testbar ist.
 * Gespeicherte Meldungen (Neues) und abgeleitete (Aufgaben, Infos) werden
 * zusammengeführt; was älter als 30 Tage ist, erscheint nicht mehr.
 */
import { formatTag } from './format';
import type { IconName } from './icons';

export type MeldungsArt = 'aufgabe' | 'info' | 'termin' | 'minis' | 'anfrage';

export type Meldung = {
	/** Stabil, z. B. `info:<infoId>` oder `termin:<terminId>:abgesagt`. */
	id: string;
	art: MeldungsArt;
	text: string;
	/** App-Pfad ohne Basis, z. B. '/mehr/infos#i-3'. */
	pfad: string;
	/** ISO-Zeitpunkt. */
	zeit: string;
};

/** Gespeicherte Meldung: an wen (Benutzerkennungen) und wer sie ausgelöst hat. */
export type GespeicherteMeldung = Meldung & { an: string[]; von?: string };

/** Meldungen älter als so viele Tage erscheinen nicht (Spez. §1, Nr. 5). */
export const AUFBEWAHRUNG_TAGE = 30;

const TAG_MS = 864e5;

/** Reihenfolge der Arten im Auswahlfeld „Art“. */
export const artReihenfolge: MeldungsArt[] = ['aufgabe', 'info', 'termin', 'minis', 'anfrage'];

/** Name der Art im Auswahlfeld (Spez. §3.3). */
export const artText: Record<MeldungsArt, string> = {
	aufgabe: 'Aufgaben',
	info: 'Infos',
	termin: 'Termine & Aktionen',
	minis: 'Minis',
	anfrage: 'Anfragen'
};

/** Icon je Art, jedes nur einmal und keins wie die Glocke (`bell`, Spez. §3.3). */
export const artIcon: Record<MeldungsArt, IconName> = {
	aufgabe: 'list-checks',
	info: 'megaphone',
	termin: 'calendar-x',
	minis: 'minis',
	anfrage: 'inbox'
};

/**
 * Gespeicherte und abgeleitete Meldungen für die Kennungen eines
 * Benutzerkontos: gespeicherte nur, wenn sie an eine der `kennungen` gehen
 * und nicht von einer davon ausgelöst wurden (keine Meldung an sich selbst).
 * Älter als 30 Tage fällt weg, gleiche IDs nur einmal (die erste), neueste
 * zuerst, bei gleicher Zeit in Eingabereihenfolge.
 */
export function zusammenfuehren(
	gespeichert: GespeicherteMeldung[],
	abgeleitet: Meldung[],
	kennungen: string[],
	jetzt: Date
): Meldung[] {
	const grenze = jetzt.getTime() - AUFBEWAHRUNG_TAGE * TAG_MS;
	const eigene = gespeichert
		.filter((g) => g.an.some((k) => kennungen.includes(k)))
		.filter((g) => !g.von || !kennungen.includes(g.von))
		.map(({ id, art, text, pfad, zeit }) => ({ id, art, text, pfad, zeit }));
	const gesehen = new Set<string>();
	return [...eigene, ...abgeleitet]
		.filter((m) => Date.parse(m.zeit) >= grenze)
		.filter((m) => !gesehen.has(m.id) && !!gesehen.add(m.id))
		.map((m, i) => ({ m, i, t: Date.parse(m.zeit) }))
		.sort((a, b) => b.t - a.t || a.i - b.i)
		.map(({ m }) => m);
}

export function istUngelesen(m: Meldung, gelesen: string[]): boolean {
	return !gelesen.includes(m.id);
}

export function hatUngelesene(liste: Meldung[], gelesen: string[]): boolean {
	return liste.some((m) => istUngelesen(m, gelesen));
}

/** Die Arten, die in der Liste vorkommen, in `artReihenfolge`. */
export function artenFuer(liste: Meldung[]): MeldungsArt[] {
	return artReihenfolge.filter((art) => liste.some((m) => m.art === art));
}

/** Filter der Glocke: nur Ungelesene und/oder eine Art (`null` = alle Arten). */
export function filtern(
	liste: Meldung[],
	gelesen: string[],
	nurUngelesen: boolean,
	art: MeldungsArt | null
): Meldung[] {
	return liste.filter(
		(m) => (!nurUngelesen || istUngelesen(m, gelesen)) && (art === null || m.art === art)
	);
}

const tagBeginn = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * „gerade eben“, „vor 5 Min.“, „vor 2 Std.“ (gleicher Kalendertag),
 * „gestern“, sonst der Tag wie `formatTag` („Di., 3. Nov.“). Lokale Zeit wie
 * der Rest der App. Leicht in der Zukunft (Uhren) gilt als „gerade eben“.
 */
export function relativeZeit(zeit: string, jetzt: Date): string {
	const t = new Date(zeit);
	const diff = jetzt.getTime() - t.getTime();
	if (diff < 60_000) return 'gerade eben';
	if (diff < 3_600_000) return `vor ${Math.floor(diff / 60_000)} Min.`;
	const heute = tagBeginn(jetzt);
	if (t.getTime() >= heute) return `vor ${Math.floor(diff / 3_600_000)} Std.`;
	const gestern = tagBeginn(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - 1));
	if (t.getTime() >= gestern) return 'gestern';
	return formatTag(zeit);
}

/**
 * Eine Aufgabe aus „Bitte erledigen“ als Meldung. Die ID enthält den Text:
 * Ändert sich der Text (z. B. die Anzahl), gilt die Meldung als neu.
 */
export function aufgabeAlsMeldung(
	a: { id: string; text: string; pfad: string },
	art: MeldungsArt,
	zeit: string
): Meldung {
	return { id: `aufgabe:${a.id}:${a.text}`, art, text: a.text, pfad: a.pfad, zeit };
}
