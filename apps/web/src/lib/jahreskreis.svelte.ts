/*
 * Was sich dieses Gerät zu Adventkalender, Festtagsgrüßen und „Erste Schritte“
 * merkt (Entscheidung 0053). Nichts davon geht an den Server.
 */
import { echtHeute, festgruss, type Festgruss } from './festtage';

export const KREIS_SCHLUESSEL = 'jh.jahreskreis';
type Stand = {
	/** Offene Türchen dieses Jahres. */
	advent: { jahr: string; offen: number[] };
	/** Zuletzt gezeigter Gruß. */
	gruss: string;
	/** Getippte „Erste Schritte“, `null`: fertig oder übersprungen. */
	schritte: string[] | null;
};

function laden(): Stand {
	let w: Partial<Stand> | null = null;
	try {
		w = JSON.parse(localStorage.getItem(KREIS_SCHLUESSEL) ?? 'null') as Partial<Stand> | null;
	} catch {
		/* wie beim ersten Mal */
	}
	const zahlen = Array.isArray(w?.advent?.offen)
		? w.advent.offen.filter((t) => Number.isInteger(t) && t >= 1 && t <= 24)
		: [];
	return {
		advent: { jahr: String(w?.advent?.jahr ?? ''), offen: zahlen },
		// Beim allerersten Start grüßt die App noch nicht, da ist genug los.
		gruss: typeof w?.gruss === 'string' ? w.gruss : (festgruss(echtHeute())?.id ?? ''),
		schritte:
			w?.schritte === null
				? null
				: Array.isArray(w?.schritte)
					? w.schritte.filter((x) => typeof x === 'string')
					: []
	};
}
const stand = $state(laden());
function sichern(): void {
	try {
		localStorage.setItem(KREIS_SCHLUESSEL, JSON.stringify(stand));
	} catch {
		/* nur für die Sitzung */
	}
}
sichern();
/** Nur für Tests. */
export function kreisNeuLesen(): void {
	Object.assign(stand, laden());
}

export const offeneTueren = (jahr: string): readonly number[] =>
	stand.advent.jahr === jahr ? stand.advent.offen : [];
export function tuerOeffnen(jahr: string, tag: number): void {
	const offen = offeneTueren(jahr);
	if (offen.includes(tag)) return;
	stand.advent = { jahr, offen: [...offen, tag] };
	sichern();
}

/** Der Gruß von heute, solange ihn dieses Gerät noch nicht weggetippt hat. */
export function gruss(): Festgruss | null {
	const g = festgruss(echtHeute());
	return g && g.id !== stand.gruss ? g : null;
}
export function grussGesehen(id: string): void {
	stand.gruss = id;
	sichern();
}

export const ersteSchritteOffen = (): boolean => stand.schritte !== null;
export const schrittFertig = (id: string): boolean => !!stand.schritte?.includes(id);
export function schrittMerken(id: string): void {
	if (stand.schritte && !stand.schritte.includes(id)) stand.schritte = [...stand.schritte, id];
	sichern();
}
export function ersteSchritteZu(): void {
	stand.schritte = null;
	sichern();
}
