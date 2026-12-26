/**
 * Platzhalter der Elternbriefe (Block F1): `{Ort}`, `{Abfahrt}` … füllen sich
 * aus dem Bezug und den Empfängern. Was leer bleibt, markiert der Editor gelb
 * und nennt der Dialog „Verschicken“, bevor der Brief rausgeht.
 *
 * `{Lagertelefon}` kommt bewusst nie aus den Daten: Eine Nummer trägt die
 * Leitung selbst ein (keine echten Nummern im Repo, keine erfundenen im Brief).
 */
import { schlussText, zeitraumText } from '#lib/aktionDatum.ts';
import type { AktionDetail } from '../demo/aktionen';
import { PFARRE } from '../ort';
import { abendWann, type Elternabend } from './elternabend';
import type { Baustein, EckFeld, Elternbrief } from './modell';
import type { BriefTermin } from './termine';

export type PlatzhalterId =
	| 'Aktion'
	| 'Datum'
	| 'Ort'
	| 'Kosten'
	| 'Anmeldeschluss'
	| 'Abfahrt'
	| 'Rückkehr'
	| 'Lagertelefon'
	| 'Gruppe'
	| 'Leitung'
	| 'Pfarre'
	| 'Jahr'
	| 'Heute';

export type PlatzhalterInfo = {
	id: PlatzhalterId;
	name: string;
	beispiel: string;
	/** Woher der Wert kommt, für die Hilfe am Chip. */
	quelle: 'aktion' | 'lager' | 'gruppen' | 'immer' | 'eintragen';
};

export const PLATZHALTER: readonly PlatzhalterInfo[] = [
	{ id: 'Aktion', name: 'Name der Aktion', beispiel: 'Jungscharlager 2027', quelle: 'aktion' },
	{ id: 'Datum', name: 'Zeitraum', beispiel: '12.–18. Juli 2027', quelle: 'aktion' },
	{ id: 'Ort', name: 'Ort', beispiel: 'Jungscharhaus', quelle: 'aktion' },
	{ id: 'Kosten', name: 'Kosten', beispiel: '190 €', quelle: 'aktion' },
	{ id: 'Anmeldeschluss', name: 'Anmelden bis', beispiel: '31. März', quelle: 'aktion' },
	{ id: 'Abfahrt', name: 'Abfahrt', beispiel: 'Montag, 12. Juli', quelle: 'lager' },
	{ id: 'Rückkehr', name: 'Rückkehr', beispiel: 'Sonntag, 18. Juli', quelle: 'lager' },
	{
		id: 'Lagertelefon',
		name: 'Telefon im Lager',
		beispiel: 'selbst eintragen',
		quelle: 'eintragen'
	},
	{ id: 'Gruppe', name: 'Empfängergruppen', beispiel: 'Füchse und Wichtel', quelle: 'gruppen' },
	{ id: 'Leitung', name: 'Leitung der Gruppen', beispiel: 'Katrin und Michael', quelle: 'gruppen' },
	{ id: 'Pfarre', name: 'Pfarre', beispiel: 'Pfarre …', quelle: 'immer' },
	{ id: 'Jahr', name: 'Jungscharjahr', beispiel: '2026/27', quelle: 'immer' },
	{ id: 'Heute', name: 'Heutiges Datum', beispiel: '19. Dezember 2026', quelle: 'immer' }
];

const IDS = new Set<string>(PLATZHALTER.map((p) => p.id));

/** Von der Aktion braucht ein Brief nur, was Familien ohnehin sehen. */
export type BriefAktion = Pick<
	AktionDetail,
	'titel' | 'beginn' | 'ende' | 'ort' | 'kosten' | 'anmeldeschluss' | 'fuer' | 'ablauf'
> & { /** Nur im Entwurf: für den Weg zur Aktion. */ id?: string };

/** Was ein Brief zum Füllen braucht; die App baut es aus dem Demo-Zustand. */
export type BriefKontext = {
	/** JJJJ-MM-TT */
	heute: string;
	aktion?: BriefAktion;
	/** Block F2: der Elternabend, zu dem der Brief gehört. */
	elternabend?: Pick<Elternabend, 'titel' | 'datum' | 'beginn' | 'ende' | 'ort' | 'tagesordnung'>;
	lager?: {
		/** JJJJ-MM-TT, erster und letzter Tag des Lagerprogramms. */
		abfahrt?: string;
		rueckkehr?: string;
		/** Von der Leitung eingetragen, sonst leer. */
		telefon?: string;
		packliste: { kategorie: string; posten: string[] }[];
		tage: { datum: string; titel?: string }[];
	};
	/** Namen der Empfängergruppen. */
	gruppenNamen: string[];
	/** Vornamen der Leitung dieser Gruppen. */
	leitung: string[];
	/** Termine der Gruppen, Aktionen und Pfarre (`briefTermine`), für den Baustein „Termine“. */
	termine?: BriefTermin[];
};

export type PlatzhalterWerte = Partial<Record<PlatzhalterId, string>>;

/** „A“, „A und B“, „A, B und C“. */
export function namenListe(namen: readonly string[]): string {
	if (namen.length <= 1) return namen[0] ?? '';
	return `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`;
}

