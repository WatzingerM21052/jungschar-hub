/**
 * Gemeinsamer Zustand der Testversion. Lebt nur im Browser-Tab und wird beim
 * Neuladen zurückgesetzt. Im Echtbetrieb kommt das aus dem Backend.
 */
import type { Benachrichtigung } from '../benachrichtigung/modell';
import { geraet } from '../testraum/art';
import { INHALTE } from '../testraum/sammlungen';
import { startGewaender } from './sakristeiStart';
import type { Gewand } from '../minis/sakristei';
import {
	lokalIso,
	startAnwesenheiten,
	startExtras,
	startProben,
	startAusgaben,
	startDienstwochen,
	startEingesprungen,
	startMinisMerkmale,
	startVertretungen,
	startZeitraeume,
	type MiniMerkmale,
	type MinisEntwurf,
	type MinisHandFamilien,
	type MiniZeitraum
} from './minis';
import type {
	Ausgabe,
	Dienstwoche,
	Vertretung,
	ZurueckgenommeneVertretung
} from '../minis/dienstwochen';
import type { ExtraDienst, ProbenAntwort } from '../minis/extras';
import type { GewandAenderung, GewandMeldung } from '../minis/gewand';
import type { Abschied } from '../minis/abschied';
import type { MerkmalAenderung } from '../minis/verlauf';
import { ooeFerien, type FerienAbfrage } from '../minis/ferien';
import type { MinisAnwesenheit } from '../minis/gerechtigkeit';
import { fundstuecke as startfunde, type Fundstueck } from './fundbuero';
import { alben as startalben, type Album, type Sichtbarkeit } from './galerie';
import { spiele as startspiele, type Spiel } from './spiele';
import { startGruppenstunden, type Gruppenstunde } from './gruppenstunden';
import { sollDauer, startSpielgeschichten, type Spielgeschichte } from './spielgeschichten';
import { PFARR_KISTE, START_KISTE } from './materialkiste';
import { startLagerorga, type Lagerorga } from './lagerorga';
import { START_REZEPTE, START_SAMMLUNGEN, type Rezept, type RezeptSammlung } from './rezepte';
import { startLagerplaene, type Lagerplan } from './lagerplan';
import { startRituale } from './rituale';
import { abzeichenKatalog, startAbzeichen, startAnwesenheit, type AbzeichenArt } from './gruppen';
import { aktionen as startAktionen, anmeldeStatus, type AnmeldeStatus } from './aktionen';
import { allergeneFuerAnmeldung, ernaehrungFuerAnmeldung, type Anmeldung } from './anmeldungen';
import {
	startEinladungen,
	startGruppenCodes,
	startKinder,
	startKonten,
	startLoeschanfragen,
	startPersonen,
	startVerwaltungsgruppen,
	startWartend,
	startWechsel
} from './verwaltung';
import type {
	Aenderung,
	Aufloesungsanfrage,
	Einladung,
	Einteilung,
	Erlaubnisse,
	FotoSeite,
	GlRecht,
	GruppenCode,
	Kind,
	Konto,
	Kontaktperson,
	Loeschanfrage,
	Papierkorbeintrag,
	Person,
	ProtokollAktion,
	ProtokollEintrag,
	Uebergabeantrag,
	VergebenesAbzeichen,
	Verwaltungsgruppe,
	WartendeAnmeldung,
	Wechselanfrage
} from '../verwaltung/modell';
import {
	aenderungAnwenden,
	alterAm,
	feldWert,
	vorschlagFuer,
	HINWEIS_MAX
} from '../verwaltung/stammblatt';
import {
	codeAusEingabe,
	gruppeEingabeFehler,
	istGueltig,
	KIND_NAME_MAX,
	type GruppeBearbeitenEingabe
} from '../verwaltung/gruppen';
import {
	elternDuerfen,
	gesundheitGueltig,
	mitgliedEntscheidetSelbst,
	selbstDarf,
	widerrufWirksamAb,
	type MeinKindRechte
} from '../verwaltung/einwilligung';
import {
	eigeneGruppenIds,
	darfMinisFuehren,
	hatGlRecht,
	istEigenesKind,
	istVerwaltung,
	leitetGruppeVon,
	teamDarfKind,
	istJungscharLeitung
} from '../verwaltung/rechte';
import { elternKontoVon, istKindVonPerson } from '../verwaltung/doppelrolle';
import { papierFotoSeite, stammblattDurchLeitung } from '../verwaltung/papier';
import { fotoSeiteSetzen, fotoWiderrufSchluessel, type FotoWahl } from '../verwaltung/fotos';
import { erkennungWirksam, istErkennungsBild } from '../verwaltung/erkennungsfoto';
import { infoKopplungErlaubt, infoSichtFuer } from '../verwaltung/infoEltern';
import type { ErledigtesFundstueck, GeloeschterTermin, ZurueckgezogeneInfo } from '../archiv';
import { startInfos, type GruppenInfo } from './infos';
import type { Elternbrief } from '../elternbriefe/modell';
import { startBriefBestaetigt, startElternbriefe } from './elternbriefeStart';
import { startElternabende, startElternabendZusagen } from './elternabendStart';
import type { Elternabend, Zusage } from '../elternbriefe/elternabend';
import { elternabendTermine } from '../elternbriefe/abendKalender';
import {
	demoStichtag,
	sondergruppen,
	termine as starttermine,
	type Gruppe,
	type KalenderTermin,
	type Sondergruppe
} from './termine';
import {
	familienBetroffen,
	hatFehler,
	pruefeTermin,
	terminAlsEingabe,
	type InfoEingabe,
	type TerminEingabe
} from '../eingaben';
import { formatTag, formatUhrzeit } from '../format';
import { tagSchluessel } from '../kalender';
import { ordneOrte, ortAus, type KlassikerOrt } from './orte';
import type { GespeicherteMeldung } from '../meldungen';
import { meldungenStart } from './meldungenStart';

import type { Rolle } from './konten';
export type { Rolle } from './konten';

/** Nimmt eine Sofort-Aktion zurück (für „Rückgängig“ in der Meldung). */
/** Nimmt eine Aktion zurück; ein Text sagt, warum das nicht mehr geht (Review K5, P9f2b). */
export type Umkehr = () => void | string;

function startzustand() {
	// P9f1: Einspringen und „Wer war da?“ entstehen relativ zur Demo-Zeit.
	const jetzt = lokalIso(demoJetzt());
	const vertretungen = [
		...structuredClone(startVertretungen),
		...startEingesprungen(jetzt)
	] as Vertretung[];
	const extras = startExtras(jetzt);
	const proben = startProben(jetzt);
	// Block F2: Elternabende und ihre Termine (abgeleitet, sobald die Einladung verschickt ist).
	const elternabende = startElternabende(jetzt.slice(0, 10));
	const elternbriefe = startElternbriefe(jetzt.slice(0, 10));
	return {
		/**
		 * Wirkende Rolle: Wer die Testversion gerade ansieht. Im Echtbetrieb
		 * ergibt sich das aus dem Login. Bei einer GL mit Eltern-Konto im
		 * Familienbereich 'eltern' (`bereichBetreten`, GL zugleich Elternteil).
		 */
		rolle: 'eltern' as Rolle,
		/** Rolle aus der Anmeldung (Kontoart), für Navigation und Kopfzeile. */
		hauptrolle: 'eltern' as Rolle,
		/**
		 * Minis nach Dienstwochen (Rework P9a): der veröffentlichte Plan, die
		 * Vertretungen je Gottesdienst, die Zeiträume „kann nicht“ und die
		 * Merkmale je Kind-ID (Obermini, in Vorbereitung; gepflegt mit P9b).
		 */
		dienstwochen: structuredClone(startDienstwochen) as Dienstwoche[],
		/** P9c: die Ausgaben des Plans (je Veröffentlichen eine), für Katalog und Archiv. */
		ausgaben: structuredClone(startAusgaben) as Ausgabe[],
		vertretungen,
		/**
		 * P9f1: „Wer war da?“ je Gottesdienst, höchstens ein Datensatz je
		 * Gottesdienst. Bleibt erhalten (P9f2b §4.3, L15). Das Archiv blendet
		 * nach 12 Monaten nur aus; die Gerechtigkeit zählt nur 12 Monate.
		 */
		minisAnwesenheit: startAnwesenheiten(jetzt, vertretungen) as MinisAnwesenheit[],
		/** P9f2a: Dienst-Börse; Notiz und Anhang nach 3 Tagen nicht mehr lesbar (`extraBereinigt`). */
		minisExtras: extras.extras as ExtraDienst[],
		/** P9f2a: Zu- und Absagen zu Proben und Mini-Stunden je Kind. */
		minisProbenAntworten: proben.antworten as ProbenAntwort[],
		zeitraeume: structuredClone(startZeitraeume) as MiniZeitraum[],
		minisMerkmale: structuredClone(startMinisMerkmale) as Record<string, MiniMerkmale>,
		/** P9f2b §4.1: Obermini / „in Vorbereitung“ mit Datum (Verlauf). Gelöscht nur mit dem Kind (L15). */
		minisMerkmalVerlauf: [] as MerkmalAenderung[],
		/** P9f2b: Größenänderungen des Gewands mit Datum (Verlauf). Gelöscht nur mit dem Kind (L15). */
		minisGewandVerlauf: [] as GewandAenderung[],
		/** P9f2b: „Gewand wird zu klein“; erledigte bleiben stehen. */
		minisGewandMeldungen: [] as GewandMeldung[],
		/** Entscheidung 28.11.: Sakristei-Bestand (Gewänder mit Nr., Größe, Zustand, Mini). */
		minisGewaender: structuredClone(startGewaender) as Gewand[],
		/** P9f2b: Text der Karte „Vor dem Dienst“; null = Standardtext. */
		minisVorDienstText: null as string | null,
		/** P9f2b: Schulferien der Pfarre (Start: OÖ-Tabelle), von der Leitung änderbar. */
		// Jedes Schuljahr von selbst (Schulzeitgesetz), voriges bis nächstes.
		minisFerien: ooeFerien(tagSchluessel(demoJetzt())),
		/** P9f2b: Ferien-Abfragen an die Familien; beendete bleiben stehen. */
		minisFerienAbfragen: [] as FerienAbfrage[],
		/** P9f2b: gemeldete und bestätigte Abschiede; bleiben, außer zurückgezogen vor der Bestätigung oder mit dem Kind gelöscht (L15). */
		minisAbschiede: [] as Abschied[],
		/*
		 * P9f2b Review Block 3 (W1/W2): Vertretungen, die durch einen Abschied
		 * nicht mehr gelten, mit Zeitstempel `zurueckgenommen` und `betrifft`.
		 * Nichts wird gelöscht, der Verlauf liest sie hier. Bewusst eine eigene
		 * Liste statt eines Felds auf `Vertretung` (Task 15): So bleiben die
		 * vielen Leser der aktiven Liste (`dientBei`, offene Meldungen,
		 * Vorschläge …) unverändert.
		 */
		minisVertretungenZurueck: [] as ZurueckgenommeneVertretung[],
		/** P9f2c: veröffentlichte Wochen, die nachträglich geändert wurden (Marke „geändert“). */
		minisGeaendert: [] as string[],
		/** P9b: der Entwurf des nächsten Plans (noch nicht veröffentlicht), sonst null. */
		minisEntwurf: null as MinisEntwurf | null,
		/**
		 * P9c: Titel und Gruß aus der Vorschau des Entwurfs. Getrennt vom
		 * Entwurf, damit Tippen ein „Rückgängig“ am Entwurf nicht blockiert.
		 */
		minisEntwurfText: {} as { titel?: string; gruss?: string },
		/** P9b: von Hand verbundene Geschwister (Kind-ID → Hand-Familie). */
		minisFamilien: {} as MinisHandFamilien,
		termine: [
			...structuredClone(starttermine),
			...extras.termine,
			...proben.termine,
			...elternabendTermine(elternabende, elternbriefe, startKinder)
		] as KalenderTermin[],
		fundstuecke: structuredClone(startfunde) as Fundstueck[],
		/** Archiv (28.11.): ausgetragene Fundstücke (ohne Bild). */
		fundErledigt: [] as ErledigtesFundstueck[],
		/** Archiv (28.11.): wer „Das gehört uns!“ gemeldet hat (Fundstück → Konto). */
		fundGemeldetVon: {} as Record<string, string>,
		/** Archiv (28.11.): gelöschte Termine samt Anwesenheit. */
		termineGeloescht: [] as GeloeschterTermin[],
		/** Archiv (28.11.): zurückgezogene Gruppen-Infos. */
		infosZurueckgezogen: [] as ZurueckgezogeneInfo[],
		/**
		 * Elternbriefe (Block F1, 19.12.): Entwürfe und verschickte Briefe an
		 * ganze Gruppen. Verschickt = unveränderlich (`elternbriefeAktionen`).
		 */
		elternbriefe: elternbriefe as Elternbrief[],
		/**
		 * Elternabende (Block F2, 20.12.): Planung mit Tagesordnung und Notizen
		 * (`elternabendAktionen`). Der Kalender-Termin entsteht aus der Einladung.
		 */
		elternabende: elternabende as Elternabend[],
		/**
		 * Zusagen je Elternabend und Elternkonto (wie `briefBestaetigt`): kommt
		 * oder kommt nicht, mit Zeitpunkt und ob vom Papier übernommen.
		 */
		elternabendZusagen: startElternabendZusagen(
			jetzt.slice(0, 10),
			startKinder,
			startKonten
		) as Record<string, Record<string, Zusage>>,
		/**
		 * Lesebestätigung der Elternbriefe wie bei den Infos (User 6.12.): je Brief
		 * die Elternkonten, die „Gelesen“ getippt haben, mit Zeitpunkt.
		 */
		briefBestaetigt: startBriefBestaetigt(jetzt.slice(0, 10)) as Record<
			string,
			Record<string, string>
		>,
		/** Archiv: zurückgezogene Elternbriefe (bei den Familien weg). */
		briefeZurueckgezogen: [] as { brief: Elternbrief; am: string; vonId: string }[],
		fundGemeldet: [] as string[],
		alben: structuredClone(startalben) as Album[],
		/** Spielesammlung (User 30.11.: die Leitung legt an, bearbeitet, löscht). */
		spiele: structuredClone(startspiele) as Spiel[],
		/** Gruppenstunden und Basteln (Ausbau 13.12.), von der Leitung pflegbar wie die Spiele. */
		gruppenstunden: structuredClone(startGruppenstunden) as Gruppenstunde[],
		/** Spielgeschichten und Geländespiele (Block B, 13.12.), von der Leitung pflegbar. */
		spielgeschichten: structuredClone(startSpielgeschichten) as Spielgeschichte[],
		/**
		 * Materialkiste je Gruppe (Block D, 15.12.): Katalog-IDs aus
		 * `materialkiste.ts` oder eigene Dinge (`eigen:Name`).
		 */
		// User 15.12.: je Gruppe ODER eine gemeinsame Kiste der ganzen Pfarre (`pfarre`).
		materialkiste: Object.fromEntries([
			...startVerwaltungsgruppen.map((g) => [g.id, [...START_KISTE]]),
			[PFARR_KISTE, [...START_KISTE]]
		]) as Record<string, string[]>,
		/** Lagerprogramm je Lager-Aktion (Block E1, 19.12.), nur für die Leitung. */
		lagerplaene: structuredClone(startLagerplaene) as Record<string, Lagerplan>,
		/** Lager-Organisation je Lager-Aktion (Block E2, 19.12.): Essen, Einkauf, Packliste, To-dos, Dienste, Kassa. */
		lagerorga: structuredClone(startLagerorga) as Record<string, Lagerorga>,
		rezepte: structuredClone(START_REZEPTE) as Rezept[],
		rezeptSammlungen: structuredClone(START_SAMMLUNGEN) as RezeptSammlung[],
		/** Termin → anwesende Kinder */
		anwesenheit: structuredClone(startAnwesenheit) as Record<string, string[]>,
		/** Kind → erhaltene Abzeichen mit Datum */
		abzeichen: structuredClone(startAbzeichen) as Record<string, VergebenesAbzeichen[]>,
		/** Abzeichen-Katalog der Leitung (User 30.11.: anlegen, ändern, löschen). */
		abzeichenKatalog: structuredClone(abzeichenKatalog) as AbzeichenArt[],
		/** Wer man in der Leitungsansicht ist (Testversion: über den Rollen-Schalter). */
		ichId: 'p-katrin' as string,
		/** Konto der Familie, Jugendlichen oder des Mitglieds (null in der Leitungsansicht). */
		kontoId: 'k-familie-berger' as string | null,
		/** Konten ohne Leitungsrolle (Spez. §4). */
		konten: structuredClone(startKonten) as Konto[],
		personen: structuredClone(startPersonen) as Person[],
		gruppen: structuredClone(startVerwaltungsgruppen) as Verwaltungsgruppe[],
		kinder: structuredClone(startKinder) as Kind[],
		/** Persönliche Einladungs-Links je angelegtem Kind (Spez. §4.1 Weg 1). */
		einladungen: structuredClone(startEinladungen) as Einladung[],
		/** Gruppen-Codes für Anmeldungen durch Eltern (Spez. §4.1 Weg 2), einer je Gruppe. */
		gruppenCodes: structuredClone(startGruppenCodes) as GruppenCode[],
		/**
		 * Anmeldungen zu Aktionen aus der App (13.12.): neu angemeldete und
		 * wieder abgemeldete Kinder je Aktion, zusätzlich zu den Startdaten.
		 */
		aktionAnmeldungen: [] as AktionAnmeldung[],
		aktionAbmeldungen: [] as AktionAnmeldung[],
		/** Anmeldungen über den Gruppen-Code, die auf die GL warten. */
		wartend: structuredClone(startWartend) as WartendeAnmeldung[],
		/** Offene Wechselanfragen zwischen Gruppen (Spez. §2.1). */
		wechsel: structuredClone(startWechsel) as Wechselanfrage[],
		/** Offene Löschanfragen (Spez. §5), bearbeitet erst in Paket 5a. */
		loeschanfragen: structuredClone(startLoeschanfragen) as Loeschanfrage[],
		/** Einteilungen auf Zeit (Lager, Aktion); Oberfläche kommt mit Paket 5. */
		einteilungen: [] as Einteilung[],
		/** Gelöschtes, 30 Tage wiederherstellbar (Spez. §5); startet immer leer. */
		papierkorb: [] as Papierkorbeintrag[],
		/** Offene Anfragen, eine Gruppe mit Kindern aufzulösen (Spez. §2.3). */
		aufloesungen: [] as Aufloesungsanfrage[],
		/**
		 * Anträge auf Admin-Übergabe (Spez. §1.2, Paket 7); startet leer.
		 * Erledigte bleiben mit Status stehen (Grundlage der 90-Tage-Sperre).
		 */
		uebergaben: [] as Uebergabeantrag[],
		/** Wer hat was wann bei wem gemacht (Spez. §6). Nie der Inhalt. */
		protokoll: [] as ProtokollEintrag[],
		/**
		 * Grenze fürs gelöschte Archiv (Spez. §6, Paket 6): Einträge vor diesem
		 * Tag (exklusiv) gelten in allen Lesewegen als gelöscht
		 * (`nichtGeloescht`, `verwaltung/protokoll.ts`). Nur der Admin setzt sie
		 * (`protokollAktionen.svelte.ts`); das echte Löschen kommt mit dem
		 * Backend (#38).
		 */
		protokollArchivGeloeschtBis: undefined as string | undefined,
		infos: startInfos(demoStichtag(tagSchluessel(new Date()))),
		/** Termine, die abgesagt wurden (bleiben sichtbar, damit Familien es merken). */
		abgesagt: [] as string[],
		/** Kinder-Filter der Eltern (null = alle Kinder), gilt für Startseite und Kalender. */
		kind: null as string | null,
		/**
		 * Meldungen der Glocke (Rework P5): vorbereitete Beispiele relativ zum
		 * Stichtag und die Live-Meldungen aus den Aktionen.
		 */
		meldungen: meldungenStart(demoStichtag(tagSchluessel(new Date()))) as GespeicherteMeldung[],
		/**
		 * Gelesen je Benutzerkonto (Rework P5, Audit R3), Schlüssel `meineKennung()`,
		 * Werte Meldungs-IDs. Geöffnete Infos stehen hier als `info:<infoId>`.
		 */
		gelesenJe: {} as Record<string, string[]>,
		/**
		 * Lesebestätigung der Infos (User 6.12.): je Info die Elternkonten, die
		 * „Gelesen“ getippt haben, mit Zeitpunkt. Nur der Knopf zählt, nicht das
		 * Öffnen und nicht die Glocke. Die Leitung sieht daraus „x von y Familien“.
		 * Für die Testversion haben zwei Füchse-Familien die Laternen-Info gelesen.
		 */
		infoBestaetigt: {
			'i-1': { 'k-familie-pichler': jetzt, 'k-familie-moser': jetzt }
		} as Record<string, Record<string, string>>,
		/**
		 * P9e: Erinnerungen an Mini-Dienste je Benutzerkonto (Schlüssel
		 * `meineKennung()`). Fehlt ein Eintrag, sind beide an.
		 */
		minisErinnerung: {} as Record<string, { wocheVorher: boolean; vortag: boolean }>,
		/** Benachrichtigungen je Benutzerkonto (24.12.). Fehlt ein Eintrag, gilt der Standard. */
		benachrichtigung: {} as Record<string, Benachrichtigung>,
		/** Termine, die die Leitung selbst angelegt hat (nur die darf sie löschen). */
		eigeneTermine: [] as string[]
	};
}

