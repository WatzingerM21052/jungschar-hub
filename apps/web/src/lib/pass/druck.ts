/*
 * Abenteuer-Pass drucken (H8, User 23.12.: „was wenn 500 Einträge?“): Zeitraum
 * wählbar, nie still gekürzt, dazu eine Fassung, die immer auf ein Blatt passt.
 * Reine Rechnung ohne Zustand; die Seiten zeichnet `PassDruck.svelte`.
 */
import { jungscharjahr } from '../elternbriefe/platzhalter';
import type { PassAbzeichen } from './blaetter';

export const ALLE_JAHRE = 'alle';
export type PassUmfang = 'gross' | 'eine-seite';

/** Bis hierher der Weg mit großen Abzeichen, darüber die Übersicht nach Jahren. */
export const WEG_BIS = 12;
const WEG_JE_SEITE = 3;
export const UEBERSICHT = { spalten: 3, zeilen: 14 };
/** „Alles auf einer Seite“: so viele einzeln, darüber gleiche zusammengefasst. */
export const EINZELN_BIS = 60;
/** Raster für das eine Blatt, vom luftigsten zum dichtesten. */
const RASTER = [
	{ spalten: 3, zeilen: 3 },
	{ spalten: 3, zeilen: 8 },
	{ spalten: 4, zeilen: 15 },
	{ spalten: 5, zeilen: 20 },
	{ spalten: 6, zeilen: 25 }
];

export type Eintrag = { id: string; motiv: string; titel: string; zeile: string };
export type Zelle = ({ art: 'eintrag' } & Eintrag) | { art: 'jahr'; text: string };
export type PassSeite =
	| { art: 'leer' }
	| { art: 'weg'; stationen: PassAbzeichen[] }
	/** `zeilen` bestimmt die Höhe einer Zeile, `bloecke` sind die Spalten. */
	| { art: 'raster'; spalten: number; zeilen: number; bloecke: Zelle[][]; rest?: string };

const tagText = new Intl.DateTimeFormat('de-AT', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC'
});
export const passTag = (datum: string): string =>
	tagText.format(new Date(`${datum.slice(0, 10)}T00:00:00Z`));

const nachDatum = (liste: readonly PassAbzeichen[]) =>
	[...liste].sort((a, b) => a.datum.localeCompare(b.datum));

/** Jungscharjahre zur Wahl: das laufende immer, sonst nur mit Einträgen; neuestes zuerst. */
export function passJahre(liste: readonly PassAbzeichen[], heute: string): string[] {
	return [...new Set([jungscharjahr(heute), ...liste.map((a) => jungscharjahr(a.datum))])]
		.sort()
		.reverse();
}

export const imZeitraum = (liste: readonly PassAbzeichen[], zeitraum: string): PassAbzeichen[] =>
	nachDatum(
		zeitraum === ALLE_JAHRE ? liste : liste.filter((a) => jungscharjahr(a.datum) === zeitraum)
	);

const einzeln = (a: PassAbzeichen): Eintrag => ({
	id: a.id,
	motiv: a.motiv ?? a.id,
	titel: a.titel,
	zeile: passTag(a.datum)
});

/** Gleiche Abzeichen zu einer Zeile: „8-mal, 2019 bis 2026“, in der Reihenfolge des ersten. */
export function zusammengefasst(liste: readonly PassAbzeichen[]): (Eintrag & { zahl: number })[] {
	const gruppen = new Map<string, PassAbzeichen[]>();
	for (const a of nachDatum(liste)) {
		// `id` trägt bei Wiederholungen „~n“, davor steht das Abzeichen selbst.
		const art = a.id.split('~')[0];
		const g = gruppen.get(art);
		if (g) g.push(a);
		else gruppen.set(art, [a]);
	}
	return [...gruppen].map(([id, g]) => {
		const von = g[0].datum.slice(0, 4);
		const bis = g[g.length - 1].datum.slice(0, 4);
		return {
			...einzeln(g[0]),
			id,
			zahl: g.length,
			zeile:
				g.length === 1
					? passTag(g[0].datum)
					: `${g.length.toLocaleString('de-AT')}-mal, ${von === bis ? von : `${von} bis ${bis}`}`
		};
	});
}

