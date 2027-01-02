import type { FuehrerscheinPunkt } from '../minis/fuehrerschein';
import type { MiniMerkmale, MinisEntwurf, MinisHandFamilien, MiniZeitraum } from '../demo/minis';
import type { Abschied } from '../minis/abschied';
import {
	wochenEnde,
	type Ausgabe,
	type Dienstwoche,
	type Vertretung,
	type ZurueckgenommeneVertretung
} from '../minis/dienstwochen';
import type { ExtraDienst, ExtraMeldung, ProbenAntwort } from '../minis/extras';
import { ooeFerien, type Ferien, type FerienAbfrage, type FerienAntwort } from '../minis/ferien';
import type { MinisAnwesenheit } from '../minis/gerechtigkeit';
import type { GewandAenderung, GewandMeldung } from '../minis/gewand';
import type { Gewand } from '../minis/sakristei';
import type { MerkmalAenderung } from '../minis/verlauf';

/*
 * Minis-Dienstplan ⇄ Zeilen am Server (Entscheidung 0020). Reine Funktionen,
 * auch der Server liest damit. Was ein Kind betrifft, steht in einer eigenen
 * Zeile je Kind, damit beim Löschen eines Kindes nichts übrig bleibt. Laden
 * und gleich wieder zerlegen ergibt keinen Unterschied.
 */
export type MinisZustand = {
	dienstwochen: Dienstwoche[];
	ausgaben: Ausgabe[];
	vertretungen: Vertretung[];
	zeitraeume: MiniZeitraum[];
	minisMerkmale: Record<string, MiniMerkmale>;
	minisFamilien: MinisHandFamilien;
	minisEntwurf: MinisEntwurf | null;
	minisEntwurfText: { titel?: string; gruss?: string };
	minisGeaendert: string[];
	minisExtras: ExtraDienst[];
	minisProbenAntworten: ProbenAntwort[];
	minisAnwesenheit: MinisAnwesenheit[];
	minisFerien: Ferien[];
	minisFerienAbfragen: FerienAbfrage[];
	minisGewandMeldungen: GewandMeldung[];
	minisGewandVerlauf: GewandAenderung[];
	minisMerkmalVerlauf: MerkmalAenderung[];
	minisGewaender: Gewand[];
	minisVorDienstText: string | null;
	minisPatrone: string[];
	minisFuehrerschein: FuehrerscheinPunkt[] | null;
	minisAbschiede: Abschied[];
	minisVertretungenZurueck: ZurueckgenommeneVertretung[];
};
/** Sätze ohne Kinder. Nur der Entwurf nennt welche, ihn bekommt nur die Leitung. */
export const SATZ_ARTEN = [
	...(['wochen', 'ausgaben', 'entwurf', 'entwurfText', 'geaendert'] as const),
	...(['extras', 'anwesenheit', 'ferien', 'abfragen', 'gewaender', 'vorDienst'] as const),
	...(['patrone', 'fuehrerschein'] as const)
] as const;
/** Eine Zeile je Kind. */
export const KIND_ARTEN = [
	...(['einteilung', 'zeitraeume', 'zurueck', 'zurueckUebernimmt'] as const),
	...(['extraMeldungen', 'probenAntworten', 'da', 'ferienAntworten'] as const),
	...(['merkmale', 'familien', 'abschiede', 'merkmalVerlauf'] as const),
	...(['gewandMeldungen', 'gewandVerlauf', 'gewandBei'] as const)
] as const;
export type SatzArt = (typeof SATZ_ARTEN)[number];
export type KindArt = (typeof KIND_ARTEN)[number];
/** `tag`: Bis dahin gilt es, zwölf Monate später löscht der Server es. Leer: unbefristet. */
export type Satz = { sammlung: string; id: string; tag: string; json: string };
export type KindZeile = Satz & { kind: string; pos: number };
export type Zeilen = { saetze: Satz[]; zeilen: KindZeile[]; vertretungen: Vertretung[] };
export type Aenderung = {
	saetze: Satz[];
	saetzeWeg: Pick<Satz, 'sammlung' | 'id'>[];
	zeilen: KindZeile[];
	zeilenWeg: Pick<KindZeile, 'sammlung' | 'id' | 'kind'>[];
	vertretungen: Vertretung[];
	vertretungenWeg: Pick<Vertretung, 'id'>[];
};
/** Ein Kind bei einem Extra-Dienst: gemeldet, abgesprungen oder beides nacheinander. */
export type ExtraKind = { meldung?: Omit<ExtraMeldung, 'miniId'>; abgesprungen?: true };

