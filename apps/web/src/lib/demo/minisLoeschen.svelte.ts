/**
 * Minis-Daten eines Kindes löschen und wiederherstellen (Review Block 4 W1).
 *
 * Löschrecht geht vor Archiv: Im Alltag bleibt in den Minis alles erhalten
 * (Prüfliste L15). Wird das Kind selbst gelöscht (Verwaltung oder bestätigte
 * Löschanfrage, Art. 17 DSGVO), nimmt `kindEntfernen` hier alle Minis-Daten
 * mit. Fremde Datensätze, an denen das Kind nur beteiligt war (eine
 * Vertretung, die es übernommen hatte), bleiben für das andere Kind stimmig,
 * tragen aber statt seiner ID den Platzhalter `MINI_GELOESCHT`
 * („ein ehemaliges Mini“). Der Schnappschuss liegt mit dem Kind im
 * Papierkorb und bringt beim Wiederherstellen alles zurück.
 */
import type { Abschied } from '../minis/abschied';
import {
	kannMelden,
	type Vertretung,
	type ZurueckgenommeneVertretung
} from '../minis/dienstwochen';
import type { ExtraMeldung, ProbenAntwort } from '../minis/extras';
import type { FerienAntwort } from '../minis/ferien';
import type { GewandAenderung, GewandMeldung } from '../minis/gewand';
import type { MerkmalAenderung } from '../minis/verlauf';
import type { GespeicherteMeldung } from '../meldungen';
import type { MiniMerkmale, MiniZeitraum } from './minis';
import { gottesdienstTag } from './minisAbschied.svelte';
import { jetztLokal } from './minisAktionen.svelte';
import {
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen
} from './zustand.svelte';

/** Steht statt der ID eines gelöschten Kindes in fremden Datensätzen. */
export const MINI_GELOESCHT = 'mini-geloescht';
/** So heißt der Platzhalter in Listen und Sätzen. */
export const MINI_GELOESCHT_NAME = 'Ehemaliges Mini';

/** Ein geänderter oder entfernter Datensatz: vorher, und wie er nachher aussah (zum Wiederfinden). */
type Aenderung<T> = { vorher: T; nachher?: string };
/** Das Kind stand in einer Liste eines anderen Datensatzes an Stelle `index`. */
type Platz = { in: string; index: number };

export type MinisSchnappschuss = {
	merkmale?: MiniMerkmale;
	familie?: string;
	vertretungen: Aenderung<Vertretung>[];
	zurueck: Aenderung<ZurueckgenommeneVertretung>[];
	proben: ProbenAntwort[];
	zeitraeume: MiniZeitraum[];
	merkmalVerlauf: MerkmalAenderung[];
	gewandVerlauf: GewandAenderung[];
	gewandMeldungen: GewandMeldung[];
	abschiede: Abschied[];
	dienstwochen: Platz[];
	anwesenheit: Platz[];
	extraMeldungen: (Platz & { meldung: ExtraMeldung })[];
	abgesprungen: Platz[];
	ferien: (Platz & { antwort: FerienAntwort })[];
	/** Gesamt-Review W1: Glocken an andere Familien, deren Vertretung wieder gesucht ist. */
	glockenNeu: string[];
	/** Gesamt-Review K8: eigene Glocken zu Abschied und Gewand (kommen beim Wiederherstellen zurück). */
	glockenWeg: GespeicherteMeldung[];
	entwurf?: {
		id: string;
		wochen: Platz[];
		teams: Platz[];
		merkmale?: MiniMerkmale;
	};
};

const kopie = <T>(x: T): T => structuredClone($state.snapshot(x)) as T;
const text = (x: unknown) => JSON.stringify($state.snapshot(x));

/** Entfernt `id` aus `liste` und gibt die Stelle zurück (oder -1). */
function herausnehmen(liste: string[], id: string): number {
	const i = liste.indexOf(id);
	if (i >= 0) liste.splice(i, 1);
	return i;
}

/** Hat der Gottesdienst schon begonnen? Unbekannt zählt als vorbei (Geschichte bleibt). */
function vorbei(gottesdienstId: string): boolean {
	const t = demo.termine.find((x) => x.id === gottesdienstId);
	return !t || !kannMelden(t, jetztLokal());
}

