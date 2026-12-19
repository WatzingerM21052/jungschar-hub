/*
 * Lagerprogramm (Block E1, 19.12.2026): Tage × Programmblöcke für eine
 * Aktion der Art Lager. Jeder Block trägt eine Idee aus der
 * Ideenkiste (Spiel, Gruppenstunde, Spielgeschichte, Ritual) oder einen
 * eigenen Punkt („Badetag“), dazu optional einen Plan B bei Regen und wer
 * aus der Leitung ihn übernimmt. Den Tagesablauf (feste Punkte wie Wecken,
 * Essen, Morgenlob, Nachtruhe und die Blöcke dazwischen) gestaltet die
 * Leitung selbst: eine Vorlage für alle Tage, einzelne Tage mit eigenem.
 *
 * Hier steht nur Reines (Modell, Zeitfenster, Prüfung, Material). Ändern
 * geht über `lagerplanAktionen.svelte.ts`, dort prüft jede Aktion ihr Recht.
 */
import {
	ALTER_SPIELRAUM,
	materialListe,
	zusammenfuehren,
	type Gruppenstunde,
	type ListenPunkt,
	type Ort
} from './gruppenstunden';
import type { Ritual } from './rituale';
import { tempoVon, type Spiel } from './spiele';
import { sgMaterialListe, sollDauer, type Spielgeschichte } from './spielgeschichten';
import type { Tempo } from './spielTempo';
import type { IconName } from '../icons';

/* ---------- Modell ---------- */

/** ID eines Programmblocks im Tagesablauf (z. B. „vormittag“ oder selbst angelegt). */
export type BlockId = string;
export type IdeeArt = 'spiel' | 'gruppenstunde' | 'spielgeschichte' | 'ritual';

/** Symbole zur Wahl für feste Punkte. */
export const FIX_ICONS = [
	'clock',
	'sunrise',
	'utensils',
	'chef-hat',
	'church',
	'bell',
	'flame',
	'car',
	'moon'
] as const satisfies readonly IconName[];
export type FixIcon = (typeof FIX_ICONS)[number];

/** Fester Punkt im Tagesablauf (Wecken, Essen, Morgenlob …): Beginn und Dauer. */
export type Fixpunkt = {
	art: 'fix';
	id: string;
	text: string;
	/** HH:MM */
	zeit: string;
	/** Wie lange der Punkt dauert; der Block danach beginnt erst nachher. */
	minuten: number;
	icon: FixIcon;
};
/** Programmblock zwischen zwei festen Punkten. */
export type AblaufBlock = { art: 'block'; id: BlockId; text: string };
export type AblaufEintrag = Fixpunkt | AblaufBlock;
/** Tagesablauf: feste Punkte und Programmblöcke im Wechsel, von oben nach unten. */
export type Ablauf = AblaufEintrag[];

export const IDEE_ART_TEXT: Record<IdeeArt, string> = {
	spiel: 'Spiel',
	gruppenstunde: 'Gruppenstunde',
	spielgeschichte: 'Spielgeschichte',
	ritual: 'Ritual'
};

/** Wohin die Idee in der Ideenkiste führt. */
export const IDEE_PFAD = {
	spiel: '/spiele/[id]',
	gruppenstunde: '/gruppenstunden/[id]',
	spielgeschichte: '/spielgeschichten/[id]',
	ritual: '/rituale/[id]'
} as const satisfies Record<IdeeArt, string>;

export type FreierPunkt = {
	titel: string;
	text: string;
	minuten: number;
	ort: Ort;
	tempo: Tempo;
	material: string[];
};

export type LagerPunkt = { idee: { art: IdeeArt; id: string } } | { frei: FreierPunkt };

export type LagerBlock = {
	punkt?: LagerPunkt;
	/** Alternative bei Regen. */
	planB?: LagerPunkt;
	/** Personen-IDs aus der Leitung; können veralten (dann ohne Namen gezeigt). */
	wer: string[];
};

export type LagerTag = {
	/** JJJJ-MM-TT */
	datum: string;
	/** z. B. „Anreise“, „Badetag“. */
	titel?: string;
	/** Eigener Ablauf nur für diesen Tag (sonst gilt die Vorlage des Plans). */
	ablauf?: Ablauf;
	/** Belegung je Block-ID; fehlt ein Eintrag, ist der Block offen. */
	bloecke: Record<BlockId, LagerBlock>;
};