/** Für echte Konten: nur Inhalte, keine erfundenen Personen, Gruppen oder Termine (0014). */
export function ohnePersonen(z: ReturnType<typeof startzustand>): typeof z {
	const leer = (k: string, w: unknown) =>
		INHALTE.includes(k) || k === 'rolle' || k === 'hauptrolle'
			? w
			: k === 'ichId'
				? ''
				: k === 'kontoId'
					? null
					: Array.isArray(w)
						? []
						: w && typeof w === 'object'
							? {}
							: w;
	return Object.fromEntries(Object.entries(z).map(([k, w]) => [k, leer(k, w)])) as typeof z;
}

export const demo = $state(geraet.echt ? ohnePersonen(startzustand()) : startzustand());

/*
 * Was außerhalb von `demo` im Tab liegt (z. B. die Anhänge der Extra-Dienste
 * mit ihren Objekt-URLs), meldet hier, wie es geleert wird. So braucht dieses
 * Modul die anderen nicht zu kennen.
 */
const beimZuruecksetzen: (() => void)[] = [];
export function auchZuruecksetzen(leeren: () => void): void {
	beimZuruecksetzen.push(leeren);
}

/** Setzt alles auf die Fantasiedaten zurück (für Tests). */
export function demoZuruecksetzen(): void {
	for (const leeren of beimZuruecksetzen) leeren();
	Object.assign(demo, startzustand());
}

const ohneDoppelte = (liste: string[]) => liste.filter((x, i) => liste.indexOf(x) === i);

/**
 * Ein Abzeichen an mehrere Kinder vergeben, einmal je Erlebnis: Am selben Tag
 * bekommt es niemand doppelt, an einem anderen schon (User 23.12.: mehrere
 * Lager, auch im selben Jahr). In der Leitungsansicht nur an Kinder, bei denen die Person am
 * `datum` im Team mithelfen darf (`teamDarfKind`, Paket 5c: eigene Gruppen,
 * eine laufende Einteilung oder Verwaltung); andere und unbekannte Kinder
 * werden übersprungen (Extra-Welle nach dem Gesamt-Review). Gibt zurück, wie
 * viele Kinder es neu bekommen haben.
 */
export function abzeichenVergeben(abzeichenId: string, kinder: string[], datum: string): number {
	// Nur die Leitung vergibt Abzeichen (Review GL zugleich Elternteil, M2).
	if (demo.rolle !== 'leitung' || glRechtFehlt('abzeichen')) return 0;
	let neu = 0;
	for (const kind of ohneDoppelte(kinder)) {
		const k = demo.kinder.find((x) => x.id === kind);
		if (!k || !leitungDarfMithelfen(k, datum)) continue;
		// Erst zuweisen, dann lesen: `??=` gäbe das rohe Array zurück, nicht den reaktiven Proxy.
		if (!demo.abzeichen[kind]) demo.abzeichen[kind] = [];
		const liste = demo.abzeichen[kind];
		if (!hatAbzeichenAm(kind, abzeichenId, datum)) {
			liste.push({ id: abzeichenId, datum, von: demo.ichId });
			neu++;
			protokollieren('abzeichen-vergeben', { kindId: kind, abzeichenId });
		}
	}
	return neu;
}

let protokollNummer = 0;

/**
 * Gruppenname zu einer Gruppen-ID, wie `demo/gruppenNamen.svelte.ts` (eigene,
 * kleine Kopie hier, damit `zustand.svelte.ts` kein weiteres Modul
 * importiert): Sondergruppen (Minis, Pfarre, Aktionen) zuerst, sonst
 * `demo.gruppen`, unbekannte IDs geben die ID zurück.
 */
function gruppenNameAufloesen(id: string): string {
	return Object.hasOwn(sondergruppen, id)
		? sondergruppen[id as Sondergruppe].name
		: (demo.gruppen.find((g) => g.id === id)?.name ?? id);
}

/** Urheber von Systemeinträgen im Protokoll (Paket 7). */
export const SYSTEM_ID = 'system';
export const SYSTEM_NAME = 'Jungschar-Hub (Frist abgelaufen)';

/**
 * Einen Eintrag ins Protokoll schreiben, als die aktuell angemeldete Person
 * (Leitung) bzw. als das angemeldete Konto (Eltern, Jugendliche, Mitglieder).
 * Name, Kind, Gruppen, Gruppe und Zielperson werden als Schnappschuss
 * übernommen (Spez. §6): Sie ändern sich später nicht mehr mit, auch wenn
 * Person, Kind oder Gruppe sich ändern oder die Gruppe gelöscht wird. Schaut
 * dafür direkt in demo.personen/demo.kinder/demo.gruppen (kein Import von
 * auswahl.svelte.ts, um einen Kreisimport zu vermeiden). Mit
 * `{ alsSystem: true }` (Paket 7) ist der Urheber `SYSTEM_ID`/`SYSTEM_NAME`.
 */
export function protokollieren(
	aktion: ProtokollAktion,
	ziel: {
		kindId?: string;
		aktionId?: string;
		abzeichenId?: string;
		gruppeId?: string;
		zielPersonId?: string;
		gruppeNameVorher?: string;
		aenderung?: string;
	} = {},
	optionen: { alsSystem?: boolean } = {}
): void {
	const leitung = demo.rolle === 'leitung';
	// Paket 7: Ohne handelnde Person (Frist einer Admin-Übergabe abgelaufen)
	// steht der Jungschar-Hub selbst als Urheber da, nie die angemeldete Person.
	const wer = optionen.alsSystem ? SYSTEM_ID : leitung ? demo.ichId : (demo.kontoId ?? '');
	const werName = optionen.alsSystem
		? SYSTEM_NAME
		: leitung
			? (demo.personen.find((p) => p.id === wer)?.name ?? wer)
			: (demo.konten.find((k) => k.id === wer)?.name ?? wer);
	const kind = ziel.kindId ? demo.kinder.find((k) => k.id === ziel.kindId) : undefined;
	const zielPerson = ziel.zielPersonId
		? demo.personen.find((p) => p.id === ziel.zielPersonId)
		: undefined;
	// Weiche Trennzeichen (für den Umbruch in Kacheln) gehören nicht ins Protokoll.
	const abzeichenName = ziel.abzeichenId
		? demo.abzeichenKatalog.find((a) => a.id === ziel.abzeichenId)?.titel.replaceAll('­', '')
		: undefined;
	const aktionName = ziel.aktionId
		? startAktionen.find((a) => a.id === ziel.aktionId)?.titel
		: undefined;
	demo.protokoll.push({
		// Mit Zeit: Die Nummer allein beginnt nach jedem Neuladen wieder bei 1.
		id: `pr-${Date.now().toString(36)}-${++protokollNummer}`,
		zeit: demoJetzt().getTime(),
		wer,
		werName,
		aktion,
		...ziel,
		...(zielPerson ? { zielPersonName: zielPerson.name } : {}),
		...(abzeichenName ? { abzeichenName } : {}),
		...(aktionName ? { aktionName } : {}),
		...(ziel.gruppeId ? { gruppeName: gruppenNameAufloesen(ziel.gruppeId) } : {}),
		...(kind
			? {
					kindName: `${kind.vorname} ${kind.nachname}`,
					gruppeIds: [...kind.gruppen],
					gruppenNamen: kind.gruppen.map(gruppenNameAufloesen)
				}
			: {})
	});
}

/** Blick auf eine Notfallkarte (Konzept V13, Spez. §6: Routine, aber protokolliert). */
export function notfallkarteOeffnen(kindId: string): void {
	protokollieren('notfallkarte-geoeffnet', { kindId });
}

/** Namen zu den Allergien in der Küchenübersicht angesehen. */
export function kuecheNamenAnsehen(aktionId: string): void {
	protokollieren('kueche-namen-angesehen', { aktionId });
}

let laufendeNummer = 0;
/** Eindeutige, nachvollziehbare ID, z. B. „k-m3x2z1-7“ (Präfix, Zeit, laufende Nummer). */
export const neueId = (praefix: string) =>
	`${praefix}-${Date.now().toString(36)}-${++laufendeNummer}`;

/**
 * Wächter für die GL-Rechte (Spez. §1, Paket 5b Task 2): `true`, wenn die
 * angemeldete Person in der Leitungsansicht eine GL ist, der der Admin
 * `recht` entzogen hat. Außerhalb der Leitung (Eltern, Jugendliche,
 * Mitglieder) greift der Wächter nie — deren Aktionen prüfen sich selbst.
 * Verwaltung und eine unbekannte Person (`demo.ichId` zeigt auf niemanden)
 * blockieren nie.
 */
export function glRechtFehlt(recht: GlRecht): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	return !hatGlRecht(person, recht);
}

/**
 * Wächter für die Gruppenverwaltung am Kind (Spez. §1, Gesamt-Review Paket
 * 5b F1): In der Leitungsansicht nur die Verwaltung oder die GL einer Gruppe
 * des Kindes, nie eine nur eingeteilte GL (Abzeichen entfernen, Einladungen,
 * Stammblatt pflegen ohne Eltern-Konto). Mithelfen bei einer Aktion regelt
 * `leitungDarfMithelfen` (Paket 5c). Eine unbekannte Person (`demo.ichId` zeigt auf niemanden)
 * schreibt nie. Außerhalb der Leitung (Eltern, Jugendliche, Mitglieder)
 * greift der Wächter nicht — deren Aktionen prüfen sich selbst.
 */
function leitungDarfKindSchreiben(kind: Kind): boolean {
	if (demo.rolle !== 'leitung') return true;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	return istVerwaltung(person) || leitetGruppeVon(person, kind, demo.gruppen);
}

/**
 * Wächter für die Mitarbeit im Team (Paket 5c, Entscheidung des
 * Projektinitiators vom 24.10.2026): Vorschläge, Hinweis, Abzeichen vergeben
 * und Anwesenheit bei einer Aktion. In der Leitungsansicht gilt
 * `teamDarfKind` am `stichtag` (eigene Gruppen, eine laufende Einteilung,
 * gesperrte Kinder nie, Verwaltung immer). Eine unbekannte Person schreibt
 * nie. Außerhalb der Leitung greift der Wächter nicht, wie bei
 * `leitungDarfKindSchreiben`. Die Gruppenverwaltung bleibt bei
 * `leitungDarfKindSchreiben`.
 */
function leitungDarfMithelfen(kind: Kind, stichtag: string): boolean {
	if (demo.rolle !== 'leitung') return true;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	return teamDarfKind(person, kind, demo.gruppen, demo.einteilungen, stichtag);
}

/**
 * Fix M-1 (Paket 5c): Erlaubnis-Vorschläge bei einem Kind ohne Eltern-Konto
 * (`stammblattDurchLeitung`) nur die GL einer Gruppe des Kindes oder die
 * Verwaltung (`leitungDarfKindSchreiben`); sonst wie `leitungDarfMithelfen`.
 */
function leitungDarfErlaubnisVorschlag(kind: Kind): boolean {
	return !stammblattDurchLeitung(kind) || leitungDarfKindSchreiben(kind);
}

/**
 * Darf die angemeldete Person bei diesem Termin die Anwesenheit dieses Kindes
 * ändern (Paket 5c, Fix-Runde I-1/M-8)? Die Verwaltung immer. Sonst:
 * - Aktion (`gruppe === 'aktion'` mit `fuer`): nur angemeldete Kinder
 *   (`fuer`), erst ab dem Starttag, und nur über die eigene Gruppe des Kindes
 *   oder eine am Stichtag laufende Einteilung genau dieser Aktion
 *   (`aktionId === termin.id`); gesperrte Kinder nie.
 * - Andere Termine: GL der Gruppe des Termins, und nur Kinder dieser Gruppe.
 * - Unbekannter Termin, unbekanntes Kind oder unbekannte Person: nie.
 * Außerhalb der Leitung greift der Wächter nicht.
 */
function leitungDarfAnwesenheit(terminId: string, kindId: string, stichtag: string): boolean {
	if (demo.rolle !== 'leitung') return true;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	if (istVerwaltung(person)) return true;
	const termin = demo.termine.find((t) => t.id === terminId);
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!termin || !kind) return false;
	if (termin.gruppe === 'aktion' && termin.fuer) {
		if (!termin.fuer.includes(kindId) || kind.status === 'gesperrt') return false;
		if (stichtag < termin.start.slice(0, 10)) return false;
		if (leitetGruppeVon(person, kind, demo.gruppen)) return true;
		return demo.einteilungen.some(
			(e) =>
				e.personId === person.id &&
				e.aktionId === termin.id &&
				e.kinder.includes(kindId) &&
				e.von <= stichtag &&
				stichtag <= e.bis
		);
	}
	return leitungDarfGruppe(termin.gruppe) && kind.gruppen.includes(termin.gruppe);
}

/**
 * Wie `leitungDarfKindSchreiben`, aber für eine bestimmte Gruppe (Extra-Welle
 * nach dem Gesamt-Review, Kinderschutz): Herausnehmen, „nicht mehr dabei“ und
 * Wechsel vorschlagen nur aus einer Gruppe, die die Person selbst leitet, oder
 * als Verwaltung. Interne Aufrufe der Verwaltung (Auflösung, Gruppe samt
 * Kindern löschen) laufen als Verwaltung und werden nie blockiert.
 */
function leitungDarfGruppe(gruppeId: string): boolean {
	if (demo.rolle !== 'leitung') return true;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	return istVerwaltung(person) || eigeneGruppenIds(person, demo.gruppen).includes(gruppeId);
}

/** Nur die Verwaltung (Verantwortliche, Admin), nur in der Leitungsansicht. */
function nurVerwaltung(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	return person !== undefined && istVerwaltung(person);
}

/**
 * Neuen Termin anlegen (Eingaben vorher mit pruefeTermin prüfen).
 */
/**
 * User 30.11.: Wer darf einen Termin im Kalender pflegen (bearbeiten, absagen,
 * löschen)? Jungschar-Termine die Leitung der Gruppe (mit Recht „planen“),
 * Gottesdienste der Minis die Minis-Verantwortlichen. Aktionen nie hier.
 */
export function darfTerminPflegen(t: KalenderTermin): boolean {
	if (demo.rolle !== 'leitung' || t.aktionId) return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	if (t.gruppe === 'minis') return !!t.gottesdienst && darfMinisFuehren(person);
	if (!demo.gruppen.some((g) => g.id === t.gruppe)) return false;
	return !glRechtFehlt('planen') && leitungDarfGruppe(t.gruppe);
}

/**
 * Wächter in den Zustandsfunktionen (absagen, zurücknehmen, löschen): wie
 * bisher das GL-Recht „planen“, bei Minis-Gottesdiensten die Minis-Führung.
 */
function pflegeGesperrt(t: KalenderTermin): boolean {
	if (t.gruppe === 'minis') return !(t.gottesdienst && darfGottesdienstAnlegen());
	return glRechtFehlt('planen');
}

