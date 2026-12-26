/**
 * Erfundene Anmeldungen zu den Aktionen (Testversion). Die Anzahl stimmt mit
 * „angemeldet“ in aktionen.ts überein (Unit-Test). Allergien und Ernährung
 * sind erfunden und nur für die Küchenübersicht da. Bekannte Kinder
 * übernehmen Allergene und Ernährung von der Notfallkarte, aber nur mit
 * gültiger Einwilligung in Gesundheitsdaten (Spez. §4.5, Paket 4 Follow-up A),
 * siehe `allergeneFuerAnmeldung`/`ernaehrungFuerAnmeldung`.
 */
import type { AllergenId } from '../allergene';
import { gesundheitGueltig } from '../verwaltung/einwilligung';
import type { Kind } from '../verwaltung/modell';
import { startAktionen } from './aktionen';
import { startKinder, startVerwaltungsgruppen } from './verwaltung';

/**
 * Fester Schnappschuss-Stichtag für diese Testdaten (keine Zeitregel, darum
 * kein Parameter von außen nötig): Allergene bekannter Kinder zählen nur mit
 * gültiger Einwilligung in Gesundheitsdaten (Spez. §4.5, Paket 4 Follow-up A).
 */
const STICHTAG = '2026-10-13';

/**
 * Erfundene Vornamen, die in den Anmeldelisten als „Minis“ stehen. Bis P9a
 * kam die Liste aus dem alten Minis-Dienstplan; sie bleibt hier fest, damit
 * Anmeldungen und Küchenübersicht gleich bleiben.
 */
const minisVornamen = ['Elias', 'Hanna', 'Jonas', 'Leon', 'Mia', 'Paul', 'Sophie'];

/**
 * Allergene für eine Anmeldung (Küchenübersicht): Ein bekanntes Kind ohne
 * gültige Einwilligung in Gesundheitsdaten zeigt „keine Angaben“ (`[]`), nie
 * seine echten Allergene. Ein unbekanntes Kind bleibt beim erfundenen Muster.
 * Exportiert, damit die Gültigkeitsprüfung gezielt getestet werden kann.
 */
export function allergeneFuerAnmeldung(
	bekanntesKind: Kind | undefined,
	erfundenesMuster: AllergenId[]
): AllergenId[] {
	if (!bekanntesKind) return erfundenesMuster;
	return gesundheitGueltig(bekanntesKind.einwilligung, STICHTAG)
		? bekanntesKind.notfall.allergene
		: [];
}

export type Ernaehrung = 'alles' | 'vegetarisch' | 'vegan';

/**
 * Ernährung für eine Anmeldung (Küchenübersicht): wie `allergeneFuerAnmeldung`
 * ist auch die Ernährung Teil der Notfallkarte (Spez. §3) und zeigt sich bei
 * einem bekannten Kind nur mit gültiger Einwilligung in Gesundheitsdaten,
 * sonst `'alles'` (keine Angabe, nie 'vegetarisch'/'vegan'). 'vegetarisch'
 * und 'vegan' bleiben 1:1, alles andere (inkl. „isst alles“) wird zu 'alles'.
 */
export function ernaehrungFuerAnmeldung(
	bekanntesKind: Kind | undefined,
	erfundenesMuster: Ernaehrung
): Ernaehrung {
	if (!bekanntesKind) return erfundenesMuster;
	if (!gesundheitGueltig(bekanntesKind.einwilligung, STICHTAG)) return 'alles';
	const e = bekanntesKind.notfall.ernaehrung;
	return e === 'vegetarisch' ? 'vegetarisch' : e === 'vegan' ? 'vegan' : 'alles';
}

/** Alles, was eine Anmeldung von der Notfallkarte übernimmt. */
export function gesundheitFuerAnmeldung(
	kind: Kind | undefined,
	muster: { allergene: AllergenId[]; ernaehrung: Ernaehrung } = {
		allergene: [],
		ernaehrung: 'alles'
	}
): Pick<Anmeldung, 'allergene' | 'ernaehrung' | 'ohneAngabe' | 'hinweis'> {
	const da = !kind || gesundheitGueltig(kind.einwilligung, STICHTAG);
	return {
		allergene: allergeneFuerAnmeldung(kind, muster.allergene),
		ernaehrung: ernaehrungFuerAnmeldung(kind, muster.ernaehrung),
		ohneAngabe: !da,
		hinweis: da && !!(kind?.notfall.hinweis || kind?.notfall.medikamente)
	};
}