/** Ohne eigenen Satz gelten die OÖ-Ferien. So gehen sie jedes Jahr von selbst weiter. */
const ferienStandard = (): Ferien[] => ooeFerien(new Date().toISOString().slice(0, 10));

const hat = (x: object) => Object.values(x).some((v) => v !== undefined);

/** `tagVon`: der Tag eines Termins, leer wenn unbekannt. */
export function zeilenAus(z: MinisZustand, tagVon: (termin: string) => string): Zeilen {
	const saetze: Satz[] = [];
	const zeilen: KindZeile[] = [];
	const satz = (sammlung: SatzArt, id: string, wert: unknown, tag = '') =>
		saetze.push({ sammlung, id, tag, json: JSON.stringify(wert) });
	const zeile = (sammlung: KindArt, id: string, kind: string, wert: unknown, tag = '', pos = 0) =>
		zeilen.push({ sammlung, id, kind, pos, tag, json: JSON.stringify(wert) });

	// Plan
	for (const { id, beginn, alle, team, minis } of z.dienstwochen) {
		const ende = wochenEnde(beginn);
		satz('wochen', id, { beginn, alle, team }, ende);
		minis.forEach((kind, pos) => zeile('einteilung', id, kind, {}, ende, pos));
	}
	for (const { id, beginn, ende, titel, gruss } of z.ausgaben)
		satz('ausgaben', id, { beginn, ende, titel, gruss }, ende);
	if (z.minisEntwurf) satz('entwurf', '', z.minisEntwurf);
	if (hat(z.minisEntwurfText)) satz('entwurfText', '', z.minisEntwurfText);
	if (z.minisGeaendert.length) satz('geaendert', '', z.minisGeaendert);
	for (const { id, miniId, von, bis, ausAbfrage } of z.zeitraeume)
		zeile('zeitraeume', id, miniId, { von, bis, ausAbfrage }, bis);
	for (const { id, von, uebernimmt, ...rest } of z.minisVertretungenZurueck) {
		const tag = tagVon(rest.gottesdienstId);
		zeile('zurueck', id, von, rest, tag);
		if (uebernimmt) zeile('zurueckUebernimmt', id, uebernimmt, {}, tag);
	}

	// Extra-Dienste, Proben, „Wer war da?“
	for (const { terminId, meldungen, abgesprungen = [], art, gesucht, notiz } of z.minisExtras) {
		const tag = tagVon(terminId);
		satz('extras', terminId, { art, gesucht, notiz }, tag);
		const je = new Map<string, ExtraKind>();
		for (const { miniId, ...meldung } of meldungen) je.set(miniId, { meldung });
		for (const kind of abgesprungen) je.set(kind, { ...je.get(kind), abgesprungen: true });
		[...je].forEach(([kind, wert], pos) => zeile('extraMeldungen', terminId, kind, wert, tag, pos));
	}
	for (const { terminId, miniId, kommt } of z.minisProbenAntworten)
		zeile('probenAntworten', terminId, miniId, { kommt }, tagVon(terminId));
	for (const { gottesdienstId, da, ...rest } of z.minisAnwesenheit) {
		const tag = tagVon(gottesdienstId);
		satz('anwesenheit', gottesdienstId, rest, tag);
		da.forEach((kind, pos) => zeile('da', gottesdienstId, kind, {}, tag, pos));
	}

	// Ferien
	if (JSON.stringify(z.minisFerien) !== JSON.stringify(ferienStandard()))
		satz('ferien', '', z.minisFerien);
	for (const { id, antworten, ...rest } of z.minisFerienAbfragen) {
		satz('abfragen', id, rest, rest.frist);
		for (const { miniId, ...a } of antworten) zeile('ferienAntworten', id, miniId, a, rest.frist);
	}

	// Kinder und Gewand
	for (const [kind, m] of Object.entries(z.minisMerkmale))
		if (hat(m)) zeile('merkmale', '', kind, m);
	for (const [kind, familie] of Object.entries(z.minisFamilien))
		zeile('familien', '', kind, { familie });
	for (const { id, miniId, ...rest } of z.minisAbschiede) zeile('abschiede', id, miniId, rest);
	for (const { id, miniId, ...rest } of z.minisGewandMeldungen)
		zeile('gewandMeldungen', id, miniId, rest);
	for (const { id, miniId, ...rest } of z.minisGewandVerlauf)
		zeile('gewandVerlauf', id ?? rest.am, miniId, rest);
	for (const { id, miniId, ...rest } of z.minisMerkmalVerlauf)
		zeile('merkmalVerlauf', id ?? `${rest.am} ${rest.art}`, miniId, rest);
	for (const { id, miniId, ...rest } of z.minisGewaender) {
		satz('gewaender', id, rest);
		if (miniId) zeile('gewandBei', id, miniId, {});
	}
	if (z.minisVorDienstText !== null) satz('vorDienst', '', { text: z.minisVorDienstText });
	if (z.minisPatrone.length) satz('patrone', '', z.minisPatrone);
	if (z.minisFuehrerschein) satz('fuehrerschein', '', z.minisFuehrerschein);
	return { saetze, zeilen, vertretungen: z.vertretungen };
}

