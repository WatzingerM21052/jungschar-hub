/*
 * Lagerprogramm (Block E1, 19.12.2026): Tage × Vormittag, Nachmittag, Abend
 * für eine Aktion der Art Lager. Jeder Block trägt eine Idee aus der
 * Ideenkiste (Spiel, Gruppenstunde, Spielgeschichte, Ritual) oder einen
 * eigenen Punkt („Badetag“), dazu optional einen Plan B bei Regen und wer
 * aus der Leitung ihn übernimmt. Das Tagesgerüst (Wecken, Essen, Nachtruhe)
 * gilt für alle Tage, einzelne Tage dürfen abweichen.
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

export type GeruestId = 'wecken' | 'fruehstueck' | 'mittag' | 'abendessen' | 'nachtruhe';
export type BlockId = 'vormittag' | 'nachmittag' | 'abend';
export type IdeeArt = 'spiel' | 'gruppenstunde' | 'spielgeschichte' | 'ritual';

export const GERUEST: readonly { id: GeruestId; text: string; icon: IconName }[] = [
	{ id: 'wecken', text: 'Wecken', icon: 'sunrise' },
	{ id: 'fruehstueck', text: 'Frühstück', icon: 'utensils' },
	{ id: 'mittag', text: 'Mittagessen', icon: 'utensils' },
	{ id: 'abendessen', text: 'Abendessen', icon: 'utensils' },
	{ id: 'nachtruhe', text: 'Nachtruhe', icon: 'moon' }
];

export const BLOECKE: readonly { id: BlockId; text: string; kurz: string }[] = [
	{ id: 'vormittag', text: 'Vormittag', kurz: 'Vorm.' },
	{ id: 'nachmittag', text: 'Nachmittag', kurz: 'Nachm.' },
	{ id: 'abend', text: 'Abend', kurz: 'Abend' }
];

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
	/** Abweichende Zeiten nur für diesen Tag. */
	zeiten?: Partial<Record<GeruestId, string>>;
	bloecke: Record<BlockId, LagerBlock>;
};

