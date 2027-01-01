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
import { dientBei, wochenBeginn } from '../minis/dienstwochen';
import { miniSeit } from '../minis/verlauf';
import { dabeiSeit } from './gruppen';
import { seitAngaben, type SeitAngaben } from '../meinkind/ausweis';
import { eigeneMinis } from '../echt/minis.svelte';
import { serverTermine } from '../echt/termine.svelte';
import { geraet } from '../testraum/art';
import { kontoStand } from '../testraum/kontoStand.svelte';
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
	// Im echten Betrieb sagt der Server, ob jemand Elternteil oder selbst das Mitglied ist.
	if (geraet.echt) return !!kontoStand.wert?.kinder.some((k) => k.art === 'eltern');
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

/** Kinder für Marken und Auswahl im Kalender. Im echten Betrieb nennt sie der Server. */
export function kalenderKinder(): FamilienKind[] {
	const amServer = geraet.echt ? serverTermine() : null;
	if (!amServer) return eigeneKinder();
	return amServer.kinder.map((k, i) => ({
		...k,
		nachname: '',
		farbe: farben[i % farben.length]
	}));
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
	if (termin.extra) {
		// P9f2a: nur bestätigte Minis (eine Quelle: demo.minisExtras).
		const x = demo.minisExtras.find((e) => e.terminId === termin.id);
		const ja = x ? x.meldungen.filter((m) => m.bestaetigt).map((m) => m.miniId) : [];
		return kinder.filter((k) => ja.includes(k.id));
	}
	if (termin.fuer) return kinder.filter((k) => termin.fuer!.includes(k.id));
	return kinder.filter((k) => k.gruppen.includes(termin.gruppe));
}

/**
 * P9a (E-P9a-5): Bei welchen dieser Kinder ist ein Gottesdienst „ihrer“?
 * Alle Gottesdienste stehen für alle Mini-Familien im Kalender, die Kind-Marke
 * bekommt aber nur, wer in dieser Woche laut `dientBei` dient (eigene
 * Dienstwoche oder bestätigte Vertretung). In einer Woche für alle sind es
 * alle eigenen Minis (`alle: true`). Kein Gottesdienst oder keine
 * veröffentlichte Woche: keine Kinder.
 */
export function kinderImDienst(
	termin: KalenderTermin,
	kinder: FamilienKind[]
): { kinder: FamilienKind[]; alle: boolean } {
	if (!termin.gottesdienst) return { kinder: [], alle: false };
	const beginn = wochenBeginn(termin.start.slice(0, 10));
	const woche = demo.dienstwochen.find((w) => w.veroeffentlicht && w.beginn === beginn);
	if (!woche) return { kinder: [], alle: false };
	if (woche.alle) return { kinder: kinder.filter((k) => k.gruppen.includes('minis')), alle: true };
	const dienen = dientBei(woche, termin.id, demo.vertretungen);
	return { kinder: kinder.filter((k) => dienen.includes(k.id)), alle: false };
}

/**
 * Welche Kinder zeigt ein Termin als Marke (und für „Als Nächstes“)? Bei
 * Gottesdiensten nur die, die dienen (E-P9a-5), sonst wie `kinderFuer`.
 * Sichtbar bleibt der Termin über `termineFuer`.
 */
export function kinderFuerAnzeige(termin: KalenderTermin, kinder: FamilienKind[]): FamilienKind[] {
	return termin.gottesdienst ? kinderImDienst(termin, kinder).kinder : kinderFuer(termin, kinder);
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
	const kinder = kalenderKinder();
	// Im echten Betrieb schickt der Server Mitgliedern nur, was sie sehen dürfen.
	if (rolle === 'jugend' && geraet.echt) return termine;
	if (rolle === 'jugend')
		// Elternabende (Block F2) sind für die Eltern, nicht für die Jugendlichen selbst.
		return termine.filter(
			(t) => t.gruppe !== 'eltern' && (t.gruppe === 'pfarre' || kinderFuer(t, kinder).length > 0)
		);
	if (!kindId) return termine;
	const kind = kinder.filter((k) => k.id === kindId);
	return termine.filter((t) => kinderFuer(t, kind).length > 0);
}

/**
 * Die Minis, deren Dienste das angemeldete Konto verwaltet, als Kind-IDs
 * (Rework P9a, E-P9a-3: Vornamen nur noch zur Anzeige). In der Testversion hat
 * die Leitung keine, im echten Konto kann sie auch Elternteil sein.
 */
export function meineMiniIds(): string[] {
	if (geraet.echt) return eigeneMinis();
	return eigeneKinder()
		.filter((k) => k.gruppen.includes('minis'))
		.map((k) => k.id);
}

/**
 * Eingetragener Beitritt eines Kindes für „Dabei seit“ (Ausweis und
 * Abenteuer-Pass): das frühere Datum von Gruppen-Beitritt und Mini seit.
 * Nacht-Durchsicht 6.12.: Jonas stand im Ausweis „seit Sep. 2026“, auf der
 * Minis-Seite aber „seit Apr. 2026“.
 */
export function eingetragenSeit(kindId: string): string | undefined {
	const kind = demo.kinder.find((k) => k.id === kindId);
	const mini = kind?.gruppen.includes('minis')
		? miniSeit(kindId, demo.dienstwochen, demo.minisMerkmalVerlauf)
		: undefined;
	return [dabeiSeit[kindId], mini]
		.filter((d): d is string => !!d)
		.map((d) => d.slice(0, 10))
		.sort()[0];
}

/**
 * „Jungschar seit“ und „Minis seit“ eines Kindes für Ausweis und
 * Abenteuer-Pass (User 6.12.: getrennt statt eines gemeinsamen Datums).
 */
export function seitFuer(
	kindId: string,
	abzeichenDaten: readonly string[],
	stichtag: string
): SeitAngaben {
	const kind = demo.kinder.find((k) => k.id === kindId);
	const gruppen = kind?.gruppen ?? [];
	return seitAngaben(
		gruppen,
		dabeiSeit[kindId],
		gruppen.includes('minis')
			? miniSeit(kindId, demo.dienstwochen, demo.minisMerkmalVerlauf)
			: undefined,
		abzeichenDaten,
		stichtag
	);
}
