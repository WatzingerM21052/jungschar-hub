/*
 * Gruppenstunden, Bastelideen und Spielestunden (Ausbau 13.12.2026).
 *
 * Eine Idee besteht aus Phasen mit Minuten. Jede Phase kann Spiele aus der
 * Spielesammlung verknüpfen (`spiele` = Spiel-IDs). Was ein Spiel an Material
 * und Hinweisen braucht, steht nur beim Spiel und kommt automatisch in die
 * Gruppenstunde (User 13.12.: „nicht nochmal manuell eintragen“). Die
 * Gruppenstunde selbst nennt nur, was sie zusätzlich braucht.
 *
 * `spielePruefen` sagt, ob ein verknüpftes Spiel wirklich passt (Alter, Ort,
 * Dunkelheit, Minuten der Phase, doppelt). Das Formular zeigt die Hinweise
 * beim Bearbeiten, der Datentest verlangt für alle mitgelieferten Ideen null
 * Hinweise.
 */
import { startRituale, type Ritual } from './rituale';
import type { Spiel } from './spiele';
import { startGruppenstunden as ersteIdeen } from './gruppenstundenDaten';
import { jahrGruppenstunden } from './gruppenstundenJahr';
import { neueGruppenstunden } from './gruppenstundenNeu';
import { bastelideen } from './gruppenstundenBasteln';

/** Alle mitgelieferten Ideen: die ersten 24 und der Jahreskreis-Ausbau (13.12.). */
/**
 * Block D: Rituale für Einstieg (erste Phase) und Abschluss (letzte Phase)
 * der Startideen. Steht hier gesammelt statt in jeder Datendatei.
 */
const RITUALE_START: Record<string, { einstieg?: string; abschluss?: string }> = {
	'gs-wir-sind-neu': { einstieg: 'ri-namenswelle', abschluss: 'im-start' },
	'gs-erntedank': { abschluss: 'im-erntedank' },
	'gs-martin': { abschluss: 'im-martin' },
	'gs-advent-warten': { abschluss: 'ri-segenskreis' },
	'gs-advent-1': { einstieg: 'ri-kerze-an', abschluss: 'ri-kerze-aus' },
	'gs-nikolaus': { abschluss: 'im-nikolaus' },
	'gs-fasching': { einstieg: 'ri-gruppenruf', abschluss: 'im-fasching' },
	'gs-fastenzeit': { abschluss: 'im-fastenzeit' },
	'gs-ostern': { abschluss: 'im-ostern' },
	'gs-zusammenhalt': { abschluss: 'ri-wollnetz' },
	'gs-freundschaft': { einstieg: 'ri-wetterbericht' },
	'gs-kinderrechte': { abschluss: 'ri-blitzlicht' },
	'gs-ferienbeginn': { abschluss: 'im-schulschluss' },
	'sp-ruhig': { einstieg: 'ri-stille-minute', abschluss: 'ri-blitzlicht' },
	'sp-kooperation': { abschluss: 'ri-haendedruck' }
};

/** Setzt Einstiegs- und Abschlussritual in die erste und letzte Phase. */
export function mitRitualen<T extends { id: string; phasen: Phase[] }>(
	ideen: T[],
	zuordnung: Record<string, { einstieg?: string; abschluss?: string }>
): T[] {
	return ideen.map((g) => {
		const r = zuordnung[g.id];
		if (!r) return g;
		const phasen = g.phasen.map((p, i) => {
			const ritual =
				i === 0 && r.einstieg ? r.einstieg : i === g.phasen.length - 1 ? r.abschluss : undefined;
			return ritual ? { ...p, ritual } : p;
		});
		return { ...g, phasen };
	});
}

export const startGruppenstunden: Gruppenstunde[] = mitRitualen(
	[...ersteIdeen, ...jahrGruppenstunden, ...neueGruppenstunden, ...bastelideen],
	RITUALE_START
);

export type GruppenstundeArt = 'gruppenstunde' | 'spielestunde' | 'basteln';

export const ART_TEXT: Record<GruppenstundeArt, string> = {
	gruppenstunde: 'Gruppenstunde',
	spielestunde: 'Spielestunde',
	basteln: 'Basteln'
};
/** Ein Satz zur Art, für Formular und Filter. */
export const ART_ERKLAERUNG: Record<GruppenstundeArt, string> = {
	gruppenstunde: 'Mit Thema, Ablauf und passenden Spielen',
	spielestunde: 'Eine ganze Stunde aus Spielen, die zusammenpassen',
	basteln: 'Etwas gemeinsam herstellen'
};

