import type { D1PreparedStatement } from '@cloudflare/workers-types';
import {
	darfUebernehmen,
	ersatzMeldungen,
	gottesdiensteDerWoche,
	kannMelden,
	tagPlus,
	type Vertretung
} from '../../web/src/lib/minis/dienstwochen';
import { FAMILIE, FUEHRT_MINIS, IST_MINI, VERWALTUNG, wer } from './kindrechte';
import {
	jetztInWien,
	lageLaden,
	wochenAus,
	zeitraeumeAus,
	type KindZeile,
	type Lage,
	type Satz
} from './minisLage';
import { daten, eingeloggt, kennung, ungueltig, weg, type C } from './mitKonto';

/*
 * Minis-Dienstplan (Entscheidung 0020). Die Leitung speichert ihre Änderungen
 * als Zeilen, Familien schicken einzelne Befehle für ihr eigenes Kind. Die
 * Regeln sind dieselben wie in der App (`lib/minis/dienstwochen.ts`).
 */
/** Ohne Kinder. Der Entwurf nennt welche, darum bekommt ihn nur die Leitung und bereinigt. */
const SAETZE = ['wochen', 'ausgaben', 'entwurf', 'entwurfText', 'geaendert'];
/** Das sieht jede Minis-Familie. */
const SAETZE_FAMILIE = ['wochen', 'ausgaben', 'geaendert'];
const KIND = ['einteilung', 'merkmale', 'familien', 'zeitraeume'];
const HOECHSTENS = 2_000;

export const minis = eingeloggt(600_000);

/** Kinder, die inzwischen weg sind, verschwinden auch aus dem Entwurf. */
function entwurfBereinigen(json: string, da: ReadonlySet<string>): string {
	const nurDa = (x: unknown): unknown => {
		if (Array.isArray(x))
			return x.every((y) => typeof y === 'string') ? x.filter((y) => da.has(y)) : x.map(nurDa);
		return x;
	};
	const e = JSON.parse(json) as Record<string, unknown> & {
		wochen?: { minis?: unknown }[];
		merkmale?: Record<string, unknown>;
	};
	return JSON.stringify({
		...e,
		teams: nurDa(e.teams ?? []),
		wochen: (e.wochen ?? []).map((w) => ({ ...w, minis: nurDa(w.minis ?? []) })),
		...(e.merkmale
			? { merkmale: Object.fromEntries(Object.entries(e.merkmale).filter(([k]) => da.has(k))) }
			: {})
	});
}

/** Wer mit den Minis nichts zu tun hat, bekommt eine leere Antwort: Das ist kein Fehler. */
const NICHTS = {
	...{ fuehrt: false, gruppe: null, stand: 0, eigene: [], kinder: [] },
	...{ termine: [], vertretungen: [], saetze: [], zeilen: [] }
};

minis.get('/', async (c) => {
	const l = await lageLaden(c.env.DB, c.get('ich'));
	const eigene = l.kinder.filter((k) => k.eigen).map((k) => k.id);
	if (!l.fuehrt && !eigene.length) return c.json(NICHTS);
	const gemeinsam = { fuehrt: l.fuehrt, gruppe: l.gruppe, stand: l.stand, eigene };
	if (l.fuehrt) {
		const da = new Set(l.kinder.map((k) => k.id));
		return c.json({
			...gemeinsam,
			kinder: l.kinder.map(({ id, name, familie }) => ({ id, name, familie })),
			termine: l.termine,
			vertretungen: l.vertretungen,
			saetze: l.saetze.map((s) =>
				s.sammlung === 'entwurf' ? { ...s, json: entwurfBereinigen(s.json, da) } : s
			),
			zeilen: l.zeilen
		});
	}
	return c.json({
		...gemeinsam,
		kinder: l.kinder.map(({ id, name }) => ({ id, name })),
		termine: l.termine,
		// „Automatisch“ hieße: Dieses Kind hat einen Zeitraum eingetragen. Das geht andere nichts an.
		vertretungen: l.vertretungen.map(({ automatisch, ...v }) =>
			automatisch && eigene.includes(v.von) ? { ...v, automatisch } : v
		),
		saetze: l.saetze.filter((s) => SAETZE_FAMILIE.includes(s.sammlung)),
		zeilen: l.zeilen.filter((z) => z.sammlung === 'einteilung' || eigene.includes(z.kind))
	});
});

