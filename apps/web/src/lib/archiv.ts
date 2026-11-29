/**
 * Seitenweites Archiv (Entscheidung 28.11., Issue #146): Nichts Wichtiges
 * verschwindet spurlos. Was gelöscht, zurückgezogen oder erledigt wird,
 * wandert in eine eigene Archivliste (die bestehenden Ansichten lesen weiter
 * nur die lebenden Listen). Das Archiv steht beim Ding selbst, eingeklappt
 * und mit Suche. Löschrecht geht vor (Art. 17): Beim Löschen eines Kindes
 * wird es auch hier entfernt (`kindAusArchiv`).
 */
import type { Fundstueck } from './demo/fundbuero';
import type { GruppenInfo } from './demo/infos';
import type { KalenderTermin } from './demo/termine';

/** Wann und von wem (Personen- oder Konto-ID). */
export type ArchivVermerk = { am: string; vonId: string };

export type GeloeschterTermin = ArchivVermerk & {
	termin: KalenderTermin;
	/** Anwesenheit zum Termin (bleibt erhalten, P-Archiv). */
	anwesenheit?: string[];
	warAbgesagt?: true;
};

export type ZurueckgezogeneInfo = ArchivVermerk & { info: GruppenInfo };

/** Ohne Bild: Im Echtbetrieb wird das Foto beim Austragen gelöscht. */
export type ErledigtesFundstueck = ArchivVermerk & {
	stueck: Omit<Fundstueck, 'bild'>;
	art: 'abgeholt';
	/** Konto, das „Das gehört uns!“ gemeldet hatte. */
	gemeldetVon?: string;
};

/** Suchtext normalisiert (Groß/Klein, Leerraum). */
export const suchSchluessel = (s: string): string =>
	s.toLocaleLowerCase('de-AT').replace(/\s+/g, ' ').trim();

/** Passt der Eintrag zur Suche? Alle Wörter müssen vorkommen. */
export function passtZurSuche(suche: string, ...felder: (string | undefined)[]): boolean {
	const woerter = suchSchluessel(suche).split(' ').filter(Boolean);
	if (!woerter.length) return true;
	const text = suchSchluessel(felder.filter(Boolean).join(' '));
	return woerter.every((w) => text.includes(w));
}

/*
 * Eigene Seite „Archiv“ (Designplan 29.11., Variante A): Die Leisten unten
 * auf den Seiten sind weg, dort steht nur noch ein leises Uhr-Symbol im
 * Seitenkopf, das hierher führt, mit dem passenden Bereich vorgewählt.
 */
export type ArchivBereich = 'termine' | 'aktionen' | 'infos' | 'galerie' | 'fundbuero';

export const ARCHIV_BEREICHE: readonly { id: ArchivBereich; label: string }[] = [
	{ id: 'termine', label: 'Termine' },
	{ id: 'aktionen', label: 'Aktionen' },
	{ id: 'infos', label: 'Infos' },
	{ id: 'galerie', label: 'Galerie' },
	{ id: 'fundbuero', label: 'Fundbüro' }
];

/** `?bereich=` aus der Adresse, sonst Termine. */
export const archivBereichAus = (wert: string | null): ArchivBereich =>
	ARCHIV_BEREICHE.find((b) => b.id === wert)?.id ?? 'termine';