/** Icon je Art (Namen aus `#lib/icons.ts`). */
export const ART_ICON = {
	gruppenstunde: 'notebook-pen',
	spielestunde: 'spiele',
	basteln: 'palette'
} as const satisfies Record<GruppenstundeArt, string>;

export type Ort = Spiel['ort'];
/** Icon je Ort (Namen aus `#lib/icons.ts`). */
export const ORT_ICON = {
	drinnen: 'start',
	draussen: 'tree-pine',
	beides: 'arrow-left-right'
} as const satisfies Record<Ort, string>;
export const ORT_TEXT: Record<Ort, string> = {
	drinnen: 'Drinnen',
	draussen: 'Draußen',
	beides: 'Drinnen & draußen'
};

/** Abschnitte des Jungscharjahrs, in denen die Anlässe stehen. */
export type Zeitraum =
	'herbst' | 'advent' | 'winter' | 'fastenzeit' | 'fruehling' | 'sommer' | 'ganzjaehrig';

export const ZEITRAUM_TEXT: Record<Zeitraum, string> = {
	herbst: 'Herbst',
	advent: 'Advent & Weihnachten',
	winter: 'Winter & Fasching',
	fastenzeit: 'Fastenzeit & Ostern',
	fruehling: 'Frühling & Pfingsten',
	sommer: 'Sommer & Ferien',
	ganzjaehrig: 'Das ganze Jahr'
};

/** Anlässe in der Reihenfolge des Jungscharjahrs (Herbst bis Sommer). */
export const ANLAESSE = [
	{ id: 'jungscharstart', text: 'Start ins Jungscharjahr', zeitraum: 'herbst' },
	{ id: 'herbst', text: 'Herbst', zeitraum: 'herbst' },
	{ id: 'erntedank', text: 'Erntedank', zeitraum: 'herbst' },
	{ id: 'allerheiligen', text: 'Allerheiligen & Allerseelen', zeitraum: 'herbst' },
	{ id: 'martin', text: 'Martin', zeitraum: 'herbst' },
	{ id: 'kinderrechte', text: 'Tag der Kinderrechte', zeitraum: 'herbst' },
	{ id: 'advent', text: 'Advent allgemein', zeitraum: 'advent' },
	{ id: 'advent-1', text: '1. Adventwoche', zeitraum: 'advent' },
	{ id: 'advent-2', text: '2. Adventwoche', zeitraum: 'advent' },
	{ id: 'advent-3', text: '3. Adventwoche', zeitraum: 'advent' },
	{ id: 'advent-4', text: '4. Adventwoche', zeitraum: 'advent' },
	{ id: 'nikolaus', text: 'Nikolaus', zeitraum: 'advent' },
	{ id: 'weihnachten', text: 'Weihnachten', zeitraum: 'advent' },
	{ id: 'sternsingen', text: 'Sternsingen', zeitraum: 'winter' },
	{ id: 'winter', text: 'Winter & Schnee', zeitraum: 'winter' },
	{ id: 'fasching', text: 'Fasching', zeitraum: 'winter' },
	{ id: 'fastenzeit', text: 'Fastenzeit', zeitraum: 'fastenzeit' },
	{ id: 'karwoche', text: 'Palmsonntag & Karwoche', zeitraum: 'fastenzeit' },
	{ id: 'ostern', text: 'Ostern', zeitraum: 'fastenzeit' },
	{ id: 'fruehling', text: 'Frühling', zeitraum: 'fruehling' },
	{ id: 'muttertag', text: 'Mutter- & Vatertag', zeitraum: 'fruehling' },
	{ id: 'pfingsten', text: 'Pfingsten', zeitraum: 'fruehling' },
	{ id: 'sommer', text: 'Sommer', zeitraum: 'sommer' },
	{ id: 'ferienbeginn', text: 'Jahresabschluss & Ferienbeginn', zeitraum: 'sommer' },
	{ id: 'lager', text: 'Lager & Ausflug', zeitraum: 'sommer' },
	{ id: 'ganzjaehrig', text: 'Jederzeit', zeitraum: 'ganzjaehrig' }
] as const satisfies readonly { id: string; text: string; zeitraum: Zeitraum }[];