/** Jungscharjahr ab September: 2026-12-19 → „2026/27“. */
export function jungscharjahr(heute: string): string {
	const [j, m] = heute.split('-').map(Number);
	const start = m >= 9 ? j : j - 1;
	return `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
}

const mitTag = new Intl.DateTimeFormat('de-AT', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
const ohneTag = new Intl.DateTimeFormat('de-AT', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

/** „Montag, 12. Juli 2027“ (mittags gerechnet, damit keine Zeitzone kippt). */
export function langesDatum(datum: string, wochentag = true): string {
	const d = new Date(`${datum}T12:00`);
	return (wochentag ? mitTag : ohneTag).format(d);
}

const leer = (s: string | undefined) => {
	const t = s?.trim();
	return t ? t : undefined;
};

export function platzhalterWerte(k: BriefKontext): PlatzhalterWerte {
	const a = k.aktion;
	const abend = k.elternabend;
	return {
		Aktion: leer(a?.titel),
		Datum: leer(a && zeitraumText(a)) ?? (abend ? abendWann(abend) : undefined),
		Ort: leer(a?.ort) ?? leer(abend?.ort),
		Kosten: leer(a?.kosten),
		Anmeldeschluss: leer(a && schlussText(a)),
		Abfahrt: k.lager?.abfahrt ? langesDatum(k.lager.abfahrt) : undefined,
		Rückkehr: k.lager?.rueckkehr ? langesDatum(k.lager.rueckkehr) : undefined,
		Lagertelefon: leer(k.lager?.telefon),
		Gruppe: leer(namenListe(k.gruppenNamen)),
		Leitung: leer(namenListe(k.leitung)),
		Pfarre: PFARRE,
		Jahr: jungscharjahr(k.heute),
		Heute: langesDatum(k.heute, false)
	};
}

/** Werte eines Briefs: aus den Daten, überschrieben von den selbst eingetragenen. */
export function briefWerte(brief: Pick<Elternbrief, 'werte'>, k: BriefKontext): PlatzhalterWerte {
	const werte = platzhalterWerte(k);
	for (const [id, wert] of Object.entries(brief.werte ?? {})) {
		const t = leer(wert);
		if (t && IDS.has(id)) werte[id as PlatzhalterId] = t;
	}
	return werte;
}

export type Teil = { text: string } | { platzhalter: PlatzhalterId; wert: string | undefined };

const MUSTER = /\{([A-Za-zÄÖÜäöüß]+)\}/g;

/** Text in Teile zerlegen; nur bekannte Namen werden Platzhalter. */
export function fuellen(text: string, werte: PlatzhalterWerte): Teil[] {
	const teile: Teil[] = [];
	let rest = '';
	let pos = 0;
	for (const m of text.matchAll(MUSTER)) {
		rest += text.slice(pos, m.index);
		pos = m.index + m[0].length;
		if (!IDS.has(m[1])) {
			rest += m[0];
			continue;
		}
		if (rest) teile.push({ text: rest });
		rest = '';
		const id = m[1] as PlatzhalterId;
		teile.push({ platzhalter: id, wert: werte[id] });
	}
	rest += text.slice(pos);
	if (rest) teile.push({ text: rest });
	return teile;
}

/** Gefüllter Text als Zeichenkette; Offene bleiben als `{Name}` stehen. */
export function fuellenText(text: string, werte: PlatzhalterWerte): string {
	return fuellen(text, werte)
		.map((t) => ('text' in t ? t.text : (t.wert ?? `{${t.platzhalter}}`)))
		.join('');
}

/** Welcher Platzhalter hinter einem Eckfeld steht. */
const ECK_PLATZHALTER: Record<Exclude<EckFeld, 'fuer'>, PlatzhalterId> = {
	wann: 'Datum',
	wo: 'Ort',
	abfahrt: 'Abfahrt',
	rueckkehr: 'Rückkehr',
	kosten: 'Kosten',
	anmeldeschluss: 'Anmeldeschluss',
	telefon: 'Lagertelefon'
};

/** Wert eines Eckfelds; „Für wen“ kommt direkt aus der Aktion. */
export function eckWert(
	feld: EckFeld,
	werte: PlatzhalterWerte,
	aktion?: BriefAktion
): string | undefined {
	if (feld === 'fuer') return leer(aktion?.fuer) ?? werte.Gruppe;
	return werte[ECK_PLATZHALTER[feld]];
}

/** Platzhalter, die ein Baustein verwendet (in Reihenfolge, mit Doppelten). */
function verwendet(b: Baustein): PlatzhalterId[] {
	const ausText = (t: string) =>
		fuellen(t, {}).flatMap((x) => ('platzhalter' in x ? [x.platzhalter] : []));
	switch (b.art) {
		case 'text':
		case 'gruss':
			return ausText(b.text);
		case 'rueckmeldung':
			return ausText(b.frage);
		case 'eckdaten':
			return b.felder.flatMap((f) => (f === 'fuer' ? [] : [ECK_PLATZHALTER[f]]));
		default:
			return [];
	}
}

/** Platzhalter im Brief ohne Wert, ohne Doppelte, in der Reihenfolge des Briefs. */
export function offenePlatzhalter(
	brief: Pick<Elternbrief, 'bausteine'> & Partial<Pick<Elternbrief, 'titel'>>,
	werte: PlatzhalterWerte
): PlatzhalterId[] {
	const alle = [
		...(brief.titel ? fuellen(brief.titel, {}) : []).flatMap((x) =>
			'platzhalter' in x ? [x.platzhalter] : []
		),
		...brief.bausteine.flatMap(verwendet)
	];
	return [...new Set(alle)].filter((id) => !werte[id]);
}
