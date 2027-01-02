import type { ExtraKind, KindArt, SatzArt } from '../../web/src/lib/echt/minisZeilen';
import { extraBereinigt, type ExtraDienst } from '../../web/src/lib/minis/extras';
import type { KindZeile, Lage } from './minisLage';

/*
 * Was Familien vom Minis-Plan bekommen (Entscheidung 0020). Beide Listen
 * nennen, was erlaubt ist: Eine neue Sammlung bleibt draußen, bis sie hier steht.
 */
const SAETZE: readonly SatzArt[] = [
	...(['wochen', 'ausgaben', 'geaendert', 'extras', 'anwesenheit'] as const),
	...(['ferien', 'abfragen', 'vorDienst', 'patrone', 'fuehrerschein'] as const)
];
const EIGENE: readonly KindArt[] = [
	...(['einteilung', 'zeitraeume', 'extraMeldungen', 'probenAntworten', 'da'] as const),
	...(['ferienAntworten', 'merkmale', 'merkmalVerlauf', 'zurueck', 'zurueckUebernimmt'] as const),
	...(['gewandMeldungen', 'gewandVerlauf'] as const)
];

const mit = (z: KindZeile, wert: object): KindZeile => ({ ...z, json: JSON.stringify(wert) });

/** Beim eigenen Kind alles bis auf den Grund eines Abschieds: Den liest nur die Leitung. */
function vomEigenen(z: KindZeile): KindZeile | null {
	if (z.sammlung === 'abschiede') return mit(z, { ...JSON.parse(z.json), grund: undefined });
	return EIGENE.includes(z.sammlung as KindArt) ? z : null;
}
/** Von anderen Kindern nur, was am Plan steht: wer dient und wer Obermini ist. */
function vonAnderen(z: KindZeile): KindZeile | null {
	if (z.sammlung === 'einteilung') return z;
	if (z.sammlung === 'merkmale')
		return (JSON.parse(z.json) as { obermini?: true }).obermini ? mit(z, { obermini: true }) : null;
	if (z.sammlung === 'extraMeldungen')
		return (JSON.parse(z.json) as ExtraKind).meldung?.bestaetigt
			? mit(z, { meldung: { bestaetigt: true } })
			: null;
	return null;
}

export function fuerFamilie(l: Lage) {
	const eigene = new Set(l.kinder.filter((k) => k.eigen).map((k) => k.id));
	/** Zurückgenommene Vertretungen, die das eigene Kind übernommen hätte. */
	const uebernommen = new Set(
		l.zeilen
			.filter((z) => z.sammlung === 'zurueckUebernimmt' && eigene.has(z.kind))
			.map((z) => z.id)
	);
	return {
		kinder: l.kinder.map(({ id, name }) => ({ id, name })),
		// „Automatisch“ hieße: Dieses Kind hat einen Zeitraum eingetragen. Das geht andere nichts an.
		vertretungen: l.vertretungen.map(({ automatisch, ...v }) =>
			automatisch && eigene.has(v.von) ? { ...v, automatisch } : v
		),
		saetze: l.saetze.filter((s) => SAETZE.includes(s.sammlung as SatzArt)),
		zeilen: l.zeilen.flatMap(
			(z) =>
				(eigene.has(z.kind) || (z.sammlung === 'zurueck' && uebernommen.has(z.id))
					? vomEigenen(z)
					: vonAnderen(z)) ?? []
		)
	};
}

/** Notizen zu Extra-Diensten verschwinden nach ein paar Tagen, gelöscht werden sie nachts. */
export function ohneAlteNotizen(l: Lage, jetzt: string): Lage {
	const start = new Map(l.minisTermine.map((t) => [t.id, t.start]));
	return {
		...l,
		saetze: l.saetze.map((s) => {
			if (s.sammlung !== 'extras' || !s.json.includes('"notiz"')) return s;
			const x = JSON.parse(s.json) as ExtraDienst;
			const t = { start: start.get(s.id) ?? `${s.tag}T00:00` };
			return { ...s, json: JSON.stringify(extraBereinigt(x, t, jetzt)) };
		})
	};
}
