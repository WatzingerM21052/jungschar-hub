import type { D1Database } from '@cloudflare/workers-types';
import { Hono, type Context } from 'hono';
import { anschluss, EINLADUNG, versuchen, zuruecknehmen } from './bremse';
import type { App } from './index';
import {
	daten as datenAus,
	emailForm,
	klein,
	mitPfeffer,
	PFEFFER_FASSUNG,
	pruefwert,
	SALZ_BYTES,
	SCHLUESSEL_BYTES,
	sitzungBeginnen,
	starkBestaetigt,
	VERFAHREN,
	zugangAus,
	type MitPfeffer,
	type Zugang
} from './konto';
import { alsBase64, ausBase64, zufall, type Pfeffer } from './krypto';
import { alsUrl } from './passkeys';
import {
	darfEinladen,
	darfGruppe,
	istAdmin,
	istLeitung,
	rollenVon,
	type Rolle,
	type RollenArt
} from './rollen';

/*
 * Einladungen und Registrieren (Entscheidung 0010).
 *
 * Persönlicher Link: langer Zufall, gilt einmal, gibt die Rolle sofort.
 * Gruppen-Code: kurz und für viele, führt nur zu einer Anfrage, die die Leitung
 * der Gruppe bestätigt. Beide liegen nur als Prüfwert in der Datenbank.
 */
const TAG = 24 * 60 * 60_000;
export const GUELTIG_MS = 14 * TAG;
const NAME_HOECHSTENS = 80;
/** So viele Anfragen dürfen je Gruppe offen sein: Ein verbreiteter Code füllt die Datenbank nicht. */
export const ANFRAGEN_HOECHSTENS = 100;
/** So viele offene Einladungen darf ein Konto haben. */
export const EINLADUNGEN_HOECHSTENS = 100;

/** Ohne I, L, O, U, 0 und 1: Am Aushang verwechselt man sie sonst. Zehn Stellen sind rund 48 Bit. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const CODE_STELLEN = 10;

/** Gleichmäßig verteilt: Zu große Zufallszahlen werden verworfen. */
function gruppenCode(): string {
	const grenze = 256 - (256 % ALPHABET.length);
	let code = '';
	while (code.length < CODE_STELLEN)
		for (const x of zufall(CODE_STELLEN))
			if (x < grenze && code.length < CODE_STELLEN) code += ALPHABET[x % ALPHABET.length];
	return code;
}

/** Link-Schlüssel gelten genau so, beim Gruppen-Code sind Striche und Kleinschreibung egal. */
export function codeAus(e: unknown): string | null {
	if (typeof e !== 'string' || e.length > 100) return null;
	const roh = e.trim();
	if (/^[\w-]{43}$/.test(roh)) return roh;
	const kurz = roh.replace(/[\s-]/g, '').toUpperCase();
	return new RegExp(`^[${ALPHABET}]{${CODE_STELLEN}}$`).test(kurz) ? kurz : null;
}
const nameAus = (n: unknown): string | null => {
	if (typeof n !== 'string') return null;
	const name = n.normalize('NFC').replace(/\s+/g, ' ').trim();
	// Steuer- und Richtungszeichen könnten einen anderen Namen vortäuschen.
	return name && name.length <= NAME_HOECHSTENS && !/[\p{Cc}\p{Cf}]/u.test(name) ? name : null;
};
const wertVon = async (pfeffer: Pfeffer, code: string) =>
	alsBase64(await pfeffer('einladung', code));
const daten = (c: Context<MitPfeffer>) => datenAus(c as unknown as Context<App>);
const zugang = (c: Context<MitPfeffer>) => zugangAus(c as unknown as Context<App>);

type Gefunden = {
	pruefwert: string;
	raum: string;
	art: 'person' | 'gruppe';
	rolle: RollenArt | '';
	gruppe: string;
	gruppenname: string;
	bis: number;
};
const GILT = 'einloesung IS NULL AND bis > ?2';