/** Darf die angemeldete Person Gottesdienste für die Minis anlegen? */
export function darfGottesdienstAnlegen(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	return !!person && darfMinisFuehren(person);
}

/**
 * User 30.11.: Gottesdienst direkt im Kalender anlegen. Er steht als
 * Minis-Termin mit `gottesdienst` im Kalender und damit auch im Minis-Plan.
 */
export function gottesdienstAnlegen(e: TerminEingabe): string | null {
	if (!darfGottesdienstAnlegen()) return null;
	const id = neueId('g');
	demo.termine.push({
		id,
		start: `${e.datum}T${e.beginn}`,
		ende: e.ende ? `${e.datum}T${e.ende}` : undefined,
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		gruppe: 'minis',
		gottesdienst: true,
		hinweis: e.hinweis.trim() || undefined
	});
	demo.eigeneTermine.push(id);
	return id;
}

export function terminAnlegen(e: TerminEingabe, gruppe: Gruppe): string | null {
	if (glRechtFehlt('planen')) return null;
	const id = neueId('t');
	demo.termine.push({
		id,
		start: `${e.datum}T${e.beginn}`,
		ende: e.ende ? `${e.datum}T${e.ende}` : undefined,
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		gruppe,
		hinweis: e.hinweis.trim() || undefined
	});
	demo.eigeneTermine.push(id);
	return id;
}

/**
 * Termin ändern (Rework P12b, E-P12b-2 bis 5), serverseitig gedacht: nur in
 * der Leitungsansicht mit Recht „Planen“, nie ein Aktionstermin (der gehört
 * zur Aktion), nur Termine einer Jungschar-Gruppe, die man sieht bzw. leitet.
 * Vergangene Termine (vor `stichtag`) nur die Verwaltung, dann ohne die Regel
 * „Datum in der Vergangenheit“. Die Gruppe bleibt, die Anwesenheit hängt an
 * der ID und bleibt damit auch. Ändern sich Datum, Beginn, Ende oder Ort,
 * bekommen die Familien eine Meldung, mit eigener ID je Änderung.
 */
export function terminAendern(id: string, e: TerminEingabe, stichtag: string): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	if (!person) return false;
	const index = demo.termine.findIndex((t) => t.id === id);
	if (index < 0) return false;
	const alt = demo.termine[index];
	if (!darfTerminPflegen(alt)) return false;
	const vergangen = alt.start.slice(0, 10) < stichtag;
	if (vergangen && !istVerwaltung(person)) return false;
	if (hatFehler(pruefeTermin(e, stichtag, vergangen))) return false;

	const familienMelden = familienBetroffen(terminAlsEingabe(alt), e);
	demo.termine[index] = {
		...alt,
		start: `${e.datum}T${e.beginn}`,
		ende: e.ende ? `${e.datum}T${e.ende}` : undefined,
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		hinweis: e.hinweis.trim() || undefined
	};
	if (familienMelden) {
		const neu = demo.termine[index];
		melden({
			id: neueId(`termin:${id}:geaendert`),
			art: 'termin',
			text: `${neu.titel}: neu am ${formatTag(neu.start)}, ${formatUhrzeit(neu.start)}, ${neu.ort}`,
			pfad: '/kalender',
			an: kennungenFuerTermin(id)
		});
	}
	return true;
}

/** Termin absagen: Er bleibt im Kalender, aber als abgesagt markiert. */
export function terminAbsagen(id: string): void {
	const termin = demo.termine.find((t) => t.id === id);
	if (!termin || pflegeGesperrt(termin)) return;
	if (demo.abgesagt.includes(id)) return;
	demo.abgesagt.push(id);
	melden({
		id: `termin:${id}:abgesagt`,
		art: 'termin',
		text: `${termin.titel} am ${formatTag(termin.start)} fällt aus`,
		pfad: '/kalender',
		an: kennungenFuerTermin(id)
	});
}

/** Zeitstempel als Text, nach der Demo-Uhr (nach den Testdaten nie „in der Zukunft“). */
const jetztIso = () => demoJetzt().toISOString();

/** Info an alle Eltern einer Gruppe schicken. */
export function infoSenden(
	e: InfoEingabe,
	gruppe: GruppenInfo['gruppe'],
	von: string
): string | null {
	if (glRechtFehlt('planen')) return null;
	const id = neueId('i');
	demo.infos.unshift({
		id,
		gruppe,
		betreff: e.betreff.trim(),
		text: e.nachricht.trim(),
		von,
		vonId: demo.ichId,
		zeit: jetztIso()
	});
	return id;
}

/** Familie: „Das gehört uns!“ */
export function fundMelden(id: string): Umkehr | null {
	if (demo.rolle === 'leitung') return null;
	if (demo.fundGemeldet.includes(id) || !demo.fundstuecke.some((f) => f.id === id)) return null;
	demo.fundGemeldet.push(id);
	if (demo.kontoId) demo.fundGemeldetVon[id] = demo.kontoId;
	return () => fundMeldungZurueckziehen(id);
}

export function fundMeldungZurueckziehen(id: string): void {
	if (demo.rolle === 'leitung') return;
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
	delete demo.fundGemeldetVon[id];
}

/** Leitung: Fundstück wurde abgeholt und verschwindet aus dem Fundbüro. */
export function fundAustragen(id: string): Umkehr | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.fundstuecke.findIndex((f) => f.id === id);
	if (index < 0) return null;
	const stueck = $state.snapshot(demo.fundstuecke[index]) as Fundstueck;
	const warGemeldet = demo.fundGemeldet.indexOf(id);
	const gemeldetVon = demo.fundGemeldetVon[id];
	demo.fundstuecke = demo.fundstuecke.filter((f) => f.id !== id);
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
	// Archiv (28.11.): Das Stück bleibt ohne Bild nachvollziehbar.
	const { bild: _bild, ...ohneBild } = stueck;
	void _bild;
	demo.fundErledigt.push({
		stueck: ohneBild,
		art: 'abgeholt',
		am: lokalIso(demoJetzt()),
		vonId: demo.ichId,
		...(gemeldetVon ? { gemeldetVon } : {})
	});
	protokollieren('fundstueck-ausgetragen');
	return () => {
		demo.fundstuecke.splice(index, 0, stueck);
		if (warGemeldet >= 0) demo.fundGemeldet.splice(warGemeldet, 0, id);
		demo.fundErledigt = demo.fundErledigt.filter((f) => f.stueck.id !== id);
	};
}

/** Was die Leitung an einem Fundstück einträgt (User 30.11.). */
export type FundDaten = Pick<Fundstueck, 'was' | 'beschreibung' | 'wo' | 'gefunden' | 'bild'>;

/**
 * Leitung: Fundstück eintragen (ohne `id`, steht dann vorne) oder ändern.
 * Gibt die id zurück, ohne Bezeichnung oder Funddatum null.
 */
export function fundSpeichern(daten: FundDaten, id?: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const was = daten.was.trim();
	if (!was || !/^\d{4}-\d{2}-\d{2}$/.test(daten.gefunden)) return null;
	const sauber = {
		was,
		beschreibung: daten.beschreibung.trim(),
		wo: daten.wo.trim(),
		gefunden: daten.gefunden,
		bild: daten.bild
	};
	if (id) {
		const stueck = demo.fundstuecke.find((f) => f.id === id);
		if (!stueck) return null;
		Object.assign(stueck, sauber);
		if (!sauber.bild) delete stueck.bild;
		return id;
	}
	const neu = neueId('fs');
	demo.fundstuecke.unshift({ id: neu, farbe: '#7b8a8c', ...sauber });
	if (!sauber.bild) delete demo.fundstuecke[0].bild;
	return neu;
}

/**
 * Leitung: ein aus Versehen eingetragenes Fundstück löschen. Anders als beim
 * Austragen kommt nichts ins Archiv. Mit Rückgängig.
 */
export function fundLoeschen(id: string): Umkehr | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.fundstuecke.findIndex((f) => f.id === id);
	if (index < 0) return null;
	const stueck = $state.snapshot(demo.fundstuecke[index]) as Fundstueck;
	const warGemeldet = demo.fundGemeldet.indexOf(id);
	const gemeldetVon = demo.fundGemeldetVon[id];
	demo.fundstuecke = demo.fundstuecke.filter((f) => f.id !== id);
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
	delete demo.fundGemeldetVon[id];
	return () => {
		demo.fundstuecke.splice(index, 0, stueck);
		if (warGemeldet >= 0) demo.fundGemeldet.splice(warGemeldet, 0, id);
		if (gemeldetVon) demo.fundGemeldetVon[id] = gemeldetVon;
	};
}

/** Ein Kind, das in der App zu einer Aktion an- oder abgemeldet wurde. */
export type AktionAnmeldung = { aktionId: string; kindId: string; am: string };

/** Teilnehmende einer Aktion mit den Änderungen aus der App. */
export function angemeldetZahl(aktion: { id: string; angemeldet: number }): number {
	const an = demo.aktionAnmeldungen.filter((a) => a.aktionId === aktion.id).length;
	const ab = demo.aktionAbmeldungen.filter((a) => a.aktionId === aktion.id).length;
	return Math.max(0, aktion.angemeldet + an - ab);
}

/**
 * Anmeldestand einer Aktion mit den Anmeldungen aus der App: offen, fast
 * voll, Warteliste oder beendet zählen mit (Echtbetrieb wie Demo).
 */
export function aktionStatus(
	aktion: { id: string; angemeldet: number; plaetze: number; anmeldeschluss: string },
	heute: string
): AnmeldeStatus {
	return anmeldeStatus({ ...aktion, angemeldet: angemeldetZahl(aktion) }, heute);
}

/** Anmeldung zu: nach dem Anmeldeschluss nimmt das Backend nichts mehr an. */
function aktionGeschlossen(aktionId: string): boolean {
	const a = startAktionen.find((x) => x.id === aktionId);
	return !a || anmeldeStatus(a, tagSchluessel(demoJetzt())) === 'geschlossen';
}

/** Eigenes Kind fürs An- und Abmelden: wie `kinderDesKontos` (auch GL zugleich Elternteil). */
function eigenesKindFuerAktion(kind: Kind): boolean {
	if (demo.hauptrolle === 'leitung') {
		const konto = elternKontoVon(demo.ichId, demo.konten);
		return !!konto && kind.eltern.includes(konto.id);
	}
	const konto = demo.kontoId ? demo.konten.find((k) => k.id === demo.kontoId) : undefined;
	return istEigenesKind(kind, demo.rolle, demo.kontoId, konto);
}

/**
 * Ein Kind zu einer Aktion anmelden (13.12.: echt statt „Noch nicht
 * verfügbar“): Es steht danach in allen Terminen der Aktion (Kalender, „Wer
 * ist dabei?“) und in der Anmeldeliste der Leitung; Allergien und Ernährung
 * kommen dort von der Notfallkarte (nur mit gültiger Einwilligung). Nur für
 * eigene Kinder. `false`, wenn nicht erlaubt oder schon angemeldet.
 */
export function aktionAnmelden(aktionId: string, kindId: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKindFuerAktion(kind) || aktionGeschlossen(aktionId)) return false;
	if (angemeldetIn(aktionId, [kindId]).length) return false;
	// Termine der Aktion (Kalender, „Wer ist dabei?“) tragen das Kind mit;
	// Aktionen ohne Termin (z. B. Lager im Sommer) zählen über die Liste.
	for (const t of demo.termine)
		if (t.aktionId === aktionId && !t.fuer?.includes(kindId)) t.fuer = [...(t.fuer ?? []), kindId];
	const war = demo.aktionAbmeldungen.findIndex(
		(a) => a.aktionId === aktionId && a.kindId === kindId
	);
	if (war >= 0) demo.aktionAbmeldungen.splice(war, 1);
	else demo.aktionAnmeldungen.push({ aktionId, kindId, am: tagSchluessel(demoJetzt()) });
	// Mit der Anmeldung sieht das Küchenteam Allergien/Ernährung: nachvollziehbar.
	protokollieren('aktion-angemeldet', { kindId, aktionId });
	return true;
}

/**
 * Anmeldeliste der Leitung mit den Änderungen aus der App: Abgemeldete fallen
 * weg, neu Angemeldete kommen dazu (Allergien/Ernährung von der Notfallkarte,
 * nur mit gültiger Einwilligung). Über die Plätze hinaus: Warteliste.
 */
export function anmeldelisteMitApp(
	aktion: { id: string; plaetze: number },
	start: readonly Anmeldung[]
): Anmeldung[] {
	const ab = demo.aktionAbmeldungen.filter((a) => a.aktionId === aktion.id).map((a) => a.kindId);
	const liste = start.filter((a) => !a.kindId || !ab.includes(a.kindId));
	for (const a of demo.aktionAnmeldungen.filter((x) => x.aktionId === aktion.id)) {
		const kind = demo.kinder.find((k) => k.id === a.kindId);
		if (!kind || liste.some((l) => l.kindId === kind.id)) continue;
		liste.push({
			id: `app-${kind.id}`,
			vorname: kind.vorname,
			nachname: kind.nachname,
			kindId: kind.id,
			gruppe: kind.gruppen.map(gruppenNameAufloesen).join(' · '),
			status: liste.length >= aktion.plaetze ? 'warteliste' : 'angemeldet',
			allergene: allergeneFuerAnmeldung(kind, []),
			ernaehrung: ernaehrungFuerAnmeldung(kind, 'alles')
		});
	}
	return liste;
}

/**
 * Welche dieser Kinder bei der Aktion angemeldet sind: aus den Terminen der
 * Aktion (Startdaten) und den Anmeldungen aus der App, ohne Abgemeldete.
 */
export function angemeldetIn(aktionId: string, kindIds: readonly string[]): string[] {
	return kindIds.filter((id) => {
		if (demo.aktionAbmeldungen.some((a) => a.aktionId === aktionId && a.kindId === id))
			return false;
		return (
			demo.aktionAnmeldungen.some((a) => a.aktionId === aktionId && a.kindId === id) ||
			demo.termine.some((t) => t.aktionId === aktionId && t.fuer?.includes(id))
		);
	});
}

/** Ein Kind wieder abmelden (Gegenstück zu `aktionAnmelden`). */
export function aktionAbmelden(aktionId: string, kindId: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKindFuerAktion(kind) || aktionGeschlossen(aktionId)) return false;
	if (!angemeldetIn(aktionId, [kindId]).length) return false;
	for (const t of demo.termine)
		if (t.aktionId === aktionId && t.fuer?.includes(kindId))
			t.fuer = t.fuer.filter((id) => id !== kindId);
	const neu = demo.aktionAnmeldungen.findIndex(
		(a) => a.aktionId === aktionId && a.kindId === kindId
	);
	if (neu >= 0) demo.aktionAnmeldungen.splice(neu, 1);
	else demo.aktionAbmeldungen.push({ aktionId, kindId, am: tagSchluessel(demoJetzt()) });
	protokollieren('aktion-abgemeldet', { kindId, aktionId });
	return true;
}

/**
 * Was die Leitung an einem Spiel einträgt; Regeln bleiben beim Ändern.
 * Klassiker als Liste von Orten (12.12.): jede Leitung darf für jeden Ort
 * setzen und entfernen; neue Einträge merken sich wer und wann.
 */
export type SpielDaten = Omit<Spiel, 'id' | 'regeln' | 'klassiker'> & {
	klassikerOrte?: KlassikerOrt[];
};

/** Klassiker-Einträge nach der Wahl: Bestehende behalten Herkunft, neue bekommen wer und wann. */
function klassikerNach(alt: Spiel['klassiker'], orte: readonly KlassikerOrt[]): Spiel['klassiker'] {
	const bisher = Array.isArray(alt) ? alt : [];
	const tag = demoStichtag(tagSchluessel(new Date()));
	const sauber = orte.flatMap((o) => ortAus(o.wort) ?? []);
	const liste = ordneOrte(sauber).map(
		({ ort, wort }) => bisher.find((k) => k.ort === ort) ?? { ort, wort, von: demo.ichId, am: tag }
	);
	return liste.length ? liste : undefined;
}

/** Leitung: Spiel anlegen (ohne `id`) oder ändern. Gibt die id zurück, sonst null. */
export function spielSpeichern(daten: SpielDaten, id?: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const titel = daten.titel.trim();
	const ablauf = daten.ablauf.trim();
	if (!titel || !ablauf) return null;
	const alterVon = Math.max(3, Math.min(daten.alterVon, daten.alterBis));
	const alterBis = Math.min(99, Math.max(daten.alterVon, daten.alterBis));
	const { klassikerOrte: orte, ...rest } = daten;
	const sauber: Omit<SpielDaten, 'klassikerOrte'> = {
		...rest,
		titel,
		ablauf,
		kurz: daten.kurz.trim(),
		gruppe: daten.gruppe.trim(),
		// Ohne Doppelte: die Detailseite nutzt den Text als Schlüssel.
		material: ohneDoppelte(daten.material.map((m) => m.trim()).filter(Boolean)),
		varianten: ohneDoppelte((daten.varianten ?? []).map((v) => v.trim()).filter(Boolean)),
		achtung: ohneDoppelte((daten.achtung ?? []).map((v) => v.trim()).filter(Boolean)),
		alterVon,
		alterBis,
		dauer: Math.max(1, Math.round(daten.dauer) || 15)
	};
	if (!sauber.motiv) delete sauber.motiv;
	if (!sauber.abends) delete sauber.abends;
	if (!sauber.varianten?.length) delete sauber.varianten;
	if (!sauber.achtung?.length) delete sauber.achtung;
	if (id) {
		const spiel = demo.spiele.find((x) => x.id === id);
		if (!spiel) return null;
		delete spiel.motiv;
		delete spiel.abends;
		delete spiel.varianten;
		delete spiel.achtung;
		Object.assign(spiel, sauber);
		if (orte) {
			const k = klassikerNach(spiel.klassiker, orte);
			if (k) spiel.klassiker = k;
			else delete spiel.klassiker;
		}
		return id;
	}
	const neu = neueId('spiel');
	const k = klassikerNach(undefined, orte ?? []);
	demo.spiele.unshift({ id: neu, ...sauber, ...(k ? { klassiker: k } : {}) });
	return neu;
}

