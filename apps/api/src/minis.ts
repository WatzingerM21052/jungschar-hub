import type { Vertretung } from '../../web/src/lib/minis/dienstwochen';
import { KIND_ARTEN, SATZ_ARTEN } from '../../web/src/lib/echt/minisZeilen';
import { FUEHRT_MINIS, IST_MINI, VERWALTUNG, wer } from './kindrechte';
import { minisBefehle } from './minisBefehle';
import { jetztInWien, lageLaden, type KindZeile, type Satz } from './minisLage';
import { fuerFamilie, ohneAlteNotizen } from './minisSicht';
import {
	saetzeLoeschen,
	saetzeSetzen,
	speichern,
	veraltet,
	vertretungenLoeschen,
	vertretungenSetzen,
	zeilenLoeschen,
	zeilenSetzen
} from './minisSpeichern';
import { minisTermine } from './minisTermine';
import { daten, eingeloggt, kennung, ungueltig, weg } from './mitKonto';

/*
 * Minis-Dienstplan (Entscheidung 0020). Die Leitung speichert ihre Änderungen
 * als Zeilen, Familien schicken einzelne Befehle für ihr eigenes Kind
 * (`minisBefehle.ts`). Die Regeln sind dieselben wie in der App.
 */
const HOECHSTENS = 2_000;

export const minis = eingeloggt(600_000);
minis.route('/', minisBefehle);
minis.route('/', minisTermine);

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
		wochen: (e.wochen ?? []).map((w) => ({
			...w,
			minis: nurDa(w.minis ?? [])
		})),
		...(e.merkmale
			? {
					merkmale: Object.fromEntries(Object.entries(e.merkmale).filter(([k]) => da.has(k)))
				}
			: {})
	});
}

/** Wer mit den Minis nichts zu tun hat, bekommt eine leere Antwort: Das ist kein Fehler. */
const NICHTS = {
	...{ fuehrt: false, gruppe: null, stand: 0, eigene: [], kinder: [] },
	...{
		termine: [],
		minisTermine: [],
		vertretungen: [],
		saetze: [],
		zeilen: []
	}
};

minis.get('/', async (c) => {
	const l = ohneAlteNotizen(await lageLaden(c.env.DB, c.get('ich')), jetztInWien());
	const eigene = l.kinder.filter((k) => k.eigen).map((k) => k.id);
	if (!l.fuehrt && !eigene.length) return c.json(NICHTS);
	const { fuehrt, gruppe, stand, termine, minisTermine } = l;
	const gemeinsam = { fuehrt, gruppe, stand, eigene, termine, minisTermine };
	if (!fuehrt) return c.json({ ...gemeinsam, ...fuerFamilie(l) });
	const da = new Set(l.kinder.map((k) => k.id));
	return c.json({
		...gemeinsam,
		kinder: l.kinder.map(({ id, name, familie }) => ({ id, name, familie })),
		vertretungen: l.vertretungen,
		saetze: l.saetze.map((s) =>
			s.sammlung === 'entwurf' ? { ...s, json: entwurfBereinigen(s.json, da) } : s
		),
		zeilen: l.zeilen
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
		// Vor der Änderung: Danach ist nicht mehr zu sehen, ob es dieselbe Gruppe war.
		c.env.DB.prepare(
			`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, gruppe)
			SELECT ?5, ?1, ?2, 'minis-gruppe-gesetzt', '', ?6, coalesce(?4, '') WHERE ${darf}
				AND ?4 IS NOT (SELECT id FROM gruppen WHERE raum = ?1 AND minis = 1)`
		).bind(raum, zugang, stark, gruppe, crypto.randomUUID(), Date.now()),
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

/* ---------- Leitung: Änderungen speichern ---------- */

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
const satzOk = (x: Record<string, unknown>, erlaubt: readonly string[]) =>
	erlaubt.includes(String(x.sammlung)) && (x.id === '' || !!kennung(x.id));
/** Sonst stünden Kinder dort, wo das Löschen sie nicht findet. */
const ohneKinder = (s: Record<string, unknown>) =>
	s.sammlung === 'entwurf' ||
	!/"(minis|miniId|meldungen|abgesprungen|antworten|da|uebernimmt)":/.test(String(s.json));
/** Ohne Tag würde es nie gelöscht. */
const AM_TERMIN = [
	...['extras', 'anwesenheit', 'extraMeldungen', 'probenAntworten', 'da'],
	...['zurueck', 'zurueckUebernimmt']
];
const mitTag = <T extends Satz>(x: T): T =>
	!x.tag && AM_TERMIN.includes(x.sammlung) ? { ...x, tag: jetztInWien().slice(0, 10) } : x;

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
		[...S, ...(saetzeWeg as Satz[])].every((s) => satzOk(s, SATZ_ARTEN)) &&
		[...Z, ...(zeilenWeg as KindZeile[])].every((z) => satzOk(z, KIND_ARTEN) && kennung(z.kind)) &&
		[...S, ...Z].every((x) => istTag(x.tag) && istJson(x.json)) &&
		S.every(ohneKinder) &&
		Z.every((z) => Number.isSafeInteger(z.pos)) &&
		(vertretungenWeg as { id: unknown }[]).every((v) => kennung(v.id)) &&
		V.every(
			(v) =>
				[v.id, v.dienstwocheId, v.gottesdienstId, v.von].every(kennung) && !!v.tag && istTag(v.tag)
		);
	if (!formOk) return ungueltig(c);
	const kinder = [...Z.map((z) => z.kind), ...V.flatMap((v) => [v.von, v.uebernimmt ?? v.von])];
	const recht = {
		darf: `${FUEHRT_MINIS} AND ${ALLE_MINIS}`,
		wert: JSON.stringify(kinder)
	};
	const neu = await speichern(c, d.stand as number, recht, [
		...vertretungenLoeschen(vertretungenWeg as Vertretung[]),
		...zeilenLoeschen(zeilenWeg as KindZeile[]),
		...saetzeLoeschen(saetzeWeg as Satz[]),
		...saetzeSetzen(S.map(mitTag)),
		...zeilenSetzen(Z.map(mitTag)),
		...vertretungenSetzen(V)
	]);
	if (neu !== null) return c.json({ stand: neu });
	return (await lageLaden(c.env.DB, c.get('ich'), [])).fuehrt ? veraltet(c) : weg(c);
});