/** Sucht hinter der Bremse. Unbekannt, abgelaufen und schon verwendet klingen gleich. */
async function suchen(c: Context<MitPfeffer>, eingabe: unknown): Promise<Gefunden | Response> {
	const db = c.env.DB;
	const jetzt = Date.now();
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const k = alsBase64(await c.get('pfeffer')('bremse', `einladung\n${ort}`));
	const warten = await versuchen(db, k, EINLADUNG, jetzt);
	if (warten) {
		const sekunden = Math.ceil(warten / 1000);
		return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
	}
	const code = codeAus(eingabe);
	const e =
		code &&
		(await db
			.prepare(
				`SELECT e.pruefwert, e.raum, e.art, e.rolle, e.gruppe, coalesce(g.name, '') AS gruppenname, e.bis
				FROM einladungen e LEFT JOIN gruppen g ON g.id = e.gruppe
				WHERE e.pruefwert = ?1 AND e.${GILT.replace(' AND ', ' AND e.')}`
			)
			.bind(await wertVon(c.get('pfeffer'), code), jetzt)
			.first<Gefunden>());
	if (!e) return c.json({ fehler: 'einladung-ungueltig' }, 404);
	await zuruecknehmen(db, k);
	return e;
}

/**
 * Schritte zum Einlösen für `zugang`. Alles Weitere hängt am ersten Schritt:
 * Kommen zwei gleichzeitig, bekommt nur einer etwas.
 */
function einloesen(db: D1Database, e: Gefunden, wer: string, als: string, jetzt: number) {
	const einloesung = crypto.randomUUID();
	if (e.art === 'person')
		return {
			anspruch: db
				.prepare(`UPDATE einladungen SET einloesung = ?3 WHERE pruefwert = ?1 AND ${GILT}`)
				.bind(e.pruefwert, jetzt, einloesung),
			quelle: 'FROM einladungen WHERE pruefwert = ?1 AND einloesung = ?2',
			werte: [e.pruefwert, einloesung] as const,
			danach: db
				.prepare(
					`INSERT OR IGNORE INTO rollen (zugang, art, gruppe, erstellt)
					SELECT ?3, rolle, gruppe, ?4 FROM einladungen WHERE pruefwert = ?1 AND einloesung = ?2`
				)
				.bind(e.pruefwert, einloesung, wer, jetzt)
		};
	const platz = `(SELECT count(*) FROM anfragen WHERE gruppe = einladungen.gruppe) < ${ANFRAGEN_HOECHSTENS}`;
	return {
		anspruch: null,
		quelle: `FROM einladungen WHERE pruefwert = ?1 AND ${GILT} AND ${platz}`,
		werte: [e.pruefwert, jetzt] as const,
		danach: db
			.prepare(
				`INSERT OR IGNORE INTO anfragen (id, zugang, art, gruppe, erstellt)
				SELECT ?3, ?4, ?5, gruppe, ?2 FROM einladungen
				WHERE pruefwert = ?1 AND ${GILT} AND ${platz}
					AND EXISTS (SELECT 1 FROM zugaenge WHERE id = ?4)`
			)
			.bind(e.pruefwert, jetzt, crypto.randomUUID(), wer, als)
	};
}
/** Mit Gruppen-Code sagt die Person selbst, ob sie Elternteil oder ab 14 selbst dabei ist. */
const alsAus = (x: unknown) => (x === 'eltern' || x === 'jugend' ? x : null);

export const einladung = new Hono<MitPfeffer>();
einladung.use('*', klein, mitPfeffer);

einladung.post('/ansehen', async (c) => {
	const e = await suchen(c, (await daten(c)).code);
	if (e instanceof Response) return e;
	const { art, rolle, gruppenname, bis } = e;
	return c.json({ art, rolle, gruppenname, bis });
});