/**
 * Vertretungen: Die eigene Abmeldung ohne fremden Ersatz fällt weg. Hat ein
 * anderes Kind übernommen, bleibt sie mit Platzhalter. Hatte das Kind selbst
 * übernommen: vorbei und bestätigt → Platzhalter (der Dienst wurde geleistet),
 * sonst braucht die Abmeldung wieder Ersatz.
 */
function vertretungenBereinigen(kindId: string, glocken: string[]): Aenderung<Vertretung>[] {
	const aenderungen: Aenderung<Vertretung>[] = [];
	const bleiben: Vertretung[] = [];
	for (const v of demo.vertretungen) {
		if (v.von !== kindId && v.uebernimmt !== kindId) {
			bleiben.push(v);
			continue;
		}
		const vorher = kopie(v);
		if (v.von === kindId && (!v.uebernimmt || v.uebernimmt === kindId)) {
			aenderungen.push({ vorher });
			continue;
		}
		if (v.von === kindId) v.von = MINI_GELOESCHT;
		else if (v.bestaetigt && vorbei(v.gottesdienstId)) v.uebernimmt = MINI_GELOESCHT;
		else {
			// Gesamt-Review W1: wie beim Abschied erfährt die Familie (ohne Namen),
			// dass eine zugesagte Vertretung wegfällt.
			if (v.bestaetigt) {
				const id = `minis-loeschen:${kindId}:vertretung:${v.id}`;
				glockeMelden({
					id,
					art: 'minis',
					text: `Die Vertretung am ${gottesdienstTag(v.gottesdienstId)} fällt weg. Der Dienst ist wieder gesucht.`,
					pfad: '/minis',
					an: kennungenFuerKind(v.von)
				});
				glocken.push(id);
			}
			delete v.uebernimmt;
			v.bestaetigt = false;
		}
		aenderungen.push({ vorher, nachher: text(v) });
		bleiben.push(v);
	}
	demo.vertretungen = bleiben;
	return aenderungen;
}

/**
 * Archiv: Der Eintrag bleibt nur, wenn ihn das andere Kind im Verlauf sieht
 * (sein eigener Teil wurde zurückgenommen, oder sein Angebot wurde nicht mehr
 * gebraucht); dann mit Platzhalter. Sonst fällt er weg.
 */
function zurueckBereinigen(kindId: string): Aenderung<ZurueckgenommeneVertretung>[] {
	const aenderungen: Aenderung<ZurueckgenommeneVertretung>[] = [];
	const bleiben: ZurueckgenommeneVertretung[] = [];
	for (const z of demo.minisVertretungenZurueck) {
		if (z.von !== kindId && z.uebernimmt !== kindId) {
			bleiben.push(z);
			continue;
		}
		const vorher = kopie(z);
		// Steht ein anderes Kind darin, braucht dessen Verlauf den Eintrag weiter.
		const andere = z.von === kindId ? z.uebernimmt : z.von;
		const andereBetroffen = z.betrifft === 'von' ? z.von === andere : z.uebernimmt === andere;
		const andereSiehtEs = andereBetroffen || (z.betrifft === 'von' && z.uebernimmt === andere);
		if (!andere || andere === kindId || !andereSiehtEs) {
			aenderungen.push({ vorher });
			continue;
		}
		if (z.von === kindId) z.von = MINI_GELOESCHT;
		if (z.uebernimmt === kindId) z.uebernimmt = MINI_GELOESCHT;
		aenderungen.push({ vorher, nachher: text(z) });
		bleiben.push(z);
	}
	demo.minisVertretungenZurueck = bleiben;
	return aenderungen;
}

/**
 * Gesamt-Review K8: Glocken zu Abschied und Gewand des Kindes zeigen nach dem
 * Löschen ins Leere. Sie gehen mit in den Papierkorb. Glocken an andere
 * Familien (eine weggefallene Vertretung oder ein Angebot) bleiben: Sie nennen
 * keinen Namen und betreffen deren Dienst.
 */
function eigeneGlockenEntfernen(kindId: string): GespeicherteMeldung[] {
	const praefixe = [
		...demo.minisAbschiede.filter((a) => a.miniId === kindId).map((a) => `minis-abschied:${a.id}:`),
		...demo.minisGewandMeldungen
			.filter((m) => m.miniId === kindId)
			.map((m) => `minis-gewand:${m.id}`)
	];
	const fremd = (id: string) => id.includes(':vertretung:') || id.includes(':angebot:');
	const eigen = (id: string) =>
		!fremd(id) && praefixe.some((p) => id === p || id.startsWith(p.endsWith(':') ? p : `${p}:`));
	const weg = demo.meldungen.filter((m) => eigen(m.id)).map(kopie);
	if (weg.length) demo.meldungen = demo.meldungen.filter((m) => !eigen(m.id));
	return weg;
}

