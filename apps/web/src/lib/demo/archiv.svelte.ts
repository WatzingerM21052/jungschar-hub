/**
 * Archiv je Bereich (Entscheidung 28.11., Issue #146). Rechte: Leitung sieht
 * alles der eigenen Gruppen (Verantwortliche/Admin: alles), Familien nur
 * Eigenes. Neueste zuerst. Die Listen liefern fertige Zeilen für
 * `ArchivAbschnitt`.
 */
import type { KalenderTermin } from './termine';
import { aktionen, angemeldeteKinder, type AktionDetail } from './aktionen';
import { sichtbareGruppen } from './auswahl.svelte';
import { eigeneKinder, kinderDesKontos, kinderFuer } from './familie.svelte';
import { lokalIso } from './minis';
import { demo, demoJetzt } from './zustand.svelte';
import type { Fundstueck } from './fundbuero';
import type { GruppenInfo } from './infos';
import type { Album } from './galerie';

const leitung = () => demo.rolle === 'leitung';
const heute = () => lokalIso(demoJetzt()).slice(0, 10);
/** Tag vor `tage` Tagen (JJJJ-MM-TT). */
function vorTagen(tage: number): string {
	const d = demoJetzt();
	d.setDate(d.getDate() - tage);
	return lokalIso(d).slice(0, 10);
}
const ARCHIV_TAGE = 365;
/** Infos älter als so viele Tage stehen bei den Familien im Archiv statt in der Liste. */
export const INFO_FRISCH_TAGE = 90;
/** Info älter als 90 Tage: steht im Archiv statt in der Liste. */
export const infoImArchiv = (zeit: string): boolean =>
	zeit.slice(0, 10) < vorTagen(INFO_FRISCH_TAGE);

/** Name der Person (Leitung) oder „jemand aus der Leitung“. */
export const werName = (id: string): string =>
	demo.personen.find((p) => p.id === id)?.name ?? 'jemand aus der Leitung';

const meineGruppenIds = () => sichtbareGruppen().map((g) => g.id);
/**
 * Termin der Leitung sichtbar: eigene Gruppen, Pfarre und Gottesdienste
 * (Gruppe `minis`, wie im Kalender und in der Woche des Leitungsraums;
 * Paket 4, 30.11.: „vergangene Gottesdienste unter Termine“).
 */
const leitungSiehtGruppe = (gruppe: string) =>
	gruppe === 'pfarre' || gruppe === 'minis' || meineGruppenIds().includes(gruppe);

/* ---------- Termine ---------- */

export type TerminArchivZeile = {
	termin: KalenderTermin;
	art: 'vergangen' | 'abgesagt' | 'geloescht';
	/** Bei „gelöscht“: wann und von wem. */
	vermerk?: { am: string; von: string };
	anwesend?: number;
};

/**
 * Vergangene (12 Monate), abgesagte und – nur Leitung – gelöschte Termine.
 * `quelle`: die Termine, die die Seite gerade zeigt (Kalender samt Filter
 * „Termine von“), damit das Archiv genau dazu passt. Ohne Quelle: Leitung
 * eigene Gruppen, Familie eigene Kinder und Pfarre.
 */
export function terminArchiv(quelle?: readonly KalenderTermin[]): TerminArchivZeile[] {
	const h = heute();
	const grenze = vorTagen(ARCHIV_TAGE);
	const kinder = leitung() ? [] : eigeneKinder();
	const sichtbar = (t: KalenderTermin) =>
		leitung()
			? leitungSiehtGruppe(t.gruppe)
			: t.gruppe === 'pfarre' || kinderFuer(t, kinder).length > 0;
	// Gelöschte nur in Gruppen, die die Quelle zeigt (Filter der Seite).
	const gruppenDerQuelle = quelle ? quelle.map((t) => t.gruppe) : null;
	const vergangen: TerminArchivZeile[] = (quelle ?? demo.termine.filter(sichtbar))
		.filter((t) => t.start.slice(0, 10) < h && t.start.slice(0, 10) >= grenze)
		.map((t) => ({
			termin: t,
			art: demo.abgesagt.includes(t.id) ? 'abgesagt' : 'vergangen',
			...(leitung() && demo.anwesenheit[t.id] ? { anwesend: demo.anwesenheit[t.id].length } : {})
		}));
	const geloescht: TerminArchivZeile[] = leitung()
		? demo.termineGeloescht
				.filter(
					(g) =>
						sichtbar(g.termin) && (!gruppenDerQuelle || gruppenDerQuelle.includes(g.termin.gruppe))
				)
				.map((g) => ({
					termin: g.termin,
					art: 'geloescht',
					vermerk: { am: g.am, von: werName(g.vonId) },
					...(g.anwesenheit?.length ? { anwesend: g.anwesenheit.length } : {})
				}))
		: [];
	return [...vergangen, ...geloescht].sort((a, b) => b.termin.start.localeCompare(a.termin.start));
}