/** Welche Gruppe sind die Minis? `null`: keine. Nur die Verwaltung legt das fest. */
minis.post('/gruppe', async (c) => {
	const d = await daten(c);
	const gruppe = d.gruppe === null ? null : kennung(d.gruppe);
	if (gruppe === null && d.gruppe !== null) return ungueltig(c);
	const [raum, zugang, stark] = wer(c.get('ich'));
	const darf = `${VERWALTUNG} AND (?4 IS NULL
		OR EXISTS (SELECT 1 FROM gruppen WHERE id = ?4 AND raum = ?1))`;
	const [ok] = await c.env.DB.batch([
		c.env.DB.prepare(`SELECT 1 WHERE ${darf}`).bind(raum, zugang, stark, gruppe),
		c.env.DB.prepare(`UPDATE gruppen SET minis = 0 WHERE raum = ?1 AND minis = 1 AND ${darf}`).bind(
			raum,
			zugang,
			stark,
			gruppe
		),
		c.env.DB.prepare(`UPDATE gruppen SET minis = 1 WHERE raum = ?1 AND id = ?4 AND ${darf}`).bind(
			raum,
			zugang,
			stark,
			gruppe
		)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});

/* ---------- Speichern mit Zähler ---------- */

const STAND = 'coalesce((SELECT stand FROM minis_stand WHERE raum = ?1), 0) = ?5';
type Zug = { sql: string; werte?: unknown[] };

/**
 * Führt alle Züge aus oder keinen: Jeder prüft Recht und Ausgangsstand selbst,
 * der Zähler steigt erst am Schluss. ?6 gehört dem Recht, ab ?7 stehen die Werte des Zugs.
 */
async function speichern(
	c: C,
	basis: number,
	recht: { darf: string; werte?: unknown[] },
	zuege: Zug[]
): Promise<number | null> {
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), basis, ...(recht.werte ?? [])];
	const wenn = `${STAND} AND ${recht.darf}`;
	const befehle: D1PreparedStatement[] = zuege.map((z) =>
		db.prepare(z.sql.replaceAll('$WENN', wenn)).bind(...werte, ...(z.werte ?? []))
	);
	const e = await db.batch<{ stand: number }>([
		...befehle,
		db
			.prepare(
				`INSERT INTO minis_stand (raum, stand) SELECT ?1, ?5 + 1 WHERE ${wenn}
				ON CONFLICT (raum) DO UPDATE SET stand = excluded.stand RETURNING stand`
			)
			.bind(...werte)
	]);
	return e.at(-1)!.results[0]?.stand ?? null;
}
const veraltet = (c: C) => c.json({ fehler: 'inzwischen-geaendert' }, 409);

const VERTRETUNGEN_SETZEN = `INSERT INTO minis_vertretungen
		(raum, id, woche, termin, tag, von, uebernimmt, bestaetigt, automatisch)
	SELECT ?1, j.value ->> '$.id', j.value ->> '$.dienstwocheId', j.value ->> '$.gottesdienstId',
		j.value ->> '$.tag', k.id, u.id,
		CASE WHEN u.id IS NOT NULL AND j.value ->> '$.bestaetigt' = 1 THEN 1 ELSE 0 END,
		coalesce(j.value ->> '$.automatisch', 0)
	FROM json_each(?7) j JOIN kinder k ON k.id = j.value ->> '$.von' AND ${IST_MINI}
	LEFT JOIN kinder u ON u.id = j.value ->> '$.uebernimmt' AND u.raum = ?1
	WHERE $WENN
	ON CONFLICT (raum, id) DO UPDATE SET
		uebernimmt = excluded.uebernimmt, bestaetigt = excluded.bestaetigt`;

