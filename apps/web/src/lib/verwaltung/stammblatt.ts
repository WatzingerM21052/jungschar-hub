/**
 * Reine Hilfen für das Stammblatt (Spez. §3). Der Stichtag kommt immer von
 * außen, damit alles ohne Uhrzeit testbar ist.
 */
import { allergenName, type AllergenId } from '../allergene';
import type { IconName } from '../icons';
import type { Aenderung, ErlaubnisId, Erlaubnisse, Kind, Kontaktperson, Vorschlag } from './modell';

export const HINWEIS_MAX = 200;
/** So viele Personen dürfen höchstens abholen. */
export const ABHOLER_MAX = 10;
/** Was die Familie im Stammblatt einträgt, am Server ein Stück (Entscheidung 0040). */
export type Abholplan = { erlaubnisse: Erlaubnisse; abholung: Kontaktperson[] };

/**
 * Reihenfolge = Anzeige im Raster. „Fotos“ ist seit der Design-Runde D2 keine
 * Erlaubnis mehr, sondern die Foto-Zustimmung (`verwaltung/fotos.ts`).
 * `icon`: Line-Icon aus `lib/icons.ts` (Rework P1, statt Emoji).
 */
export const erlaubnisKatalog: { id: ErlaubnisId; label: string; kurz: string; icon: IconName }[] =
	[
		{ id: 'alleinHeim', label: 'Allein heimgehen', kurz: 'Allein heim', icon: 'footprints' },
		{ id: 'privatauto', label: 'Mitfahren im Privatauto', kurz: 'Privatauto', icon: 'car' },
		{ id: 'kleingruppe', label: 'Kleingruppe ohne Leitung', kurz: 'Kleingruppe', icon: 'users' },
		{ id: 'rad', label: 'Mit dem Rad', kurz: 'Rad', icon: 'bike' },
		{ id: 'schwimmen', label: 'Schwimmen', kurz: 'Schwimmen', icon: 'waves' },
		{
			id: 'ersteHilfe',
			label: 'Zecken, Pflaster, Sonnencreme',
			kurz: 'Erste Hilfe',
			icon: 'bandage'
		}
	];

const monate = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];

export function alterAm(geburtsdatum: string, stichtag: string): number {
	const [gj, gm, gt] = geburtsdatum.split('-').map(Number);
	const [sj, sm, st] = stichtag.split('-').map(Number);
	const hatteGeburtstag = sm > gm || (sm === gm && st >= gt);
	return sj - gj - (hatteGeburtstag ? 0 : 1);
}

export function geburtstagText(geburtsdatum: string): string {
	const [, m, t] = geburtsdatum.split('-').map(Number);
	return `${t}. ${monate[m - 1]}`;
}

/**
 * Unterzeile des Stammblatts, gleich für Familie und Leitung (Paket 5,
 * 30.11.): „8 Jahre · Geburtstag 15. März · Füchse“.
 */
export function kindUntertitel(
	geburtsdatum: string | undefined,
	stichtag: string,
	gruppen: readonly string[]
): string {
	const alter = geburtsdatum
		? `${alterAm(geburtsdatum, stichtag)} Jahre · Geburtstag ${geburtstagText(geburtsdatum)}`
		: 'Alter offen';
	return `${alter} · ${gruppen.length ? gruppen.join(', ') : 'ohne Gruppe'}`;
}

export function datumText(datum: string): string {
	const [j, m, t] = datum.split('-');
	return `${t}.${m}.${j}`;
}

export function erlaubnisStand(e: Erlaubnisse): { ja: number; nein: number; offen: number } {
	let ja = 0;
	let nein = 0;
	for (const { id } of erlaubnisKatalog) {
		if (e[id] === true) ja++;
		else if (e[id] === false) nein++;
	}
	return { ja, nein, offen: erlaubnisKatalog.length - ja - nein };
}

export function aenderungAnwenden(kind: Kind, a: Aenderung): void {
	if (a.bereich === 'erlaubnis') {
		kind.erlaubnisse[a.erlaubnis] = a.wert;
		return;
	}
	const liste = kind.notfall.allergene;
	if (a.hinzufuegen) {
		if (!liste.includes(a.allergen)) liste.push(a.allergen);
	} else {
		kind.notfall.allergene = liste.filter((x) => x !== a.allergen);
	}
}

export type Feld =
	{ bereich: 'allergie'; allergen: AllergenId } | { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId };

/** Jetziger Stand eines Feldes: bei Allergien, ob das Allergen da ist; bei Erlaubnissen der Wert. */
export function feldWert(kind: Kind, feld: Feld): boolean | undefined {
	return feld.bereich === 'allergie'
		? kind.notfall.allergene.includes(feld.allergen)
		: kind.erlaubnisse[feld.erlaubnis];
}

export function vorschlagFuer(kind: Pick<Kind, 'vorschlaege'>, feld: Feld): Vorschlag | undefined {
	return [...kind.vorschlaege].reverse().find((v) => {
		const a = v.aenderung;
		if (a.bereich !== feld.bereich) return false;
		return a.bereich === 'allergie'
			? a.allergen === (feld as { allergen: AllergenId }).allergen
			: a.erlaubnis === (feld as { erlaubnis: ErlaubnisId }).erlaubnis;
	});
}

export function aenderungText(a: Aenderung): string {
	if (a.bereich === 'allergie')
		return `Allergie ${a.hinzufuegen ? 'ergänzt' : 'entfernt'}: ${allergenName(a.allergen)}`;
	const e = erlaubnisKatalog.find((x) => x.id === a.erlaubnis)!;
	return `${e.label}: ${a.wert ? 'ja' : 'nein'}`;
}