/** Leitung: Spiel löschen (nach Rückfrage), mit Rückgängig. */
export function spielLoeschen(id: string): Umkehr | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.spiele.findIndex((x) => x.id === id);
	if (index < 0) return null;
	const spiel = $state.snapshot(demo.spiele[index]) as Spiel;
	demo.spiele = demo.spiele.filter((x) => x.id !== id);
	return () => {
		demo.spiele.splice(index, 0, spiel);
	};
}

export type GruppenstundeDaten = Omit<Gruppenstunde, 'id' | 'angelegt'>;

/**
 * Leitung: Gruppenstunde oder Bastelidee anlegen oder ändern (Ausbau 13.12.).
 * Leere Phasen fallen weg, die Dauer ist die Summe der Phasen.
 */
export function gruppenstundeSpeichern(daten: GruppenstundeDaten, id?: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const titel = daten.titel.trim();
	const phasen = daten.phasen
		.map((p) => {
			// Jedes Spiel höchstens einmal je Phase (die Ansichten nutzen die ID als Schlüssel).
			const spiele = ohneDoppelte((p.spiele ?? []).filter(Boolean));
			const phase = {
				titel: p.titel.trim(),
				text: p.text.trim(),
				minuten: Math.max(0, Math.round(p.minuten) || 0),
				...(spiele.length ? { spiele } : {}),
				// Block D: nur Rituale, die es in der Bibliothek gibt.
				...(p.ritual && startRituale.some((r) => r.id === p.ritual) ? { ritual: p.ritual } : {})
			};
			return phase;
		})
		.filter((p) => p.titel || p.text || p.spiele?.length);
	if (!titel || phasen.length === 0) return null;
	// Ohne Doppelte: die Detailseite nutzt den Text als Schlüssel.
	const liste = (l?: string[]) => ohneDoppelte((l ?? []).map((x) => x.trim()).filter(Boolean));
	const sauber: GruppenstundeDaten = {
		...daten,
		titel,
		kurz: daten.kurz.trim(),
		ziel: daten.ziel.trim(),
		material: liste(daten.material),
		achtung: liste(daten.achtung),
		varianten: liste(daten.varianten),
		alterVon: Math.max(3, Math.min(daten.alterVon, daten.alterBis)),
		alterBis: Math.min(99, Math.max(daten.alterVon, daten.alterBis)),
		phasen,
		dauer: phasen.reduce((summe, p) => summe + p.minuten, 0)
	};
	if (!sauber.abends) delete sauber.abends;
	if (!sauber.achtung?.length) delete sauber.achtung;
	if (!sauber.varianten?.length) delete sauber.varianten;
	if (id) {
		const g = demo.gruppenstunden.find((x) => x.id === id);
		if (!g) return null;
		delete g.abends;
		delete g.achtung;
		delete g.varianten;
		Object.assign(g, sauber);
		return id;
	}
	const neu = neueId('gs');
	demo.gruppenstunden.unshift({ id: neu, ...sauber, angelegt: tagSchluessel(demoJetzt()) });
	return neu;
}

/**
 * Leitung: Gruppenstunde als Kopie anlegen (User 13.12.), z. B. als Vorlage
 * für eine eigene Fassung. Steht gleich hinter dem Original.
 */
export function gruppenstundeKopieren(id: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.gruppenstunden.findIndex((x) => x.id === id);
	if (index < 0) return null;
	const kopie = $state.snapshot(demo.gruppenstunden[index]) as Gruppenstunde;
	const zusatz = ' (Kopie)';
	const vergeben = demo.gruppenstunden.map((x) => x.titel);
	let titel = `${kopie.titel.slice(0, 40 - zusatz.length).trimEnd()}${zusatz}`;
	for (let n = 2; vergeben.includes(titel); n++) {
		const z = ` (Kopie ${n})`;
		titel = `${kopie.titel.slice(0, 40 - z.length).trimEnd()}${z}`;
	}
	const neu = neueId('gs');
	demo.gruppenstunden.splice(index + 1, 0, {
		...kopie,
		id: neu,
		titel,
		angelegt: tagSchluessel(demoJetzt())
	});
	return neu;
}

/** Leitung: Gruppenstunde löschen (nach Rückfrage), mit Rückgängig. */
export function gruppenstundeLoeschen(id: string): Umkehr | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.gruppenstunden.findIndex((x) => x.id === id);
	if (index < 0) return null;
	const g = $state.snapshot(demo.gruppenstunden[index]) as Gruppenstunde;
	demo.gruppenstunden = demo.gruppenstunden.filter((x) => x.id !== id);
	return () => {
		demo.gruppenstunden.splice(index, 0, g);
	};
}

/**
 * Materialkiste (Block D): pflegen darf die Leitung der Gruppe mit Recht
 * „planen“, die Verwaltung jede Gruppe. Familien sehen sie nicht.
 */
export function darfKistePflegen(gruppeId: string): boolean {
	return (
		demo.rolle === 'leitung' &&
		gruppeId in demo.materialkiste &&
		!glRechtFehlt('planen') &&
		(gruppeId === PFARR_KISTE || leitungDarfGruppe(gruppeId))
	);
}

/** Ding in die Kiste legen (Katalog-ID oder `eigen:Name`). */
export function kisteHinzufuegen(gruppeId: string, ding: string): boolean {
	if (!darfKistePflegen(gruppeId) || !ding.trim()) return false;
	const kiste = demo.materialkiste[gruppeId];
	const da = kiste.some((d) => d.toLocaleLowerCase('de') === ding.toLocaleLowerCase('de'));
	if (!da) kiste.push(ding);
	return !da;
}

/** Ding aus der Kiste nehmen; die Umkehr legt es an dieselbe Stelle zurück. */
export function kisteEntfernen(gruppeId: string, ding: string): Umkehr | null {
	if (!darfKistePflegen(gruppeId)) return null;
	const kiste = demo.materialkiste[gruppeId];
	const index = kiste.indexOf(ding);
	if (index < 0) return null;
	kiste.splice(index, 1);
	return () => {
		const jetzt = demo.materialkiste[gruppeId];
		if (jetzt && !jetzt.includes(ding)) jetzt.splice(Math.min(index, jetzt.length), 0, ding);
	};
}

/** Verteilt `Omit` über die beiden Formen (Reise, Posten). */
export type SpielgeschichteDaten = Spielgeschichte extends infer T
	? T extends Spielgeschichte
		? Omit<T, 'id' | 'angelegt'>
		: never
	: never;

/**
 * Leitung: Spielgeschichte oder Geländespiel anlegen oder ändern (Block B).
 * Leere Zeilen fallen weg, die Dauer wird gerechnet (Reise: Summe der
 * Kapitel, Posten: Einstieg + Spielzeit + Abschluss).
 */
export function spielgeschichteSpeichern(daten: SpielgeschichteDaten, id?: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const titel = daten.titel.trim();
	if (!titel) return null;
	const liste = (l?: string[]) => ohneDoppelte((l ?? []).map((x) => x.trim()).filter(Boolean));
	const sauber = $state.snapshot(daten) as SpielgeschichteDaten;
	Object.assign(sauber, {
		titel,
		kurz: sauber.kurz.trim(),
		geschichte: sauber.geschichte.trim(),
		vorbereitung: liste(sauber.vorbereitung),
		material: liste(sauber.material),
		alterVon: Math.max(3, Math.min(sauber.alterVon, sauber.alterBis)),
		alterBis: Math.min(99, Math.max(sauber.alterVon, sauber.alterBis)),
		rollen: sauber.rollen.filter((r) => r.name.trim())
	});
	for (const k of ['achtung', 'varianten', 'alternative'] as const) {
		const l = liste(sauber[k]);
		if (l.length) sauber[k] = l;
		else delete sauber[k];
	}
	if (!sauber.abends) delete sauber.abends;
	// Block D: Rituale nur, wenn es sie in der Bibliothek gibt.
	for (const k of [
		sauber.einstieg,
		sauber.abschluss,
		...(sauber.art === 'reise' ? sauber.kapitel : [])
	])
		if (k.ritual && !startRituale.some((r) => r.id === k.ritual)) delete k.ritual;
	sauber.dauer = sollDauer({ ...sauber, id: '' } as Spielgeschichte);
	if (id) {
		const index = demo.spielgeschichten.findIndex((x) => x.id === id);
		if (index < 0) return null;
		const alt = demo.spielgeschichten[index];
		demo.spielgeschichten[index] = {
			...sauber,
			id,
			...(alt.angelegt ? { angelegt: alt.angelegt } : {})
		} as Spielgeschichte;
		return id;
	}
	const neu = neueId('sg');
	demo.spielgeschichten.unshift({
		...sauber,
		id: neu,
		angelegt: tagSchluessel(demoJetzt())
	} as Spielgeschichte);
	return neu;
}

/** Leitung: Spielgeschichte als Kopie anlegen, gleich hinter dem Original. */
export function spielgeschichteKopieren(id: string): string | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.spielgeschichten.findIndex((x) => x.id === id);
	if (index < 0) return null;
	const kopie = $state.snapshot(demo.spielgeschichten[index]) as Spielgeschichte;
	const vergeben = demo.spielgeschichten.map((x) => x.titel);
	let titel = `${kopie.titel.slice(0, 32).trimEnd()} (Kopie)`;
	for (let n = 2; vergeben.includes(titel); n++)
		titel = `${kopie.titel.slice(0, 30).trimEnd()} (Kopie ${n})`;
	const neu = neueId('sg');
	demo.spielgeschichten.splice(index + 1, 0, {
		...kopie,
		id: neu,
		titel,
		angelegt: tagSchluessel(demoJetzt())
	});
	return neu;
}

/** Leitung: Spielgeschichte löschen (nach Rückfrage), mit Rückgängig. */
export function spielgeschichteLoeschen(id: string): Umkehr | null {
	if (demo.rolle !== 'leitung') return null;
	const index = demo.spielgeschichten.findIndex((x) => x.id === id);
	if (index < 0) return null;
	const g = $state.snapshot(demo.spielgeschichten[index]) as Spielgeschichte;
	demo.spielgeschichten = demo.spielgeschichten.filter((x) => x.id !== id);
	return () => {
		demo.spielgeschichten.splice(index, 0, g);
	};
}

/** Darf die Person Alben verwalten? Leitung der Jungschar (P0b: nicht reine Minis-Verantwortliche). */
export function albenVerwaltbar(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const ich = demo.personen.find((p) => p.id === demo.ichId);
	return !!ich && istJungscharLeitung(ich);
}

/** Leitung: Album umbenennen (User 30.11., ⋯-Menü der Galerie). */
export function albumUmbenennen(id: string, titel: string): Umkehr | null {
	const neu = titel.trim();
	const album = demo.alben.find((a) => a.id === id);
	if (!albenVerwaltbar() || !album || !neu || neu === album.titel) return null;
	const vorher = album.titel;
	album.titel = neu;
	return () => {
		album.titel = vorher;
	};
}

/** Leitung: Album löschen (nach Rückfrage), mit Rückgängig. */
export function albumLoeschen(id: string): Umkehr | null {
	if (!albenVerwaltbar()) return null;
	const index = demo.alben.findIndex((a) => a.id === id);
	if (index < 0) return null;
	const album = $state.snapshot(demo.alben[index]) as Album;
	demo.alben = demo.alben.filter((a) => a.id !== id);
	return () => {
		demo.alben.splice(index, 0, album);
	};
}

/** Leitung: festlegen, wer ein Album sehen darf. */
export function albumSichtbarkeit(id: string, sichtbarkeit: Sichtbarkeit): Umkehr | null {
	if (!albenVerwaltbar()) return null;
	const album = demo.alben.find((a) => a.id === id);
	if (!album || album.sichtbarkeit === sichtbarkeit) return null;
	const vorher = album.sichtbarkeit;
	album.sichtbarkeit = sichtbarkeit;
	return () => {
		album.sichtbarkeit = vorher;
	};
}

/**
 * Anwesenheit eines Kindes umschalten (speichert sofort; erneut aufrufen =
 * Umkehr). Nur, wo `leitungDarfAnwesenheit` am Stichtag gilt (Paket 5c).
 */
export function anwesenheitUmschalten(terminId: string, kindId: string, stichtag: string): void {
	// Nur die Leitung hakt die Anwesenheit ab (Review GL zugleich Elternteil, M2).
	if (demo.rolle !== 'leitung' || glRechtFehlt('anwesenheit')) return;
	if (!leitungDarfAnwesenheit(terminId, kindId, stichtag)) return;
	// Erst zuweisen, dann lesen: `??=` gäbe das rohe Array zurück, nicht den reaktiven Proxy.
	if (!demo.anwesenheit[terminId]) demo.anwesenheit[terminId] = [];
	const liste = demo.anwesenheit[terminId];
	const i = liste.indexOf(kindId);
	if (i >= 0) liste.splice(i, 1);
	else liste.push(kindId);
}

/**
 * Leitung: „Alle da“ für eine Gruppenstunde oder Aktion (sofort, mit
 * Rückgängig). Kinder, bei denen `leitungDarfAnwesenheit` nicht gilt, werden
 * übersprungen (Paket 5c); bleibt keines übrig, ändert sich nichts.
 */
export function alleAnwesend(terminId: string, alle: string[], stichtag: string): Umkehr | null {
	if (demo.rolle !== 'leitung' || glRechtFehlt('anwesenheit')) return null;
	const kinder = alle.filter((k) => leitungDarfAnwesenheit(terminId, k, stichtag));
	if (kinder.length === 0) return null;
	const hatte = terminId in demo.anwesenheit;
	const vorher = [...(demo.anwesenheit[terminId] ?? [])];
	if (hatte && kinder.every((k) => vorher.includes(k))) return null;
	demo.anwesenheit[terminId] = ohneDoppelte([...vorher, ...kinder]);
	return () => {
		if (hatte) demo.anwesenheit[terminId] = vorher;
		else delete demo.anwesenheit[terminId];
	};
}

/**
 * Leitung: „Alle abwählen“ (Rework P12a, Brief §11.3), Gegenstück zu
 * `alleAnwesend`: nimmt die erlaubten Kinder aus `alle` heraus, andere
 * Einträge bleiben stehen. Der Termin bleibt danach als eingetragen stehen
 * (auch mit leerer Liste). Ändert sich nichts, `null`.
 */
export function alleAbwesend(terminId: string, alle: string[], stichtag: string): Umkehr | null {
	if (demo.rolle !== 'leitung' || glRechtFehlt('anwesenheit')) return null;
	const vorher = [...(demo.anwesenheit[terminId] ?? [])];
	const raus = alle.filter(
		(k) => vorher.includes(k) && leitungDarfAnwesenheit(terminId, k, stichtag)
	);
	if (raus.length === 0) return null;
	demo.anwesenheit[terminId] = vorher.filter((k) => !raus.includes(k));
	return () => {
		demo.anwesenheit[terminId] = vorher;
	};
}

/** Darf die Person den Abzeichen-Katalog pflegen? Wie beim Vergeben. */
export const abzeichenKatalogPflegbar = () =>
	demo.rolle === 'leitung' && !glRechtFehlt('abzeichen');

const ohneTrennung = (t: string) => t.replaceAll('\u00ad', '');

/**
 * Leitung: ein Abzeichen im Katalog anlegen (ohne `id`) oder ändern (User
 * 30.11.). Gibt die id zurück, bei fehlendem Namen oder Recht null. Bleibt
 * der Name gleich, bleiben auch seine Trennstellen erhalten.
 */
export function abzeichenArtSpeichern(art: {
	id?: string;
	titel: string;
	wofuer: string;
	beschreibung?: string;
	motiv: string;
}): string | null {
	if (!abzeichenKatalogPflegbar()) return null;
	const titel = art.titel.trim();
	const wofuer = art.wofuer.trim();
	const beschreibung = art.beschreibung?.trim() || undefined;
	if (!titel) return null;
	if (art.id) {
		const vorhanden = demo.abzeichenKatalog.find((a) => a.id === art.id && !a.geloescht);
		if (!vorhanden) return null;
		if (titel !== ohneTrennung(vorhanden.titel)) vorhanden.titel = titel;
		vorhanden.wofuer = wofuer;
		vorhanden.beschreibung = beschreibung;
		vorhanden.motiv = art.motiv;
		return vorhanden.id;
	}
	const basis =
		'eigen-' +
		(titel
			.toLocaleLowerCase('de')
			.replace(/ä/g, 'ae')
			.replace(/ö/g, 'oe')
			.replace(/ü/g, 'ue')
			.replace(/ß/g, 'ss')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'abzeichen');
	let id = basis;
	for (let n = 2; demo.abzeichenKatalog.some((a) => a.id === id); n++) id = `${basis}-${n}`;
	demo.abzeichenKatalog.push({
		id,
		titel,
		wofuer,
		beschreibung,
		motiv: art.motiv,
		farbe: 'petrol'
	});
	return id;
}

/**
 * Leitung: Abzeichen aus dem Katalog löschen. Es ist danach nicht mehr
 * vergebbar; wer es hat, behält es im Pass (User 30.11.). Gibt eine Funktion
 * zum Rückgängigmachen zurück.
 */
export function abzeichenArtLoeschen(id: string): (() => void) | null {
	if (!abzeichenKatalogPflegbar()) return null;
	const art = demo.abzeichenKatalog.find((a) => a.id === id && !a.geloescht);
	if (!art) return null;
	art.geloescht = true;
	return () => {
		art.geloescht = false;
	};
}

/** Hat das Kind dieses Abzeichen schon für diesen Tag? */
export const hatAbzeichenAm = (kindId: string, abzeichenId: string, datum: string): boolean =>
	demo.abzeichen[kindId]?.some(
		(a) => a.id === abzeichenId && a.datum.slice(0, 10) === datum.slice(0, 10)
	) ?? false;

/** Die Vergabe von diesem Tag, ohne Datum die neueste. */
const vergabeVon = (kindId: string, abzeichenId: string, datum?: string) =>
	(demo.abzeichen[kindId] ?? [])
		.filter((a) => a.id === abzeichenId && (!datum || a.datum === datum))
		.toSorted((a, b) => b.datum.localeCompare(a.datum))[0];

/** Wie viele Kinder ein Abzeichen haben (für die Rückfrage beim Löschen). */
export const abzeichenTraeger = (id: string) =>
	Object.values(demo.abzeichen).filter((liste) => liste.some((a) => a.id === id)).length;

