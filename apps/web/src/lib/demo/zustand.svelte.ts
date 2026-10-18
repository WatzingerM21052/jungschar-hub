/**
 * Gemeinsamer Zustand der Testversion. Lebt nur im Browser-Tab und wird beim
 * Neuladen zurückgesetzt. Im Echtbetrieb kommt das aus dem Backend.
 */
import {
	dienstplan as startplan,
	tauschboerse as starttausch,
	type Dienstrolle,
	type Tauschanfrage
} from './minis';
import { fundstuecke as startfunde, type Fundstueck } from './fundbuero';
import { alben as startalben, type Album, type Sichtbarkeit } from './galerie';
import { startAbzeichen, startAnwesenheit } from './gruppen';
import { startKinder, startPersonen, startVerwaltungsgruppen } from './verwaltung';
import type {
	Aenderung,
	Einteilung,
	Kind,
	Person,
	ProtokollAktion,
	ProtokollEintrag,
	VergebenesAbzeichen,
	Verwaltungsgruppe
} from '../verwaltung/modell';
import { aenderungAnwenden, feldWert, vorschlagFuer, HINWEIS_MAX } from '../verwaltung/stammblatt';
import { startInfos, type GruppenInfo } from './infos';
import { termine as starttermine, type Gruppe, type KalenderTermin } from './termine';
import type { InfoEingabe, TerminEingabe } from '../eingaben';

export type Tausch = Tauschanfrage;

import type { Rolle } from './konten';
export type { Rolle } from './konten';

/** Nimmt eine Sofort-Aktion zurück (für „Rückgängig“ in der Meldung). */
export type Umkehr = () => void;

function startzustand() {
	return {
		/** Wer die Testversion gerade ansieht. Im Echtbetrieb ergibt sich das aus dem Login. */
		rolle: 'eltern' as Rolle,
		/** Dienste, die Familien mit „Bin da“ bestätigt haben (Schlüssel: gottesdienstId:rolle:mini). */
		zugesagt: [] as string[],
		dienstplan: structuredClone(startplan),
		tausch: structuredClone(starttausch) as Tausch[],
		termine: structuredClone(starttermine) as KalenderTermin[],
		fundstuecke: structuredClone(startfunde) as Fundstueck[],
		fundGemeldet: [] as string[],
		alben: structuredClone(startalben) as Album[],
		/** Termin → anwesende Kinder */
		anwesenheit: structuredClone(startAnwesenheit) as Record<string, string[]>,
		/** Kind → erhaltene Abzeichen mit Datum */
		abzeichen: structuredClone(startAbzeichen) as Record<string, VergebenesAbzeichen[]>,
		/** Wer man in der Leitungsansicht ist (Testversion: über den Rollen-Schalter). */
		ichId: 'p-katrin' as string,
		personen: structuredClone(startPersonen) as Person[],
		gruppen: structuredClone(startVerwaltungsgruppen) as Verwaltungsgruppe[],
		kinder: structuredClone(startKinder) as Kind[],
		/** Einteilungen auf Zeit (Lager, Aktion); Oberfläche kommt mit Paket 5. */
		einteilungen: [] as Einteilung[],
		/** Wer hat was wann bei wem gemacht (Spez. §6). Nie der Inhalt. */
		protokoll: [] as ProtokollEintrag[],
		infos: structuredClone(startInfos) as GruppenInfo[],
		/** Termine, die abgesagt wurden (bleiben sichtbar, damit Familien es merken). */
		abgesagt: [] as string[],
		/** Kinder-Filter der Eltern (null = alle Kinder), gilt für Startseite und Kalender. */
		kind: null as string | null,
		/** Infos der Leitung, die die Familie geöffnet hat. */
		gelesen: [] as string[],
		/** Termine, die die Leitung selbst angelegt hat (nur die darf sie löschen). */
		eigeneTermine: [] as string[]
	};
}

export const demo = $state(startzustand());

/** Setzt alles auf die Fantasiedaten zurück (für Tests). */
export function demoZuruecksetzen(): void {
	Object.assign(demo, startzustand());
}

export const dienstSchluessel = (gottesdienstId: string, rolle: string, mini: string) =>
	`${gottesdienstId}:${rolle}:${mini}`;

export function tauschZurueckziehen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	demo.tausch = demo.tausch.filter(
		(t) => !(t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von)
	);
}

/**
 * Mini-Verantwortliche bestätigen einen Tausch: Der Dienst geht an die Person,
 * die übernommen hat, die Anfrage wird erledigt.
 */
export function tauschBestaetigen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (!t?.uebernimmt) return;
	const gd = demo.dienstplan.find((g) => g.id === t.gottesdienstId);
	const dienst = gd?.dienste.find((d) => d.rolle === t.rolle && d.mini === t.von);
	if (dienst) dienst.mini = t.uebernimmt;
	demo.tausch = demo.tausch.filter((x) => x.id !== id);
}