const objekt = (x: unknown): x is Record<string, unknown> =>
	!!x && typeof x === 'object' && !Array.isArray(x);
const liste = (x: unknown): x is Record<string, unknown>[] =>
	Array.isArray(x) && x.length <= HOECHSTENS && x.every(objekt);
const istTag = (x: unknown) => typeof x === 'string' && (x === '' || /^\d{4}-\d{2}-\d{2}$/.test(x));
const istJson = (x: unknown) => {
	try {
		return typeof x === 'string' && x.length <= 200_000 && typeof JSON.parse(x) === 'object';
	} catch {
		return false;
	}
};
const satzOk = (x: Record<string, unknown>, erlaubt: string[]) =>
	erlaubt.includes(String(x.sammlung)) && (x.id === '' || !!kennung(x.id));
/** Sonst stünden Kinder dort, wo das Löschen sie nicht findet. */
const ohneKinder = (s: Record<string, unknown>) =>
	s.sammlung === 'entwurf' || !/"(minis|miniId)":/.test(String(s.json));

/** Lieber alles ablehnen, als ein Kind still wegzulassen, das nicht mehr dabei ist. ?6: Kinder. */
const ALLE_MINIS = `NOT EXISTS (SELECT 1 FROM json_each(?6) i
	WHERE NOT EXISTS (SELECT 1 FROM kinder k WHERE k.id = i.value AND ${IST_MINI}))`;

/** Die Leitung schickt nur, was sich geändert hat, und auf welchem Stand das beruht. */
minis.post('/speichern', async (c) => {
	const d = await daten(c);
	const { saetze, saetzeWeg, zeilen, zeilenWeg, vertretungen, vertretungenWeg } = d;
	if (
		!Number.isSafeInteger(d.stand) ||
		![saetze, saetzeWeg, zeilen, zeilenWeg, vertretungen, vertretungenWeg].every(liste)
	)
		return ungueltig(c);
	const S = saetze as Satz[];
	const Z = zeilen as KindZeile[];
	const V = vertretungen as (Vertretung & { tag: string })[];
	const formOk =
		[...S, ...(saetzeWeg as Satz[])].every((s) => satzOk(s, SAETZE)) &&
		[...Z, ...(zeilenWeg as KindZeile[])].every((z) => satzOk(z, KIND) && kennung(z.kind)) &&
		[...S, ...Z].every((x) => istTag(x.tag) && istJson(x.json)) &&
		S.every(ohneKinder) &&
		Z.every((z) => Number.isSafeInteger(z.pos)) &&
		(vertretungenWeg as { id: unknown }[]).every((v) => kennung(v.id)) &&
		V.every(
			(v) =>
				[v.id, v.dienstwocheId, v.gottesdienstId, v.von].every(kennung) && !!v.tag && istTag(v.tag)
		);
	if (!formOk) return ungueltig(c);
	const zug = (sql: string, x: unknown): Zug[] =>
		(x as unknown[]).length ? [{ sql, werte: [JSON.stringify(x)] }] : [];
	const kinder = [...Z.map((z) => z.kind), ...V.flatMap((v) => [v.von, v.uebernimmt ?? v.von])];
	const recht = { darf: `${FUEHRT_MINIS} AND ${ALLE_MINIS}`, werte: [JSON.stringify(kinder)] };
	const neu = await speichern(c, d.stand as number, recht, [
		...zug(
			`DELETE FROM minis_vertretungen WHERE raum = ?1 AND $WENN
				AND id IN (SELECT value ->> '$.id' FROM json_each(?7))`,
			vertretungenWeg
		),
		...zug(
			`DELETE FROM minis_kind WHERE raum = ?1 AND $WENN AND (sammlung, id, kind) IN
				(SELECT value ->> '$.sammlung', value ->> '$.id', value ->> '$.kind' FROM json_each(?7))`,
			zeilenWeg
		),
		...zug(
			`DELETE FROM minis_saetze WHERE raum = ?1 AND $WENN AND (sammlung, id) IN
				(SELECT value ->> '$.sammlung', value ->> '$.id' FROM json_each(?7))`,
			saetzeWeg
		),
		...zug(
			`INSERT INTO minis_saetze (raum, sammlung, id, tag, json)
			SELECT ?1, value ->> '$.sammlung', value ->> '$.id', value ->> '$.tag', value ->> '$.json'
			FROM json_each(?7) WHERE $WENN
			ON CONFLICT (raum, sammlung, id) DO UPDATE SET tag = excluded.tag, json = excluded.json`,
			S
		),
		...zug(
			`INSERT INTO minis_kind (raum, sammlung, id, kind, pos, tag, json)
			SELECT ?1, j.value ->> '$.sammlung', j.value ->> '$.id', k.id, j.value ->> '$.pos',
				j.value ->> '$.tag', j.value ->> '$.json'
			FROM json_each(?7) j JOIN kinder k ON k.id = j.value ->> '$.kind' AND ${IST_MINI} WHERE $WENN
			ON CONFLICT (raum, sammlung, id, kind)
			DO UPDATE SET pos = excluded.pos, tag = excluded.tag, json = excluded.json`,
			Z
		),
		...zug(VERTRETUNGEN_SETZEN, V)
	]);
	if (neu !== null) return c.json({ stand: neu });
	return (await lageLaden(c.env.DB, c.get('ich'))).fuehrt ? veraltet(c) : weg(c);
});