export type Lagerplan = {
	aktionId: string;
	geruest: Record<GeruestId, string>;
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

/* ---------- Zeiten ---------- */

export const STANDARD_GERUEST: Record<GeruestId, string> = {
	wecken: '07:30',
	fruehstueck: '08:00',
	mittag: '12:00',
	abendessen: '18:00',
	nachtruhe: '21:30'
};

/** Pausen nach dem Essen, bevor ein Block beginnt (Minuten). */
export const PAUSE_NACH: Record<BlockId, number> = { vormittag: 30, nachmittag: 60, abend: 30 };

const VON_BIS: Record<BlockId, [GeruestId, GeruestId]> = {
	vormittag: ['fruehstueck', 'mittag'],
	nachmittag: ['mittag', 'abendessen'],
	abend: ['abendessen', 'nachtruhe']
};

export const istZeit = (z: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(z);
export const minutenVon = (z: string) => Number(z.slice(0, 2)) * 60 + Number(z.slice(3, 5));
export const zeitVon = (min: number) => {
	const m = ((Math.round(min) % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Geltende Zeiten eines Tages: Gerüst mit den Abweichungen des Tages. */
export function zeitenAm(plan: Pick<Lagerplan, 'geruest'>, tag: Pick<LagerTag, 'zeiten'>) {
	return { ...plan.geruest, ...tag.zeiten } as Record<GeruestId, string>;
}

/** Stehen die Zeiten in der richtigen Reihenfolge (jede nach der vorigen)? */
export function zeitenInReihe(z: Record<GeruestId, string>): boolean {
	const liste = GERUEST.map((g) => z[g.id]);
	return (
		liste.every(istZeit) &&
		liste.every((t, i) => i === 0 || minutenVon(t) > minutenVon(liste[i - 1]))
	);
}

/** Zeitfenster eines Blocks: Beginn nach der Pause, Ende beim nächsten Fixpunkt. Nie negativ. */
export function zeitfenster(
	z: Record<GeruestId, string>,
	block: BlockId
): { von: string; bis: string; minuten: number } {
	const [a, b] = VON_BIS[block];
	const von = minutenVon(z[a]) + PAUSE_NACH[block];
	const bis = minutenVon(z[b]);
	return { von: zeitVon(von), bis: z[b], minuten: Math.max(0, bis - von) };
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
	block: BlockId,
	fenster: number,
	rahmen: LagerRahmen
): { art: LagerHinweisArt; text: string }[] {
	if (info.fehlt) return [{ art: 'fehlt', text: 'Die Idee gibt es nicht mehr in der Ideenkiste' }];
	const h: { art: LagerHinweisArt; text: string }[] = [];
	if (info.minuten > fenster)
		h.push({
			art: 'zeit',
			text:
				fenster === 0
					? 'Bis zum nächsten Fixpunkt bleibt keine Zeit, Tageszeiten prüfen'
					: `Braucht etwa ${info.minuten} Min, bis zum nächsten Fixpunkt bleiben ${fenster} Min`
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
	if (info.abends && block !== 'abend')
		h.push({ art: 'dunkel', text: 'Braucht Dunkelheit, passt nur an den Abend' });
	return h;
}

/** Alle Hinweise des Plans, Tag für Tag und Block für Block. */
export function lagerPruefen(plan: Lagerplan, rahmen: LagerRahmen, s: Sammlung): LagerHinweis[] {
	const liste: LagerHinweis[] = [];
	plan.tage.forEach((tag, t) => {
		const z = zeitenAm(plan, tag);
		let vorher: Tempo | null = null;
		for (const { id: block, text } of BLOECKE) {
			const b = tag.bloecke[block];
			const fenster = zeitfenster(z, block).minuten;
			if (!b.punkt) {
				vorher = null;
				continue;
			}
			const info = punktInfo(b.punkt, s);
			for (const h of punktPruefen(info, block, fenster, rahmen))
				liste.push({ ...h, tag: t, block });
			if (info.tempo === 'bewegt' && vorher === 'bewegt')
				liste.push({
					art: 'tempo',
					tag: t,
					block,
					text: `Schon der Block davor ist bewegt, für den ${text} passt etwas Ruhigeres`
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
				for (const h of punktPruefen(infoB, block, fenster, rahmen))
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

/** Herkunft eines Blocks, z. B. „Mo · Vormittag“ oder „Mo · Vormittag (Plan B)“. */
export const herkunft = (tag: LagerTag, block: BlockId, planB = false) =>
	`${wochentag(tag.datum)} · ${BLOECKE.find((b) => b.id === block)?.text}${planB ? ' (Plan B)' : ''}`;

/**
 * Gesamtmaterial des Lagers: alles aus Programm und Plan B, gleiche Zeilen
 * zusammengelegt (Schreibweise egal), mit Herkunft je Zeile in `spiele`.
 */
export function lagerMaterial(plan: Lagerplan, s: Sammlung): ListenPunkt[] {
	const quellen: { spiel: { titel: string }; punkte: string[] }[] = [];
	for (const tag of plan.tage)
		for (const { id: block } of BLOECKE) {
			const b = tag.bloecke[block];
			for (const [p, planB] of [
				[b.punkt, false],
				[b.planB, true]
			] as const) {
				if (!p) continue;
				const punkte = punktInfo(p, s).material.map((m) => m.text);
				if (punkte.length) quellen.push({ spiel: { titel: herkunft(tag, block, planB) }, punkte });
			}
		}
	return zusammenfuehren([], quellen);
}

/** Wie weit der Plan ist: belegte Blöcke von allen. */
export function planStand(plan: Lagerplan): { belegt: number; alle: number } {
	const bloecke = plan.tage.flatMap((t) => BLOECKE.map((b) => t.bloecke[b.id]));
	return { belegt: bloecke.filter((b) => !!b.punkt).length, alle: bloecke.length };
}

export const leererBlock = (): LagerBlock => ({ wer: [] });
export const leererTag = (datum: string): LagerTag => ({
	datum,
	bloecke: { vormittag: leererBlock(), nachmittag: leererBlock(), abend: leererBlock() }
});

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

/**
 * Teils befüllter Plan (12.–18. Juli 2027): An- und Abreise, ein paar Lücken
 * zum Ausprobieren. Der Datentest verlangt null Hinweise für alles Belegte.
 */
export const startLagerplaene: Record<string, Lagerplan> = {
	'lager-2027': {
		aktionId: 'lager-2027',
		geruest: { ...STANDARD_GERUEST },
		tage: [
			{
				datum: '2027-07-12',
				titel: 'Anreise',
				zeiten: { wecken: '08:00', fruehstueck: '08:30', mittag: '13:00' },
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
					},
					abend: leererBlock()
				}
			},
			{
				datum: '2027-07-14',
				titel: 'Wandertag',
				zeiten: { abendessen: '18:30' },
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
					nachmittag: leererBlock(),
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
					vormittag: leererBlock(),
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
					},
					abend: leererBlock()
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
					nachmittag: leererBlock(),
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
					},
					abend: leererBlock()
				}
			}
		]
	}
};
