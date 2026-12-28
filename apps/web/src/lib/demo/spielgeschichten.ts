/*
 * Spielgeschichten und Geländespiele (Block B, User 13.12.: „wie eine
 * Spielgeschichte oder ein Geländespiel aussieht, mehrere Personen schlüpfen
 * in Rollen“).
 *
 * Zwei Formen, weil sie anders ablaufen:
 *  - **Reise** (Spielgeschichte): alle ziehen gemeinsam von Kapitel zu
 *    Kapitel, eine Rahmengeschichte verbindet die Spiele, ein Ritual kehrt
 *    zwischen den Kapiteln wieder (z. B. Stempel im Pass). Dauer = Summe.
 *  - **Posten** (Geländespiel): Gruppen ziehen frei und gleichzeitig zu
 *    Posten. Jeder Posten ist eine Rolle mit Bedingung (bring etwas,
 *    erfülle eine Aufgabe, bekomm Unterschrift oder Stempel). Eine Zentrale
 *    (bei Nacht die Lichtstation) nimmt Gesammeltes an. Dauer = Einstieg +
 *    Spielzeit + Abschluss.
 *
 * Aufbau nach den Kriterien der Grundschulung (roter Faden, Erklärungen in
 * der Geschichte, Stichworte statt Text, Rituale, bewusster Ein- und
 * Ausstieg, alle GL spielen mit) und, für die Nacht, nach der Checkliste der
 * Nachtaktionen-Mappe der KJ Linz (Link in `NACHT_QUELLE`).
 *
 * Material und Hinweise der verknüpften Spiele kommen wie bei den
 * Gruppenstunden automatisch dazu; die Prüfungen von dort werden
 * mitbenutzt (`alsStunde`).
 */
import type { IconName } from '#lib/icons.ts';
import type { Spiel } from './spiele';
import {
	ANLAESSE,
	ZEITRAUM_TEXT,
	achtungListe,
	materialListe,
	spielePruefen,
	zeitraumVon,
	type Anlass,
	type ListenPunkt,
	type Ort,
	type Phase,
	type SpielHinweis,
	type Zeitraum
} from './gruppenstunden';

export type SpielgeschichteArt = 'reise' | 'posten';

export const SG_ART_TEXT: Record<SpielgeschichteArt, string> = {
	reise: 'Spielgeschichte',
	posten: 'Geländespiel'
};
export const SG_ART_ERKLAERUNG: Record<SpielgeschichteArt, string> = {
	reise: 'Alle ziehen gemeinsam von Station zu Station, eine Geschichte verbindet die Spiele.',
	posten: 'Gruppen ziehen frei zu Posten und sammeln, was die Mission braucht.'
};
export const SG_ART_ICON: Record<SpielgeschichteArt, IconName> = {
	reise: 'book-open',
	posten: 'map-pin'
};

export type Rolle = {
	/** Name der Rolle, z. B. „Pilotin“ oder „Bürgermeister“. */
	name: string;
	wer: 'leitung' | 'kinder';
	/** Was die Rolle tut, in einem Satz. */
	aufgabe: string;
	verkleidung?: string;
};

/** Ein Kapitel der Reise oder der Ein- und Ausstieg (dort ohne Stempel). */
export type Kapitel = Phase & {
	/** Stichworte je Rolle, die zum Kapitel hinführen (keine auswendig gelernten Texte). */
	ueberleitung?: { rolle: string; stichworte: string }[];
};

export type Posten = {
	/** Kurz und eindeutig, für Verweise (`bringen.von`, `erstNach`). */
	id: string;
	/** Ort im Spiel, z. B. „Rathaus“. */
	titel: string;
	/** Name der Rolle aus `rollen`, die den Posten betreut. */
	rolle: string;
	/** Etwa so lange bleibt eine Gruppe am Posten. */
	minuten: number;
	/** Was die Gruppe mitbringen muss und woher es kommt. */
	bringen?: { was: string; von: 'zentrale' | 'gelaende' | string };
	/** Was die Gruppe am Posten tun muss. */
	aufgabe: string;
	/** Was die Gruppe bekommt, z. B. „Unterschrift“ oder „Stempel“. */
	belohnung: string;
	/** Was der Posten zusätzlich weitergibt (für andere Posten). */
	gibt?: string[];
	/** Typische Sätze der Rolle. */
	saetze?: string[];
	/** Hinweise, die mit der Zeit deutlicher werden (erst nichts verraten). */
	hinweise?: string[];
	material?: string[];
	spiele?: string[];
	/** Posten, deren Belohnung die Gruppe vorher haben muss; 'alle' = alle anderen. */
	erstNach?: string[] | 'alle';
};