/**
 * Darf die Person dieses vergebene Abzeichen entfernen? Die GL einer Gruppe
 * des Kindes und die Verwaltung immer; eine eingeteilte GL nur ihre eigenen
 * Vergaben, wenn ihre Einteilung am Vergabetag galt (Wunsch 25.10.: alles,
 * was man hinzufügt, muss man auch wieder entfernen können).
 */
export function abzeichenEntfernbar(kindId: string, abzeichenId: string, datum?: string): boolean {
	if (glRechtFehlt('abzeichen')) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	const eintrag = vergabeVon(kindId, abzeichenId, datum);
	if (!kind || !eintrag) return false;
	if (leitungDarfKindSchreiben(kind)) return true;
	return eintrag.von === demo.ichId && leitungDarfMithelfen(kind, eintrag.datum);
}

/**
 * Leitung: eine Vergabe wieder entfernen, die vom `datum`, sonst die neueste
 * (Rechte siehe `abzeichenEntfernbar`). Gleiche Abzeichen von anderen Tagen
 * bleiben. Gibt zurück, ob es geklappt hat.
 */
export function abzeichenEntfernen(kindId: string, abzeichenId: string, datum?: string): boolean {
	if (!abzeichenEntfernbar(kindId, abzeichenId, datum)) return false;
	const eintrag = vergabeVon(kindId, abzeichenId, datum);
	demo.abzeichen[kindId] = demo.abzeichen[kindId].filter((a) => a !== eintrag);
	protokollieren('abzeichen-entfernt', { kindId, abzeichenId });
	return true;
}

export function absageZuruecknehmen(terminId: string): void {
	// Beim Löschen ist der Termin schon weg: dann wie bisher das Recht „planen“.
	const termin = demo.termine.find((t) => t.id === terminId);
	if (termin ? pflegeGesperrt(termin) : glRechtFehlt('planen')) return;
	demo.abgesagt = demo.abgesagt.filter((x) => x !== terminId);
	// Nur die Absage-Meldung; Meldungen zu Änderungen (P12b) bleiben.
	meldungenEntfernen(`termin:${terminId}:abgesagt`);
}

/** Nur selbst angelegte Termine lassen sich löschen. */
export function terminLoeschen(terminId: string): boolean {
	if (!demo.eigeneTermine.includes(terminId)) return false;
	const termin = demo.termine.find((t) => t.id === terminId);
	if (!termin || pflegeGesperrt(termin)) return false;
	// Archiv (28.11.): Termin und Anwesenheit bleiben im Archiv, nichts verschwindet spurlos.
	const anwesenheit = demo.anwesenheit[terminId];
	demo.termineGeloescht.push({
		termin: $state.snapshot(termin) as KalenderTermin,
		...(anwesenheit ? { anwesenheit: [...anwesenheit] } : {}),
		...(demo.abgesagt.includes(terminId) ? { warAbgesagt: true as const } : {}),
		am: lokalIso(demoJetzt()),
		vonId: demo.ichId
	});
	protokollieren('termin-geloescht', { gruppeId: termin.gruppe });
	demo.termine = demo.termine.filter((t) => t.id !== terminId);
	demo.eigeneTermine = demo.eigeneTermine.filter((x) => x !== terminId);
	demo.abgesagt = demo.abgesagt.filter((x) => x !== terminId);
	// Alle Meldungen zum Termin (Absage, Änderungen) verschwinden mit ihm.
	meldungenEntfernen(`termin:${terminId}`);
	delete demo.anwesenheit[terminId];
	return true;
}

/** Info zurückziehen: Sie verschwindet bei den Familien, bleibt im Archiv. */
export function infoZurueckziehen(infoId: string): void {
	if (glRechtFehlt('planen')) return;
	const info = demo.infos.find((i) => i.id === infoId);
	if (!info) return;
	// Archiv (28.11.): bei den Familien weg, im Archiv der Leitung nachvollziehbar.
	demo.infosZurueckgezogen.push({
		info: $state.snapshot(info) as GruppenInfo,
		am: lokalIso(demoJetzt()),
		vonId: demo.ichId
	});
	protokollieren('gruppeninfo-zurueckgezogen', { gruppeId: info.gruppe });
	demo.infos = demo.infos.filter((i) => i.id !== infoId);
}

/**
 * Kennung des angemeldeten Benutzerkontos für den Gelesen-Stand (Rework P5):
 * bei Leitungskonten die Person (`demo.ichId`), auch im Familienbereich, sonst
 * das Konto. Hängt an der Hauptrolle, nicht an der wirkenden Rolle: Eine GL
 * zugleich Elternteil hat so einen Stand in beiden Bereichen. Steht hier statt
 * in `kennung.svelte.ts`, damit `zustand.svelte.ts` nichts zurück importiert.
 */
export function meineKennung(): string {
	return demo.hauptrolle === 'leitung' ? demo.ichId : (demo.kontoId ?? 'gast');
}

/** Meldungs-IDs als gelesen merken, für das angemeldete Benutzerkonto, ohne Doppelte. */
export function gelesenMerken(ids: string[]): void {
	const kennung = meineKennung();
	// Erst zuweisen, dann lesen: `??=` gäbe das rohe Array zurück, nicht den reaktiven Proxy.
	if (!demo.gelesenJe[kennung]) demo.gelesenJe[kennung] = [];
	const liste = demo.gelesenJe[kennung];
	for (const id of ids) if (!liste.includes(id)) liste.push(id);
}

/**
 * Elternkonto, für das „Gelesen“ gilt: das angemeldete Familienkonto, bei
 * einer Leitungsperson, die zugleich Elternteil ist, ihr Elternkonto (nicht
 * die Personen-ID, sonst fehlte die Bestätigung bei der Familie).
 */
export function familienKonto(): string | undefined {
	if (demo.hauptrolle === 'leitung') return elternKontoVon(demo.ichId, demo.konten)?.id;
	return demo.kontoId ?? undefined;
}

/**
 * Gelesene Info-IDs der eigenen Familie: nur, was mit „Gelesen“ bestätigt ist
 * (User 6.12.). Gilt überall gleich: Neu-Marke, „Bitte erledigen“, Mein Bereich.
 */
export function gelesenInfos(): string[] {
	const konto = familienKonto();
	if (!konto) return [];
	return Object.entries(demo.infoBestaetigt)
		.filter(([, wer]) => konto in wer)
		.map(([id]) => id);
}

/** „Gelesen“ getippt: gilt für die ganze Familie, die Glocke-Meldung gilt mit als gelesen. */
export function infoGelesen(infoId: string): void {
	const konto = familienKonto();
	if (!konto) return;
	if (!demo.infoBestaetigt[infoId]) demo.infoBestaetigt[infoId] = {};
	demo.infoBestaetigt[infoId][konto] = lokalIso(demoJetzt());
	gelesenMerken([`info:${infoId}`]);
}

/** „Rückgängig“ nach „Gelesen“. */
export function infoGelesenZuruecknehmen(infoId: string): void {
	const konto = familienKonto();
	const wer = demo.infoBestaetigt[infoId];
	if (konto && wer && konto in wer) delete wer[konto];
}

export function infoIstGelesen(infoId: string): boolean {
	return gelesenInfos().includes(infoId);
}

/**
 * Lesestand einer Info für die Leitung: alle Elternkonten mit mindestens einem
 * Kind in der Gruppe der Info, aufgeteilt in gelesen und offen (nach Name).
 */
export function infoLesestand(info: GruppenInfo): { gelesen: Konto[]; offen: Konto[] } {
	const wer = demo.infoBestaetigt[info.id] ?? {};
	const familien = demo.konten
		.filter(
			(k) =>
				k.art === 'eltern' &&
				demo.kinder.some((c) => c.eltern.includes(k.id) && c.gruppen.includes(info.gruppe))
		)
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));
	return {
		gelesen: familien.filter((k) => k.id in wer),
		offen: familien.filter((k) => !(k.id in wer))
	};
}

/**
 * Alle Kennungen, an die Meldungen für das angemeldete Benutzerkonto gehen
 * können (Rework P5): bei einer GL zugleich Elternteil die Person und ihr
 * Eltern-Konto, sonst nur `meineKennung()`. Die erste ist der Auslöser.
 */
export function meineKennungen(): string[] {
	if (demo.hauptrolle !== 'leitung') return [meineKennung()];
	const elternKonto = elternKontoVon(demo.ichId, demo.konten)?.id;
	return elternKonto ? [demo.ichId, elternKonto] : [demo.ichId];
}

/**
 * „Jetzt“ der Testversion: die echte Uhrzeit am Stichtag (`demoStichtag`).
 * Liegt das echte Datum nach den Testdaten, gilt die Uhrzeit am Rückfalltag,
 * damit vorbereitete Meldungen nicht aus der 30-Tage-Grenze fallen (R6).
 */
export function demoJetzt(): Date {
	// Nur ein einmal gelesener Zeitpunkt, kein reaktiver Zustand (wie `heuteDemo`).
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const echt = new Date();
	const tag = demoStichtag(tagSchluessel(echt));
	if (tag === tagSchluessel(echt)) return echt;
	const [j, m, t] = tag.split('-').map(Number);
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	return new Date(j, m - 1, t, echt.getHours(), echt.getMinutes(), echt.getSeconds());
}

/**
 * Eine Meldung für die Glocke speichern (Rework P5, Spez. §4.2). Zeit ist
 * `demoJetzt()`, Auslöser das angemeldete Benutzerkonto, das sie darum nie
 * selbst sieht. Ohne Empfänger passiert nichts; eine Meldung mit gleicher ID
 * wird ersetzt. Erst aufrufen, wenn die Aktion ihre Prüfungen bestanden hat.
 * Steht hier (und nicht nur in `meldungenAktionen.svelte.ts`), weil die
 * Aktionen dieses Moduls melden und `zustand.svelte.ts` nichts zurück importiert.
 */
export function melden(m: Omit<GespeicherteMeldung, 'zeit' | 'von'> & { zeit?: string }): void {
	const an = ohneDoppelte(m.an);
	if (an.length === 0) return;
	demo.meldungen = [
		...demo.meldungen.filter((x) => x.id !== m.id),
		{ ...m, an, zeit: m.zeit ?? demoJetzt().toISOString(), von: meineKennungen()[0] }
	];
}

/** Meldungen entfernen, deren ID `praefix` ist oder mit `praefix:` beginnt (z. B. `termin:<id>`). */
export function meldungenEntfernen(praefix: string): void {
	const trifft = (id: string) => id === praefix || id.startsWith(`${praefix}:`);
	demo.meldungen = demo.meldungen.filter((m) => !trifft(m.id));
	// Auch aus dem Gelesen-Stand: Kommt dieselbe Meldung wieder (erneut
	// abgesagt), ist sie wieder ungelesen (Review P5).
	for (const [kennung, ids] of Object.entries(demo.gelesenJe))
		if (ids.some(trifft)) demo.gelesenJe[kennung] = ids.filter((id) => !trifft(id));
}

/**
 * Familien einer Gruppe: die Eltern-Konten ihrer aktiven Kinder und die eigenen
 * Konten der Kinder (Jugendliche, Mitglieder), ohne Doppelte. Dieselben, die
 * Termine und Infos der Gruppe sehen (`termineFuer`, `infoAufgaben`).
 */
export function familienKennungenDerGruppe(gruppeId: string): string[] {
	return ohneDoppelte(
		demo.kinder
			.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppeId))
			.flatMap((k) => [...k.eltern, ...(k.selbst ? [k.selbst] : [])])
	);
}

/**
 * Die Familie eines Kindes: seine Eltern-Konten und sein eigenes Konto
 * (Jugendliche, Mitglieder), ohne Doppelte (P9f2a-Nachtrag F7: Glocke bei
 * Einteilung). Unbekannt: niemand.
 */
export function kennungenFuerKind(kindId: string): string[] {
	const k = demo.kinder.find((x) => x.id === kindId);
	return k ? ohneDoppelte([...k.eltern, ...(k.selbst ? [k.selbst] : [])]) : [];
}

/**
 * Wer einen Termin sieht: bei Anmeldungen zu Aktionen (`fuer`) die Familien
 * der angemeldeten Kinder, bei der Pfarre alle Familien-, Jugend- und
 * Mitgliedskonten, sonst die Familien der Gruppe. Unbekannt: niemand.
 */
export function kennungenFuerTermin(terminId: string): string[] {
	const termin = demo.termine.find((t) => t.id === terminId);
	if (!termin) return [];
	if (termin.fuer)
		return ohneDoppelte(
			demo.kinder
				.filter((k) => k.status === 'aktiv' && termin.fuer!.includes(k.id))
				.flatMap((k) => [...k.eltern, ...(k.selbst ? [k.selbst] : [])])
		);
	if (termin.gruppe === 'pfarre') return demo.konten.map((k) => k.id);
	return familienKennungenDerGruppe(termin.gruppe);
}

/**
 * GL macht einen Vorschlag zu Allergie oder Erlaubnis: Er gilt sofort und
 * wartet auf die Eltern (Spez. §3.2). Das Bestätigen kommt mit Paket 4. Ändert
 * sich dadurch nichts (Allergen schon da/schon weg, Erlaubnis schon auf dem
 * Wert), gibt es keinen Vorschlag und kein Protokoll, nur `false`. Gibt es
 * schon einen offenen Vorschlag zu genau diesem Feld, ersetzt der neue ihn,
 * behält aber dessen ursprünglichen `vorher`-Stand (Kette von Vorschlägen).
 */
export function vorschlagMachen(kindId: string, aenderung: Aenderung, datum: string): boolean {
	// Nur die Leitung schlägt vor (Eltern ändern direkt über „Meine Kinder“).
	if (demo.rolle !== 'leitung' || glRechtFehlt('stammblatt')) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	// `datum` ist der Stichtag (Paket 5c: auch eingeteilte GL während der Einteilung).
	if (!kind || !leitungDarfMithelfen(kind, datum)) return false;
	// GL zugleich Elternteil (Entscheidung 23.10.): am eigenen Kind keine
	// GL-Vorschläge, das regelt die Person als Elternteil unter „Meine Kinder“.
	if (istKindVonPerson(kind, demo.ichId, demo.konten)) return false;
	// Fix M-1 (Controller-Entscheidung): Ohne Eltern-Konto entscheidet über
	// Erlaubnisse nur die eigene GL bzw. die Verwaltung, eine nur eingeteilte
	// GL schlägt dort ausschließlich Allergien vor.
	if (aenderung.bereich === 'erlaubnis' && !leitungDarfErlaubnisVorschlag(kind)) return false;

	const feld =
		aenderung.bereich === 'allergie'
			? { bereich: 'allergie' as const, allergen: aenderung.allergen }
			: { bereich: 'erlaubnis' as const, erlaubnis: aenderung.erlaubnis };

	const jetzt = feldWert(kind, feld);
	const ziel = aenderung.bereich === 'allergie' ? aenderung.hinzufuegen : aenderung.wert;
	if (jetzt === ziel) return false;

	const alt = vorschlagFuer(kind, feld);
	const vorher = alt ? alt.vorher : jetzt;
	if (alt) kind.vorschlaege = kind.vorschlaege.filter((v) => v.id !== alt.id);

	aenderungAnwenden(kind, aenderung);
	const vonId = demo.ichId;
	const vonName = demo.personen.find((p) => p.id === vonId)?.name ?? vonId;
	kind.vorschlaege.push({ id: neueId('v'), aenderung, vonId, vonName, datum, vorher });
	protokollieren('vorschlag-gemacht', { kindId });
	return true;
}

/**
 * Hinweis für die Leitung setzen, kürzen oder (leer) entfernen. Mehr als
 * HINWEIS_MAX Zeichen ändert nichts und gibt false zurück. Protokolliert nur
 * bei einer echten Änderung. Auch eingeteilte GL während der Einteilung
 * (Paket 5c, `leitungDarfMithelfen` am `stichtag`).
 */
export function hinweisSetzen(kindId: string, text: string, stichtag: string): boolean {
	// Nur die Leitung schreibt den Hinweis für die Leitung (Review GL zugleich Elternteil, M2).
	if (demo.rolle !== 'leitung' || glRechtFehlt('stammblatt')) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !leitungDarfMithelfen(kind, stichtag)) return false;
	const gekuerzt = text.trim();
	if (gekuerzt.length > HINWEIS_MAX) return false;
	const neu = gekuerzt || undefined;
	if (neu === kind.hinweisLeitung) return true;
	kind.hinweisLeitung = neu;
	protokollieren('hinweis-geaendert', { kindId });
	return true;
}

/** Blick auf die Abholung eines Kindes (Spez. §6: Routine, aber protokolliert). */
export function abholungAnsehen(kindId: string): void {
	protokollieren('abholung-angesehen', { kindId });
}

/*
 * Gruppen verwalten (Paket 3, Spez. §2, §4.1, §5): Einladungen, Gruppen-Codes,
 * wartende Anmeldungen, Gruppenwechsel, Entfernen aus der Gruppe,
 * „nicht mehr dabei“ und das Bearbeiten einer Gruppe.
 */

/** Zeichen für Codes: ohne 0/1/I/L/O, um Verwechslungen beim Abschreiben zu vermeiden. */
const codeZeichen = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let codeNummer = 0;

/**
 * Großbuchstaben ohne Umlaute, z. B. „Füchse“ → „FUECHSE“. Grundlage für den
 * Code-Präfix, nicht exportiert.
 */
function ohneUmlaute(text: string): string {
	// toUpperCase() wandelt „ß“ bereits in „SS“, nur die Umlaute bleiben zu ersetzen.
	return text.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE');
}

/**
 * Lesbarer Code, z. B. „FUE-7K2Q“: 3 Buchstaben aus dem (Gruppen-)Namen,
 * dazu 4 Zeichen aus einem Zähler statt `Math.random`, damit Codes in Tests
 * eindeutig und nachvollziehbar sind. Ohne brauchbaren Namen (z. B. ein Kind
 * ohne Gruppe) wird „KIN“ als Präfix verwendet.
 */
