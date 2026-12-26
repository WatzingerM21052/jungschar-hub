import type { D1Database } from '@cloudflare/workers-types';
import type { Gottesdienst, Vertretung } from '../../web/src/lib/minis/dienstwochen';
import type { ProbeArt } from '../../web/src/lib/minis/extras';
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
/** Extra-Dienst, Probe oder Mini-Stunde im Kalender. Abgesagte bleiben sichtbar. */
export type MinisTermin = {
	id: string;
	start: string;
	ende?: string;
	titel: string;
	ort: string;
	extra?: true;
	probe?: ProbeArt;
	abgesagt?: true;
};
type Merkmal = { gottesdienst?: true };
export type Lage = {
	fuehrt: boolean;
	stand: number;
	/** Die festgelegte Minis-Gruppe. `null`: Es gibt noch keine. */
	gruppe: string | null;
	kinder: MiniKind[];
	saetze: Satz[];
	zeilen: KindZeile[];
	vertretungen: Vertretung[];
	/** Gottesdienste, die stattfinden. */
	termine: Messe[];
	minisTermine: MinisTermin[];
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

/** Ein Kalendertermin, den die Minis-Verantwortlichen selbst führen dürfen. */
export const MINIS_TERMIN = `(s.sammlung = 'termine' AND s.json ->> '$.gruppe' = 'minis'
	AND (s.json ->> '$.extra' = 1 OR s.json ->> '$.probe' IN ('probe', 'ministunde')))`;

/** ?1 bis ?4 wie in `kindrechte.ts`. Alles aus einem Zug, damit nichts auseinanderläuft. */
export async function lageLaden(
	db: D1Database,
	ich: Zugang,
	/** Nur diese Sammlungen der Kinder, sonst alle. Spart Rechenzeit. */
	nur: readonly string[] | null = null
): Promise<Lage> {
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
				WHERE z.raum = ?1 AND ${mini('z.kind')}
					AND (?2 IS NULL OR z.sammlung IN (SELECT value FROM json_each(?2))) ORDER BY z.sammlung, z.id, z.pos, z.kind`
			)
			.bind(ich.raum, nur && JSON.stringify(nur)),
		db
			.prepare(
				`SELECT v.id, v.woche, v.termin, v.von, v.bestaetigt, v.automatisch,
					CASE WHEN ${mini('v.uebernimmt')} THEN v.uebernimmt END AS uebernimmt
				FROM minis_vertretungen v WHERE v.raum = ?1 AND ${mini('v.von')} ORDER BY v.tag, v.id`
			)
			.bind(ich.raum),
		db
			.prepare(
				`SELECT s.json, EXISTS (SELECT 1 FROM saetze x WHERE x.raum = s.raum
						AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0) AS abgesagt
				FROM saetze s WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.geloescht = 0
					AND s.json ->> '$.start' >= ?2
					AND (s.json ->> '$.gottesdienst' = 1 OR ${MINIS_TERMIN})
				ORDER BY s.json ->> '$.start'`
			)
			.bind(ich.raum, tagVor(1))
	]);
	const kindZeilen = kinder.results as (Person & { familie: string | null; eigen: number })[];
	const namen = anzeigeNamen(kindZeilen);
	const kalender = termine.results.map((t) => ({
		...(JSON.parse(t.json as string) as Messe & Omit<MinisTermin, 'abgesagt'> & Merkmal),
		abgesagt: !!t.abgesagt
	}));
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
		termine: kalender.filter((t) => t.gottesdienst && !t.abgesagt).map(gottesdienst),
		minisTermine: kalender
			.filter((t) => t.extra || t.probe)
			.map(({ id, start, ende, titel, ort, extra, probe, abgesagt }) => ({
				...{ id, start, ende, titel, ort, extra, probe },
				...(abgesagt ? { abgesagt: true as const } : {})
			}))
	};
}