const nach =
	<T>(feld: (x: T) => string | number) =>
	(a: T, b: T) =>
		feld(a) < feld(b) ? -1 : feld(a) > feld(b) ? 1 : 0;

export function zustandAus({ saetze, zeilen, vertretungen }: Zeilen): MinisZustand {
	const alle = <T>(sammlung: SatzArt): (T & { id: string })[] =>
		saetze
			.filter((s) => s.sammlung === sammlung)
			.map((s) => ({ ...(JSON.parse(s.json) as T), id: s.id }));
	const eins = <T>(sammlung: SatzArt): T | undefined => {
		const s = saetze.find((x) => x.sammlung === sammlung);
		return s && (JSON.parse(s.json) as T);
	};
	/** Alle Zeilen einer Sammlung. */
	const je = <T>(sammlung: KindArt): { id: string; kind: string; wert: T }[] =>
		zeilen
			.filter((z) => z.sammlung === sammlung)
			.sort((a, b) => a.pos - b.pos)
			.map((z) => ({ id: z.id, kind: z.kind, wert: JSON.parse(z.json) as T }));
	/** Dieselben, gleich nach ihrer Sache geordnet. */
	const nachSache = <T>(sammlung: KindArt) => {
		const m = new Map<string, { kind: string; wert: T }[]>();
		for (const z of je<T>(sammlung)) {
			const liste = m.get(z.id);
			if (liste) liste.push(z);
			else m.set(z.id, [z]);
		}
		return (id: string) => m.get(id) ?? [];
	};
	const mitMini = <T>(sammlung: KindArt) =>
		je<T>(sammlung).map((z) => ({ id: z.id, miniId: z.kind, ...z.wert }));

	const eingeteilt = nachSache('einteilung');
	const gemeldet = nachSache<ExtraKind>('extraMeldungen');
	const da = nachSache('da');
	const geantwortet = nachSache<Omit<FerienAntwort, 'miniId'>>('ferienAntworten');
	const gewandBei = nachSache('gewandBei');
	const zurueckUebernimmt = nachSache('zurueckUebernimmt');
	return {
		dienstwochen: alle<Pick<Dienstwoche, 'beginn' | 'alle' | 'team'>>('wochen')
			.map((w) => ({ ...w, minis: eingeteilt(w.id).map((e) => e.kind), veroeffentlicht: true }))
			.sort(nach((w) => w.beginn)),
		ausgaben: alle<Omit<Ausgabe, 'id'>>('ausgaben').sort(nach((a) => a.beginn)),
		vertretungen,
		zeitraeume: mitMini<Pick<MiniZeitraum, 'von' | 'bis' | 'ausAbfrage'>>('zeitraeume'),
		minisVertretungenZurueck: je<Omit<ZurueckgenommeneVertretung, 'id' | 'von' | 'uebernimmt'>>(
			'zurueck'
		).map(({ id, kind, wert }) => {
			const uebernimmt = zurueckUebernimmt(id)[0]?.kind;
			return { id, von: kind, ...wert, ...(uebernimmt ? { uebernimmt } : {}) };
		}),
		minisEntwurf: eins<MinisEntwurf>('entwurf') ?? null,
		minisEntwurfText: eins<MinisZustand['minisEntwurfText']>('entwurfText') ?? {},
		minisGeaendert: eins<string[]>('geaendert') ?? [],

		minisExtras: alle<Pick<ExtraDienst, 'art' | 'gesucht' | 'notiz'>>('extras').map(
			({ id, ...x }) => {
				const kinder = gemeldet(id);
				const weg = kinder.filter((k) => k.wert.abgesprungen).map((k) => k.kind);
				return {
					terminId: id,
					...x,
					meldungen: kinder.flatMap((k) =>
						k.wert.meldung ? [{ miniId: k.kind, ...k.wert.meldung }] : []
					),
					...(weg.length ? { abgesprungen: weg } : {})
				};
			}
		),
		minisProbenAntworten: je<{ kommt: boolean }>('probenAntworten').map((a) => ({
			...{ terminId: a.id, miniId: a.kind, kommt: a.wert.kommt }
		})),
		minisAnwesenheit: alle<Omit<MinisAnwesenheit, 'gottesdienstId' | 'da'>>('anwesenheit').map(
			({ id, ...a }) => ({ gottesdienstId: id, ...a, da: da(id).map((d) => d.kind) })
		),

		minisFerien: eins<Ferien[]>('ferien') ?? ferienStandard(),
		minisFerienAbfragen: alle<Omit<FerienAbfrage, 'id' | 'antworten'>>('abfragen')
			.map((a) => ({
				...a,
				antworten: geantwortet(a.id).map((x) => ({ miniId: x.kind, ...x.wert }))
			}))
			.sort(nach((a) => a.gestartet)),

		minisMerkmale: Object.fromEntries(je<MiniMerkmale>('merkmale').map((m) => [m.kind, m.wert])),
		minisFamilien: Object.fromEntries(
			je<{ familie: string }>('familien').map((f) => [f.kind, f.wert.familie])
		),
		minisAbschiede: mitMini<Omit<Abschied, 'id' | 'miniId'>>('abschiede').sort(
			nach((a) => a.gemeldetAm)
		),
		minisGewandMeldungen: mitMini<Omit<GewandMeldung, 'id' | 'miniId'>>('gewandMeldungen').sort(
			nach((m) => m.am)
		),
		minisGewandVerlauf: mitMini<Omit<GewandAenderung, 'id' | 'miniId'>>('gewandVerlauf').sort(
			nach((m) => m.am)
		),
		minisMerkmalVerlauf: mitMini<Omit<MerkmalAenderung, 'id' | 'miniId'>>('merkmalVerlauf').sort(
			nach((m) => m.am)
		),
		minisGewaender: alle<Omit<Gewand, 'id' | 'miniId'>>('gewaender')
			.map((g) => {
				const miniId = gewandBei(g.id)[0]?.kind;
				return miniId ? { ...g, miniId } : g;
			})
			.sort(nach((g) => g.nummer)),
		minisVorDienstText: eins<{ text: string }>('vorDienst')?.text ?? null,
		minisPatrone: eins<string[]>('patrone') ?? [],
		minisFuehrerschein: eins<FuehrerscheinPunkt[]>('fuehrerschein') ?? null
	};
}