export function codeErzeugen(name: string): string {
	const praefix =
		ohneUmlaute(name)
			.replace(/[^A-Z]/g, '')
			.slice(0, 3) || 'KIN';
	const vergeben = [...demo.einladungen, ...demo.gruppenCodes].map((c) => c.code);
	for (;;) {
		let n = ++codeNummer;
		let suffix = '';
		for (let i = 0; i < 4; i++) {
			suffix = codeZeichen[n % codeZeichen.length] + suffix;
			n = Math.floor(n / codeZeichen.length);
		}
		const code = `${praefix}-${suffix}`;
		// Der Zähler beginnt nach jedem Neuladen von vorn, gespeicherte Codes bleiben.
		if (!vergeben.includes(code)) return code;
	}
}

/**
 * Neues Kind in einer Gruppe anlegen (Spez. §4.1 Weg 1): Vorname und
 * Nachname sind Pflicht, werden getrimmt und dürfen höchstens KIND_NAME_MAX
 * Zeichen haben (wie `maxlength` im Dialog). Dazu entsteht eine persönliche
 * Einladung mit Code. Leere oder zu lange Felder oder eine unbekannte Gruppe
 * ergeben `null`.
 */
export function kindAnlegen(
	gruppeId: string,
	vorname: string,
	nachname: string,
	stichtag: string
): { kindId: string; code: string } | null {
	if (glRechtFehlt('aufnehmen')) return null;
	const v = vorname.trim();
	const n = nachname.trim();
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!v || !n || v.length > KIND_NAME_MAX || n.length > KIND_NAME_MAX || !gruppe) return null;
	const kindId = neueId('k');
	const kind: Kind = {
		id: kindId,
		vorname: v,
		nachname: n,
		gruppen: [gruppeId],
		status: 'aktiv',
		erlaubnisse: {},
		abholung: [],
		notfall: { kontakte: [], allergene: [] },
		vorschlaege: [],
		eltern: [],
		einwilligung: {}
	};
	demo.kinder.push(kind);
	const code = codeErzeugen(gruppe.name);
	demo.einladungen.push({ code, kindId, erstellt: stichtag, eingeloest: false });
	protokollieren('kind-angelegt', { kindId });
	return { kindId, code };
}

/**
 * Einladung eines Kindes erneuern: Die alte wird ersetzt, ein neuer Code
 * entsteht. Unbekanntes Kind ergibt `null`.
 */
export function einladungErneuern(kindId: string, stichtag: string): string | null {
	if (glRechtFehlt('aufnehmen')) return null;
	const kind = demo.kinder.find((k) => k.id === kindId);
	// Nur für Kinder der eigenen Gruppen oder als Verwaltung (Extra-Welle, Kinderschutz).
	if (!kind || !leitungDarfKindSchreiben(kind)) return null;
	// Ein volljähriges Mitglied mit eigenem Konto entscheidet selbst (Block-
	// Review Fix L1): kein neuer Eltern-Link mehr, auch wenn noch Eltern
	// verbunden sind.
	if (mitgliedEntscheidetSelbst(kind, stichtag)) return null;
	const gruppe = demo.gruppen.find((g) => g.id === kind.gruppen[0]);
	const code = codeErzeugen(gruppe?.name ?? '');
	// Ein offener Trennen-Link (`art: 'selbst'`, Paket 5b Task 4) ist ein ganz
	// eigenes Konto-Versprechen und bleibt unberührt, wenn die Leitung hier nur
	// den gewöhnlichen Eltern-Link erneuert.
	demo.einladungen = demo.einladungen.filter((e) => e.kindId !== kindId || e.art === 'selbst');
	demo.einladungen.push({ code, kindId, erstellt: stichtag, eingeloest: false });
	protokollieren('einladung-erstellt', { kindId });
	return code;
}

/** Gruppen-Code erstellen (Spez. §4.1 Weg 2): ersetzt den bisherigen Code der Gruppe. */
export function gruppenCodeErzeugen(gruppeId: string, stichtag: string): string | null {
	if (glRechtFehlt('aufnehmen')) return null;
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	const code = codeErzeugen(gruppe?.name ?? '');
	demo.gruppenCodes = demo.gruppenCodes.filter((c) => c.gruppeId !== gruppeId);
	demo.gruppenCodes.push({ code, gruppeId, erstellt: stichtag });
	protokollieren('gruppencode-erstellt', { gruppeId });
	return code;
}

/**
 * Die GL bestätigt eine wartende Anmeldung: Daraus wird ein aktives Kind in
 * der Gruppe, die Anmeldung verschwindet. Unbekannte `id` ergibt `null`.
 */
export function anmeldungBestaetigen(id: string): string | null {
	if (glRechtFehlt('aufnehmen')) return null;
	const index = demo.wartend.findIndex((w) => w.id === id);
	if (index < 0) return null;
	const w = demo.wartend[index];
	const kindId = neueId('k');
	const kind: Kind = {
		id: kindId,
		vorname: w.vorname,
		nachname: w.nachname,
		geburtsdatum: w.geburtsdatum,
		gruppen: [w.gruppeId],
		status: 'aktiv',
		erlaubnisse: {},
		abholung: [],
		notfall: { kontakte: [], allergene: [] },
		vorschlaege: [],
		// Die Eltern, die über den Gruppen-Code angemeldet haben, bleiben verbunden (Spez. §4.2).
		eltern: [w.elternKontoId],
		einwilligung: {}
	};
	demo.kinder.push(kind);
	demo.wartend.splice(index, 1);
	protokollieren('anmeldung-bestaetigt', { kindId });
	melden({
		id: `anmeldung:${w.id}`,
		art: 'anfrage',
		text: `Anmeldung von ${w.vorname} für die ${gruppenNameAufloesen(w.gruppeId)} bestätigt`,
		pfad: `/mehr/kinder/${kindId}`,
		an: [w.elternKontoId]
	});
	return kindId;
}

/** Die GL lehnt eine wartende Anmeldung ab: Sie verschwindet ohne Kind. */
export function anmeldungAblehnen(id: string): boolean {
	if (glRechtFehlt('aufnehmen')) return false;
	const index = demo.wartend.findIndex((w) => w.id === id);
	if (index < 0) return false;
	const w = demo.wartend[index];
	const gruppeId = w.gruppeId;
	demo.wartend.splice(index, 1);
	protokollieren('anmeldung-abgelehnt', { gruppeId });
	melden({
		id: `anmeldung:${w.id}`,
		art: 'anfrage',
		text: `Anmeldung von ${w.vorname} für die ${gruppenNameAufloesen(gruppeId)} wurde nicht angenommen`,
		pfad: '/mehr/kinder',
		an: [w.elternKontoId]
	});
	return true;
}

/**
 * Die alte GL schlägt einen Wechsel vor (Spez. §2.1). `false`, wenn schon
 * eine offene Anfrage für dieses Kind besteht, `vonGruppe` und `nachGruppe`
 * gleich sind, das Kind nicht aktiv oder nicht in `vonGruppe` ist oder es
 * schon in `nachGruppe` ist.
 */
export function wechselVorschlagen(
	kindId: string,
	vonGruppe: string,
	nachGruppe: string,
	datum: string,
	jahreswechsel = false
): boolean {
	if (glRechtFehlt('wechsel')) return false;
	// Nur aus einer Gruppe, die die Person leitet, oder als Verwaltung (Extra-Welle).
	if (!leitungDarfGruppe(vonGruppe)) return false;
	if (vonGruppe === nachGruppe) return false;
	if (demo.wechsel.some((w) => w.kindId === kindId)) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (
		!kind ||
		kind.status !== 'aktiv' ||
		!kind.gruppen.includes(vonGruppe) ||
		kind.gruppen.includes(nachGruppe)
	)
		return false;
	const vonId = demo.ichId;
	const vonName = demo.personen.find((p) => p.id === vonId)?.name ?? vonId;
	const eintrag: Wechselanfrage = {
		id: neueId('x'),
		kindId,
		vonGruppe,
		nachGruppe,
		vonId,
		vonName,
		datum
	};
	if (jahreswechsel) eintrag.jahreswechsel = true;
	demo.wechsel.push(eintrag);
	protokollieren('wechsel-vorgeschlagen', { kindId, gruppeId: nachGruppe });
	return true;
}

/**
 * Die neue GL nimmt einen Wechsel an: Das Kind wechselt die Gruppe, die
 * Anfrage wird entfernt. Unbekannte `id` ergibt `false`. Gibt es das Kind
 * nicht mehr, verschwindet die Anfrage ohne Protokoll und es gibt `false`.
 */
export function wechselAnnehmen(id: string): boolean {
	if (glRechtFehlt('wechsel')) return false;
	const index = demo.wechsel.findIndex((w) => w.id === id);
	if (index < 0) return false;
	const w = demo.wechsel[index];
	const kind = demo.kinder.find((k) => k.id === w.kindId);
	demo.wechsel.splice(index, 1);
	if (!kind) return false;
	const i = kind.gruppen.indexOf(w.vonGruppe);
	if (i >= 0) kind.gruppen.splice(i, 1);
	if (!kind.gruppen.includes(w.nachGruppe)) kind.gruppen.push(w.nachGruppe);
	kind.ohneGruppeSeit = undefined; // hat jetzt wieder eine Gruppe (Paket 5b Task 4)
	protokollieren('wechsel-angenommen', { kindId: w.kindId, gruppeId: w.nachGruppe });
	return true;
}

/** Eine Wechselanfrage entfernen (abgelehnt oder zurückgezogen), ohne das Kind zu ändern. */
function wechselEntfernen(id: string, aktion: ProtokollAktion): boolean {
	const index = demo.wechsel.findIndex((w) => w.id === id);
	if (index < 0) return false;
	const { kindId, nachGruppe } = demo.wechsel[index];
	demo.wechsel.splice(index, 1);
	protokollieren(aktion, { kindId, gruppeId: nachGruppe });
	return true;
}

/** Die neue GL lehnt einen vorgeschlagenen Wechsel ab. */
export function wechselAblehnen(id: string): boolean {
	if (glRechtFehlt('wechsel')) return false;
	return wechselEntfernen(id, 'wechsel-abgelehnt');
}

/** Die alte GL zieht einen vorgeschlagenen Wechsel zurück. */
export function wechselZurueckziehen(id: string): boolean {
	if (glRechtFehlt('wechsel')) return false;
	return wechselEntfernen(id, 'wechsel-zurueckgezogen');
}

/**
 * Kind aus einer Gruppe nehmen: Danach ohne Gruppe ist es „Nicht
 * zugeordnet“ (keine eigene Gruppe, Spez. Entscheidung 18.10.). Offene
 * Wechselanfragen dieses Kindes aus dieser Gruppe werden entfernt.
 */
export function ausGruppeNehmen(kindId: string, gruppeId: string, stichtag: string): boolean {
	if (glRechtFehlt('herausnehmen')) return false;
	// Nur aus einer Gruppe, die die Person leitet, oder als Verwaltung (Extra-Welle).
	if (!leitungDarfGruppe(gruppeId)) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !kind.gruppen.includes(gruppeId)) return false;
	kind.gruppen = kind.gruppen.filter((g) => g !== gruppeId);
	demo.wechsel = demo.wechsel.filter((w) => !(w.kindId === kindId && w.vonGruppe === gruppeId));
	// Verliert ein aktives Kind dadurch seine letzte Gruppe, ist es „ohne
	// Gruppe“ im Sinn des Hinweises (Paket 5b Task 4, nie bei gesperrt).
	if (kind.gruppen.length === 0) kind.ohneGruppeSeit = stichtag;
	protokollieren('aus-gruppe-genommen', { kindId, gruppeId });
	return true;
}

/**
 * Nur Verantwortliche/Admin (in der Leitungsansicht) ordnen ein aktives Kind (meist „nicht zugeordnet“,
 * aber auch sonst) einer weiteren Gruppe zu (Follow-up A, Paket 3). `false`
 * bei unbekanntem Kind/unbekannter Gruppe, bei einem nicht aktiven Kind oder
 * wenn das Kind schon in der Gruppe ist (dann auch kein Protokoll).
 */
export function kindZuordnen(kindId: string, gruppeId: string): boolean {
	// Nur die Verwaltung (Aktion unter „Nicht zugeordnet“, Extra-Welle).
	if (!nurVerwaltung()) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!kind || !gruppe || kind.status !== 'aktiv') return false;
	if (kind.gruppen.includes(gruppeId)) return false;
	kind.gruppen.push(gruppeId);
	kind.ohneGruppeSeit = undefined; // hat jetzt wieder eine Gruppe (Paket 5b Task 4)
	protokollieren('kind-zugeordnet', { kindId, gruppeId });
	return true;
}

/**
 * Die GL meldet ein Kind für eine Gruppe als „nicht mehr dabei” (Spez. §5,
 * Produktentscheidung 18.10.: nur diese Gruppe, Sondergruppen wie `minis`
 * zählen mit). Bleibt danach keine Gruppe mehr übrig (auch ein Kind, das
 * schon ohne Gruppe war, zählt dazu), wird das Kind für die GL gesperrt,
 * offene Wechselanfragen und die offene Einladung (noch nicht eingelöst)
 * verschwinden, und es entsteht eine Löschanfrage (bearbeitet erst in Paket
 * 5). Nichts wird automatisch gelöscht. Hat das Kind schon eine offene
 * Löschanfrage (gleich aus welchem Grund), entsteht keine zweite. Schon
 * gesperrt, oder `gruppeId` ändert nichts und es bleiben andere Gruppen
 * übrig: `false`, kein Protokoll.
 */
export function nichtMehrDabei(kindId: string, gruppeId: string, datum: string): boolean {
	if (glRechtFehlt('herausnehmen')) return false;
	// Nur für die angegebene eigene Gruppe oder als Verwaltung (Extra-Welle).
	if (!leitungDarfGruppe(gruppeId)) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || kind.status === 'gesperrt') return false;
	const warInGruppe = kind.gruppen.includes(gruppeId);
	if (warInGruppe) {
		kind.gruppen = kind.gruppen.filter((g) => g !== gruppeId);
		demo.wechsel = demo.wechsel.filter((w) => !(w.kindId === kindId && w.vonGruppe === gruppeId));
	}
	if (kind.gruppen.length > 0) {
		if (!warInGruppe) return false;
		protokollieren('nicht-mehr-dabei', { kindId, gruppeId });
		return true;
	}
	// Keine Gruppe (mehr) übrig: wie bisher sperren und Löschanfrage erzeugen.
	const hatAnfrage = demo.loeschanfragen.some((l) => l.kindId === kindId);
	kind.status = 'gesperrt';
	demo.wechsel = demo.wechsel.filter((w) => w.kindId !== kindId);
	// Ein offener Trennen-Link (`art: 'selbst'`, Paket 5b Task 4) bleibt auch
	// hier unberührt: Er gehört dem Kind selbst, nicht der Gruppenmitgliedschaft.
	demo.einladungen = demo.einladungen.filter(
		(e) => e.kindId !== kindId || e.eingeloest || e.art === 'selbst'
	);
	if (!hatAnfrage) {
		const vonId = demo.ichId;
		const vonName = demo.personen.find((p) => p.id === vonId)?.name ?? vonId;
		demo.loeschanfragen.push({
			id: neueId('l'),
			kindId,
			grund: 'nicht-mehr-dabei',
			vonId,
			vonName,
			datum
		});
	}
	protokollieren('nicht-mehr-dabei', { kindId, gruppeId });
	return true;
}

export type { GruppeBearbeitenEingabe } from '../verwaltung/gruppen';

/**
 * Gruppe bearbeiten: Name getrimmt und Pflicht (höchstens 30 Zeichen),
 * Symbol optional (höchstens 4 Zeichen, leer entfernt es), Altersbereich
 * ganzzahlig mit `0 ≤ alterVon ≤ alterBis ≤ 18` (Prüfung in
 * `gruppeEingabeFehler`, dieselbe wie im Dialog). Ungültige Eingaben ändern nichts und
 * ergeben `false`. Ändert sich nichts, gibt es `true` ohne Protokoll.
 */
export function gruppeBearbeiten(gruppeId: string, eingabe: GruppeBearbeitenEingabe): boolean {
	if (glRechtFehlt('gruppe-bearbeiten')) return false;
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!gruppe) return false;
	if (Object.keys(gruppeEingabeFehler(eingabe)).length) return false;
	const name = eingabe.name.trim();
	const symbol = eingabe.symbol?.trim() || undefined;
	// Nach der Prüfung sind beide Alter ganze Zahlen.
	const alterVon = eingabe.alterVon!;
	const alterBis = eingabe.alterBis!;
	if (
		gruppe.name === name &&
		gruppe.symbol === symbol &&
		gruppe.alterVon === alterVon &&
		gruppe.alterBis === alterBis
	)
		return true;
	const vorher = gruppe.name;
	gruppe.name = name;
	gruppe.symbol = symbol;
	gruppe.alterVon = alterVon;
	gruppe.alterBis = alterBis;
	protokollieren('gruppe-bearbeitet', {
		gruppeId,
		...(vorher !== name ? { gruppeNameVorher: vorher } : {})
	});
	return true;
}

/*
 * Paket 4 „Mein Kind“ (Spez. §3.2, §4.2, §4.3, §4.5): Eltern und Jugendliche
 * bearbeiten ihr eigenes Kind, willigen ein oder widerrufen, bestätigen oder
 * lehnen Vorschläge der GL ab, bestätigen „Daten noch aktuell?“, stellen die
 * Sichtbarkeit für Jugendliche ein, beantragen die Löschung, laden ein
 * weiteres Elternteil ein und lösen Codes ein. Protokolliert wird, wie
 * überall sonst, nie der Inhalt. `wer` ist in diesen Aktionen immer
 * `demo.kontoId` (Eltern/Jugendliche/Mitglieder), siehe `protokollieren`.
 */

export type KindBearbeitenEingabe = Partial<Pick<Kind, 'rufname' | 'geburtsdatum' | 'tshirt'>> & {
	erlaubnisse?: Erlaubnisse;
	abholung?: Kontaktperson[];
	notfall?: Kind['notfall'];
};

const kontaktGueltig = (k: Kontaktperson): boolean =>
	k.name.trim() !== '' && k.telefon.trim() !== '';

/** JJJJ-MM-TT, wie `<input type="date">` liefert. */
const GEBURTSDATUM_MUSTER = /^\d{4}-\d{2}-\d{2}$/;

