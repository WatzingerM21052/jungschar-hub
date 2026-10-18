/**
 * Kontenmodell der Testversion (Spez. §2 und §4, Konzept Kap. 4 und 10): Welche
 * Kinder gehören zum angemeldeten Konto? Abgeleitet aus `demo.kinder` und
 * `demo.konten`, damit es nur eine Quelle für Kinder gibt. Eltern sehen die
 * Kinder, bei denen ihr Konto unter `eltern` steht, Jugendliche und Mitglieder
 * ab 18 nur sich selbst (`selbst`). Alle Namen sind erfunden.
 */
import type { Kind } from '../verwaltung/modell';
import type { Rolle } from './konten';
import { gruppenName } from './gruppenNamen.svelte';
import type { Gruppe, KalenderTermin } from './termine';
import { demo } from './zustand.svelte';

/** Anzeige-Typ für ein Kind der Familie (Kinder-Leiste, Marken, Termine). */
export type FamilienKind = {
	id: string;
	vorname: string;
	nachname: string;
	/** Eigene Farbe je Kind, dunkel genug für eine weiße Initiale. */
	farbe: string;
	gruppen: Gruppe[];
};

/** Farben nach Reihenfolge in der Familie. */
const farben = ['var(--farbe-kind-1)', 'var(--farbe-kind-2)', 'var(--farbe-kind-3)'];

const alsFamilienKind = (kind: Kind, i: number): FamilienKind => ({
	id: kind.id,
	vorname: kind.vorname,
	nachname: kind.nachname,
	farbe: farben[i % farben.length],
	gruppen: [...kind.gruppen]
});

/**
 * Die Kinder, um die es für das angemeldete Konto geht: Eltern ihre Kinder,
 * Jugendliche und Mitglieder sich selbst. Die Leitung hat keine eigenen.
 */
export function eigeneKinder(): FamilienKind[] {
	const kontoId = demo.kontoId;
	if (demo.rolle === 'leitung' || !kontoId) return [];
	const konto = demo.konten.find((k) => k.id === kontoId);
	const kinder =
		konto?.art === 'eltern'
			? demo.kinder.filter((k) => k.eltern.includes(kontoId))
			: demo.kinder.filter((k) => k.selbst === kontoId);
	return kinder.map(alsFamilienKind);
}

/** Name und Kinder des angemeldeten Kontos, z. B. „Familie Berger“ mit Lena und Jonas. */
export const familie: { readonly name: string; readonly kinder: FamilienKind[] } = {
	get name() {
		return demo.konten.find((k) => k.id === demo.kontoId)?.name ?? '';
	},
	get kinder() {
		return eigeneKinder();
	}
};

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
 * und Mitglieder die eigenen Gruppen und die Pfarre, die Leitung alles.
 */
export function termineFuer(
	termine: KalenderTermin[],
	rolle: Rolle,
	kindId: string | null
): KalenderTermin[] {
	if (rolle === 'leitung') return termine;
	const kinder = eigeneKinder();
	if (rolle === 'jugend')
		return termine.filter((t) => t.gruppe === 'pfarre' || kinderFuer(t, kinder).length > 0);
	if (!kindId) return termine;
	const kind = kinder.filter((k) => k.id === kindId);
	return termine.filter((t) => kinderFuer(t, kind).length > 0);
}

/** Die Minis, deren Dienste das angemeldete Konto verwaltet. */
export function meineMinis(): string[] {
	return eigeneKinder()
		.filter((k) => k.gruppen.includes('minis'))
		.map((k) => k.vorname);
}