type Basis = {
	id: string;
	titel: string;
	kurz: string;
	anlass: Anlass;
	ort: Ort;
	abends?: boolean;
	/** Eigenes Bild statt der erzeugten Szene (Entscheidung 0028). */
	bild?: import('../eigenesBild').EigenesBild;
	alterVon: number;
	alterBis: number;
	/** Minuten; Reise: Summe der Kapitel, Posten: Einstieg + Spielzeit + Abschluss. */
	dauer: number;
	/** Mindestens so viele Leitende. */
	leitung: number;
	/** Ab so vielen Kindern. */
	kinderAb: number;
	/** Die Rahmengeschichte in zwei bis vier Sätzen. */
	geschichte: string;
	rollen: Rolle[];
	/** Was vorher passieren muss (Raum gestalten, Pässe drucken …). */
	vorbereitung: string[];
	/** Nur eigenes Material; das der Spiele und Posten kommt dazu. */
	material: string[];
	einstieg: Kapitel;
	abschluss: Kapitel;
	/** Druckvorlage für die Kinder: Pass mit einem Feld je Kapitel oder Posten. */
	pass: { titel: string; feld: string };
	/** Bei Nacht Pflicht: gleichzeitiges Angebot, mindestens so lustig. */
	alternative?: string[];
	/** Bei Nacht Pflicht: beleuchteter Platz zum Durchatmen. */
	lichtstation?: string;
	/** Wie die Geschichte für alle gut ausgeht (bei Nacht Pflicht). */
	happyEnd?: string;
	achtung?: string[];
	varianten?: string[];
	/** Woher die Idee stammt; Texte immer in eigenen Worten. */
	quelle?: string;
	angelegt?: string;
};

export type Reise = Basis & {
	art: 'reise';
	kapitel: Kapitel[];
	/** Kehrt zwischen den Kapiteln wieder, z. B. Polonaise und Stempel. */
	ritual?: string;
};

export type PostenSpiel = Basis & {
	art: 'posten';
	/** Wie die Gruppen gebildet werden. */
	gruppen: { groesse: string; wie: string };
	/** Spielzeit für die Posten in Minuten. */
	spielzeit: number;
	posten: Posten[];
	/** Treffpunkt der Spielleitung; nimmt Gesammeltes an und gibt aus. */
	zentrale: { titel: string; aufgabe: string; gibt?: string[] };
	/** Im Gelände versteckt (Quelle für `bringen.von: 'gelaende'`). */
	versteckt?: string[];
	/** Wann die Mission geschafft ist. */
	ziel: string;
};

export type Spielgeschichte = Reise | PostenSpiel;

/* ---------- Nacht ---------- */

export const NACHT_QUELLE =
	'Nachtaktionen-Mappe der Katholischen Jungschar Linz (dioezese-linz.at, 13_02_Nachtaktionen.pdf)';

/**
 * Checkliste für jedes Spiel im Dunkeln, steht automatisch auf der
 * Detailseite (nicht in jedem Eintrag wiederholt). Eigene Worte nach der
 * Mappe der KJ Linz; Kindern bewusst Angst machen ist dort ausdrücklich
 * ausgeschlossen (keine Mutproben, keine „wahren“ Gruselgeschichten).
 */
export const NACHT_CHECKLISTE: readonly string[] = [
	'Gelände klar abgrenzen, Gefahrenstellen entschärfen und vorher bei Tageslicht mit den Kindern abgehen.',
	'Kinder sind nur in Gruppen unterwegs, nie allein; jede Gruppe hat mindestens eine Taschenlampe.',
	'Vorher erzählen, welche Rollen vorkommen und was ungefähr passiert; die Geschichte ist erkennbar erfunden.',
	'Jedes Kind wählt frei zwischen Spiel und Alternative, ohne Gruppendruck; die Alternative ist keine „Angsthasen-Station“.',
	'Eine Lichtstation bleibt immer beleuchtet und leicht erreichbar.',
	'Keine Mutproben, kein Erschrecken, kein Spiel in Schlafräumen; die Geschichte endet für alle gut.',
	'Danach noch etwas Zeit für Ruhiges, bevor es ins Bett geht; Lagerfeuer oder Fackeln vorher anmelden.'
];