/**
 * Mini-Verantwortliche lehnen eine Übernahme ab: Die Anfrage bleibt offen,
 * andere können sich wieder melden.
 */
export function uebernahmeAblehnen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (t) t.uebernimmt = undefined;
}

const ohneDoppelte = (liste: string[]) => liste.filter((x, i) => liste.indexOf(x) === i);

/** Anwesenheit einer Gruppenstunde speichern (ersetzt den bisherigen Stand). */
export function anwesenheitSpeichern(terminId: string, kinder: string[]): void {
	demo.anwesenheit[terminId] = ohneDoppelte(kinder);
}

/**
 * Ein Abzeichen an mehrere Kinder vergeben. Wer es schon hat, bekommt es nicht
 * doppelt. Gibt zurück, wie viele Kinder es neu bekommen haben.
 */
export function abzeichenVergeben(abzeichenId: string, kinder: string[], datum: string): number {
	let neu = 0;
	for (const kind of ohneDoppelte(kinder)) {
		// Erst zuweisen, dann lesen: `??=` gäbe das rohe Array zurück, nicht den reaktiven Proxy.
		if (!demo.abzeichen[kind]) demo.abzeichen[kind] = [];
		const liste = demo.abzeichen[kind];
		if (!liste.some((a) => a.id === abzeichenId)) {
			liste.push({ id: abzeichenId, datum });
			neu++;
			protokollieren('abzeichen-vergeben', { kindId: kind, abzeichenId });
		}
	}
	return neu;
}

let protokollNummer = 0;

/**
 * Einen Eintrag ins Protokoll schreiben, als die aktuell angemeldete Person.
 * Name, Kind und Gruppen werden als Schnappschuss übernommen (Spez. §6): Sie
 * ändern sich später nicht mehr mit, auch wenn Person oder Kind sich ändern.
 * Schaut dafür direkt in demo.personen/demo.kinder (kein Import von
 * auswahl.svelte.ts, um einen Kreisimport zu vermeiden).
 */