export type Anmeldung = {
	id: string;
	vorname: string;
	/** Bekannte Kinder tragen ihren Nachnamen, alle anderen einen erfundenen (Rework P10). */
	nachname: string;
	/** Nur bei Kindern aus den Gruppendaten: führt von den Personendetails ins Stammblatt (Rework P10). */
	kindId?: string;
	gruppe: string;
	/** Fester Platz oder Warteliste: wer über die Plätze der Aktion hinaus angemeldet ist, wartet. */
	status: PlatzStatus;
	allergene: AllergenId[];
	ernaehrung: Ernaehrung;
	/** Keine gültige Einwilligung: Allergien und Ernährung sind unbekannt, nicht „keine“. */
	ohneAngabe: boolean;
	/** Auf der Notfallkarte steht ein Hinweis oder Medikament. */
	hinweis: boolean;
};

export type PlatzStatus = 'angemeldet' | 'warteliste';

export const platzText: Record<PlatzStatus, string> = {
	angemeldet: 'Angemeldet',
	warteliste: 'Warteliste'
};

export const ernaehrungText: Record<Ernaehrung, string> = {
	alles: 'Isst alles',
	vegetarisch: 'Vegetarisch',
	vegan: 'Vegan'
};

/**
 * Erfundene Nachnamen für Anmeldungen ohne Kind in den Gruppendaten. Keiner
 * davon kommt in den Gruppendaten vor, damit niemand mit einem bekannten Kind
 * verwechselt wird.
 */
const erfundeneNachnamen = ['Aigner', 'Brunner', 'Reiter', 'Winkler', 'Schwarz', 'Fuchs', 'Koller'];

const namen = [
	'Lena',
	'Anna',
	'Ben',
	'Clara',
	'David',
	'Emma',
	'Felix',
	'Ida',
	'Jakob',
	'Lea',
	'Max',
	'Nora',
	'Jonas',
	'Mia',
	'Hanna',
	'Elias',
	'Sophie',
	'Paul',
	'Leon',
	'Marie',
	'Tobias',
	'Valentina',
	'Simon',
	'Laura',
	'Moritz',
	'Theresa',
	'Lukas',
	'Johanna'
];

// Feste, erfundene Muster: so sind die Daten bei jedem Laden gleich.
const allergenMuster: AllergenId[][] = [
	[],
	[],
	['G'],
	[],
	['H'],
	[],
	['A'],
	[],
	[],
	['E'],
	['C', 'G'],
	[]
];
const ernaehrungMuster: Ernaehrung[] = [
	'alles',
	'alles',
	'vegetarisch',
	'alles',
	'alles',
	'vegan',
	'alles'
];

function liste(
	aktionId: string,
	anzahl: number,
	plaetze: number,
	versatz: number,
	nurJungschar: boolean
): Anmeldung[] {
	return Array.from({ length: anzahl }, (_, i) => {
		const n = (i + versatz) % namen.length;
		const vorname = namen[n];
		// Bekannte Kinder: Gruppe und Allergien wie in den Gruppendaten (Notfallkarte).
		// Nur Kinder einer Jungschar-Gruppe (Minis wie Sophie und Elias bleiben erfunden).
		const bekannt = startKinder
			.filter((k) => startVerwaltungsgruppen.some((g) => g.id === k.gruppen[0]))
			.map((k) => ({
				gruppe: startVerwaltungsgruppen.find((g) => g.id === k.gruppen[0])?.name ?? 'ohne Gruppe',
				kind: k
			}))
			.find((x) => x.kind.vorname === vorname);
		return {
			id: `${aktionId}-${i + 1}`,
			vorname,
			nachname: bekannt?.kind.nachname ?? erfundeneNachnamen[n % erfundeneNachnamen.length],
			kindId: bekannt?.kind.id,
			status: i < plaetze ? 'angemeldet' : 'warteliste',
			gruppe:
				bekannt?.gruppe ??
				(!nurJungschar && minisVornamen.includes(vorname) ? 'Minis' : n % 2 ? 'Füchse' : 'Wichtel'),
			...gesundheitFuerAnmeldung(bekannt?.kind, {
				allergene: allergenMuster[n % allergenMuster.length],
				ernaehrung: ernaehrungMuster[(i + versatz) % ernaehrungMuster.length]
			})
		};
	});
}

const versatz: Record<string, number> = {
	herbstausflug: 0,
	'sternsingen-2027': 0,
	'lager-2027': 1
};

/** Aktion → Anmeldungen. Lena ist beim Herbstausflug und beim Sternsingen dabei, beim Lager noch nicht. */
export const anmeldungen: Record<string, Anmeldung[]> = Object.fromEntries(
	startAktionen.map((a) => [
		a.id,
		// Aktionen nur für Füchse und Wichtel: dort gibt es keine Minis-Gruppe.
		liste(a.id, a.angemeldet, a.plaetze, versatz[a.id] ?? 0, a.fuer.includes('Füchse und Wichtel'))
	])
);
