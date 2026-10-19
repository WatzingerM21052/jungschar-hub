/**
 * Erfundene Anmeldungen zu den Aktionen (Testversion). Die Anzahl stimmt mit
 * „angemeldet“ in aktionen.ts überein (Unit-Test). Allergien und Ernährung
 * sind erfunden und nur für die Küchenübersicht da. Bekannte Kinder übernehmen
 * ihre Ernährung von der Notfallkarte (`KindErnaehrung`): 'vegetarisch' und
 * 'vegan' 1:1, alles andere (inkl. „isst alles“) wird zu 'alles'.
 */
import type { AllergenId } from '../allergene';
import { gesundheitGueltig } from '../verwaltung/einwilligung';
import type { Kind } from '../verwaltung/modell';
import { aktionen } from './aktionen';
import { startKinder, startVerwaltungsgruppen } from './verwaltung';
import { minisDerGruppe } from './minis';

/**
 * Fester Schnappschuss-Stichtag für diese Testdaten (keine Zeitregel, darum
 * kein Parameter von außen nötig): Allergene bekannter Kinder zählen nur mit
 * gültiger Einwilligung in Gesundheitsdaten (Spez. §4.5, Paket 4 Follow-up A).
 */
const STICHTAG = '2026-10-13';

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

export type Anmeldung = {
	id: string;
	vorname: string;
	nachname?: string;
	gruppe: string;
	allergene: AllergenId[];
	ernaehrung: Ernaehrung;
};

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
			nachname: bekannt?.kind.nachname,
			gruppe:
				bekannt?.gruppe ??
				(!nurJungschar && minisDerGruppe.includes(vorname)
					? 'Minis'
					: n % 2
						? 'Füchse'
						: 'Wichtel'),
			allergene: allergeneFuerAnmeldung(bekannt?.kind, allergenMuster[n % allergenMuster.length]),
			// Bekannte Kinder: Ernährung wie auf der Notfallkarte, sonst das erfundene Muster.
			ernaehrung: bekannt
				? bekannt.kind.notfall.ernaehrung === 'vegetarisch'
					? 'vegetarisch'
					: bekannt.kind.notfall.ernaehrung === 'vegan'
						? 'vegan'
						: 'alles'
				: ernaehrungMuster[(i + versatz) % ernaehrungMuster.length]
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
	aktionen.map((a) => [
		a.id,
		// Aktionen nur für Füchse und Wichtel: dort gibt es keine Minis-Gruppe.
		liste(a.id, a.angemeldet, versatz[a.id] ?? 0, a.fuer.includes('Füchse und Wichtel'))
	])
);