/** Was fehlt am Server, was ist zu viel? Der Tag allein zählt nicht: Er folgt aus dem Termin. */
function vergleichen<T extends object>(alt: readonly T[], neu: readonly T[], id: (x: T) => string) {
	const wert = (x: T) => JSON.stringify({ ...x, tag: undefined });
	const vorher = new Map(alt.map((x) => [id(x), wert(x)]));
	const da = new Set(neu.map(id));
	return {
		setzen: neu.filter((x) => vorher.get(id(x)) !== wert(x)),
		weg: alt.filter((x) => !da.has(id(x)))
	};
}

/** `null`: Es gibt nichts zu speichern. */
export function unterschied(alt: Zeilen, neu: Zeilen): Aenderung | null {
	const s = vergleichen(alt.saetze, neu.saetze, (x) => `${x.sammlung}\n${x.id}`);
	const z = vergleichen(alt.zeilen, neu.zeilen, (x) => `${x.sammlung}\n${x.id}\n${x.kind}`);
	const v = vergleichen(alt.vertretungen, neu.vertretungen, (x) => x.id);
	const a: Aenderung = {
		saetze: s.setzen,
		saetzeWeg: s.weg.map(({ sammlung, id }) => ({ sammlung, id })),
		zeilen: z.setzen,
		zeilenWeg: z.weg.map(({ sammlung, id, kind }) => ({ sammlung, id, kind })),
		vertretungen: v.setzen,
		vertretungenWeg: v.weg.map(({ id }) => ({ id }))
	};
	return Object.values(a).some((x) => x.length) ? a : null;
}