/* ---------- Befehle der Familien ---------- */

/** ?6 ist das eigene Kind, ab ?7 stehen die Werte des Zugs. */
const EIGENER_MINI = `EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?6 AND ${IST_MINI} AND ${FAMILIE})`;
const ich = (l: Lage, kind: string | undefined) => l.kinder.some((k) => k.id === kind && k.eigen);

/**
 * Lädt, prüft mit den Regeln der App und speichert. Kam jemand dazwischen,
 * prüft der Server mit dem neuen Stand noch einmal. `null`: nicht erlaubt.
 */
async function befehl(
	c: C,
	planen: (l: Lage, jetzt: string) => { kind: string; zuege: Zug[] } | null
) {
	for (let versuch = 0; versuch < 3; versuch++) {
		const l = await lageLaden(c.env.DB, c.get('ich'));
		const plan = planen(l, jetztInWien());
		if (!plan || !ich(l, plan.kind)) return weg(c);
		const recht = { darf: EIGENER_MINI, werte: [plan.kind] };
		const stand = await speichern(c, l.stand, recht, plan.zuege);
		if (stand !== null) return c.json({ stand });
	}
	return veraltet(c);
}

/** Der Gottesdienst in seiner Woche, solange er nicht begonnen hat. */
function dienst(l: Lage, wocheId: string, terminId: string, jetzt: string) {
	const woche = wochenAus(l).find((w) => w.id === wocheId);
	const g = woche && gottesdiensteDerWoche(l.termine, woche.beginn).find((x) => x.id === terminId);
	return woche && g && kannMelden(g, jetzt) ? { woche, gottesdienst: g } : null;
}
const vertretungenZug = (neu: Vertretung[], l: Lage): Zug[] => {
	const start = new Map(l.termine.map((g) => [g.id, g.start.slice(0, 10)]));
	const mitTag = neu.map((v) => ({ ...v, tag: start.get(v.gottesdienstId) }));
	return neu.length ? [{ sql: VERTRETUNGEN_SETZEN, werte: [JSON.stringify(mitTag)] }] : [];
};

/** „Ich kann nicht“ für einen Gottesdienst der eigenen Dienstwoche. */
minis.post('/kann-nicht', async (c) => {
	const d = await daten(c);
	const [woche, termin, kind] = [kennung(d.woche), kennung(d.termin), kennung(d.kind)];
	if (!woche || !termin || !kind) return ungueltig(c);
	return befehl(c, (l, jetzt) => {
		const x = dienst(l, woche, termin, jetzt);
		if (!x || x.woche.alle || !x.woche.minis.includes(kind)) return null;
		const schonDa = l.vertretungen.some(
			(v) => v.dienstwocheId === woche && v.gottesdienstId === termin && v.von === kind
		);
		if (schonDa) return null;
		const neu = { dienstwocheId: woche, gottesdienstId: termin, von: kind, bestaetigt: false };
		return { kind, zuege: vertretungenZug([{ id: crypto.randomUUID(), ...neu }], l) };
	});
});