/* ---------- Infos ---------- */

export type InfoArchivZeile = {
	info: GruppenInfo;
	zurueckgezogen?: { am: string; von: string };
};

/**
 * Leitung: alle Infos der eigenen Gruppen samt zurückgezogenen. Familie:
 * Infos der Gruppen der eigenen Kinder, die älter als 90 Tage sind
 * (zurückgezogene sieht sie nicht).
 */
export function infoArchiv(gruppeId?: string): InfoArchivZeile[] {
	if (leitung()) {
		const ids = meineGruppenIds();
		const passt = (g: string) => ids.includes(g) && (!gruppeId || g === gruppeId);
		return [
			// Neuere stehen schon unter „Bisherige Infos“.
			...demo.infos
				.filter((i) => passt(i.gruppe) && infoImArchiv(i.zeit))
				.map((info) => ({ info })),
			...demo.infosZurueckgezogen
				.filter((z) => passt(z.info.gruppe))
				.map((z) => ({ info: z.info, zurueckgezogen: { am: z.am, von: werName(z.vonId) } }))
		].sort((a, b) => b.info.zeit.localeCompare(a.info.zeit));
	}
	if (demo.rolle !== 'eltern') return [];
	const gruppen = kinderDesKontos().flatMap((k) => k.gruppen);
	return demo.infos
		.filter((i) => gruppen.includes(i.gruppe) && infoImArchiv(i.zeit))
		.sort((a, b) => b.zeit.localeCompare(a.zeit))
		.map((info) => ({ info }));
}

/* ---------- Fundbüro ---------- */

export type FundArchivZeile = {
	stueck: Omit<Fundstueck, 'bild'>;
	am: string;
	von: string;
	/** Familie: „Ihr habt es abgeholt.“ */
	eigenes: boolean;
};

/** Leitung: alle ausgetragenen; Familie: nur die, die sie als „gehört uns“ gemeldet hatte. */
export function fundArchiv(): FundArchivZeile[] {
	const grenze = vorTagen(ARCHIV_TAGE);
	return demo.fundErledigt
		.filter((f) => f.am.slice(0, 10) >= grenze)
		.filter((f) => leitung() || (!!demo.kontoId && f.gemeldetVon === demo.kontoId))
		.map((f) => ({
			stueck: f.stueck,
			am: f.am,
			von: werName(f.vonId),
			eigenes: !!demo.kontoId && f.gemeldetVon === demo.kontoId
		}))
		.sort((a, b) => b.am.localeCompare(a.am));
}

/* ---------- Aktionen ---------- */

/** Letzter Tag einer Aktion aus ihren Terminen (fehlt: unbekannt). */
function aktionEnde(id: string): string | undefined {
	const tage = demo.termine
		.filter((t) => t.aktionId === id)
		.map((t) => (t.ende ?? t.start).slice(0, 10))
		.sort();
	return tage.at(-1);
}

/** Erster Tag der Aktion (ISO) laut ihren Kalenderterminen, für die Sortierung der Aktionen-Liste. */
export function aktionBeginn(id: string): string | undefined {
	return demo.termine
		.filter((t) => t.aktionId === id)
		.map((t) => t.start.slice(0, 10))
		.sort()[0];
}

/** Vorbei: Alle Termine der Aktion liegen vor heute. */
export const aktionVorbei = (a: AktionDetail): boolean => {
	const ende = aktionEnde(a.id);
	return !!ende && ende < heute();
};

export type AktionArchivZeile = { aktion: AktionDetail; ende: string; dabei: string[] };

/** Vergangene Aktionen; Familie nur, wo ein eigenes Kind angemeldet war. */
export function aktionArchiv(): AktionArchivZeile[] {
	const kinder = leitung() ? [] : kinderDesKontos();
	return aktionen
		.filter(aktionVorbei)
		.map((aktion) => {
			const ids = angemeldeteKinder(
				aktion.id,
				kinder.map((k) => k.id),
				demo.termine
			);
			return {
				aktion,
				ende: aktionEnde(aktion.id)!,
				dabei: kinder.filter((k) => ids.includes(k.id)).map((k) => k.vorname)
			};
		})
		.filter((z) => leitung() || z.dabei.length > 0)
		.sort((a, b) => b.ende.localeCompare(a.ende));
}

/* ---------- Galerie ---------- */

/** Alben, die älter als ein Jahr sind, stehen im Archiv statt in der Liste. */
export const albumImArchiv = (a: Album): boolean =>
	a.veroeffentlicht.slice(0, 10) < vorTagen(ARCHIV_TAGE);
