import type { D1Database } from '@cloudflare/workers-types';
import type {
	Dienstwoche,
	Gottesdienst,
	Vertretung,
	Zeitraum
} from '../../web/src/lib/minis/dienstwochen';
import { anzeigeNamen, type Person } from '../../web/src/lib/namen';
import { FAMILIE, FUEHRT_MINIS, IST_MINI, tagVor, wer } from './kindrechte';
import type { Zugang } from './konto';

/*
 * Der Stand des Minis-Dienstplans, wie ihn Regeln und Antworten brauchen
 * (Entscheidung 0020). Kinder, die nicht mehr dabei sind, fehlen überall.
 */
export type Satz = { sammlung: string; id: string; tag: string; json: string };
export type KindZeile = Satz & { kind: string; pos: number };
export type MiniKind = {
	id: string;
	/** Rufname, bei gleichen mit dem ersten Buchstaben des Nachnamens. */
	name: string;
	/** Das erste Elternkonto: Geschwister dienen zusammen. */
	familie: string | null;
	eigen: boolean;
};
/** Was der Plan von einem Kalendertermin braucht, sonst nichts. */
type Messe = Gottesdienst & { ort: string; ende?: string; hinweis?: string };
const gottesdienst = ({ id, start, ende, titel, ort, hinweis, feiertag }: Messe): Messe => ({
	...{ id, start, ende, titel, ort, hinweis, feiertag }
});
export type Lage = {
	fuehrt: boolean;
	stand: number;
	/** Die festgelegte Minis-Gruppe. `null`: Es gibt noch keine. */
	gruppe: string | null;
	kinder: MiniKind[];
	saetze: Satz[];
	zeilen: KindZeile[];
	vertretungen: Vertretung[];
	termine: Messe[];
};

/** „Jetzt“ in Österreich, vergleichbar mit den Zeiten im Kalender. */
export const jetztInWien = (jetzt = Date.now()): string =>
	new Intl.DateTimeFormat('sv-SE', {
		timeZone: 'Europe/Vienna',
		dateStyle: 'short',
		timeStyle: 'short'
	})
		.format(jetzt)
		.replace(' ', 'T');

type VertretungZeile = {
	id: string;
	woche: string;
	termin: string;
	von: string;
	uebernimmt: string | null;
	bestaetigt: number;
	automatisch: number;
};
const vertretungAus = (v: VertretungZeile): Vertretung => ({
	id: v.id,
	dienstwocheId: v.woche,
	gottesdienstId: v.termin,
	von: v.von,
	...(v.uebernimmt ? { uebernimmt: v.uebernimmt } : {}),
	bestaetigt: !!v.uebernimmt && v.bestaetigt === 1,
	...(v.automatisch ? { automatisch: true } : {})
});

/** ?1 bis ?4 wie in `kindrechte.ts`. Alles aus einem Zug, damit nichts auseinanderläuft. */
export async function lageLaden(db: D1Database, ich: Zugang): Promise<Lage> {
	const werte = wer(ich);
	const mini = (spalte: string) =>
		`EXISTS (SELECT 1 FROM kinder k WHERE k.id = ${spalte} AND ${IST_MINI})`;
	const [recht, kinder, saetze, zeilen, vertretungen, termine] = await db.batch<
		Record<string, unknown>
	>([
		db
			.prepare(
				`SELECT ${FUEHRT_MINIS} AS fuehrt,
					coalesce((SELECT stand FROM minis_stand WHERE raum = ?1), 0) AS stand,
					(SELECT id FROM gruppen WHERE raum = ?1 AND minis = 1) AS gruppe`
			)
			.bind(...werte.slice(0, 3)),
		db
			.prepare(
				`SELECT k.id, coalesce(nullif(k.rufname, ''), k.vorname) AS vorname, k.nachname, ${FAMILIE} AS eigen,
					(SELECT min(e.zugang) FROM kind_konten e WHERE e.kind = k.id AND e.art = 'eltern') AS familie
				FROM kinder k WHERE ${IST_MINI} ORDER BY k.nachname, k.vorname, k.id`
			)
			.bind(...werte),
		db.prepare('SELECT sammlung, id, tag, json FROM minis_saetze WHERE raum = ?1').bind(ich.raum),
		db
			.prepare(
				`SELECT z.sammlung, z.id, z.kind, z.pos, z.tag, z.json FROM minis_kind z
				WHERE z.raum = ?1 AND ${mini('z.kind')} ORDER BY z.sammlung, z.id, z.pos, z.kind`
			)
			.bind(ich.raum),
		db
			.prepare(
				`SELECT v.id, v.woche, v.termin, v.von, v.bestaetigt, v.automatisch,
					CASE WHEN ${mini('v.uebernimmt')} THEN v.uebernimmt END AS uebernimmt
				FROM minis_vertretungen v WHERE v.raum = ?1 AND ${mini('v.von')} ORDER BY v.tag, v.id`
			)
			.bind(ich.raum),
		db
			.prepare(
				`SELECT s.json FROM saetze s WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.geloescht = 0
					AND s.json ->> '$.gottesdienst' = 1
					AND s.json ->> '$.start' >= ?2 AND NOT EXISTS (SELECT 1 FROM saetze x
						WHERE x.raum = s.raum AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0)
				ORDER BY s.json ->> '$.start'`
			)
			.bind(ich.raum, tagVor(1))
	]);
	const kindZeilen = kinder.results as (Person & { familie: string | null; eigen: number })[];
	const namen = anzeigeNamen(kindZeilen);
	return {
		fuehrt: !!recht.results[0].fuehrt,
		stand: Number(recht.results[0].stand),
		gruppe: recht.results[0].gruppe as string | null,
		kinder: kindZeilen.map((k) => ({
			...{ id: k.id, name: namen.get(k.id)!, familie: k.familie, eigen: !!k.eigen }
		})),
		saetze: saetze.results as Satz[],
		zeilen: zeilen.results as KindZeile[],
		vertretungen: (vertretungen.results as VertretungZeile[]).map(vertretungAus),
		termine: termine.results.map((t) => gottesdienst(JSON.parse(t.json as string)))
	};
}

/** Veröffentlichte Wochen mit ihren Minis. */
export function wochenAus(l: Lage): Dienstwoche[] {
	const je = new Map<string, string[]>();
	for (const z of l.zeilen)
		if (z.sammlung === 'einteilung') je.set(z.id, [...(je.get(z.id) ?? []), z.kind]);
	return l.saetze
		.filter((s) => s.sammlung === 'wochen')
		.map((s) => ({
			...(JSON.parse(s.json) as Omit<Dienstwoche, 'minis'>),
			...{ id: s.id, veroeffentlicht: true, minis: je.get(s.id) ?? [] }
		}));
}
export const zeitraeumeAus = (l: Lage): Zeitraum[] =>
	l.zeilen
		.filter((z) => z.sammlung === 'zeitraeume')
		.map((z) => ({ ...(JSON.parse(z.json) as { von: string; bis: string }), miniId: z.kind }));