/** Teilt eine Liste in „gehört dem Kind“ (Kopien) und den Rest. */
function abtrennen<T extends { miniId: string }>(liste: T[], kindId: string): [T[], T[]] {
	return [
		liste.filter((x) => x.miniId === kindId).map(kopie),
		liste.filter((x) => x.miniId !== kindId)
	];
}

/** Entfernt alle Minis-Daten des Kindes und gibt sie zum Wiederherstellen zurück. */
export function minisDatenEntfernen(kindId: string): MinisSchnappschuss {
	const glockenNeu: string[] = [];
	const s: MinisSchnappschuss = {
		glockenNeu,
		glockenWeg: eigeneGlockenEntfernen(kindId),
		vertretungen: vertretungenBereinigen(kindId, glockenNeu),
		zurueck: zurueckBereinigen(kindId),
		proben: [],
		zeitraeume: [],
		merkmalVerlauf: [],
		gewandVerlauf: [],
		gewandMeldungen: [],
		abschiede: [],
		dienstwochen: [],
		anwesenheit: [],
		extraMeldungen: [],
		abgesprungen: [],
		ferien: []
	};

	if (demo.minisMerkmale[kindId]) {
		s.merkmale = kopie(demo.minisMerkmale[kindId]);
		const rest = { ...demo.minisMerkmale };
		delete rest[kindId];
		demo.minisMerkmale = rest;
	}
	if (demo.minisFamilien[kindId] !== undefined) {
		s.familie = demo.minisFamilien[kindId];
		const rest = { ...demo.minisFamilien };
		delete rest[kindId];
		demo.minisFamilien = rest;
	}

	[s.proben, demo.minisProbenAntworten] = abtrennen(demo.minisProbenAntworten, kindId);
	[s.zeitraeume, demo.zeitraeume] = abtrennen(demo.zeitraeume, kindId);
	[s.merkmalVerlauf, demo.minisMerkmalVerlauf] = abtrennen(demo.minisMerkmalVerlauf, kindId);
	[s.gewandVerlauf, demo.minisGewandVerlauf] = abtrennen(demo.minisGewandVerlauf, kindId);
	[s.gewandMeldungen, demo.minisGewandMeldungen] = abtrennen(demo.minisGewandMeldungen, kindId);
	[s.abschiede, demo.minisAbschiede] = abtrennen(demo.minisAbschiede, kindId);

	for (const w of demo.dienstwochen) {
		const i = herausnehmen(w.minis, kindId);
		if (i >= 0) s.dienstwochen.push({ in: w.id, index: i });
	}
	for (const a of demo.minisAnwesenheit) {
		const i = herausnehmen(a.da, kindId);
		if (i >= 0) s.anwesenheit.push({ in: a.gottesdienstId, index: i });
	}
	for (const x of demo.minisExtras) {
		const i = x.meldungen.findIndex((m) => m.miniId === kindId);
		if (i >= 0) {
			s.extraMeldungen.push({ in: x.terminId, index: i, meldung: kopie(x.meldungen[i]) });
			x.meldungen.splice(i, 1);
		}
		if (x.abgesprungen) {
			const j = herausnehmen(x.abgesprungen, kindId);
			if (j >= 0) s.abgesprungen.push({ in: x.terminId, index: j });
			if (x.abgesprungen.length === 0) delete x.abgesprungen;
		}
	}
	for (const f of demo.minisFerienAbfragen) {
		const i = f.antworten.findIndex((a) => a.miniId === kindId);
		if (i >= 0) {
			s.ferien.push({ in: f.id, index: i, antwort: kopie(f.antworten[i]) });
			f.antworten.splice(i, 1);
		}
	}

	const e = demo.minisEntwurf;
	if (e) {
		const wochen: Platz[] = [];
		for (const w of e.wochen) {
			const i = herausnehmen(w.minis, kindId);
			if (i >= 0) wochen.push({ in: w.id, index: i });
		}
		const teams: Platz[] = [];
		e.teams.forEach((t, nr) => {
			const i = herausnehmen(t, kindId);
			if (i >= 0) teams.push({ in: String(nr), index: i });
		});
		const merkmale = e.merkmale?.[kindId];
		if (e.merkmale && merkmale) {
			const rest = { ...e.merkmale };
			delete rest[kindId];
			e.merkmale = rest;
		}
		if (wochen.length || teams.length || merkmale)
			s.entwurf = { id: e.id, wochen, teams, ...(merkmale ? { merkmale: kopie(merkmale) } : {}) };
	}
	return s;
}