export type Lagerplan = {
	aktionId: string;
	/** Vorlage für den Tagesablauf aller Tage. */
	ablauf: Ablauf;
	tage: LagerTag[];
};

/** Was die Prüfungen von der Aktion brauchen. */
export type LagerRahmen = { alterVon: number; alterBis: number };

export type Sammlung = {
	spiele: readonly Spiel[];
	gruppenstunden: readonly Gruppenstunde[];
	spielgeschichten: readonly Spielgeschichte[];
	rituale: readonly Ritual[];
};

/* ---------- Tagesablauf und Zeiten ---------- */

const fix = (id: string, text: string, zeit: string, minuten: number, icon: FixIcon): Fixpunkt => ({
	art: 'fix',
	id,
	text,
	zeit,
	minuten,
	icon
});
const block = (id: string, text: string): AblaufBlock => ({ art: 'block', id, text });

/** Vorlage für neue Pläne: drei Blöcke zwischen Essen und Nachtruhe. */
export const STANDARD_ABLAUF: Ablauf = [
	fix('wecken', 'Wecken', '07:30', 0, 'sunrise'),
	fix('fruehstueck', 'Frühstück', '08:00', 30, 'utensils'),
	block('vormittag', 'Vormittag'),
	fix('mittag', 'Mittagessen', '12:00', 60, 'utensils'),
	block('nachmittag', 'Nachmittag'),
	fix('abendessen', 'Abendessen', '18:00', 30, 'utensils'),
	block('abend', 'Abend'),
	fix('nachtruhe', 'Nachtruhe', '21:30', 0, 'moon')
];

export const ABLAUF_MAX = 16;
export const NAME_MAX = 30;
/** Ab diesem Ende ist ein Block dunkel genug für Nachtspiele (Sommerlager). */
export const DUNKEL_AB = '21:00';