export type Anlass = (typeof ANLAESSE)[number]['id'];

const anlassVon = (id: Anlass) => ANLAESSE.find((a) => a.id === id)!;
export const anlassText = (id: Anlass) => anlassVon(id).text;
export const zeitraumVon = (id: Anlass): Zeitraum => anlassVon(id).zeitraum;
export type Phase = {
	titel: string;
	minuten: number;
	text: string;
	/** Spiele aus der Spielesammlung für diese Phase, in dieser Reihenfolge. */
	spiele?: string[];
	/** Ritual oder Impuls aus `rituale.ts` (Block D), meist im Einstieg oder Abschluss. */
	ritual?: string;
};

export type Gruppenstunde = {
	id: string;
	titel: string;
	kurz: string;
	art: GruppenstundeArt;
	anlass: Anlass;
	ort: Ort;
	/** Braucht Dunkelheit (Lagerabend, Nachtspiele). */
	abends?: boolean;
	/** Bastelideen: geht auch daheim, mit Dingen aus dem Haushalt. */
	daheim?: boolean;
	alterVon: number;
	alterBis: number;
	/** Minuten, immer die Summe der Phasen. */
	dauer: number;
	/** Worum es geht, ein bis zwei Sätze. */
	ziel: string;
	/** Nur, was die Stunde selbst braucht; Spiel-Material kommt automatisch dazu. */
	material: string[];
	phasen: Phase[];
	/** Nur eigene Hinweise; die der Spiele kommen automatisch dazu. */
	achtung?: string[];
	varianten?: string[];
	/** Eigenes Bild statt der erzeugten Szene (Entscheidung 0028). */
	bild?: import('../eigenesBild').EigenesBild;
	/** Wann die Leitung die Idee angelegt hat (JJJJ-MM-TT); mitgelieferte haben keins. */
	angelegt?: string;
};

/** Frühere Bastelideen, die auch daheim gehen (in bestehenden Konten ohne das Merkmal gespeichert). */
const DAHEIM = new Set([
	'ba-blaetterlichter',
	'ba-sterne',
	'ba-kronen',
	'ba-masken',
	'ba-steine',
	'ba-schneeflocken',
	'ba-sonnenfaenger'
]);
export const gehtDaheim = (g: Pick<Gruppenstunde, 'id' | 'daheim'>) => g.daheim ?? DAHEIM.has(g.id);

/** Summe der Phasen in Minuten. */
export const phasenMinuten = (g: Pick<Gruppenstunde, 'phasen'>) =>
	g.phasen.reduce((summe, p) => summe + (Number(p.minuten) || 0), 0);

/* ---------- Passt das Spiel? ---------- */

export type SpielHinweisArt = 'fehlt' | 'doppelt' | 'alter' | 'ort' | 'abends' | 'zeit';
export type SpielHinweis = {
	art: SpielHinweisArt;
	/** Index der Phase. */
	phase: number;
	/** Bei `zeit` fehlt das Spiel (es geht um die ganze Phase). */
	spielId?: string;
	text: string;
};

/** Ein Jahr Spielraum beim Alter: ein Spiel ab 7 passt noch in eine Stunde ab 6. */
export const ALTER_SPIELRAUM = 1;

type StundeKern = Pick<Gruppenstunde, 'alterVon' | 'alterBis' | 'ort' | 'abends'>;

/** Was an einem einzelnen Spiel für diese Stunde nicht passt (ohne Minuten). */
export function spielPasst(spiel: Spiel, g: StundeKern): { art: SpielHinweisArt; text: string }[] {
	const probleme: { art: SpielHinweisArt; text: string }[] = [];
	if (
		spiel.alterVon > g.alterVon + ALTER_SPIELRAUM ||
		spiel.alterBis < g.alterBis - ALTER_SPIELRAUM
	)
		probleme.push({
			art: 'alter',
			text: `für ${spiel.alterVon}–${spiel.alterBis} J., die Stunde ist für ${g.alterVon}–${g.alterBis} J.`
		});
	if (g.ort === 'drinnen' && spiel.ort === 'draussen')
		probleme.push({ art: 'ort', text: 'braucht draußen Platz, die Stunde ist drinnen' });
	if (g.ort === 'draussen' && spiel.ort === 'drinnen')
		probleme.push({ art: 'ort', text: 'ist für drinnen gedacht, die Stunde ist draußen' });
	if (spiel.abends && !g.abends) probleme.push({ art: 'abends', text: 'braucht Dunkelheit' });
	return probleme;
}