/** Füllt Spalten von oben nach unten, höchstens `hoch` Zellen; Jahreszahlen nie allein unten. */
function spaltenFuellen(zellen: readonly Zelle[], spalten: number, hoch: number) {
	const bloecke: Zelle[][] = [];
	let i = 0;
	while (i < zellen.length && bloecke.length < spalten) {
		let ende = Math.min(zellen.length, i + hoch);
		if (ende < zellen.length && ende - i > 1 && zellen[ende - 1].art === 'jahr') ende--;
		bloecke.push(zellen.slice(i, ende));
		i = ende;
	}
	return { bloecke, rest: zellen.slice(i) };
}

/** Wie oben, aber so flach wie möglich: So ist auch ein halb volles Blatt ausgewogen. */
function ausgewogen(zellen: readonly Zelle[], spalten: number, zeilen: number) {
	for (let hoch = Math.max(1, Math.ceil(zellen.length / spalten)); hoch < zeilen; hoch++) {
		const f = spaltenFuellen(zellen, spalten, hoch);
		if (!f.rest.length) return f;
	}
	return spaltenFuellen(zellen, spalten, zeilen);
}

function eineSeite(liste: readonly PassAbzeichen[]): PassSeite {
	const eintraege =
		liste.length > EINZELN_BIS
			? zusammengefasst(liste)
			: liste.map((a) => ({ ...einzeln(a), zahl: 1 }));
	const raster =
		RASTER.find((r) => eintraege.length <= r.spalten * r.zeilen) ?? RASTER[RASTER.length - 1];
	const platz = raster.spalten * raster.zeilen;
	const drauf = eintraege.length > platz ? eintraege.slice(0, platz - 1) : eintraege;
	const uebrig = eintraege.slice(drauf.length);
	const zellen: Zelle[] = drauf.map(({ id, motiv, titel, zeile }) => ({
		art: 'eintrag',
		id,
		motiv,
		titel,
		zeile
	}));
	return {
		art: 'raster',
		...raster,
		bloecke: ausgewogen(zellen, raster.spalten, raster.zeilen).bloecke,
		...(uebrig.length
			? {
					rest: `und ${uebrig.length} weitere Abzeichen, zusammen ${uebrig
						.reduce((s, e) => s + e.zahl, 0)
						.toLocaleString('de-AT')}-mal`
				}
			: {})
	};
}

/** Seiten eines Ausdrucks. `liste` ist schon auf den Zeitraum beschränkt. */
export function passSeiten(roh: readonly PassAbzeichen[], umfang: PassUmfang): PassSeite[] {
	const liste = nachDatum(roh);
	if (!liste.length) return [{ art: 'leer' }];
	if (umfang === 'eine-seite') return [eineSeite(liste)];
	const seiten: PassSeite[] = [];
	if (liste.length <= WEG_BIS) {
		for (let i = 0; i < liste.length; i += WEG_JE_SEITE)
			seiten.push({ art: 'weg', stationen: liste.slice(i, i + WEG_JE_SEITE) });
		return seiten;
	}
	const zellen: Zelle[] = [];
	let jahr = '';
	for (const a of liste) {
		const j = jungscharjahr(a.datum);
		if (j !== jahr) zellen.push({ art: 'jahr', text: `Jungscharjahr ${j}` });
		jahr = j;
		zellen.push({ art: 'eintrag', ...einzeln(a) });
	}
	const { spalten, zeilen } = UEBERSICHT;
	for (let rest = zellen; rest.length;) {
		const f = ausgewogen(rest, spalten, zeilen);
		// Passt alles auf ein Blatt, dürfen die Zeilen höher sein.
		const hoch = Math.max(...f.bloecke.map((b) => b.length));
		seiten.push({
			art: 'raster',
			spalten,
			zeilen: !seiten.length && !f.rest.length ? Math.max(8, hoch) : zeilen,
			bloecke: f.bloecke
		});
		rest = f.rest;
	}
	return seiten;
}

/** „12 Erlebnisse“, „10 000 Erlebnisse“. */
export const erlebnisse = (n: number): string =>
	`${n.toLocaleString('de-AT')} ${n === 1 ? 'Erlebnis' : 'Erlebnisse'}`;