/* ---------- Abgeleitetes ---------- */

/** Stationen in Reihenfolge: Einstieg, Kapitel oder Posten, Abschluss. */
export function stationen(g: Spielgeschichte): Phase[] {
	const mitte: Phase[] =
		g.art === 'reise'
			? g.kapitel
			: g.posten.map((p) => ({
					titel: p.titel,
					minuten: p.minuten,
					text: p.aufgabe,
					spiele: p.spiele
				}));
	return [g.einstieg, ...mitte, g.abschluss];
}

/**
 * Als „Stunde“ für die Prüfungen und Listen der Gruppenstunden: Alter, Ort,
 * Dunkelheit, Spiele je Station, Material samt Posten-Material.
 */
export function alsStunde(g: Spielgeschichte) {
	return {
		alterVon: g.alterVon,
		alterBis: g.alterBis,
		ort: g.ort,
		abends: g.abends,
		phasen: stationen(g),
		material: [
			...g.material,
			...(g.art === 'posten' ? g.posten.flatMap((p) => p.material ?? []) : [])
		],
		achtung: g.achtung
	};
}

export const sgSpielePruefen = (g: Spielgeschichte, spiele: readonly Spiel[]): SpielHinweis[] =>
	spielePruefen(alsStunde(g), spiele);
export const sgMaterialListe = (g: Spielgeschichte, spiele: readonly Spiel[]): ListenPunkt[] =>
	materialListe(alsStunde(g), spiele);
export const sgAchtungListe = (g: Spielgeschichte, spiele: readonly Spiel[]): ListenPunkt[] =>
	achtungListe(alsStunde(g), spiele);

/** Felder im Pass: je Kapitel bzw. Posten eins. */
export const passFelder = (g: Spielgeschichte): string[] =>
	g.art === 'reise' ? g.kapitel.map((k) => k.titel) : g.posten.map((p) => p.titel);

/** Dauer, wie sie sein muss. */
export const sollDauer = (g: Spielgeschichte): number =>
	g.art === 'reise'
		? stationen(g).reduce((s, p) => s + (Number(p.minuten) || 0), 0)
		: g.einstieg.minuten + g.spielzeit + g.abschluss.minuten;

/** Leitende, die gleichzeitig gebraucht werden: Leitungsrollen, bei Nacht eine für die Alternative. */
export const leitungNoetig = (g: Spielgeschichte): number =>
	g.rollen.filter((r) => r.wer === 'leitung').length + (g.abends && g.alternative?.length ? 1 : 0);

const norm = (t: string) =>
	t.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

/**
 * Was am Aufbau nicht stimmt (leer = gut). Der Datentest verlangt für alle
 * mitgelieferten Einträge null Befunde, das Formular zeigt sie beim Bearbeiten.
 */