/** Alle Hinweise zu den verknüpften Spielen einer Stunde, Phase für Phase. */
export function spielePruefen(
	g: StundeKern & Pick<Gruppenstunde, 'phasen'>,
	spiele: readonly Spiel[]
): SpielHinweis[] {
	const hinweise: SpielHinweis[] = [];
	g.phasen.forEach((p, phase) => {
		const ids = p.spiele ?? [];
		let summe = 0;
		ids.forEach((id, i) => {
			const spiel = spiele.find((s) => s.id === id);
			if (!spiel) {
				hinweise.push({ art: 'fehlt', phase, spielId: id, text: 'gibt es nicht mehr' });
				return;
			}
			if (ids.indexOf(id) !== i) {
				hinweise.push({ art: 'doppelt', phase, spielId: id, text: 'steht doppelt in der Phase' });
				return;
			}
			summe += spiel.dauer;
			for (const pr of spielPasst(spiel, g)) hinweise.push({ ...pr, phase, spielId: id });
		});
		if (summe > (Number(p.minuten) || 0))
			hinweise.push({
				art: 'zeit',
				phase,
				text: `Die Spiele brauchen etwa ${summe} Min, die Phase hat ${Number(p.minuten) || 0} Min`
			});
	});
	return hinweise;
}

/** Minuten, die die Spiele einer Phase zusammen brauchen. */
export function spielMinuten(p: Phase, spiele: readonly Spiel[]): number {
	return [...new Set(p.spiele ?? [])].reduce(
		(summe, id) => summe + (spiele.find((s) => s.id === id)?.dauer ?? 0),
		0
	);
}

/* ---------- Material und Hinweise samt Spielen ---------- */

export type ListenPunkt = {
	text: string;
	/** Titel der Spiele (und Rituale), aus denen der Punkt kommt; leer = von der Stunde selbst. */
	spiele: string[];
	/** Auch von der Stunde selbst genannt. */
	eigen: boolean;
};

const schluessel = (t: string) =>
	t.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

/** Verknüpfte Spiele der Stunde, jedes einmal, in der Reihenfolge des Ablaufs. */
export function verknuepfteSpiele(
	g: Pick<Gruppenstunde, 'phasen'>,
	spiele: readonly Spiel[]
): Spiel[] {
	const ids = [...new Set(g.phasen.flatMap((p) => p.spiele ?? []))];
	return ids.map((id) => spiele.find((s) => s.id === id)).filter((s): s is Spiel => !!s);
}

/** Rituale der Phasen, jedes einmal, in der Reihenfolge des Ablaufs (Block D). */
export function verknuepfteRituale(g: Pick<Gruppenstunde, 'phasen'>): Ritual[] {
	const ids = [...new Set(g.phasen.map((p) => p.ritual).filter((id): id is string => !!id))];
	return ids.map((id) => startRituale.find((r) => r.id === id)).filter((r): r is Ritual => !!r);
}

export function zusammenfuehren(
	eigene: readonly string[],
	ausSpielen: { spiel: { titel: string }; punkte: readonly string[] }[]
): ListenPunkt[] {
	const liste: ListenPunkt[] = [];
	const finde = (t: string) => liste.find((p) => schluessel(p.text) === schluessel(t));
	for (const t of eigene) {
		if (!t.trim() || finde(t)) continue;
		liste.push({ text: t.trim(), spiele: [], eigen: true });
	}
	for (const { spiel, punkte } of ausSpielen)
		for (const t of punkte) {
			if (!t.trim()) continue;
			const da = finde(t);
			if (da) {
				if (!da.spiele.includes(spiel.titel)) da.spiele.push(spiel.titel);
			} else liste.push({ text: t.trim(), spiele: [spiel.titel], eigen: false });
		}
	return liste;
}

/** Material der Stunde: eigenes zuerst, dann das der Spiele (doppelte zusammengelegt). */
export function materialListe(
	g: Pick<Gruppenstunde, 'phasen' | 'material'>,
	spiele: readonly Spiel[]
): ListenPunkt[] {
	return zusammenfuehren(g.material, [
		...verknuepfteRituale(g).map((spiel) => ({ spiel, punkte: spiel.material })),
		...verknuepfteSpiele(g, spiele).map((spiel) => ({ spiel, punkte: spiel.material }))
	]);
}