export const istZeit = (z: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(z);
export const minutenVon = (z: string) => Number(z.slice(0, 2)) * 60 + Number(z.slice(3, 5));
export const zeitVon = (min: number) => {
	const m = ((Math.round(min) % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const istFix = (e: AblaufEintrag): e is Fixpunkt => e.art === 'fix';

/** Geltender Ablauf eines Tages: eigener oder die Vorlage. */
export const ablaufAm = (plan: Pick<Lagerplan, 'ablauf'>, tag: Pick<LagerTag, 'ablauf'>): Ablauf =>
	tag.ablauf ?? plan.ablauf;

/** Die Programmblöcke eines Ablaufs in ihrer Reihenfolge. */
export const bloeckeIm = (ablauf: Ablauf): AblaufBlock[] =>
	ablauf.filter((e): e is AblaufBlock => e.art === 'block');

/** Name eines Blocks am Tag (oder die ID, falls es ihn nicht mehr gibt). */
export const blockName = (ablauf: Ablauf, id: BlockId) =>
	bloeckeIm(ablauf).find((b) => b.id === id)?.text ?? id;

/** Belegung eines Blocks; ein fehlender Eintrag ist ein offener Block. */
export const blockAm = (tag: LagerTag, id: BlockId): LagerBlock => tag.bloecke[id] ?? { wer: [] };

/**
 * Zeitfenster eines Blocks: vom Ende des festen Punkts davor bis zum Beginn
 * des nächsten. Nie negativ; ohne Nachbarn (ungültiger Ablauf) leer.
 */
export function zeitfenster(
	ablauf: Ablauf,
	id: BlockId
): { von: string; bis: string; minuten: number } {
	const i = ablauf.findIndex((e) => e.art === 'block' && e.id === id);
	const a = ablauf[i - 1];
	const b = ablauf[i + 1];
	if (i < 0 || !a || !b || !istFix(a) || !istFix(b) || !istZeit(a.zeit) || !istZeit(b.zeit))
		return { von: '–', bis: '–', minuten: 0 };
	const von = minutenVon(a.zeit) + a.minuten;
	const bis = minutenVon(b.zeit);
	return { von: zeitVon(von), bis: b.zeit, minuten: Math.max(0, bis - von) };
}

/**
 * Was am Ablauf nicht stimmt, als Sätze für den Dialog (leer = in Ordnung):
 * fester Punkt am Anfang und am Ende, nie zwei Blöcke nebeneinander, Zeiten
 * der Reihe nach ohne Überlappung, jeder Block mit Zeit und eigenem Namen.
 */
export function ablaufFehler(ablauf: Ablauf): string[] {
	const f: string[] = [];
	if (ablauf.length > ABLAUF_MAX) f.push(`Höchstens ${ABLAUF_MAX} Einträge, bitte zusammenfassen.`);
	if (bloeckeIm(ablauf).length === 0) f.push('Es braucht mindestens einen Programmblock.');
	const erster = ablauf[0];
	const letzter = ablauf.at(-1);
	if (!erster || !letzter || !istFix(erster) || !istFix(letzter) || ablauf.length < 3)
		f.push('Am Anfang und am Ende steht ein fester Punkt, z. B. Wecken und Nachtruhe.');
	if (ablauf.some((e) => !e.text.trim())) f.push('Jeder Eintrag braucht einen Namen.');
	ablauf.forEach((e, i) => {
		const davor = ablauf[i - 1];
		if (e.art === 'block' && davor?.art === 'block')
			f.push(`Zwischen „${davor.text}“ und „${e.text}“ fehlt ein fester Punkt, z. B. eine Jause.`);
	});
	const namen = bloeckeIm(ablauf).map((b) => b.text.trim().toLowerCase());
	const doppelt = bloeckeIm(ablauf).find(
		(b, i) => b.text.trim() && namen.indexOf(b.text.trim().toLowerCase()) !== i
	);
	if (doppelt) f.push(`Den Block „${doppelt.text.trim()}“ gibt es zweimal.`);
	const fixe = ablauf.filter(istFix);
	const ohneZeit = fixe.find((e) => !istZeit(e.zeit));
	if (ohneZeit) f.push(`Bei „${ohneZeit.text || 'fester Punkt'}“ fehlt die Uhrzeit.`);
	else
		fixe.forEach((e, i) => {
			const davor = fixe[i - 1];
			if (!davor) return;
			const ende = minutenVon(davor.zeit) + davor.minuten;
			if (minutenVon(e.zeit) <= minutenVon(davor.zeit) || minutenVon(e.zeit) < ende)
				f.push(
					`„${e.text}“ (${e.zeit}) muss nach „${davor.text}“ kommen, das bis ${zeitVon(ende)} dauert.`
				);
		});
	if (f.length === 0)
		for (const b of bloeckeIm(ablauf))
			if (zeitfenster(ablauf, b.id).minuten === 0) f.push(`Für „${b.text}“ bleibt keine Zeit.`);
	return f;
}

/** Neue, eindeutige ID für einen Eintrag im Ablauf. */
export function neueAblaufId(ablauf: Ablauf, art: 'fix' | 'block'): string {
	let n = ablauf.length + 1;
	while (ablauf.some((e) => e.id === `${art}-${n}`)) n++;
	return `${art}-${n}`;
}

/* ---------- Was ein Punkt ist ---------- */

export type PunktInfo = {
	titel: string;
	minuten: number;
	ort: Ort | null;
	/** Nur Spiele und eigene Punkte haben ein Tempo; sonst `null` (nie ein Tempo-Hinweis). */
	tempo: Tempo | null;
	abends: boolean;
	alter: { von: number; bis: number } | null;
	material: ListenPunkt[];
	art: IdeeArt | 'frei';
	/** Link in die Ideenkiste. */
	link?: { pfad: (typeof IDEE_PFAD)[IdeeArt]; id: string };
	/** Die Idee gibt es nicht mehr. */
	fehlt?: boolean;
	text?: string;
};

export function istFrei(p: LagerPunkt): p is { frei: FreierPunkt } {
	return 'frei' in p;
}

export function punktInfo(p: LagerPunkt, s: Sammlung): PunktInfo {
	if (istFrei(p)) {
		const f = p.frei;
		return {
			titel: f.titel || 'Eigener Punkt',
			minuten: f.minuten,
			ort: f.ort,
			tempo: f.tempo,
			abends: false,
			alter: null,
			material: zusammenfuehren(f.material, []),
			art: 'frei',
			text: f.text
		};
	}
	const { art, id } = p.idee;
	const leer: PunktInfo = {
		titel: 'Idee nicht mehr da',
		minuten: 0,
		ort: null,
		tempo: null,
		abends: false,
		alter: null,
		material: [],
		art,
		fehlt: true
	};
	const link = { pfad: IDEE_PFAD[art], id };
	if (art === 'spiel') {
		const sp = s.spiele.find((x) => x.id === id);
		if (!sp) return leer;
		return {
			titel: sp.titel,
			minuten: sp.dauer,
			ort: sp.ort,
			tempo: tempoVon(sp),
			abends: !!sp.abends,
			alter: { von: sp.alterVon, bis: sp.alterBis },
			material: zusammenfuehren([], [{ spiel: sp, punkte: sp.material }]),
			art,
			link,
			text: sp.kurz
		};
	}
	if (art === 'gruppenstunde') {
		const g = s.gruppenstunden.find((x) => x.id === id);
		if (!g) return leer;
		return {
			titel: g.titel,
			minuten: g.dauer,
			ort: g.ort,
			tempo: null,
			abends: !!g.abends,
			alter: { von: g.alterVon, bis: g.alterBis },
			material: materialListe(g, s.spiele),
			art,
			link,
			text: g.kurz
		};
	}
	if (art === 'spielgeschichte') {
		const g = s.spielgeschichten.find((x) => x.id === id);
		if (!g) return leer;
		return {
			titel: g.titel,
			minuten: sollDauer(g),
			ort: g.ort,
			tempo: null,
			abends: !!g.abends,
			alter: { von: g.alterVon, bis: g.alterBis },
			material: sgMaterialListe(g, s.spiele),
			art,
			link,
			text: g.kurz
		};
	}
	const r = s.rituale.find((x) => x.id === id);
	if (!r) return leer;
	return {
		titel: r.titel,
		minuten: r.minuten,
		ort: null,
		tempo: null,
		abends: false,
		alter: { von: r.alterVon, bis: r.alterBis },
		material: zusammenfuehren([], [{ spiel: r, punkte: r.material }]),
		art,
		link,
		text: r.kurz
	};
}

/* ---------- Prüfen ---------- */

export type LagerHinweisArt = 'fehlt' | 'zeit' | 'alter' | 'dunkel' | 'tempo' | 'wer' | 'planB';
export type LagerHinweis = {
	art: LagerHinweisArt;
	tag: number;
	block: BlockId;
	/** Betrifft den Plan B statt des Programms. */
	planB?: boolean;
	text: string;
};

export const HINWEIS_ICON: Record<LagerHinweisArt, IconName> = {
	fehlt: 'circle-alert',
	zeit: 'clock',
	alter: 'users',
	dunkel: 'moon',
	tempo: 'zap',
	wer: 'user',
	planB: 'cloud-rain'
};

function punktPruefen(
	info: PunktInfo,
	fenster: { bis: string; minuten: number },
	rahmen: LagerRahmen
): { art: LagerHinweisArt; text: string }[] {
	if (info.fehlt) return [{ art: 'fehlt', text: 'Die Idee gibt es nicht mehr in der Ideenkiste' }];
	const h: { art: LagerHinweisArt; text: string }[] = [];
	if (info.minuten > fenster.minuten)
		h.push({
			art: 'zeit',
			text:
				fenster.minuten === 0
					? 'Bis zum nächsten Fixpunkt bleibt keine Zeit, Tagesablauf prüfen'
					: `Braucht etwa ${info.minuten} Min, bis zum nächsten Fixpunkt bleiben ${fenster.minuten} Min`
		});
	if (
		info.alter &&
		(info.alter.von > rahmen.alterVon + ALTER_SPIELRAUM ||
			info.alter.bis < rahmen.alterBis - ALTER_SPIELRAUM)
	)
		h.push({
			art: 'alter',
			text: `Für ${info.alter.von}–${info.alter.bis} J., das Lager ist für ${rahmen.alterVon}–${rahmen.alterBis} J.`
		});
	if (info.abends && (!istZeit(fenster.bis) || minutenVon(fenster.bis) < minutenVon(DUNKEL_AB)))
		h.push({
			art: 'dunkel',
			text: `Braucht Dunkelheit, passt nur in einen Block, der bis ${DUNKEL_AB} oder später geht`
		});
	return h;
}

/** Alle Hinweise des Plans, Tag für Tag und Block für Block. */
export function lagerPruefen(plan: Lagerplan, rahmen: LagerRahmen, s: Sammlung): LagerHinweis[] {
	const liste: LagerHinweis[] = [];
	plan.tage.forEach((tag, t) => {
		const ablauf = ablaufAm(plan, tag);
		let vorher: Tempo | null = null;
		for (const { id: block, text } of bloeckeIm(ablauf)) {
			const b = blockAm(tag, block);
			const fenster = zeitfenster(ablauf, block);
			if (!b.punkt) {
				vorher = null;
				continue;
			}
			const info = punktInfo(b.punkt, s);
			for (const h of punktPruefen(info, fenster, rahmen)) liste.push({ ...h, tag: t, block });
			if (info.tempo === 'bewegt' && vorher === 'bewegt')
				liste.push({
					art: 'tempo',
					tag: t,
					block,
					text: `Schon der Block davor ist bewegt, für „${text}“ passt etwas Ruhigeres`
				});
			vorher = info.tempo;
			if (b.wer.length === 0)
				liste.push({ art: 'wer', tag: t, block, text: 'Noch niemand übernimmt diesen Block' });
			if (info.ort === 'draussen' && !b.planB)
				liste.push({
					art: 'planB',
					tag: t,
					block,
					text: 'Draußen, aber noch ohne Plan B bei Regen'
				});
			if (b.planB) {
				const infoB = punktInfo(b.planB, s);
				for (const h of punktPruefen(infoB, fenster, rahmen))
					liste.push({ ...h, tag: t, block, planB: true });
				if (infoB.ort === 'draussen')
					liste.push({
						art: 'planB',
						tag: t,
						block,
						planB: true,
						text: 'Plan B ist auch draußen, bei Regen hilft er wenig'
					});
			}
		}
	});
	return liste;
}

/* ---------- Material ---------- */

const KURZTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const wochentag = (datum: string) => KURZTAG[new Date(`${datum}T12:00:00`).getDay()];
/** Kurz und auch bei langen Lagern eindeutig: „Mo 12.“ */
export const tagKurz = (datum: string) =>
	`${wochentag(datum)} ${new Date(`${datum}T12:00:00`).getDate()}.`;

/** Herkunft eines Blocks, z. B. „Mo · Vormittag“ oder „Mo · Vormittag (Plan B)“. */
export const herkunft = (
	plan: Pick<Lagerplan, 'ablauf'>,
	tag: LagerTag,
	block: BlockId,
	planB = false
) =>
	`${wochentag(tag.datum)} · ${blockName(ablaufAm(plan, tag), block)}${planB ? ' (Plan B)' : ''}`;

/** Woher eine Materialzeile kommt (für Tag-Filter und Chips). */
export type MaterialQuelle = { tag: number; block: BlockId; planB: boolean };
export type LagerMaterialZeile = ListenPunkt & { quellen: MaterialQuelle[] };

/**
 * Gesamtmaterial des Lagers: alles aus Programm und Plan B, gleiche Zeilen
 * zusammengelegt (Schreibweise egal). `spiele` nennt die Herkunft lesbar,
 * `quellen` dieselbe Herkunft zum Filtern.
 */
export function lagerMaterial(plan: Lagerplan, s: Sammlung): LagerMaterialZeile[] {
	const quellen: { spiel: { titel: string }; punkte: string[] }[] = [];
	plan.tage.forEach((tag, t) => {
		for (const { id: block } of bloeckeIm(ablaufAm(plan, tag))) {
			const b = blockAm(tag, block);
			for (const [p, planB] of [
				[b.punkt, false],
				[b.planB, true]
			] as const) {
				if (!p) continue;
				const punkte = punktInfo(p, s).material.map((m) => m.text);
				if (punkte.length)
					quellen.push({ spiel: { titel: `${t}|${block}|${planB ? 1 : 0}` }, punkte });
			}
		}
	});
	return zusammenfuehren([], quellen).map((z) => {
		const q = z.spiele.map((k) => {
			const [t, block, b] = k.split('|');
			return { tag: Number(t), block, planB: b === '1' };
		});
		return {
			...z,
			spiele: q.map((x) => herkunft(plan, plan.tage[x.tag], x.block, x.planB)),
			quellen: q
		};
	});
}

/** Wie weit der Plan ist: belegte Blöcke von allen. */
/**
 * Zeilen der Übersicht (alle Tage auf einen Blick): erst die Blöcke der
 * Vorlage, dann Blöcke, die nur einzelne Tage haben, in der Reihenfolge,
 * in der sie zuerst vorkommen. Der Name kommt aus der Vorlage, sonst vom
 * ersten Tag mit dem Block.
 */
export function uebersichtZeilen(plan: Lagerplan): { id: BlockId; text: string }[] {
	const zeilen = bloeckeIm(plan.ablauf).map((b) => ({ id: b.id, text: b.text }));
	for (const t of plan.tage)
		for (const b of bloeckeIm(ablaufAm(plan, t)))
			if (!zeilen.some((z) => z.id === b.id)) zeilen.push({ id: b.id, text: b.text });
	return zeilen;
}

/** Stand eines Tages für die Tagesleiste: alle Blöcke belegt und ohne Hinweis = fertig. */
export function tagStand(
	plan: Lagerplan,
	tag: number,
	hinweise: LagerHinweis[]
): { belegt: number; alle: number; hinweise: number; fertig: boolean } {
	const bl = bloeckeIm(ablaufAm(plan, plan.tage[tag]));
	const belegt = bl.filter((b) => !!plan.tage[tag].bloecke[b.id]?.punkt).length;
	const h = hinweise.filter((x) => x.tag === tag).length;
	return { belegt, alle: bl.length, hinweise: h, fertig: belegt === bl.length && h === 0 };
}

export function planStand(plan: Lagerplan): { belegt: number; alle: number } {
	const bloecke = plan.tage.flatMap((t) =>
		bloeckeIm(ablaufAm(plan, t)).map((b) => blockAm(t, b.id))
	);
	return { belegt: bloecke.filter((b) => !!b.punkt).length, alle: bloecke.length };
}

export const leererBlock = (): LagerBlock => ({ wer: [] });
export const leererTag = (datum: string): LagerTag => ({ datum, bloecke: {} });

/* ---------- Startplan für das Jungscharlager 2027 ---------- */

const idee = (art: IdeeArt, id: string): LagerPunkt => ({ idee: { art, id } });
const frei = (
	titel: string,
	minuten: number,
	ort: Ort,
	tempo: Tempo,
	material: string[] = [],
	text = ''
): LagerPunkt => ({ frei: { titel, text, minuten, ort, tempo, material } });

/** Vorlage mit anderen Uhrzeiten (eigener Ablauf für An- und Wandertag). */
const mitZeiten = (z: Record<string, string>): Ablauf =>
	STANDARD_ABLAUF.map((e) => (istFix(e) && z[e.id] ? { ...e, zeit: z[e.id] } : { ...e }));

/**
 * Teils befüllter Plan (12.–18. Juli 2027): An- und Abreise, ein paar Lücken
 * zum Ausprobieren. Der Datentest verlangt null Hinweise für alles Belegte.
 */
export const startLagerplaene: Record<string, Lagerplan> = {
	'lager-2027': {
		aktionId: 'lager-2027',
		ablauf: structuredClone(STANDARD_ABLAUF),
		tage: [
			{
				datum: '2027-07-12',
				titel: 'Anreise',
				ablauf: mitZeiten({ wecken: '08:00', fruehstueck: '08:30', mittag: '13:00' }),
				bloecke: {
					vormittag: {
						punkt: frei(
							'Abfahrt und Ankommen',
							150,
							'beides',
							'ruhig',
							['Namensschilder', 'Zimmerliste'],
							'Abfahrt am Kirchenplatz, Zimmer beziehen, Haus und Gelände zeigen'
						),
						wer: ['p-theresa', 'p-katrin']
					},
					nachmittag: {
						punkt: idee('spiel', 'kotzendes-kaenguru'),
						wer: ['p-michael']
					},
					abend: {
						punkt: idee('gruppenstunde', 'gs-lagerfeuer'),
						planB: frei(
							'Hüttenabend mit Liedern',
							90,
							'drinnen',
							'ruhig',
							['Liederbücher', 'Gitarre'],
							'Im Aufenthaltsraum statt am Feuer'
						),
						wer: ['p-lukas', 'p-maria']
					}
				}
			},
			{
				datum: '2027-07-13',
				titel: 'Piratentag',
				bloecke: {
					vormittag: {
						punkt: idee('spielgeschichte', 'sg-piratenschatz'),
						planB: idee('spielgeschichte', 'sg-mondbasis'),
						wer: ['p-katrin', 'p-michael', 'p-lukas']
					},
					nachmittag: {
						punkt: frei(
							'Werkstätten',
							120,
							'beides',
							'mittel',
							['Bastelpapier', 'Scheren', 'Kleber'],
							'Drei Werkstätten zur Wahl: Fahnen, Schmuck, Theater'
						),
						wer: ['p-maria', 'p-sarah']
					}
				}
			},
			{
				datum: '2027-07-14',
				titel: 'Wandertag',
				ablauf: mitZeiten({ abendessen: '18:30' }),
				bloecke: {
					vormittag: {
						punkt: frei(
							'Wanderung zum See',
							210,
							'draussen',
							'bewegt',
							['Erste-Hilfe-Tasche', 'Jause für unterwegs'],
							'Rund 6 km, Mittag als Picknick am See'
						),
						planB: frei(
							'Stationenlauf im Haus',
							150,
							'drinnen',
							'mittel',
							['Stifte', 'Papier'],
							'Rätsel und Geschicklichkeit in den Räumen'
						),
						wer: ['p-theresa', 'p-lukas']
					},
					abend: {
						punkt: idee('spielgeschichte', 'sg-unterschriften'),
						planB: frei(
							'Geschichtenabend bei Kerzenlicht',
							75,
							'drinnen',
							'ruhig',
							['Kerzen', 'Decken'],
							'Wer mag, erzählt; sonst liest die Leitung vor'
						),
						wer: ['p-katrin', 'p-michael', 'p-maria']
					}
				}
			},
			{
				datum: '2027-07-15',
				titel: 'Badetag',
				bloecke: {
					nachmittag: {
						punkt: frei(
							'Badetag am See',
							240,
							'draussen',
							'bewegt',
							['Sonnencreme', 'Erste-Hilfe-Tasche'],
							'Nur im abgegrenzten Bereich, immer zwei Leitende im Wasser'
						),
						planB: frei('Spielenachmittag', 180, 'drinnen', 'ruhig', ['Brettspiele']),
						wer: ['p-lukas', 'p-sarah']
					}
				}
			},
			leererTag('2027-07-16'),
			{
				datum: '2027-07-17',
				titel: 'Abschlussfest',
				bloecke: {
					vormittag: {
						punkt: idee('spiel', 'capture-the-gift'),
						planB: idee('spiel', 'ballon-volleyball'),
						wer: ['p-michael']
					},
					abend: {
						punkt: frei(
							'Abschlussfest',
							150,
							'drinnen',
							'mittel',
							['Musikbox', 'Lichterkette'],
							'Bunter Abend mit Auftritten der Gruppen'
						),
						wer: ['p-theresa', 'p-maria']
					}
				}
			},
			{
				datum: '2027-07-18',
				titel: 'Abreise',
				bloecke: {
					vormittag: {
						punkt: frei(
							'Packen und Haus putzen',
							120,
							'drinnen',
							'mittel',
							['Müllsäcke'],
							'Jede Gruppe hat einen Bereich'
						),
						wer: ['p-veronika']
					},
					nachmittag: {
						punkt: frei('Heimfahrt', 90, 'beides', 'ruhig', [], 'Ankunft am Kirchenplatz'),
						wer: ['p-theresa']
					}
				}
			}
		]
	}
};