export function protokollieren(
	aktion: ProtokollAktion,
	ziel: { kindId?: string; aktionId?: string; abzeichenId?: string } = {}
): void {
	const wer = demo.ichId;
	const werName = demo.personen.find((p) => p.id === wer)?.name ?? wer;
	const kind = ziel.kindId ? demo.kinder.find((k) => k.id === ziel.kindId) : undefined;
	demo.protokoll.push({
		id: `pr-${++protokollNummer}`,
		zeit: Date.now(),
		wer,
		werName,
		aktion,
		...ziel,
		...(kind
			? {
					kindName: `${kind.vorname} ${kind.nachname}`,
					gruppeIds: [...kind.gruppen],
					gruppenNamen: kind.gruppen.map((id) => demo.gruppen.find((g) => g.id === id)?.name ?? id)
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
const neueId = (praefix: string) => `${praefix}-${Date.now().toString(36)}-${++laufendeNummer}`;

/**
 * Neuen Termin anlegen (Eingaben vorher mit pruefeTermin prüfen).
 */
export function terminAnlegen(e: TerminEingabe, gruppe: Gruppe): string {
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

/** Termin absagen: Er bleibt im Kalender, aber als abgesagt markiert. */
export function terminAbsagen(id: string): void {
	if (!demo.abgesagt.includes(id)) demo.abgesagt.push(id);
}

/** Zeitstempel als Text. */
const jetztIso = () => new Date().toISOString();

/** Info an alle Eltern einer Gruppe schicken. */
export function infoSenden(e: InfoEingabe, gruppe: GruppenInfo['gruppe'], von: string): string {
	const id = neueId('i');
	demo.infos.unshift({
		id,
		gruppe,
		betreff: e.betreff.trim(),
		text: e.nachricht.trim(),
		von,
		zeit: jetztIso()
	});
	return id;
}

export function tauschAnfragen(
	gottesdienstId: string,
	rolle: Dienstrolle,
	von: string
): Umkehr | null {
	if (
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von
		)
	)
		return null;
	demo.tausch.push({ id: `tb-${Date.now()}`, gottesdienstId, rolle, von });
	return () => tauschZurueckziehen(gottesdienstId, rolle, von);
}

/** Familie/Jugendliche: „Bin da“ für einen Dienst. */
export function dienstZusagen(schluessel: string): Umkehr | null {
	if (demo.zugesagt.includes(schluessel)) return null;
	demo.zugesagt.push(schluessel);
	return () => zusageZuruecknehmen(schluessel);
}

export function zusageZuruecknehmen(schluessel: string): void {
	demo.zugesagt = demo.zugesagt.filter((x) => x !== schluessel);
}

/** „Ich kann übernehmen“ in der Tauschbörse. */
export function uebernehmen(tauschId: string, wer: string): Umkehr | null {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (!t || t.uebernimmt) return null;
	t.uebernimmt = wer;
	return () => uebernahmeZurueckziehen(tauschId);
}

export function uebernahmeZurueckziehen(tauschId: string): void {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (t) t.uebernimmt = undefined;
}

export function dienstEinteilen(
	gottesdienstId: string,
	index: number,
	mini: string | null
): Umkehr | null {
	const gd = demo.dienstplan.find((g) => g.id === gottesdienstId);
	const dienst = gd?.dienste[index];
	if (!gd || !dienst || dienst.mini === mini) return null;
	if (mini && gd.dienste.some((d, i) => i !== index && d.mini === mini)) return null;
	const vorher = dienst.mini;
	dienst.mini = mini;
	return () => {
		dienst.mini = vorher;
	};
}

/** Familie: „Das gehört uns!“ */
export function fundMelden(id: string): Umkehr | null {
	if (demo.fundGemeldet.includes(id) || !demo.fundstuecke.some((f) => f.id === id)) return null;
	demo.fundGemeldet.push(id);
	return () => fundMeldungZurueckziehen(id);
}

export function fundMeldungZurueckziehen(id: string): void {
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
}

/** Leitung: Fundstück wurde abgeholt und verschwindet aus dem Fundbüro. */
export function fundAustragen(id: string): Umkehr | null {
	const index = demo.fundstuecke.findIndex((f) => f.id === id);
	if (index < 0) return null;
	const stueck = $state.snapshot(demo.fundstuecke[index]) as Fundstueck;
	const warGemeldet = demo.fundGemeldet.indexOf(id);
	demo.fundstuecke = demo.fundstuecke.filter((f) => f.id !== id);
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
	return () => {
		demo.fundstuecke.splice(index, 0, stueck);
		if (warGemeldet >= 0) demo.fundGemeldet.splice(warGemeldet, 0, id);
	};
}

/** Leitung: festlegen, wer ein Album sehen darf. */
export function albumSichtbarkeit(id: string, sichtbarkeit: Sichtbarkeit): Umkehr | null {
	const album = demo.alben.find((a) => a.id === id);
	if (!album || album.sichtbarkeit === sichtbarkeit) return null;
	const vorher = album.sichtbarkeit;
	album.sichtbarkeit = sichtbarkeit;
	return () => {
		album.sichtbarkeit = vorher;
	};
}

/** Anwesenheit eines Kindes umschalten (speichert sofort; erneut aufrufen = Umkehr). */
export function anwesenheitUmschalten(terminId: string, kindId: string): void {
	// Erst zuweisen, dann lesen: `??=` gäbe das rohe Array zurück, nicht den reaktiven Proxy.
	if (!demo.anwesenheit[terminId]) demo.anwesenheit[terminId] = [];
	const liste = demo.anwesenheit[terminId];
	const i = liste.indexOf(kindId);
	if (i >= 0) liste.splice(i, 1);
	else liste.push(kindId);
}

/** Leitung: „Alle da“ für eine Gruppenstunde (sofort, mit Rückgängig). */
export function alleAnwesend(terminId: string, kinder: string[]): Umkehr | null {
	const hatte = terminId in demo.anwesenheit;
	const vorher = [...(demo.anwesenheit[terminId] ?? [])];
	if (hatte && kinder.every((k) => vorher.includes(k))) return null;
	demo.anwesenheit[terminId] = ohneDoppelte([...vorher, ...kinder]);
	return () => {
		if (hatte) demo.anwesenheit[terminId] = vorher;
		else delete demo.anwesenheit[terminId];
	};
}

/** Leitung: Abzeichen wieder entfernen (mit Rückfrage, die Familie sieht es). */
export function abzeichenEntfernen(kindId: string, abzeichenId: string): void {
	const liste = demo.abzeichen[kindId];
	if (!liste?.some((a) => a.id === abzeichenId)) return;
	demo.abzeichen[kindId] = liste.filter((a) => a.id !== abzeichenId);
	protokollieren('abzeichen-entfernt', { kindId, abzeichenId });
}

export function absageZuruecknehmen(terminId: string): void {
	demo.abgesagt = demo.abgesagt.filter((x) => x !== terminId);
}

/** Nur selbst angelegte Termine lassen sich löschen. */
export function terminLoeschen(terminId: string): boolean {
	if (!demo.eigeneTermine.includes(terminId)) return false;
	demo.termine = demo.termine.filter((t) => t.id !== terminId);
	demo.eigeneTermine = demo.eigeneTermine.filter((x) => x !== terminId);
	absageZuruecknehmen(terminId);
	delete demo.anwesenheit[terminId];
	return true;
}

/** Info zurückziehen: Sie verschwindet bei den Familien. */
export function infoZurueckziehen(infoId: string): void {
	demo.infos = demo.infos.filter((i) => i.id !== infoId);
}

/** Familie hat eine Info geöffnet: Sie gilt als gelesen (Spez. §3.5). */
export function infoGelesen(infoId: string): void {
	if (!demo.gelesen.includes(infoId)) demo.gelesen.push(infoId);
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
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return false;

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
 * bei einer echten Änderung.
 */
export function hinweisSetzen(kindId: string, text: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return false;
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
