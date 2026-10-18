/**
 * Kontenmodell der Testversion (Spez. §2, Konzept Kap. 4 und 10): eine Familie
 * mit mehreren Kindern, Kinder in mehreren Gruppen, eigenes Konto ab 14.
 * Alle Namen sind erfunden.
 */
import type { Rolle } from './konten';
import { gruppenName } from './gruppenNamen.svelte';
import type { Gruppe, KalenderTermin } from './termine';

export type FamilienKind = {
	id: string;
	vorname: string;
	nachname: string;
	/** Eigene Farbe je Kind, dunkel genug für eine weiße Initiale. */
	farbe: string;
	gruppen: Gruppe[];
};

export const familie: { name: string; kinder: FamilienKind[] } = {
	name: 'Familie Berger',
	kinder: [
		{
			id: 'k-lena',
			vorname: 'Lena',
			nachname: 'Berger',
			farbe: 'var(--farbe-kind-1)',
			gruppen: ['fuechse']
		},
		{
			id: 'k-jonas',
			vorname: 'Jonas',
			nachname: 'Berger',
			farbe: 'var(--farbe-kind-2)',
			gruppen: ['fuechse', 'minis']
		}
	]
};

/** Eigenes Konto ab 14: Sophie (15) ist Mini. */
export const jugendliche: FamilienKind = {
	id: 'k-sophie',
	vorname: 'Sophie',
	nachname: 'Mayr',
	farbe: 'var(--farbe-kind-3)',
	gruppen: ['minis']
};

/** Die Kinder, um die es für ein Konto geht. Die Leitung hat keine eigenen. */
export function eigeneKinder(rolle: Rolle): FamilienKind[] {
	if (rolle === 'eltern') return familie.kinder;
	if (rolle === 'jugend') return [jugendliche];
	return [];
}

/** „Füchse + Minis“ */
export function gruppenText(kind: FamilienKind): string {
	return kind.gruppen.map((g) => gruppenName(g)).join(' + ');
}

/**
 * Welche Kinder betrifft ein Termin? Bei Aktionen die angemeldeten Kinder
 * (`fuer`), sonst alle, die in der Gruppe des Termins sind.
 */
export function kinderFuer(termin: KalenderTermin, kinder: FamilienKind[]): FamilienKind[] {
	if (termin.fuer) return kinder.filter((k) => termin.fuer!.includes(k.id));
	return kinder.filter((k) => k.gruppen.includes(termin.gruppe));
}

/**
 * Welche Termine sieht ein Konto? Eltern alles oder nur ein Kind, Jugendliche
 * die eigenen Gruppen und die Pfarre, die Leitung alles.
 */
export function termineFuer(
	termine: KalenderTermin[],
	rolle: Rolle,
	kindId: string | null
): KalenderTermin[] {
	if (rolle === 'leitung') return termine;
	if (rolle === 'jugend')
		return termine.filter((t) => t.gruppe === 'pfarre' || kinderFuer(t, [jugendliche]).length > 0);
	if (!kindId) return termine;
	const kind = familie.kinder.filter((k) => k.id === kindId);
	return termine.filter((t) => kinderFuer(t, kind).length > 0);
}

/** Die Minis, deren Dienste ein Konto verwaltet. */
export function meineMinis(rolle: Rolle): string[] {
	return eigeneKinder(rolle)
		.filter((k) => k.gruppen.includes('minis'))
		.map((k) => k.vorname);
}