/** Fügt `id` an der alten Stelle wieder ein (höchstens ans Ende, nie doppelt). */
function einfuegen(liste: string[], id: string, index: number) {
	if (!liste.includes(id)) liste.splice(Math.min(index, liste.length), 0, id);
}

/** Einen geänderten Datensatz zurücksetzen bzw. einen entfernten wieder anhängen. */
function zuruecksetzen<T extends { id: string }>(liste: T[], a: Aenderung<T>) {
	const i = a.nachher ? liste.findIndex((x) => x.id === a.vorher.id && text(x) === a.nachher) : -1;
	if (i >= 0) liste[i] = a.vorher;
	else if (!a.nachher) liste.push(a.vorher);
}

/** Bringt die Minis-Daten aus dem Papierkorb zurück, soweit die Bezüge noch bestehen. */
export function minisDatenWiederherstellen(kindId: string, s: MinisSchnappschuss): void {
	for (const id of s.glockenNeu ?? []) meldungenEntfernen(id);
	const da = demo.meldungen.map((m) => m.id);
	demo.meldungen = [...demo.meldungen, ...(s.glockenWeg ?? []).filter((m) => !da.includes(m.id))];
	if (s.merkmale) demo.minisMerkmale = { ...demo.minisMerkmale, [kindId]: s.merkmale };
	if (s.familie !== undefined) demo.minisFamilien = { ...demo.minisFamilien, [kindId]: s.familie };
	for (const a of s.vertretungen) zuruecksetzen(demo.vertretungen, a);
	for (const a of s.zurueck) zuruecksetzen(demo.minisVertretungenZurueck, a);
	demo.minisProbenAntworten.push(...s.proben);
	demo.zeitraeume.push(...s.zeitraeume);
	demo.minisMerkmalVerlauf.push(...s.merkmalVerlauf);
	demo.minisGewandVerlauf.push(...s.gewandVerlauf);
	demo.minisGewandMeldungen.push(...s.gewandMeldungen);
	demo.minisAbschiede.push(...s.abschiede);
	for (const p of s.dienstwochen) {
		const w = demo.dienstwochen.find((x) => x.id === p.in);
		if (w) einfuegen(w.minis, kindId, p.index);
	}
	for (const p of s.anwesenheit) {
		const a = demo.minisAnwesenheit.find((x) => x.gottesdienstId === p.in);
		if (a) einfuegen(a.da, kindId, p.index);
	}
	for (const p of s.extraMeldungen) {
		const x = demo.minisExtras.find((y) => y.terminId === p.in);
		if (x && !x.meldungen.some((m) => m.miniId === kindId))
			x.meldungen.splice(Math.min(p.index, x.meldungen.length), 0, p.meldung);
	}
	for (const p of s.abgesprungen) {
		const x = demo.minisExtras.find((y) => y.terminId === p.in);
		if (!x) continue;
		x.abgesprungen ??= [];
		einfuegen(x.abgesprungen, kindId, p.index);
	}
	for (const p of s.ferien) {
		const f = demo.minisFerienAbfragen.find((x) => x.id === p.in);
		if (f && !f.antworten.some((a) => a.miniId === kindId))
			f.antworten.splice(Math.min(p.index, f.antworten.length), 0, p.antwort);
	}
	const e = demo.minisEntwurf;
	if (e && s.entwurf && e.id === s.entwurf.id) {
		for (const p of s.entwurf.wochen) {
			const w = e.wochen.find((x) => x.id === p.in);
			if (w) einfuegen(w.minis, kindId, p.index);
		}
		for (const p of s.entwurf.teams) {
			const t = e.teams[Number(p.in)];
			if (t) einfuegen(t, kindId, p.index);
		}
		if (s.entwurf.merkmale) e.merkmale = { ...(e.merkmale ?? {}), [kindId]: s.entwurf.merkmale };
	}
}
