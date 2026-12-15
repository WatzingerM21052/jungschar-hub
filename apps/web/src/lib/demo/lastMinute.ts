/*
 * Last-Minute-Vorschlag (Block C, 14.12.2026): Alter, Kinderzahl, Ort und
 * Minuten eingeben, fertig ist eine Stunde aus Aufwärmen, Hauptteil und
 * ruhigem Abschluss mit Spielen aus der Sammlung.
 *
 * Regeln, die der Rastertest über alle Eingaben prüft:
 * - jedes Spiel passt (Alter ±1, Ort, Dunkelheit, Kinderzahl);
 * - die Spiele einer Phase brauchen höchstens ihre Minuten;
 * - kein Spiel kommt doppelt vor;
 * - nie zwei bewegte Spiele direkt hintereinander, der Abschluss ist ruhig.
 * Der Zufall wird übergeben, damit Tests und „Neu würfeln“ berechenbar sind.
 */
import { kinderSpanne, tempoVon, type Spiel } from './spiele';
import { spielPasst, type Ort, type Phase } from './gruppenstunden';

export type LastMinuteEingabe = {
	alterVon: number;
	alterBis: number;
	kinder: number;
	ort: Ort;
	minuten: number;
	abends: boolean;
};

export type LastMinutePhase = Phase & { spiele: string[]; art: PhasenArt };
export type PhasenArt = 'aufwaermen' | 'haupt' | 'abschluss';

export const LM_MINUTEN_MIN = 15;
export const LM_MINUTEN_MAX = 180;

const TITEL: Record<PhasenArt, string> = {
	aufwaermen: 'Aufwärmen',
	haupt: 'Hauptteil',
	abschluss: 'Abschluss'
};
const ERSATZ: Record<PhasenArt, string> = {
	aufwaermen: 'Ankommen: Begrüßung, kurze Runde „Wie geht’s euch?“.',
	haupt: 'Freies Spiel oder ein Lieblingsspiel der Gruppe.',
	abschluss: 'Abschlussrunde: Was war heute am schönsten? Verabschiedung.'
};
const TEXT: Record<PhasenArt, string> = {
	aufwaermen: 'Ankommen und in Schwung kommen.',
	haupt: 'Das Herzstück der Stunde.',
	abschluss: 'Zur Ruhe kommen und gemeinsam abschließen.'
};

/** Auf fünf Minuten runden. */
const fuenf = (n: number) => Math.max(5, Math.round(n / 5) * 5);

/** Minuten je Phase: ein Viertel Aufwärmen, ein Fünftel Abschluss, der Rest Hauptteil. */
export function phasenMinuten(minuten: number): Record<PhasenArt, number> {
	const m = Math.min(LM_MINUTEN_MAX, Math.max(LM_MINUTEN_MIN, Math.round(minuten)));
	const aufwaermen = fuenf(m * 0.25);
	const abschluss = fuenf(m * 0.2);
	return { aufwaermen, haupt: Math.max(5, m - aufwaermen - abschluss), abschluss };
}

/** Passt das Spiel zu Alter, Ort, Dunkelheit und Kinderzahl? */
export function lmPasst(s: Spiel, e: LastMinuteEingabe): boolean {
	if (spielPasst(s, e).length) return false;
	const k = kinderSpanne(s.gruppe);
	return !k || (e.kinder >= k.von && e.kinder <= k.bis);
}

/** Welche Tempi eine Phase nimmt, in der Reihenfolge der Vorliebe. */
const TEMPI: Record<PhasenArt, Spiel['tempo'][]> = {
	aufwaermen: ['bewegt', 'mittel'],
	haupt: ['bewegt', 'mittel', 'ruhig'],
	abschluss: ['ruhig']
};

function mischen<T>(liste: readonly T[], zufall: () => number): T[] {
	const l = [...liste];
	for (let i = l.length - 1; i > 0; i--) {
		const j = Math.floor(zufall() * (i + 1));
		[l[i], l[j]] = [l[j], l[i]];
	}
	return l;
}

/**
 * Füllt eine Phase: gemischte passende Spiele nacheinander, solange sie in
 * die restlichen Minuten passen und nicht zwei bewegte aufeinander folgen.
 * `vorher` ist das Tempo des letzten Spiels davor (über Phasen hinweg).
 * `meiden`: Spiele, die nach Möglichkeit nicht wieder kommen sollen (Neu würfeln).
 */