/** Die eigene Meldung zurückziehen, solange sie nicht bestätigt ist. */
minis.post('/zurueckziehen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (l) => {
		const v = l.vertretungen.find((x) => x.id === id);
		if (!v || v.bestaetigt) return null;
		const sql = 'DELETE FROM minis_vertretungen WHERE raum = ?1 AND id = ?7 AND $WENN';
		return { kind: v.von, zuege: [{ sql, werte: [id] }] };
	});
});

const UEBERNIMMT = `UPDATE minis_vertretungen SET uebernimmt = ?8, bestaetigt = 0
	WHERE raum = ?1 AND id = ?7 AND $WENN`;

/** „Ich kann übernehmen“: Die Verantwortlichen müssen noch bestätigen. */
minis.post('/uebernehmen', async (c) => {
	const d = await daten(c);
	const [id, kind] = [kennung(d.id), kennung(d.kind)];
	if (!id || !kind) return ungueltig(c);
	return befehl(c, (l, jetzt) => {
		const v = l.vertretungen.find((x) => x.id === id);
		const x = v && dienst(l, v.dienstwocheId, v.gottesdienstId, jetzt);
		if (!v || !x || ich(l, v.von)) return null;
		const geht = darfUebernehmen({
			...{ vertretung: v, miniId: kind, ...x },
			...{ vertretungen: l.vertretungen, zeitraeume: zeitraeumeAus(l) }
		});
		return geht ? { kind, zuege: [{ sql: UEBERNIMMT, werte: [id, kind] }] } : null;
	});
});

/** Die eigene Übernahme zurückziehen, solange sie nicht bestätigt ist. */
minis.post('/uebernahme-zurueck', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (l) => {
		const v = l.vertretungen.find((x) => x.id === id);
		if (!v?.uebernimmt || v.bestaetigt) return null;
		return { kind: v.uebernimmt, zuege: [{ sql: UEBERNIMMT, werte: [id, null] }] };
	});
});

/** Zeitraum „kann nicht“. Trifft er einen Dienst, braucht dieser automatisch Ersatz. */
minis.post('/zeitraum', async (c) => {
	const d = await daten(c);
	const [kind, von, bis] = [kennung(d.kind), String(d.von), String(d.bis)];
	const heute = jetztInWien().slice(0, 10);
	const tage = von && bis && istTag(von) && istTag(bis) && !Number.isNaN(Date.parse(von));
	if (!kind || !tage || Number.isNaN(Date.parse(bis)) || von > bis || bis > tagPlus(heute, 730))
		return ungueltig(c);
	return befehl(c, (l, jetzt) => {
		const neu = ersatzMeldungen({
			...{ zeitraum: { miniId: kind, von, bis }, wochen: wochenAus(l) },
			...{ gottesdienste: l.termine, vertretungen: l.vertretungen, jetzt }
		});
		const sql = `INSERT INTO minis_kind (raum, sammlung, id, kind, tag, json)
			SELECT ?1, 'zeitraeume', ?7, ?6, ?8, ?9 WHERE $WENN`;
		const werte = [crypto.randomUUID(), bis, JSON.stringify({ von, bis })];
		return { kind, zuege: [{ sql, werte }, ...vertretungenZug(neu, l)] };
	});
});

/** Schon entstandene Meldungen bleiben stehen, die Leitung sieht sie. */
minis.post('/zeitraum-weg', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (l) => {
		const z = l.zeilen.find((x) => x.sammlung === 'zeitraeume' && x.id === id);
		if (!z) return null;
		const sql = `DELETE FROM minis_kind
			WHERE raum = ?1 AND sammlung = 'zeitraeume' AND id = ?7 AND kind = ?6 AND $WENN`;
		return { kind: z.kind, zuege: [{ sql, werte: [id] }] };
	});
});