/** Das Konto des angemeldeten Kontos (`demo.kontoId`), falls vorhanden. */
function meinKonto(): Konto | undefined {
	const kontoId = demo.kontoId;
	return kontoId ? demo.konten.find((k) => k.id === kontoId) : undefined;
}

/** Gehört dieses Kind zum angemeldeten Konto (Eltern oder das Kind selbst)? */
function eigenesKind(kind: Kind): boolean {
	return istEigenesKind(kind, demo.rolle, demo.kontoId, meinKonto());
}

/**
 * Was das angemeldete Konto bei diesem Kind sehen/bearbeiten darf: Eltern
 * über `elternDuerfen`, Jugendliche/Mitglieder über `selbstDarf` (siehe dort,
 * `verwaltung/einwilligung.ts`). Setzt nicht voraus, dass es das eigene Kind
 * ist — das prüfen die Aufrufer über `eigenesKind`/`istEigenesKind` zuerst.
 */
function meineRechte(kind: Kind, stichtag: string): MeinKindRechte {
	return meinKonto()?.art === 'eltern' ? elternDuerfen(kind, stichtag) : selbstDarf(kind, stichtag);
}

/**
 * Entfernt offene Vorschläge der GL zu Feldern, die eine eigene Eingabe der
 * Eltern bzw. des Kindes selbst gerade ändert: Die eigene Eingabe ersetzt den
 * Vorschlag (vorgemerkter Fix, Paket 5a). Betroffen sind Allergie-Vorschläge,
 * wenn `notfall` geändert wird, und der Vorschlag zur jeweiligen Erlaubnis,
 * wenn `erlaubnisse` geändert wird; ein Vorschlag zu einer anderen Erlaubnis
 * bleibt. Muss aufgerufen werden, bevor `kind.notfall`/`kind.erlaubnisse`
 * überschrieben werden, da hier noch der Stand vor der Eingabe zum Vergleich
 * steht.
 */
function vorschlaegeNachEigenerEingabeEntfernen(
	kind: Kind,
	neuErlaubnisse: Erlaubnisse | undefined,
	neuNotfall: Kind['notfall'] | undefined
): void {
	if (!neuErlaubnisse && !neuNotfall) return;
	kind.vorschlaege = kind.vorschlaege.filter((v) => {
		const { aenderung } = v;
		if (aenderung.bereich === 'allergie') {
			if (!neuNotfall) return true;
			const vorher = kind.notfall.allergene.includes(aenderung.allergen);
			const nachher = neuNotfall.allergene.includes(aenderung.allergen);
			return vorher === nachher;
		}
		if (!neuErlaubnisse) return true;
		return kind.erlaubnisse[aenderung.erlaubnis] === neuErlaubnisse[aenderung.erlaubnis];
	});
}

/**
 * Pflegt die Leitung (ohne eigenes Kind-Konto) das Stammblatt dieses Kindes
 * (Spez. §4.4, Paket 5b Task 1)? Nur wenn `stammblattDurchLeitung(kind)` gilt
 * (ohne Eltern-Konto, keine Eltern, kein eigenes Konto) und die angemeldete
 * Person Verwaltung oder GL einer Gruppe des Kindes ist. Task 2 ergänzt die
 * zusätzliche Prüfung auf das Recht `'stammblatt'`. Holt die Person direkt
 * über `demo.personen`, nicht über `auswahl.svelte.ts` (siehe Kopf dieser
 * Datei: kein Import von dort).
 */
function leitungDarfStammblatt(kind: Kind): boolean {
	if (demo.rolle !== 'leitung' || !stammblattDurchLeitung(kind)) return false;
	if (glRechtFehlt('stammblatt')) return false;
	return leitungDarfKindSchreiben(kind);
}

/**
 * Eltern oder das Kind selbst (mit eigenem Konto) bearbeiten Stammdaten
 * (Rufname/Geburtsdatum/T-Shirt), Abholung und/oder Notfallkarte
 * (`daten`-Rechte, `meineRechte`) bzw. die Erlaubnisse (`erlaubnisse`-Recht,
 * bei 14–17 bleibt das Sache der Eltern, ab 18 oder ohne eigenes Kind-Konto
 * entscheidet, wer die `daten`/`erlaubnisse` laut `meineRechte` darf). Ohne
 * Eltern-Konto (Spez. §4.4, Paket 5b Task 1) pflegt stattdessen die Leitung
 * das Stammblatt (`leitungDarfStammblatt`), mit den Rechten `{ daten: true,
 * erlaubnisse: true, einwilligungen: false }` — die Einwilligung bleibt
 * Sache der Eltern bzw. läuft über Papier-Erklärungen (`papierAktionen.svelte.ts`).
 * `notfall` nur mit gültiger Einwilligung in Gesundheitsdaten, sonst
 * `false`. Validierung: `geburtsdatum`, wenn angegeben, im Format
 * JJJJ-MM-TT, nicht leer und nicht nach dem Stichtag; Name und Telefon
 * jeder Abhol- bzw. Notfallperson nicht leer; höchstens 2 Notfallkontakte.
 * Ungültige Eingaben, ein fremdes Kind oder ein nicht erlaubter Bereich
 * ändern nichts und ergeben `false`. Gibt es keine echte Änderung,
 * ebenfalls `false`, aber ohne Protokoll.
 */
export function kindBearbeiten(
	kindId: string,
	aenderung: KindBearbeitenEingabe,
	stichtag: string
): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return false;
	const ueberEigenesKind = eigenesKind(kind);
	if (!ueberEigenesKind && !leitungDarfStammblatt(kind)) return false;
	const rechte: MeinKindRechte = ueberEigenesKind
		? meineRechte(kind, stichtag)
		: { daten: true, erlaubnisse: true, einwilligungen: false };

	const beruehrtDaten =
		'rufname' in aenderung ||
		'geburtsdatum' in aenderung ||
		'tshirt' in aenderung ||
		aenderung.abholung !== undefined ||
		aenderung.notfall !== undefined;
	if (beruehrtDaten && !rechte.daten) return false;
	if (aenderung.erlaubnisse !== undefined && !rechte.erlaubnisse) return false;

	if ('geburtsdatum' in aenderung) {
		const g = aenderung.geburtsdatum;
		if (!g || !GEBURTSDATUM_MUSTER.test(g) || g > stichtag) return false;
	}
	if (aenderung.notfall) {
		if (!gesundheitGueltig(kind.einwilligung, stichtag)) return false;
		if (aenderung.notfall.kontakte.length > 2) return false;
		if (!aenderung.notfall.kontakte.every(kontaktGueltig)) return false;
	}
	if (aenderung.abholung && !aenderung.abholung.every(kontaktGueltig)) return false;

	vorschlaegeNachEigenerEingabeEntfernen(kind, aenderung.erlaubnisse, aenderung.notfall);

	let geaendert = false;
	if ('rufname' in aenderung && aenderung.rufname !== kind.rufname) {
		kind.rufname = aenderung.rufname;
		geaendert = true;
	}
	if ('geburtsdatum' in aenderung && aenderung.geburtsdatum !== kind.geburtsdatum) {
		kind.geburtsdatum = aenderung.geburtsdatum;
		geaendert = true;
	}
	if ('tshirt' in aenderung && aenderung.tshirt !== kind.tshirt) {
		kind.tshirt = aenderung.tshirt;
		geaendert = true;
	}
	if (
		aenderung.erlaubnisse &&
		JSON.stringify(aenderung.erlaubnisse) !== JSON.stringify(kind.erlaubnisse)
	) {
		kind.erlaubnisse = aenderung.erlaubnisse;
		geaendert = true;
	}
	if (aenderung.abholung && JSON.stringify(aenderung.abholung) !== JSON.stringify(kind.abholung)) {
		kind.abholung = aenderung.abholung;
		geaendert = true;
	}
	if (aenderung.notfall && JSON.stringify(aenderung.notfall) !== JSON.stringify(kind.notfall)) {
		kind.notfall = aenderung.notfall;
		geaendert = true;
	}
	if (!geaendert) return false;
	protokollieren('kind-bearbeitet', { kindId });
	return true;
}

/**
 * Darf das angemeldete Konto diese Einwilligung ändern (einwilligen oder
 * widerrufen)? Die Eltern-Einwilligungen (`datenschutz`, `gesundheit`)
 * richten sich nach `meineRechte(kind, stichtag).einwilligungen`: Eltern
 * dürfen sie immer (auch bei „nur Zustimmungen“), außer das Kind ist mit
 * eigenem Konto schon volljährig — dann nur noch das Kind selbst
 * (`elternDuerfen`/`selbstDarf`). Fotos laufen seit der Design-Runde D2 über
 * `fotosSetzen`.
 */
function darfEinwilligungAendern(kind: Kind, stichtag: string): boolean {
	if (!eigenesKind(kind)) return false;
	return meineRechte(kind, stichtag).einwilligungen;
}

/**
 * Merkt sich ein Widerrufsdatum dauerhaft in `einwilligung.letzterWiderruf`
 * (Fix-Runde I1, Paket 5d Schutzregel): Anders als `widerrufenAm` am
 * verschachtelten Eintrag überlebt dieses Feld eine spätere erneute
 * Zustimmung, die den verschachtelten Eintrag ganz ersetzt. Für Fotos steht
 * `fotos` für die Eltern-Seite und `fotosSelbst` für die eigene Seite
 * (`fotoWiderrufSchluessel`). Exportiert, damit `papierAktionen.svelte.ts`
 * (Papier-Widerruf durch die Verwaltung) dieselbe Stelle nutzt.
 */
export function letztenWiderrufMerken(
	kind: Kind,
	art: 'gesundheit' | 'fotos' | 'fotosSelbst',
	stichtag: string
): void {
	kind.einwilligung.letzterWiderruf = { ...kind.einwilligung.letzterWiderruf, [art]: stichtag };
}

/**
 * Einwilligung erteilen: setzt `am` auf den Stichtag und entfernt einen
 * alten Widerruf (die neue Einwilligung ersetzt den ganzen Eintrag). Wer
 * darf, entscheidet `darfEinwilligungAendern`. Entfernt zudem
 * `einwilligung.papier[art]` (Paket 5b Task 1): Die Zustimmung kommt jetzt
 * vom Konto, nicht mehr von einem Papier-Nachweis (der Nachweis selbst
 * bleibt als Beleg bestehen). Fotos: `fotosSetzen`.
 */
export function einwilligen(
	kindId: string,
	art: 'datenschutz' | 'gesundheit',
	stichtag: string
): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !darfEinwilligungAendern(kind, stichtag)) return false;
	if (art === 'datenschutz') kind.einwilligung.datenschutz = stichtag;
	else kind.einwilligung.gesundheit = { am: stichtag };
	if (kind.einwilligung.papier?.[art] !== undefined) kind.einwilligung.papier[art] = undefined;
	protokollieren('einwilligung-erteilt', { kindId });
	return true;
}

/**
 * Markiert den Papier-Nachweis, aus dem die Zustimmung `art` gerade kommt,
 * als in der App widerrufen (Paket 5d, Schutzregel) und löst die Zustimmung
 * von ihm: `von` ist `'selbst'`, wenn das Konto das Kind selbst ist, sonst
 * `'eltern'`. Das Dokument bleibt in `kind.papier`.
 */
function papierNachweisInAppWiderrufen(
	kind: Kind,
	art: 'gesundheit' | 'fotos',
	stichtag: string
): void {
	const nachweisId = kind.einwilligung.papier?.[art];
	if (nachweisId === undefined) return;
	const nachweis = kind.papier?.find((n) => n.id === nachweisId);
	if (nachweis)
		nachweis.widerrufen = { am: stichtag, von: kind.selbst === demo.kontoId ? 'selbst' : 'eltern' };
	kind.einwilligung.papier![art] = undefined;
}

/**
 * Einwilligung in Gesundheitsdaten widerrufen. Wer darf, entscheidet
 * `darfEinwilligungAendern` (dieselbe Regel wie bei `einwilligen`).
 * `widerrufenAm` und `wirksamAb` über `widerrufWirksamAb`, Rückgabe
 * `{ wirksamAb, titel? }`. Schon widerrufen ändert nichts mehr (sonst würde
 * eine neue, spätere Aktion einen längst wirksamen Widerruf wieder
 * zurückdrehen). Ohne bestehende Einwilligung, ein fremdes oder unbekanntes
 * Kind: `false`. Kam die Zustimmung aus einer Papier-Erklärung, markiert der
 * Widerruf den Nachweis (`papierNachweisInAppWiderrufen`). Merkt sich zudem
 * das Widerrufsdatum dauerhaft in `einwilligung.letzterWiderruf` (Fix-Runde
 * I1), damit `papierVorWiderruf` eine zu früh datierte Papier-Erklärung
 * weiterhin ablehnt. Fotos: `fotosSetzen` (Design-Runde D2).
 */
export function widerrufen(
	kindId: string,
	art: 'gesundheit',
	stichtag: string,
	termine: KalenderTermin[]
): { wirksamAb: string; titel?: string } | false {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !darfEinwilligungAendern(kind, stichtag)) return false;
	const bestehend = kind.einwilligung[art];
	if (!bestehend || bestehend.widerrufenAm) return false;
	const { datum, titel } = widerrufWirksamAb(kindId, termine, stichtag);
	kind.einwilligung.gesundheit = { am: bestehend.am, widerrufenAm: stichtag, wirksamAb: datum };
	letztenWiderrufMerken(kind, 'gesundheit', stichtag);
	papierNachweisInAppWiderrufen(kind, 'gesundheit', stichtag);
	protokollieren('einwilligung-widerrufen', { kindId });
	return titel !== undefined ? { wirksamAb: datum, titel } : { wirksamAb: datum };
}

/**
 * Wer welche Foto-Seite ändern darf (Design-Runde D2, Spez. §2 „Rechte“):
 * die eigene Seite nur das Kind selbst mit eigenem Konto (eigenes Veto, wie
 * bisher `fotosSelbst`); die Eltern-Seite nur ein Eltern-Konto des Kindes,
 * solange `elternDuerfen(...).einwilligungen` gilt (also nicht mehr ab 18 mit
 * eigenem Konto, nie über eine Info-Kopplung). Die Leitung ändert nie direkt,
 * auch nicht als GL zugleich Elternteil in der Leitungsansicht, sondern nur
 * über Papier (`papierAktionen.svelte.ts`).
 */
export function darfFotoSeiteAendern(kind: Kind, seite: FotoSeite, stichtag: string): boolean {
	if (demo.rolle === 'leitung' || !eigenesKind(kind)) return false;
	if (seite === 'selbst') return kind.selbst !== undefined && kind.selbst === demo.kontoId;
	return meinKonto()?.art === 'eltern' && elternDuerfen(kind, stichtag).einwilligungen;
}

/**
 * Foto-Zustimmung einer Seite setzen (seit 20.12. eine Zustimmung mit
 * Anmerkung, `fotoSeiteSetzen`): Fällt eine bestehende Zustimmung weg, ist
 * das ein Widerruf. Wurde widerrufen, merkt sich `letzterWiderruf` das Datum
 * (Schutzregel für Papier). Kam diese Seite aus einer Papier-Erklärung
 * (`papierFotoSeite`), löst die Wahl in der App sie davon; bei einem
 * Widerruf wird der Nachweis zudem als widerrufen markiert, wie bei
 * `widerrufen`. Protokoll: `foto-zustimmung-geaendert`, nie mit Wahl oder Anmerkung.
 *
 * Gibt eine Umkehr für „Rückgängig“ zurück, die nur das wiederherstellt,
 * was diese Aktion geändert hat (die eigene Seite, ihren Eintrag in
 * `letzterWiderruf`, den Papier-Zeiger für Fotos und die Markierung des
 * Nachweises), und das ebenfalls protokolliert. Falsche Rolle, fremdes
 * oder unbekanntes Kind, oder keine echte Änderung: `null`, ohne Änderung
 * und ohne Protokoll.
 */
export function fotosSetzen(
	kindId: string,
	seite: FotoSeite,
	wahl: FotoWahl,
	stichtag: string
): Umkehr | null {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !darfFotoSeiteAendern(kind, seite, stichtag)) return null;
	const e = kind.einwilligung;
	const { stand, geaendert, widerrufen } = fotoSeiteSetzen(
		e.fotoSeiten?.[seite],
		wahl,
		stichtag,
		'app'
	);
	if (!geaendert) return null;

	// Kommt diese Seite gerade aus einer Papier-Erklärung?
	const nachweisId =
		e.papier?.fotos !== undefined && papierFotoSeite(kind, stichtag) === seite
			? e.papier.fotos
			: undefined;
	// Nur, was diese Aktion berührt (Review I-2): die eigene Seite, ihr Eintrag
	// in `letzterWiderruf`, der Papier-Zeiger für Fotos und die Markierung des
	// einen Nachweises. Andere Einwilligungen und die andere Seite bleiben,
	// auch wenn sie inzwischen geändert wurden. Eigene Kopie: `$state.snapshot`
	// klont nur im Browser (Proxy), im Server-Test nicht.
	const schluessel = fotoWiderrufSchluessel(seite);
	const vorher = structuredClone(
		$state.snapshot({
			seite: e.fotoSeiten?.[seite],
			letzterWiderruf: e.letzterWiderruf?.[schluessel],
			papierFotos: e.papier?.fotos,
			nachweisWiderrufen: kind.papier?.find((n) => n.id === nachweisId)?.widerrufen
		})
	);

	kind.einwilligung.fotoSeiten = { ...e.fotoSeiten, [seite]: stand };
	if (widerrufen) letztenWiderrufMerken(kind, schluessel, stichtag);
	if (nachweisId !== undefined) {
		if (widerrufen) papierNachweisInAppWiderrufen(kind, 'fotos', stichtag);
		else kind.einwilligung.papier!.fotos = undefined;
	}
	protokollieren('foto-zustimmung-geaendert', { kindId });

	return () => {
		const k = demo.kinder.find((x) => x.id === kindId);
		if (!k || !darfFotoSeiteAendern(k, seite, stichtag)) return;
		const ein = k.einwilligung;
		const seiten = { ...ein.fotoSeiten };
		if (vorher.seite) seiten[seite] = vorher.seite;
		else delete seiten[seite];
		ein.fotoSeiten = seiten;
		if (widerrufen) {
			const letzter = { ...ein.letzterWiderruf };
			if (vorher.letzterWiderruf) letzter[schluessel] = vorher.letzterWiderruf;
			else delete letzter[schluessel];
			ein.letzterWiderruf = Object.keys(letzter).length ? letzter : undefined;
		}
		if (nachweisId !== undefined) {
			ein.papier = { ...ein.papier, fotos: vorher.papierFotos };
			const nachweis = k.papier?.find((n) => n.id === nachweisId);
			if (nachweis) nachweis.widerrufen = vorher.nachweisWiderrufen;
		}
		protokollieren('foto-zustimmung-geaendert', { kindId });
	};
}

