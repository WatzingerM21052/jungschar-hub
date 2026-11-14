/**
 * Kontenmodell der Testversion (Spez. §2 und §4, Konzept Kap. 4 und 10): Welche
 * Kinder gehören zum angemeldeten Konto? Abgeleitet aus `demo.kinder` und
 * `demo.konten`, damit es nur eine Quelle für Kinder gibt. Eltern sehen die
 * Kinder, bei denen ihr Konto unter `eltern` steht, Jugendliche und Mitglieder
 * ab 18 nur sich selbst (`selbst`). Alle Namen sind erfunden.
 */
import { elternDuerfen, selbstDarf, type MeinKindRechte } from '../verwaltung/einwilligung';
import type { Kind, Konto } from '../verwaltung/modell';
import { elternKontoVon } from '../verwaltung/doppelrolle';
import { istEigenesKind } from '../verwaltung/rechte';
import type { Rolle } from './konten';
import { gruppenName } from './gruppenNamen.svelte';
import type { Gruppe, KalenderTermin } from './termine';
import { demo } from './zustand.svelte';

/** Das Konto des angemeldeten Kontos (`demo.kontoId`), falls vorhanden. */
function meinKonto(): Konto | undefined {
	const kontoId = demo.kontoId;
	return kontoId ? demo.konten.find((k) => k.id === kontoId) : undefined;
}

/**
 * Ist das angemeldete Konto ein Elternkonto (Spez. §4.2)? Entscheidet über
 * die Kontoart (`demo.konten`), nicht über `demo.rolle` — die Leitung hat
 * `rolle === 'leitung'`, aber Jugendliche und Mitglieder teilen sich
 * `rolle === 'jugend'` mit unterschiedlicher Kontoart, siehe `meineRechteFuer`.
 */
export function istElternKonto(): boolean {
	return meinKonto()?.art === 'eltern';
}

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
 * Die Kinder, um die es für das angemeldete Konto geht (volle Kind-Objekte,
 * Paket 4 „Mein Kind“): Eltern ihre Kinder, Jugendliche und Mitglieder sich
 * selbst. Die Leitung hat keine eigenen.
 */
export function meineKinder(): Kind[] {
	const konto = meinKonto();
	return demo.kinder.filter((k) => istEigenesKind(k, demo.rolle, demo.kontoId, konto));
}

/**
 * Was das angemeldete Konto bei diesem (eigenen!) Kind sehen/bearbeiten
 * darf — für die Oberfläche (Paket 4, Task 3): Stammdaten/Abholung/
 * Notfallkarte, Erlaubnisse und die drei Eltern-Einwilligungen können sich
 * unabhängig voneinander unterscheiden (Spez. §4.3, Produktentscheidungen
 * zu Paket 4 Task 2). Siehe `elternDuerfen`/`selbstDarf` in
 * `verwaltung/einwilligung.ts` für die genaue Regel je Bereich. Prüft nicht
 * selbst, ob es das eigene Kind ist — das macht `darfIchBearbeiten`.
 */
export function meineRechteFuer(kind: Kind, stichtag: string): MeinKindRechte {
	return istElternKonto() ? elternDuerfen(kind, stichtag) : selbstDarf(kind, stichtag);
}

/**
 * Darf das angemeldete Konto Stammdaten/Abholung/Notfallkarte dieses Kindes
 * bearbeiten: nur das eigene Kind (Eltern oder das Kind selbst), und nur
 * wenn `meineRechteFuer(...).daten` zutrifft (Spez. §4.3: Eltern nicht mehr,
 * wenn das Kind nur Zustimmungsanfragen zeigt; ab der Volljährigkeit mit
 * eigenem Konto nicht mehr die Eltern, sondern nur noch das Kind selbst).
 * Für Erlaubnisse/Einwilligungen `meineRechteFuer` direkt verwenden.
 */
export function darfIchBearbeiten(kind: Kind, stichtag: string): boolean {
	if (!istEigenesKind(kind, demo.rolle, demo.kontoId, meinKonto())) return false;
	return meineRechteFuer(kind, stichtag).daten;
}

/** Wie `meineKinder`, aber als schmale Anzeige-Projektion fürs Raster/die Marken. */
export function eigeneKinder(): FamilienKind[] {
	return meineKinder().map(alsFamilienKind);
}

/**
 * Kinder des angemeldeten Benutzerkontos zum ANZEIGEN, unabhängig vom Bereich
 * (GL zugleich Elternteil): Bei einem Leitungskonto die Kinder seines
 * Eltern-Kontos, sonst `eigeneKinder()`. Vergibt keine Rechte: Bearbeiten
 * prüft weiter `darfIchBearbeiten` über `istEigenesKind`, und das lässt die
 * Leitung nie durch.
 */
export function kinderDesKontos(): FamilienKind[] {
	if (demo.hauptrolle !== 'leitung') return eigeneKinder();
	const konto = elternKontoVon(demo.ichId, demo.konten);
	if (!konto) return [];
	return demo.kinder.filter((k) => k.eltern.includes(konto.id)).map(alsFamilienKind);
}

/** Name und Kinder des angemeldeten Kontos, z. B. „Familie Berger“ mit Lena und Jonas. */
export const familie: { readonly name: string; readonly kinder: FamilienKind[] } = {
	get name() {
		return demo.konten.find((k) => k.id === demo.kontoId)?.name ?? '';
	},
	get kinder() {
		return kinderDesKontos();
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

/**
 * Die Minis, deren Dienste das angemeldete Konto verwaltet, als Kind-IDs
 * (Rework P9a, E-P9a-3: Vornamen nur noch zur Anzeige). Die Leitung hat keine.
 */
export function meineMiniIds(): string[] {
	return eigeneKinder()
		.filter((k) => k.gruppen.includes('minis'))
		.map((k) => k.id);
}