einladung.post('/registrieren', async (c) => {
	const d = await daten(c);
	const email = emailForm(d.email);
	const name = nameAus(d.name);
	const salz = ausBase64(d.salz, SALZ_BYTES);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	const als = alsAus(d.als);
	if (!email || !name || !salz || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const e = await suchen(c, d.code);
	if (e instanceof Response) return e;
	if (e.art === 'gruppe' && !als) return c.json({ fehler: 'ungültig' }, 400);

	const db = c.env.DB;
	const vergeben = () => db.prepare('SELECT 1 FROM zugaenge WHERE email = ?1').bind(email).first();
	if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
	const jetzt = Date.now();
	const id = crypto.randomUUID();
	const wert = alsBase64(await pruefwert(c.get('pfeffer'), id, schluessel));
	const s = einloesen(db, e, id, als ?? '', jetzt);
	const konto = db
		.prepare(
			`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
			SELECT ?3, ?4, ?5, raum, ?6, ?7, ?8, ?9, ?10 ${s.quelle}`
		)
		.bind(
			...s.werte,
			id,
			email,
			name,
			alsBase64(salz),
			JSON.stringify(VERFAHREN),
			wert,
			PFEFFER_FASSUNG,
			jetzt
		);
	try {
		// Ein Zug: Scheitert das Konto an der E-Mail, bleibt auch die Einladung unverbraucht.
		await db.batch([...(s.anspruch ? [s.anspruch] : []), konto, s.danach]);
	} catch (fehler) {
		if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
		throw fehler;
	}
	const da = await db.prepare('SELECT 1 FROM zugaenge WHERE id = ?1').bind(id).first();
	if (!da) return c.json({ fehler: 'einladung-ungueltig' }, 404);
	await sitzungBeginnen(c as unknown as Context<App>, id, false);
	return c.json({ email, testkonto: false });
});

/** Wer schon ein Konto hat, bekommt die Rolle dazu, z. B. für ein zweites Kind. */
einladung.post('/annehmen', async (c) => {
	const z = await zugang(c);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	// Das Testkonto hat schon alle Rechte und würde den Link nur verbrauchen.
	if (z.testkonto) return c.json({ fehler: 'testkonto' }, 409);
	const d = await daten(c);
	const e = await suchen(c, d.code);
	if (e instanceof Response) return e;
	const als = alsAus(d.als);
	if (e.art === 'gruppe' && !als) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const schon = await db
		.prepare(
			`SELECT 1 FROM rollen WHERE zugang = ?1 AND art = ?2 AND gruppe = ?3
			UNION ALL SELECT 1 FROM anfragen WHERE zugang = ?1 AND art = ?2 AND gruppe = ?3`
		)
		.bind(z.id, e.art === 'person' ? e.rolle : als, e.gruppe)
		.first();
	if (schon) return c.json({ fehler: 'schon-dabei' }, 409);
	const s = einloesen(db, e, z.id, als ?? '', Date.now());
	const r = await db.batch([...(s.anspruch ? [s.anspruch] : []), s.danach]);
	return r.at(-1)!.meta.changes
		? c.json({ ok: true })
		: c.json({ fehler: 'einladung-ungueltig' }, 404);
});

type MitLeitung = MitPfeffer & { Variables: { ich: Zugang; rollen: Rolle[] } };
export const leitung = new Hono<MitLeitung>();
leitung.use('*', klein, mitPfeffer, async (c, next) => {
	const ich = await zugang(c as unknown as Context<MitPfeffer>);
	if (!ich) return c.json({ fehler: 'ausgeloggt' }, 401);
	const rollen = await rollenVon(c.env.DB, ich.id);
	if (!istLeitung(rollen)) return c.json({ fehler: 'kein-zutritt' }, 403);
	if (!ich.stark) return c.json({ fehler: 'zweiter-faktor' }, 403);
	c.set('ich', ich);
	c.set('rollen', rollen);
	return next();
});
const nein = (c: Context) => c.json({ fehler: 'kein-zutritt' }, 403);

const gruppenVon = async (c: Context<MitLeitung>) => {
	const r = await c.env.DB.prepare('SELECT id, name FROM gruppen WHERE raum = ?1 ORDER BY name')
		.bind(c.get('ich').raum)
		.all<{ id: string; name: string }>();
	return r.results.filter((g) => darfGruppe(c.get('rollen'), g.id));
};

/** Alles für die Seite „Einladen“, nur aus den Gruppen, für die diese Person zuständig ist. */
leitung.get('/', async (c) => {
	const db = c.env.DB;
	const { id, raum } = c.get('ich');
	const admin = istAdmin(c.get('rollen'));
	const gruppen = await gruppenVon(c);
	const ids = JSON.stringify(gruppen.map((g) => g.id));
	const [einladungen, anfragen, konten] = await Promise.all([
		db
			.prepare(
				`SELECT id, art, rolle, gruppe, fuer, bis FROM einladungen
				WHERE raum = ?1 AND ${GILT} AND (?3 OR von = ?4 OR (art = 'gruppe' AND gruppe IN (SELECT value FROM json_each(?5))))
				ORDER BY erstellt DESC LIMIT 300`
			)
			.bind(raum, Date.now(), admin ? 1 : 0, id, ids)
			.all(),
		db
			.prepare(
				`SELECT a.id, a.art, a.gruppe, a.erstellt, z.name, z.email FROM anfragen a
				JOIN zugaenge z ON z.id = a.zugang
				WHERE z.raum = ?1 AND a.gruppe IN (SELECT value FROM json_each(?2))
				ORDER BY a.erstellt LIMIT 300`
			)
			.bind(raum, ids)
			.all(),
		admin
			? db
					.prepare(
						`SELECT z.id, z.name, z.email, z.testkonto,
							(SELECT json_group_array(json_object('art', art, 'gruppe', gruppe)) FROM rollen WHERE zugang = z.id) AS rollen
						FROM zugaenge z WHERE z.raum = ?1 ORDER BY z.name LIMIT 1000`
					)
					.bind(raum)
					.all<{ id: string; name: string; email: string; testkonto: number; rollen: string }>()
			: null
	]);
	return c.json({
		admin,
		gruppen,
		einladungen: einladungen.results,
		anfragen: anfragen.results,
		konten:
			konten?.results.map((k) => ({
				...k,
				testkonto: !!k.testkonto,
				ich: k.id === id,
				rollen: JSON.parse(k.rollen) as Rolle[]
			})) ?? []
	});
});

/** Abgelaufenes und Verwendetes bleibt nicht liegen. */
const aufraeumen = (db: D1Database, jetzt: number) =>
	db.prepare('DELETE FROM einladungen WHERE bis <= ?1 OR einloesung IS NOT NULL').bind(jetzt);

leitung.post('/einladen', async (c) => {
	const d = await daten(c as unknown as Context<MitPfeffer>);
	const rolle = String(d.rolle) as RollenArt;
	const gruppe = typeof d.gruppe === 'string' ? d.gruppe : '';
	const fuer = d.fuer ? nameAus(d.fuer) : '';
	if (fuer === null) return c.json({ fehler: 'ungültig' }, 400);
	if (!darfEinladen(c.get('rollen'), rolle, gruppe)) return nein(c);
	if (gruppe && !(await gruppenVon(c)).some((g) => g.id === gruppe)) return nein(c);
	const db = c.env.DB;
	const { id: von, raum } = c.get('ich');
	const code = alsUrl(zufall(32));
	const jetzt = Date.now();
	const r = await db.batch([
		aufraeumen(db, jetzt),
		db
			.prepare(
				`INSERT INTO einladungen (id, raum, pruefwert, art, rolle, gruppe, fuer, von, erstellt, bis)
				SELECT ?1, ?2, ?3, 'person', ?4, ?5, ?6, ?7, ?8, ?9
				WHERE (SELECT count(*) FROM einladungen WHERE von = ?7) < ${EINLADUNGEN_HOECHSTENS}`
			)
			.bind(
				crypto.randomUUID(),
				raum,
				await wertVon(c.get('pfeffer'), code),
				rolle,
				gruppe,
				fuer,
				von,
				jetzt,
				jetzt + GUELTIG_MS
			)
	]);
	return r[1].meta.changes
		? c.json({ code, bis: jetzt + GUELTIG_MS })
		: c.json({ fehler: 'zu-viele-einladungen' }, 409);
});

/** Ein neuer Gruppen-Code ersetzt den alten sofort. */
leitung.post('/gruppencode', async (c) => {
	const { gruppe } = await daten(c as unknown as Context<MitPfeffer>);
	const g = (await gruppenVon(c)).find((x) => x.id === gruppe);
	if (!g) return nein(c);
	const db = c.env.DB;
	const { id: von, raum } = c.get('ich');
	const code = gruppenCode();
	const jetzt = Date.now();
	await db.batch([
		aufraeumen(db, jetzt),
		db
			.prepare("DELETE FROM einladungen WHERE raum = ?1 AND art = 'gruppe' AND gruppe = ?2")
			.bind(raum, g.id),
		db
			.prepare(
				`INSERT INTO einladungen (id, raum, pruefwert, art, gruppe, von, erstellt, bis)
				VALUES (?1, ?2, ?3, 'gruppe', ?4, ?5, ?6, ?7)`
			)
			.bind(
				crypto.randomUUID(),
				raum,
				await wertVon(c.get('pfeffer'), code),
				g.id,
				von,
				jetzt,
				jetzt + GUELTIG_MS
			)
	]);
	return c.json({ code: code.replace(/(.{5})(?=.)/g, '$1-'), bis: jetzt + GUELTIG_MS });
});

leitung.post('/zurueckziehen', async (c) => {
	const { id } = await daten(c as unknown as Context<MitPfeffer>);
	const db = c.env.DB;
	const e = await db
		.prepare('SELECT art, gruppe, von FROM einladungen WHERE id = ?1 AND raum = ?2')
		.bind(String(id), c.get('ich').raum)
		.first<{ art: string; gruppe: string; von: string }>();
	const rollen = c.get('rollen');
	const erlaubt =
		e &&
		(istAdmin(rollen) ||
			e.von === c.get('ich').id ||
			(e.art === 'gruppe' && darfGruppe(rollen, e.gruppe)));
	if (!erlaubt) return nein(c);
	await db.prepare('DELETE FROM einladungen WHERE id = ?1').bind(String(id)).run();
	return c.json({ ok: true });
});

/** Bestätigen gibt die Rolle. Ablehnen löscht ein Konto, das sonst nichts hat: Niemand braucht es. */
leitung.post('/anfrage', async (c) => {
	const d = await daten(c as unknown as Context<MitPfeffer>);
	const db = c.env.DB;
	const id = String(d.id);
	const a = await db
		.prepare(
			`SELECT a.zugang, a.gruppe FROM anfragen a JOIN zugaenge z ON z.id = a.zugang
			WHERE a.id = ?1 AND z.raum = ?2`
		)
		.bind(id, c.get('ich').raum)
		.first<{ zugang: string; gruppe: string }>();
	if (!a || !darfGruppe(c.get('rollen'), a.gruppe)) return nein(c);
	if (typeof d.annehmen !== 'boolean') return c.json({ fehler: 'ungültig' }, 400);
	const weg = db.prepare('DELETE FROM anfragen WHERE id = ?1').bind(id);
	await db.batch(
		d.annehmen
			? [
					db
						.prepare(
							`INSERT OR IGNORE INTO rollen (zugang, art, gruppe, erstellt)
							SELECT zugang, art, gruppe, ?2 FROM anfragen WHERE id = ?1`
						)
						.bind(id, Date.now()),
					weg
				]
			: [
					weg,
					db
						.prepare(
							`DELETE FROM zugaenge WHERE id = ?1 AND testkonto = 0
								AND NOT EXISTS (SELECT 1 FROM rollen WHERE zugang = ?1)
								AND NOT EXISTS (SELECT 1 FROM anfragen WHERE zugang = ?1)`
						)
						.bind(a.zugang)
				]
	);
	return c.json({ ok: true });
});

/** Konto löschen: nur der Admin, mit Passwort und Code. Sitzungen, Rollen und Passkeys gehen mit. */
leitung.post('/entfernen', async (c) => {
	if (!istAdmin(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>);
	if (r instanceof Response) return r;
	const weg = await c.env.DB.prepare(
		'DELETE FROM zugaenge WHERE id = ?1 AND raum = ?2 AND testkonto = 0 AND id <> ?3'
	)
		.bind(String(r.d.id), r.z.raum, r.z.id)
		.run();
	return weg.meta.changes ? c.json({ ok: true }) : nein(c);
});
