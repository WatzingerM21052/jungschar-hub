/**
 * Archiv je Bereich (Entscheidung 28.11., Issue #146). Rechte: Leitung sieht
 * alles der eigenen Gruppen (Verantwortliche/Admin: alles), Familien nur
 * Eigenes. Neueste zuerst. Die Listen liefern fertige Zeilen für
 * `ArchivAbschnitt`.
 */
import { anwesendZahl } from './listenJetzt.svelte';
import type { KalenderTermin } from './termine';
import { angemeldeteKinder, type AktionDetail } from './aktionen';
import { alleAktionen } from './aktionenJetzt.svelte';
import { sichtbareGruppen } from './auswahl.svelte';
import { eigeneKinder, kinderDesKontos, kinderFuer } from './familie.svelte';
import { lokalIso } from './minis';
import { demo, demoJetzt } from './zustand.svelte';
import type { Fundstueck } from './fundbuero';
import type { GruppenInfo } from './infos';
import type { Album } from './galerie';
import { meineAnmeldungen } from '../anmeldung.svelte';
import { serverFundArchiv } from '../echt/fund.svelte';
import { serverInfos, serverZurueckgezogen } from '../echt/post.svelte';
import { funde, fundLeitung } from '../fundbuero.svelte';
import { ausServerInfo } from '../post/meine.svelte';
import { geraet } from '../testraum/art';
import { zeitVon } from '../testraum/post';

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
			...(leitung() && anwesendZahl(t.id) !== null ? { anwesend: anwesendZahl(t.id)! } : {})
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
	if (geraet.echt) return infosVomServer(gruppeId);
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

/** Der Server schickt jedem Konto nur, was es lesen darf. Zurückgezogenes bekommt nur die Leitung. */
function infosVomServer(gruppeId?: string): InfoArchivZeile[] {
	const passt = (p: { gruppen: string[] }) => !gruppeId || p.gruppen.includes(gruppeId);
	return [
		...serverInfos()
			.filter(passt)
			.map((p): InfoArchivZeile => ({ info: ausServerInfo(p) }))
			.filter((z) => infoImArchiv(z.info.zeit)),
		...serverZurueckgezogen()
			.filter((p) => p.art === 'info')
			.filter(passt)
			.map((p): InfoArchivZeile => ({
				info: ausServerInfo(p),
				zurueckgezogen: { am: zeitVon(p.zurueck!), von: p.zurueckVon ?? 'jemand aus der Leitung' }
			}))
	].sort((a, b) => b.info.zeit.localeCompare(a.info.zeit));
}

/* ---------- Fundbüro ---------- */

export type FundArchivZeile = {
	stueck: Omit<Fundstueck, 'bild'>;
	/** `noch-da`: liegt seit über einem Jahr da, und niemand hat sich gemeldet. */
	art: 'abgeholt' | 'weitergegeben' | 'noch-da';
	/** Ausgetragen am, bei `noch-da` gefunden am. */
	am: string;
	/** Nur für die Leitung: wer es ausgetragen hat. */
	von?: string;
	/** Nur für die Leitung, ein Jahr lang: wer sich gemeldet hatte. */
	gemeldet: string[];
	/** Familie: „Ihr habt es abgeholt.“ */
	eigenes: boolean;
};

/**
 * Ein Jahr lang hängt ein Fundstück im Fundbüro, danach wandert es ins Archiv
 * der Leitung. Hat sich jemand gemeldet, bleibt es bis zur Übergabe.
 */
export const fundImArchiv = (f: { gefunden: string; gemeldet: boolean }): boolean =>
	!f.gemeldet && f.gefunden < vorTagen(ARCHIV_TAGE);

/**
 * Leitung: alles Ausgetragene und was noch da liegt; andere nur, was sie als
 * „gehört uns“ gemeldet hatten. Die Stücke bleiben, nur die Namen der Familien
 * verschwinden nach einem Jahr (Entscheidung 0025).
 */
export function fundArchiv(): FundArchivZeile[] {
	const nochDa = fundLeitung() ? (funde() ?? []).filter(fundImArchiv) : [];
	return [
		...(geraet.echt ? vomServer() : ausDerDemo()),
		...nochDa.map(({ id, was, beschreibung, wo, gefunden }) => ({
			stueck: { id, was, beschreibung, wo, gefunden },
			art: 'noch-da' as const,
			am: gefunden,
			gemeldet: [],
			eigenes: false
		}))
	].sort((a, b) => b.am.localeCompare(a.am));
}
const vomServer = (): FundArchivZeile[] =>
	(serverFundArchiv() ?? []).map(({ art, am, von, vonMir, meldungen, ...stueck }) => ({
		stueck,
		art,
		am: zeitVon(am),
		von,
		gemeldet: (meldungen ?? []).map((m) => m.name),
		eigenes: vonMir
	}));
function ausDerDemo(): FundArchivZeile[] {
	const grenze = vorTagen(ARCHIV_TAGE);
	return demo.fundErledigt
		.map((f) => {
			const melder = f.am.slice(0, 10) >= grenze ? [f.gemeldetVon ?? []].flat() : [];
			return {
				stueck: f.stueck,
				art: f.art,
				am: f.am,
				von: leitung() ? werName(f.vonId) : undefined,
				gemeldet: leitung()
					? melder.map((id) => demo.konten.find((k) => k.id === id)?.name ?? 'Familie')
					: [],
				eigenes: !!demo.kontoId && melder.includes(demo.kontoId)
			};
		})
		.filter((f) => leitung() || f.eigenes);
}
/** Was mit dem Stück ist, in Worten, für alle Ansichten gleich. */
export const fundStand = (z: FundArchivZeile): string =>
	z.art === 'noch-da'
		? 'noch da'
		: [
				z.art,
				z.von && `ausgetragen von ${z.von}`,
				z.gemeldet.length && `gemeldet: ${z.gemeldet.join(', ')}`
			]
				.filter(Boolean)
				.join(', ');

/* ---------- Aktionen ---------- */

/** Vorbei: Der letzte Tag der Aktion liegt vor heute. */
export const aktionVorbei = (a: AktionDetail): boolean => a.ende.slice(0, 10) < heute();

export type AktionArchivZeile = { aktion: AktionDetail; ende: string; dabei: string[] };

/** Vergangene Aktionen; Familie nur, wo ein eigenes Kind angemeldet war. */
export function aktionArchiv(): AktionArchivZeile[] {
	if (geraet.echt)
		return alleAktionen()
			.filter(aktionVorbei)
			.map((aktion) => ({
				aktion,
				ende: aktion.ende,
				dabei: meineAnmeldungen(aktion.id)
					.filter((k) => k.stand === 'dabei')
					.map((k) => k.vorname)
			}))
			.filter((z) => leitung() || z.dabei.length > 0)
			.sort((a, b) => b.ende.localeCompare(a.ende));
	const kinder = leitung() ? [] : kinderDesKontos();
	return alleAktionen()
		.filter(aktionVorbei)
		.map((aktion) => {
			const ids = angemeldeteKinder(
				aktion.id,
				kinder.map((k) => k.id),
				demo.termine
			);
			return {
				aktion,
				ende: aktion.ende,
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