function fuellen(
	art: PhasenArt,
	minuten: number,
	kandidaten: readonly Spiel[],
	belegt: Set<string>,
	vorher: Spiel['tempo'] | undefined,
	zufall: () => number,
	meiden: ReadonlySet<string> = new Set()
): string[] {
	const pool = kandidaten.filter(
		(s) => TEMPI[art].includes(tempoVon(s)) && s.dauer <= minuten && !belegt.has(s.id)
	);
	// Erst alles außer den gemiedenen, gemischt; die gemiedenen nur als Rückfall.
	const reihe = [
		...mischen(
			pool.filter((s) => !meiden.has(s.id)),
			zufall
		),
		...mischen(
			pool.filter((s) => meiden.has(s.id)),
			zufall
		)
	];
	// Aufwärmen: bewegte nach vorne, damit es wirklich in Schwung kommt.
	if (art === 'aufwaermen')
		reihe.sort((a, b) => Number(tempoVon(b) === 'bewegt') - Number(tempoVon(a) === 'bewegt'));
	const gewaehlt: string[] = [];
	let rest = minuten;
	let letztes = vorher;
	for (const s of reihe) {
		if (s.dauer > rest) continue;
		if (tempoVon(s) === 'bewegt' && letztes === 'bewegt') continue;
		gewaehlt.push(s.id);
		belegt.add(s.id);
		rest -= s.dauer;
		letztes = tempoVon(s);
		// Aufwärmen und Abschluss: ein bis zwei Spiele reichen.
		if (art !== 'haupt' && gewaehlt.length >= 2) break;
	}
	return gewaehlt;
}

function phase(art: PhasenArt, minuten: number, spiele: string[]): LastMinutePhase {
	return {
		art,
		titel: TITEL[art],
		minuten,
		text: spiele.length ? TEXT[art] : ERSATZ[art],
		spiele
	};
}

export type LastMinuteErgebnis =
	{ ok: true; phasen: LastMinutePhase[] } | { ok: false; lockern: string[] };

/** Was man lockern kann, wenn der Hauptteil leer bleibt. */
function lockerungen(e: LastMinuteEingabe, spiele: readonly Spiel[]): string[] {
	const tipps: string[] = [];
	if (e.ort !== 'beides') tipps.push('„Wo“ auf „Beides“ stellen');
	const mitKindern = spiele.filter((s) => spielPasst(s, e).length === 0);
	if (mitKindern.length > spiele.filter((s) => lmPasst(s, e)).length)
		tipps.push('die Kinderzahl prüfen');
	if (e.alterBis - e.alterVon < 2) tipps.push('die Altersspanne etwas weiter fassen');
	if (e.minuten < 30) tipps.push('etwas mehr Zeit einplanen');
	return tipps.length ? tipps : ['eine andere Einstellung probieren'];
}

/** Ein ganzer Vorschlag. */
export function lastMinute(
	e: LastMinuteEingabe,
	spiele: readonly Spiel[],
	zufall: () => number = Math.random
): LastMinuteErgebnis {
	const kandidaten = spiele.filter((s) => lmPasst(s, e));
	const m = phasenMinuten(e.minuten);
	const belegt = new Set<string>();
	// Abschluss zuerst wählen (der Pool ist am kleinsten), dann Aufwärmen, dann Hauptteil.
	const ab = fuellen('abschluss', m.abschluss, kandidaten, belegt, undefined, zufall);
	const auf = fuellen('aufwaermen', m.aufwaermen, kandidaten, belegt, undefined, zufall);
	const letztesAuf = tempoVon(spiele.find((s) => s.id === auf.at(-1)) ?? {});
	const haupt = fuellen(
		'haupt',
		m.haupt,
		kandidaten,
		belegt,
		auf.length ? letztesAuf : undefined,
		zufall
	);
	if (!haupt.length) return { ok: false, lockern: lockerungen(e, spiele) };
	return {
		ok: true,
		phasen: [
			phase('aufwaermen', m.aufwaermen, auf),
			phase('haupt', m.haupt, haupt),
			phase('abschluss', m.abschluss, ab)
		]
	};
}

/**
 * „Neu würfeln“ für eine Phase: andere Spiele, die übrigen Phasen bleiben.
 * Die bisherigen Spiele der Phase kommen nur, wenn es keine anderen gibt.
 */
export function neuWuerfeln(
	phasen: readonly LastMinutePhase[],
	index: number,
	e: LastMinuteEingabe,
	spiele: readonly Spiel[],
	zufall: () => number = Math.random
): LastMinutePhase[] {
	const kandidaten = spiele.filter((s) => lmPasst(s, e));
	const alt = phasen[index];
	const belegt = new Set(phasen.flatMap((p, i) => (i === index ? [] : p.spiele)));
	const davor = phasen[index - 1]?.spiele.at(-1);
	const vorher = davor ? tempoVon(spiele.find((s) => s.id === davor) ?? {}) : undefined;
	let neu = fuellen(alt.art, alt.minuten, kandidaten, belegt, vorher, zufall, new Set(alt.spiele));
	// Das erste Spiel der nächsten Phase darf nicht bewegt auf bewegt folgen.
	const danach = phasen[index + 1]?.spiele[0];
	if (danach && tempoVon(spiele.find((s) => s.id === danach) ?? {}) === 'bewegt') {
		while (neu.length && tempoVon(spiele.find((s) => s.id === neu.at(-1)) ?? {}) === 'bewegt')
			neu = neu.slice(0, -1);
	}
	if (!neu.length && alt.art === 'haupt') return [...phasen];
	return phasen.map((p, i) => (i === index ? phase(p.art, p.minuten, neu) : p));
}

/** Kleiner, wiederholbarer Zufall (Mulberry32) für Tests und feste Vorschläge. */
export function zufallAus(saat: number): () => number {
	let a = saat >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