export function aufbauPruefen(g: Spielgeschichte): string[] {
	const befunde: string[] = [];
	if (g.dauer !== sollDauer(g)) befunde.push(`Dauer ${g.dauer} Min, gerechnet ${sollDauer(g)} Min`);
	if (g.leitung < leitungNoetig(g))
		befunde.push(`Mindestens ${leitungNoetig(g)} Leitende nötig, angegeben ${g.leitung}`);
	const rollenNamen = g.rollen.map((r) => r.name);
	if (new Set(rollenNamen).size !== rollenNamen.length) befunde.push('Rollen doppelt');
	for (const u of [g.einstieg, g.abschluss, ...(g.art === 'reise' ? g.kapitel : [])].flatMap(
		(k) => k.ueberleitung ?? []
	))
		if (!rollenNamen.includes(u.rolle))
			befunde.push(`Überleitung von unbekannter Rolle „${u.rolle}“`);
	if (g.abends) {
		if (!g.alternative?.length) befunde.push('Nachts fehlt die Alternative');
		if (!g.lichtstation) befunde.push('Nachts fehlt die Lichtstation');
		if (!g.happyEnd) befunde.push('Nachts fehlt das gute Ende');
	}
	if (g.art === 'reise') {
		if (g.kapitel.length < 2) befunde.push('Eine Reise braucht mindestens zwei Kapitel');
		return befunde;
	}
	const ids = g.posten.map((p) => p.id);
	if (new Set(ids).size !== ids.length) befunde.push('Posten-IDs doppelt');
	if (g.posten.length < 3) befunde.push('Ein Geländespiel braucht mindestens drei Posten');
	if (g.abends && !g.material.some((m) => norm(m).includes('taschenlampe')))
		befunde.push('Nachts fehlen Taschenlampen im Material');
	for (const p of g.posten) {
		if (!rollenNamen.includes(p.rolle)) befunde.push(`${p.titel}: Rolle „${p.rolle}“ fehlt`);
		if (p.bringen) {
			const { was, von } = p.bringen;
			const quelle =
				von === 'zentrale'
					? (g.zentrale.gibt ?? [])
					: von === 'gelaende'
						? (g.versteckt ?? [])
						: (() => {
								const q = g.posten.find((x) => x.id === von);
								return q ? [q.belohnung, ...(q.gibt ?? [])] : null;
							})();
			if (quelle === null) befunde.push(`${p.titel}: Posten „${von}“ gibt es nicht`);
			else if (!quelle.some((q) => norm(q) === norm(was)))
				befunde.push(`${p.titel}: „${was}“ bekommt man nirgends (${von})`);
			else if (von !== 'zentrale' && von !== 'gelaende' && von === p.id)
				befunde.push(`${p.titel}: verlangt, was er selbst gibt`);
		}
		const vorher = p.erstNach === 'alle' ? ids.filter((x) => x !== p.id) : (p.erstNach ?? []);
		for (const v of vorher)
			if (!ids.includes(v) || v === p.id) befunde.push(`${p.titel}: erstNach „${v}“ ungültig`);
	}
	if (g.posten.filter((p) => p.erstNach === 'alle').length > 1)
		befunde.push('Nur ein Posten kann als letzter kommen');
	return befunde;
}

/* ---------- Suchen und Filtern ---------- */

export type SpielgeschichtenFilter = {
	suche?: string;
	art?: SpielgeschichteArt | 'alle';
	/** 'alle', 'zeit:x' oder 'anlass:x' wie bei den Gruppenstunden. */
	wann?: string;
	ort?: Ort | 'alle';
	alter?: number | null;
	/** Höchstens so viele Leitende verfügbar. */
	leitung?: number | null;
};

export function filterSpielgeschichten(
	liste: readonly Spielgeschichte[],
	f: SpielgeschichtenFilter
): Spielgeschichte[] {
	const q = norm(f.suche ?? '');
	const wann = f.wann ?? 'alle';
	return liste.filter((g) => {
		if (f.art && f.art !== 'alle' && g.art !== f.art) return false;
		if (wann.startsWith('zeit:') && zeitraumVon(g.anlass) !== (wann.slice(5) as Zeitraum))
			return false;
		if (wann.startsWith('anlass:') && g.anlass !== wann.slice(7)) return false;
		if (f.ort === 'drinnen' && g.ort === 'draussen') return false;
		if (f.ort === 'draussen' && g.ort === 'drinnen') return false;
		if (f.alter != null && (f.alter < g.alterVon || f.alter > g.alterBis)) return false;
		if (f.leitung != null && g.leitung > f.leitung) return false;
		if (!q) return true;
		const text = [
			g.titel,
			g.kurz,
			g.geschichte,
			SG_ART_TEXT[g.art],
			ANLAESSE.find((a) => a.id === g.anlass)?.text ?? '',
			ZEITRAUM_TEXT[zeitraumVon(g.anlass)],
			...g.rollen.map((r) => r.name)
		].join(' ');
		return norm(text).includes(q);
	});
}

/** Im Jahreslauf, dann nach Titel. */
export function sortiereSpielgeschichten(liste: readonly Spielgeschichte[]): Spielgeschichte[] {
	const stelle = (a: Anlass) => ANLAESSE.findIndex((x) => x.id === a);
	return [...liste].sort(
		(a, b) => stelle(a.anlass) - stelle(b.anlass) || a.titel.localeCompare(b.titel, 'de')
	);
}

/** Spielgeschichten, in denen ein Spiel vorkommt. */
export const spielgeschichtenMitSpiel = (liste: readonly Spielgeschichte[], spielId: string) =>
	liste.filter((g) => stationen(g).some((p) => p.spiele?.includes(spielId)));

export { startSpielgeschichten } from './spielgeschichtenDaten';