/** „Darauf achten“ der Stunde samt den Hinweisen der Spiele. */
export function achtungListe(
	g: Pick<Gruppenstunde, 'phasen' | 'achtung'>,
	spiele: readonly Spiel[]
): ListenPunkt[] {
	return zusammenfuehren(
		g.achtung ?? [],
		verknuepfteSpiele(g, spiele).map((spiel) => ({ spiel, punkte: spiel.achtung ?? [] }))
	);
}

/* ---------- Suchen und Filtern ---------- */

export type GruppenstundenFilter = {
	suche?: string;
	art?: GruppenstundeArt | 'alle';
	/** 'alle', ein Zeitraum (`zeit:advent`) oder ein Anlass (`anlass:advent-2`). */
	wann?: string;
	ort?: Ort | 'alle' | 'daheim';
	alter?: number | null;
};

/** Suche in Titel, Kurzsatz, Ziel und Anlass, dazu Art, Wann, Ort und Alter. */
export function filterGruppenstunden(
	liste: readonly Gruppenstunde[],
	f: GruppenstundenFilter
): Gruppenstunde[] {
	const q = schluessel(f.suche ?? '');
	const wann = f.wann ?? 'alle';
	return liste.filter(
		(g) =>
			(!q || schluessel(`${g.titel} ${g.kurz} ${g.ziel} ${anlassText(g.anlass)}`).includes(q)) &&
			(!f.art || f.art === 'alle' || g.art === f.art) &&
			(wann === 'alle' ||
				(wann.startsWith('zeit:') && zeitraumVon(g.anlass) === wann.slice(5)) ||
				(wann.startsWith('anlass:') && g.anlass === wann.slice(7))) &&
			(!f.ort ||
				f.ort === 'alle' ||
				(f.ort === 'daheim' ? gehtDaheim(g) : g.ort === f.ort || g.ort === 'beides')) &&
			(!f.alter || (g.alterVon <= f.alter && g.alterBis >= f.alter))
	);
}

/* ---------- Sortieren (User 13.12.: „asc, desc nach Name, Datum …“) ---------- */

export type GruppenstundenSortierung = 'jahr' | 'neu' | 'name' | 'dauer' | 'alter';

const ANLASS_STELLE = new Map<string, number>(ANLAESSE.map((a, i) => [a.id, i]));

/**
 * Sortiert eine Kopie. `jahr`: nach Anlass von Herbst bis Sommer, „Jederzeit“
 * am Ende. `neu`: selbst angelegte nach Datum (neueste zuerst), danach die
 * mitgelieferten in ihrer Reihenfolge. Gleichstand immer nach Name.
 * `absteigend` dreht die ganze Liste um.
 */
export function sortiereGruppenstunden(
	liste: readonly Gruppenstunde[],
	nach: GruppenstundenSortierung,
	absteigend = false
): Gruppenstunde[] {
	const name = (a: Gruppenstunde, b: Gruppenstunde) => a.titel.localeCompare(b.titel, 'de');
	const stelle = new Map(liste.map((g, i) => [g.id, i]));
	const vergleich: Record<
		GruppenstundenSortierung,
		(a: Gruppenstunde, b: Gruppenstunde) => number
	> = {
		jahr: (a, b) =>
			(ANLASS_STELLE.get(a.anlass) ?? 0) - (ANLASS_STELLE.get(b.anlass) ?? 0) || name(a, b),
		neu: (a, b) =>
			(b.angelegt ?? '').localeCompare(a.angelegt ?? '') ||
			(stelle.get(a.id) ?? 0) - (stelle.get(b.id) ?? 0),
		name,
		dauer: (a, b) => a.dauer - b.dauer || name(a, b),
		alter: (a, b) => a.alterVon - b.alterVon || a.alterBis - b.alterBis || name(a, b)
	};
	const sortiert = [...liste].sort(vergleich[nach]);
	return absteigend ? sortiert.reverse() : sortiert;
}

/** In welchen Gruppenstunden ein Spiel vorkommt (für „Kommt vor in“ auf der Spielseite). */
export function gruppenstundenMitSpiel(
	liste: readonly Gruppenstunde[],
	spielId: string
): Gruppenstunde[] {
	return liste.filter((g) => g.phasen.some((p) => p.spiele?.includes(spielId)));
}