/**
 * Einwilligung „Foto zum Erkennen“ einer Seite ein- oder ausschalten (D5,
 * Prüfliste F5). Wer welche Seite ändern darf, ist dieselbe Regel wie bei
 * der Foto-Zustimmung (`darfFotoSeiteAendern`): nie die Leitung, die eigene Seite nur
 * das Kind selbst, die Eltern-Seite nur ein Eltern-Konto, solange es
 * mitentscheidet. Ausschalten ist ein Widerruf: Der Eintrag fällt weg und das
 * Foto wird **sofort gelöscht**, ohne Rückgängig (keine Kopie bleibt
 * zurück). Bei 14–17 genügt dafür eine Seite. Protokoll ohne Inhalt:
 * `foto-zustimmung-geaendert`. Keine echte Änderung oder kein Recht: `false`.
 */
export function erkennungSetzen(
	kindId: string,
	seite: FotoSeite,
	an: boolean,
	stichtag: string
): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !darfFotoSeiteAendern(kind, seite, stichtag)) return false;
	const e = kind.einwilligung;
	if (an === (e.erkennung?.[seite] !== undefined)) return false;
	if (an) {
		e.erkennung = { ...e.erkennung, [seite]: { am: stichtag } };
	} else {
		const rest = { ...e.erkennung };
		delete rest[seite];
		e.erkennung = Object.keys(rest).length ? rest : undefined;
		delete kind.erkennungsFoto;
	}
	protokollieren('foto-zustimmung-geaendert', { kindId });
	return true;
}

/**
 * Darf das angemeldete Konto das Foto zum Erkennen setzen oder löschen? Nur
 * die Familie (eine Seite, die es ändern dürfte), nie die Leitung (Spez. §1:
 * Das Foto kommt nur von der Familie).
 */
function darfErkennungsFotoAendern(kind: Kind, stichtag: string): boolean {
	return (['eltern', 'selbst'] as const).some((s) => darfFotoSeiteAendern(kind, s, stichtag));
}

/**
 * Foto zum Erkennen speichern (D5): nur bei wirksamer Einwilligung
 * (`erkennungWirksam`, bei 14–17 also erst mit beiden Seiten) und nur ein
 * verkleinertes JPEG (`istErkennungsBild`). Ein vorhandenes Foto wird
 * ersetzt. Protokoll ohne Bild: `kind-bearbeitet`.
 */
export function erkennungsFotoSetzen(kindId: string, bild: string, stichtag: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !darfErkennungsFotoAendern(kind, stichtag)) return false;
	if (!erkennungWirksam(kind, stichtag) || !istErkennungsBild(bild)) return false;
	kind.erkennungsFoto = { bild, am: stichtag };
	protokollieren('kind-bearbeitet', { kindId });
	return true;
}

/** Foto zum Erkennen löschen (Familie), die Einwilligung bleibt. Ohne Foto: `false`. */
export function erkennungsFotoLoeschen(kindId: string, stichtag: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind?.erkennungsFoto || !darfErkennungsFotoAendern(kind, stichtag)) return false;
	delete kind.erkennungsFoto;
	protokollieren('kind-bearbeitet', { kindId });
	return true;
}

/**
 * Eltern (oder das Kind selbst) bestätigen einen Vorschlag der GL für ihr
 * eigenes Kind: Er verschwindet, der Wert bleibt (Spez. §3.2).
 */
export function vorschlagBestaetigen(kindId: string, vorschlagId: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKind(kind) || !kind.vorschlaege.some((v) => v.id === vorschlagId))
		return false;
	kind.vorschlaege = kind.vorschlaege.filter((v) => v.id !== vorschlagId);
	protokollieren('vorschlag-bestaetigt', { kindId });
	return true;
}

/**
 * Eltern (oder das Kind selbst) lehnen einen Vorschlag der GL für ihr
 * eigenes Kind ab: Das Feld wird auf `vorher` zurückgesetzt (bei Allergien:
 * `true` = wieder hinzufügen, `false` = entfernen; bei Erlaubnissen der
 * Wert, auch `undefined`), der Vorschlag verschwindet.
 */
export function vorschlagAblehnen(kindId: string, vorschlagId: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	const vorschlag = kind?.vorschlaege.find((v) => v.id === vorschlagId);
	if (!kind || !eigenesKind(kind) || !vorschlag) return false;
	const { aenderung, vorher } = vorschlag;
	if (aenderung.bereich === 'allergie') {
		const liste = kind.notfall.allergene;
		if (vorher) {
			if (!liste.includes(aenderung.allergen)) liste.push(aenderung.allergen);
		} else {
			kind.notfall.allergene = liste.filter((a) => a !== aenderung.allergen);
		}
	} else {
		kind.erlaubnisse[aenderung.erlaubnis] = vorher;
	}
	kind.vorschlaege = kind.vorschlaege.filter((v) => v.id !== vorschlagId);
	protokollieren('vorschlag-abgelehnt', { kindId });
	return true;
}

/** Eltern/das Kind selbst bestätigen „Daten noch aktuell?“: setzt `bestaetigtAm` auf den Stichtag. */
export function datenBestaetigen(kindId: string, stichtag: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKind(kind)) return false;
	if (kind.bestaetigtAm === stichtag) return true;
	kind.bestaetigtAm = stichtag;
	protokollieren('daten-bestaetigt', { kindId });
	return true;
}

/**
 * Nur das Kind selbst mit eigenem Konto, das am Stichtag 14 bis 17 ist,
 * stellt ein, was die Eltern sehen (Spez. §4.3). Abweichung vom Brief: der
 * Stichtag kommt als Parameter dazu, weil Zeitregeln hier nie `Date.now()`
 * verwenden dürfen und diese Altersgrenze sonst nur die Oberfläche prüfen
 * würde.
 */
export function sichtbarkeitSetzen(
	kindId: string,
	wert: 'alles' | 'zustimmungen',
	stichtag: string
): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || kind.selbst !== demo.kontoId || !kind.geburtsdatum) return false;
	const alter = alterAm(kind.geburtsdatum, stichtag);
	if (alter < 14 || alter > 17) return false;
	if (kind.sichtbarFuerEltern === wert) return true;
	kind.sichtbarFuerEltern = wert;
	protokollieren('sichtbarkeit-geaendert', { kindId });
	return true;
}

/**
 * Eltern (oder das Kind selbst) beantragen die Löschung ihres eigenen
 * Kindes (Spez. §5): Höchstens eine offene Löschanfrage pro Kind. Eine
 * frühere Ablehnung (`kind.loeschAblehnung`) verschwindet dabei, die neue
 * Anfrage ersetzt sie. Nichts wird automatisch gelöscht, bearbeitet wird das
 * erst in Paket 5a (`verwaltungAktionen.svelte.ts`).
 */
export function loeschungBeantragen(kindId: string, stichtag: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKind(kind)) return false;
	if (demo.loeschanfragen.some((l) => l.kindId === kindId)) return false;
	const vonId = demo.kontoId ?? '';
	const vonName = demo.konten.find((k) => k.id === vonId)?.name ?? vonId;
	kind.loeschAblehnung = undefined;
	demo.loeschanfragen.push({
		id: neueId('l'),
		kindId,
		grund: 'eltern',
		vonId,
		vonName,
		datum: stichtag
	});
	protokollieren('loeschung-beantragt', { kindId });
	return true;
}

/**
 * Eltern (oder das Kind selbst) laden ein weiteres Elternteil zu ihrem
 * eigenen Kind ein (wie bei der GL, Spez. §4.1/§4.2): ersetzt eine noch
 * offene Einladung dieses Kindes.
 */
export function elternteilEinladen(kindId: string, stichtag: string): string | null {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKind(kind)) return null;
	// Ein volljähriges Mitglied mit eigenem Konto entscheidet selbst (Block-
	// Review Fix L1): kein neuer Eltern-Link mehr, auch wenn noch Eltern
	// verbunden sind.
	if (mitgliedEntscheidetSelbst(kind, stichtag)) return null;
	const gruppe = demo.gruppen.find((g) => g.id === kind.gruppen[0]);
	const code = codeErzeugen(gruppe?.name ?? '');
	// Nur eine noch offene (nicht eingelöste) Einladung wird ersetzt; eine
	// schon eingelöste bleibt als Beleg stehen. Ein offener Trennen-Link
	// (`art: 'selbst'`, Paket 5b Task 4) bleibt ebenfalls unberührt.
	demo.einladungen = demo.einladungen.filter(
		(e) => e.kindId !== kindId || e.eingeloest || e.art === 'selbst'
	);
	demo.einladungen.push({ code, kindId, erstellt: stichtag, eingeloest: false });
	protokollieren('elternteil-eingeladen', { kindId });
	return code;
}

export type CodeEinloesenErgebnis =
	| { art: 'einladung'; kindId: string }
	| { art: 'anmeldung'; gruppeId: string }
	| { art: 'info'; kindId: string }
	| { fehler: 'ungueltig' | 'abgelaufen' };

/**
 * Einen Einladungscode einlösen: ein gewöhnlicher Eltern-Link (`art` fehlt
 * oder `'eltern'`) braucht ein Elternkonto und ein aktives Kind, dann kommt
 * `kontoId` zu `kind.eltern` dazu, und eine Marke „Ohne Eltern-Konto“ fällt
 * weg (Gesamt-Review F4). Ein Trennen-Link (`art: 'selbst'`, Paket
 * 5b Task 4) braucht ein Mitglieds-Konto, das bei keinem anderen Kind schon
 * `selbst` ist: Protokolliert wird vor dem Ändern, danach `kind.selbst =
 * kontoId`, `kind.eltern = []`, `ohneElternKonto` entfernt — die
 * Eltern-Konten waren bis hierher verbunden, erst das Einlösen koppelt sie
 * ab (Entscheidung des Projektinitiators 23.10.); danach sind alle offenen
 * Einladungen des Kindes weg (Gesamt-Review F3). Ein Info-Link (`art:
 * 'info'`, Paket 5d) braucht ein Elternkonto, das noch nicht in `kind.eltern`
 * und noch nicht in `kind.infoEltern` steht, bei einem volljährigen Mitglied
 * mit eigenem Konto (`infoKopplungErlaubt`): es entsteht eine neue
 * `InfoKopplung`, `kind.eltern` bleibt unverändert. In allen Fällen: schon
 * eingelöst oder ein nicht passendes Konto ergibt `ungueltig`, ein
 * abgelaufener Code `abgelaufen`. Ein Eltern-Link zu einem volljährigen
 * Mitglied mit eigenem Konto ergibt immer `ungueltig`.
 */
function einladungEinloesen(
	einladung: Einladung,
	kontoId: string,
	konto: Konto,
	stichtag: string
): CodeEinloesenErgebnis {
	const istTrennenLink = einladung.art === 'selbst';
	const istInfoLink = einladung.art === 'info';
	// Die passende Kontoart zuerst prüfen: Ein nicht passendes Konto bekommt
	// immer `ungueltig`, auch wenn der Code zufällig schon abgelaufen oder
	// eingelöst ist — sonst würde die Ablauf-/Eingelöst-Prüfung verraten, dass
	// der Code an sich einmal gültig war (und dem Brief nach wäre das auch
	// bei einem noch gültigen, aber falschen Konto `ungueltig`, nicht
	// `abgelaufen`). Ein Info-Link braucht wie der gewöhnliche Eltern-Link ein
	// Elternkonto.
	if (istTrennenLink ? konto.art !== 'mitglied' : konto.art !== 'eltern') {
		return { fehler: 'ungueltig' };
	}
	const kind = demo.kinder.find((k) => k.id === einladung.kindId);
	// Ein volljähriges Mitglied mit eigenem Konto entscheidet selbst
	// (Block-Review Fix L1): ein übrig gebliebener Eltern-Link darf die
	// Trennung nicht rückgängig machen. Diese Prüfung steht vor „eingelöst“
	// und „abgelaufen“ (Gesamt-Review F3), damit die Antwort dann immer
	// `ungueltig` lautet und nichts über den alten Link verrät. Ein Info-Link
	// ist davon ausgenommen: dort ist die Volljährigkeit gerade die
	// Voraussetzung, nicht der Ausschlussgrund.
	if (!istTrennenLink && !istInfoLink && kind && mitgliedEntscheidetSelbst(kind, stichtag)) {
		return { fehler: 'ungueltig' };
	}
	// Info-Link (Paket 5d): ein Konto, das schon in `kind.eltern` oder schon
	// in `kind.infoEltern` steht, oder ein Kind, das (nicht mehr)
	// `infoKopplungErlaubt` ist, bekommt `ungueltig` — ebenfalls vor
	// „eingelöst“/„abgelaufen“, aus demselben Grund wie oben.
	if (
		istInfoLink &&
		(!kind ||
			!einladung.info ||
			!infoKopplungErlaubt(kind, stichtag) ||
			kind.eltern.includes(kontoId) ||
			infoSichtFuer(kind, kontoId) !== undefined)
	) {
		return { fehler: 'ungueltig' };
	}
	if (einladung.eingeloest) return { fehler: 'ungueltig' };
	if (!istGueltig(einladung.erstellt, stichtag)) return { fehler: 'abgelaufen' };
	if (!kind || kind.status !== 'aktiv') return { fehler: 'ungueltig' };

	if (istTrennenLink) {
		if (demo.kinder.some((k) => k.selbst === kontoId)) return { fehler: 'ungueltig' };
		protokollieren('konto-getrennt', { kindId: kind.id });
		kind.selbst = kontoId;
		kind.eltern = [];
		kind.ohneElternKonto = undefined;
		einladung.eingeloest = true;
		// Gesamt-Review F3: Keine offene Einladung des Kindes bleibt übrig (auch
		// kein Eltern-Link), die eingelösten bleiben als Beleg.
		demo.einladungen = demo.einladungen.filter((e) => e.kindId !== kind.id || e.eingeloest);
		return { art: 'einladung', kindId: kind.id };
	}

	if (istInfoLink) {
		const info = einladung.info!;
		if (!kind.infoEltern) kind.infoEltern = [];
		kind.infoEltern.push({
			kontoId,
			seit: stichtag,
			sicht: { ...info.sicht },
			anmerkenErlaubt: info.anmerkenErlaubt
		});
		einladung.eingeloest = true;
		protokollieren('info-gekoppelt', { kindId: kind.id });
		return { art: 'info', kindId: kind.id };
	}

	if (!kind.eltern.includes(kontoId)) kind.eltern.push(kontoId);
	// Gesamt-Review F4: Mit dem ersten Eltern-Konto übernehmen die Eltern, die
	// Marke „Ohne Eltern-Konto“ fällt weg (protokolliert vor dem Entfernen).
	if (kind.ohneElternKonto !== undefined) {
		protokollieren('ohne-elternkonto-entfernt', { kindId: kind.id });
		kind.ohneElternKonto = undefined;
	}
	einladung.eingeloest = true;
	protokollieren('einladung-eingeloest', { kindId: kind.id });
	return { art: 'einladung', kindId: kind.id };
}

/**
 * Einen Code einlösen (Spez. §4.1): Groß-/Kleinschreibung zählt nicht,
 * Leerzeichen werden getrimmt, und ein eingefügter Einladungs-Link (statt
 * des reinen Codes) wird über `codeAusEingabe` auf den Code reduziert. Nur
 * ein angemeldetes Konto ohne Leitungsrolle darf überhaupt einen Code
 * einlösen (nicht die Leitung, auch nicht mit einem alten `kontoId`) —
 * welche Kontoart genau, entscheidet `einladungEinloesen` bzw., beim
 * Gruppen-Code, die Eltern-Prüfung dort. Ein Gruppen-Code braucht `daten`
 * (Pflicht) und erzeugt eine wartende Anmeldung. Ungültig oder abgelaufen
 * ergibt einen Fehler.
 */
export function codeEinloesen(
	code: string,
	stichtag: string,
	daten?: { vorname: string; nachname: string; geburtsdatum?: string }
): CodeEinloesenErgebnis {
	const kontoId = demo.kontoId;
	const konto = kontoId ? demo.konten.find((k) => k.id === kontoId) : undefined;
	if (demo.rolle === 'leitung' || !kontoId || !konto) return { fehler: 'ungueltig' };
	// Nimmt auch den ganzen Einladungs-Link an, nicht nur den reinen Code.
	const norm = codeAusEingabe(code);

	const einladung = demo.einladungen.find((e) => e.code.toUpperCase() === norm);
	if (einladung) return einladungEinloesen(einladung, kontoId, konto, stichtag);

	const gruppenCode = demo.gruppenCodes.find((c) => c.code.toUpperCase() === norm);
	if (gruppenCode) {
		if (konto.art !== 'eltern') return { fehler: 'ungueltig' };
		if (!istGueltig(gruppenCode.erstellt, stichtag)) return { fehler: 'abgelaufen' };
		const vorname = daten?.vorname.trim();
		const nachname = daten?.nachname.trim();
		if (!vorname || !nachname) return { fehler: 'ungueltig' };
		const elternName = demo.konten.find((k) => k.id === kontoId)?.name ?? kontoId;
		demo.wartend.push({
			id: neueId('w'),
			gruppeId: gruppenCode.gruppeId,
			vorname,
			nachname,
			geburtsdatum: daten?.geburtsdatum,
			elternName,
			elternKontoId: kontoId,
			datum: stichtag
		});
		protokollieren('kind-angemeldet', { gruppeId: gruppenCode.gruppeId });
		return { art: 'anmeldung', gruppeId: gruppenCode.gruppeId };
	}

	return { fehler: 'ungueltig' };
}
