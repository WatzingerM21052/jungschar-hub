import type { D1Database } from '@cloudflare/workers-types';
import { Hono, type Context } from 'hono';
import { anschluss, EINLADUNG, versuchen, zuruecknehmen } from './bremse';
import type { App } from './index';
import { geburtstagForm, kindName } from './kinder';
import { tagVor } from './kindrechte';
import {
	daten as datenAus,
	emailForm,
	klein,
	passkeyGross,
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
import { protokoll, type C } from './mitKonto';
import { LINK_MS, linkWert } from './neues-passwort';
import { alsUrl } from './passkeys';
import {
	BETRIEB,
	darfEinladen,
	darfGruppe,
	ENTZOGEN,
	entzogenAus,
	entzogenVon,
	istAdmin,
	istLeitung,
	istUrsprung,
	istVerwaltung,
	leitungsrollenAus,
	rollenVon,
	type GlRecht,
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
export const nameAus = (n: unknown): string | null => {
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
	/** Gilt die Einladung für ein bestimmtes Kind? */
	kind: string | null;
	kindname: string;
	/** Mitglied ohne eingetragenes Geburtsdatum: Dann muss die Person es angeben. */
	datumFehlt: number;
	bis: number;
};
const GILT = 'einloesung IS NULL AND bis > ?2';
/** Seit dem Einladen kann das Kind gesperrt, in einer anderen Gruppe oder schon verbunden sein. */
const KIND_GILT = `((kind IS NULL AND rolle NOT IN ('eltern', 'jugend')) OR EXISTS (
	SELECT 1 FROM kinder k JOIN kind_gruppen kg ON kg.kind = k.id
	WHERE k.id = einladungen.kind AND k.raum = einladungen.raum AND k.status = 'aktiv'
		AND kg.gruppe = einladungen.gruppe AND (einladungen.rolle <> 'jugend'
			OR NOT EXISTS (SELECT 1 FROM kind_konten s WHERE s.kind = k.id AND s.art = 'selbst'))))`;

/** Rollen haben keinen eigenen Raum: Ein Link aus dem Testraum gäbe sonst Rechte im echten Betrieb. */
const gleicherRaum = (konto: string) =>
	`EXISTS (SELECT 1 FROM zugaenge z WHERE z.id = ${konto} AND z.raum = einladungen.raum)`;

/** Sucht hinter der Bremse. Unbekannt, abgelaufen und schon verwendet klingen gleich. */
async function suchen(c: Context<MitPfeffer>, eingabe: unknown): Promise<Gefunden | Response> {
	const db = c.env.DB;
	const jetzt = Date.now();
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const k = alsBase64(await c.get('pfeffer')('bremse', `einladung\n${ort}`));
	const warten = await versuchen(db, k, EINLADUNG, jetzt);
	if (warten) {
		const sekunden = Math.ceil(warten / 1000);
		return c.json({ fehler: 'warten', sekunden }, 429, {
			'Retry-After': String(sekunden)
		});
	}
	const code = codeAus(eingabe);
	const e =
		code &&
		(await db
			.prepare(
				`SELECT e.pruefwert, e.raum, e.art, e.rolle, e.gruppe, coalesce(g.name, '') AS gruppenname, e.bis,
					e.kind, coalesce(k.vorname, '') AS kindname,
					(e.rolle = 'jugend' AND k.geburtsdatum IS NULL) AS datumFehlt
				FROM einladungen e LEFT JOIN gruppen g ON g.id = e.gruppe LEFT JOIN kinder k ON k.id = e.kind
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
function einloesen(
	db: D1Database,
	e: Gefunden,
	wer: string,
	als: Als | null,
	kind: KindName,
	geburtsdatum: string | null,
	jetzt: number
) {
	const einloesung = crypto.randomUUID();
	if (e.art === 'person')
		return {
			anspruch: db
				.prepare(
					`UPDATE einladungen SET einloesung = ?3 WHERE pruefwert = ?1 AND ${GILT} AND ${KIND_GILT}`
				)
				.bind(e.pruefwert, jetzt, einloesung),
			quelle: 'FROM einladungen WHERE pruefwert = ?1 AND einloesung = ?2',
			werte: [e.pruefwert, einloesung] as const,
			datum: db
				.prepare(
					`UPDATE kinder SET geburtsdatum = ?3, stand = stand + 1
					WHERE ?3 IS NOT NULL AND ${DATUM_OFFEN}
						AND id = (SELECT kind FROM einladungen WHERE pruefwert = ?1 AND einloesung = ?2 AND rolle = 'jugend')`
				)
				.bind(e.pruefwert, einloesung, geburtsdatum),
			danach: db
				.prepare(
					e.kind
						? `INSERT OR IGNORE INTO kind_konten (kind, zugang, art, erstellt)
							SELECT kind, ?3, CASE rolle WHEN 'jugend' THEN 'selbst' ELSE 'eltern' END, ?4
							FROM einladungen WHERE pruefwert = ?1 AND einloesung = ?2 AND ${gleicherRaum('?3')}`
						: `INSERT OR IGNORE INTO rollen (zugang, art, gruppe, erstellt)
							SELECT ?3, rolle, gruppe, ?4 FROM einladungen
							WHERE pruefwert = ?1 AND einloesung = ?2 AND ${gleicherRaum('?3')}`
				)
				.bind(e.pruefwert, einloesung, wer, jetzt)
		};
	const platz = `(SELECT count(*) FROM anfragen WHERE gruppe = einladungen.gruppe) < ${ANFRAGEN_HOECHSTENS}`;
	return {
		anspruch: null,
		datum: null,
		quelle: `FROM einladungen WHERE pruefwert = ?1 AND ${GILT} AND ${platz}`,
		werte: [e.pruefwert, jetzt] as const,
		danach: db
			.prepare(
				`INSERT OR IGNORE INTO anfragen (id, zugang, art, gruppe, erstellt, vorname, nachname, geburtsdatum)
				SELECT ?3, ?4, ?5, gruppe, ?2, ?6, ?7, ?8 FROM einladungen
				WHERE pruefwert = ?1 AND ${GILT} AND ${platz}
					AND ${gleicherRaum('?4')}`
			)
			.bind(
				e.pruefwert,
				jetzt,
				crypto.randomUUID(),
				wer,
				als,
				kind.vorname,
				kind.nachname,
				geburtsdatum
			)
	};
}
/** Direkt nach `danach`: steht nur im Protokoll, wenn das Einlösen gelungen ist. */
const eingeloest = (db: D1Database, e: Gefunden, wer: string, jetzt: number) =>
	db
		.prepare(
			`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, gruppe)
			SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE changes() > 0`
		)
		.bind(
			crypto.randomUUID(),
			e.raum,
			wer,
			e.kind
				? 'einladung-eingeloest'
				: e.art === 'person'
					? 'leitung-beigetreten'
					: 'anfrage-gestellt',
			e.kind ?? '',
			jetzt,
			e.gruppe
		);
/** Mit Gruppen-Code sagt die Person selbst, ob sie Elternteil oder ab 14 selbst dabei ist. */
type Als = 'eltern' | 'jugend';
const alsAus = (x: unknown): Als | null => (x === 'eltern' || x === 'jugend' ? x : null);
type KindName = { vorname: string; nachname: string };
/** Beim Gruppen-Code gehört dazu, um wen es geht. Die Leitung ordnet danach zu, nie der Server. */
const kindAus = (d: Record<string, unknown>): KindName | null => {
	const [vorname, nachname] = [kindName(d.vorname), kindName(d.nachname)];
	return vorname && nachname ? { vorname, nachname } : null;
};
/**
 * Das Geburtsdatum trägt ein Mitglied nur ein, solange keines da ist und keine
 * Eltern verbunden sind: Mit „18“ könnte es sie sonst aussperren (Entscheidung 0011).
 */
const DATUM_OFFEN = `geburtsdatum IS NULL
	AND NOT EXISTS (SELECT 1 FROM kind_konten x WHERE x.kind = kinder.id AND x.art = 'eltern')`;
/**
 * Wer sich selbst als Mitglied meldet, muss mindestens 14 sein. Eltern fragen
 * wir nicht nach dem Alter. `null`: hier nicht nötig.
 */
function geburtstagAus(
	e: Gefunden,
	als: Als | null,
	d: Record<string, unknown>
): string | null | 'ungültig' | 'zu-jung' {
	if (!(e.art === 'gruppe' ? als === 'jugend' : e.datumFehlt)) return null;
	const tag = geburtstagForm(d.geburtsdatum);
	if (!tag) return 'ungültig';
	return tag > tagVor(14) ? 'zu-jung' : tag;
}
const OHNE_KIND: KindName = { vorname: '', nachname: '' };

export const einladung = new Hono<MitPfeffer>();
einladung.use('*', klein, mitPfeffer);

einladung.post('/ansehen', async (c) => {
	const e = await suchen(c, (await daten(c)).code);
	if (e instanceof Response) return e;
	const { art, rolle, gruppenname, kindname, datumFehlt, bis } = e;
	return c.json({
		art,
		rolle,
		gruppenname,
		kindname,
		datumFehlt: !!datumFehlt,
		bis,
		testbereich: e.raum !== BETRIEB
	});
});

einladung.post('/registrieren', async (c) => {
	const d = await daten(c);
	const email = emailForm(d.email);
	const name = nameAus(d.name);
	const salz = ausBase64(d.salz, SALZ_BYTES);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	const als = alsAus(d.als);
	const kind = kindAus(d);
	if (!email || !name || !salz || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const e = await suchen(c, d.code);
	if (e instanceof Response) return e;
	if (e.art === 'gruppe' && !(als && kind)) return c.json({ fehler: 'ungültig' }, 400);
	const tag = geburtstagAus(e, als, d);
	if (tag === 'ungültig') return c.json({ fehler: tag }, 400);
	if (tag === 'zu-jung') return c.json({ fehler: tag }, 409);

	const db = c.env.DB;
	const vergeben = () => db.prepare('SELECT 1 FROM zugaenge WHERE email = ?1').bind(email).first();
	if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
	const jetzt = Date.now();
	const id = crypto.randomUUID();
	const wert = alsBase64(await pruefwert(c.get('pfeffer'), id, schluessel));
	const s = einloesen(db, e, id, als, kind ?? OHNE_KIND, tag, jetzt);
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
		await db.batch([
			...(s.anspruch ? [s.anspruch] : []),
			konto,
			...(s.datum ? [s.datum] : []),
			s.danach,
			eingeloest(db, e, id, jetzt)
		]);
	} catch (fehler) {
		if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
		throw fehler;
	}
	const da = await db.prepare('SELECT 1 FROM zugaenge WHERE id = ?1').bind(id).first();
	if (!da) return c.json({ fehler: 'einladung-ungueltig' }, 404);
	await sitzungBeginnen(c as unknown as Context<App>, id, false);
	return c.json({ email, testkonto: false });
});

/** Wer zur Verwaltung kommt, fängt mit allen Rechten an, auch falls die Person später wieder nur eine Gruppe leitet. */
const wiederAlles = (db: D1Database, zugang: string) =>
	db
		.prepare(
			`DELETE FROM entzogene_rechte WHERE zugang = ?1 AND EXISTS (
				SELECT 1 FROM rollen WHERE zugang = ?1 AND art IN ('admin', 'verantwortlich'))`
		)
		.bind(zugang);

/** Wer schon ein Konto hat, bekommt die Rolle dazu, z. B. für ein zweites Kind. */
einladung.post('/annehmen', async (c) => {
	const z = await zugang(c);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	// Das Testkonto hat schon alle Rechte und würde den Link nur verbrauchen.
	if (z.testkonto) return c.json({ fehler: 'testkonto' }, 409);
	const d = await daten(c);
	const e = await suchen(c, d.code);
	if (e instanceof Response) return e;
	// Vor dem Einlösen: Der Link bleibt für die richtige Person gültig.
	if (e.raum !== z.raum) return c.json({ fehler: 'anderer-bereich' }, 409);
	const als = alsAus(d.als);
	const kind = kindAus(d);
	if (e.art === 'gruppe' && !(als && kind)) return c.json({ fehler: 'ungültig' }, 400);
	const tag = geburtstagAus(e, als, d);
	if (tag === 'ungültig') return c.json({ fehler: tag }, 400);
	if (tag === 'zu-jung') return c.json({ fehler: tag }, 409);
	const db = c.env.DB;
	const schon = await db
		.prepare(
			e.kind
				? 'SELECT 1 FROM kind_konten WHERE zugang = ?1 AND kind = ?2'
				: e.art === 'person'
					? 'SELECT 1 FROM rollen WHERE zugang = ?1 AND art = ?2 AND gruppe = ?3'
					: `SELECT 1 FROM anfragen
						WHERE zugang = ?1 AND art = ?2 AND gruppe = ?3 AND vorname = ?4 AND nachname = ?5`
		)
		.bind(
			...(e.kind
				? [z.id, e.kind]
				: e.art === 'person'
					? [z.id, e.rolle, e.gruppe]
					: [z.id, als, e.gruppe, kind!.vorname, kind!.nachname])
		)
		.first();
	if (schon) return c.json({ fehler: 'schon-dabei' }, 409);
	const s = einloesen(db, e, z.id, als, kind ?? OHNE_KIND, tag, Date.now());
	const r = await db.batch([
		...(s.anspruch ? [s.anspruch] : []),
		...(s.datum ? [s.datum] : []),
		s.danach,
		eingeloest(db, e, z.id, Date.now()),
		wiederAlles(db, z.id)
	]);
	return r.at(-3)!.meta.changes
		? c.json({ ok: true })
		: c.json({ fehler: 'einladung-ungueltig' }, 404);
});

type MitLeitung = MitPfeffer & {
	Variables: { ich: Zugang; rollen: Rolle[]; entzogen: GlRecht[] };
};
export const leitung = new Hono<MitLeitung>();
leitung.use('*', passkeyGross, mitPfeffer, async (c, next) => {
	const ich = await zugang(c as unknown as Context<MitPfeffer>);
	if (!ich) return c.json({ fehler: 'ausgeloggt' }, 401);
	const rollen = await rollenVon(c.env.DB, ich.id);
	if (!istLeitung(rollen)) return c.json({ fehler: 'kein-zutritt' }, 403);
	if (!ich.stark) return c.json({ fehler: 'zweiter-faktor' }, 403);
	c.set('ich', ich);
	c.set('rollen', rollen);
	c.set('entzogen', await entzogenVon(c.env.DB, ich.id));
	return next();
});
const nein = (c: Context) => c.json({ fehler: 'kein-zutritt' }, 403);
/** Familien einladen und aufnehmen: Das kann der Admin einer Gruppenleitung wegnehmen (Entscheidung 0035). */
const darfAufnehmen = (c: Context<MitLeitung>) => !c.get('entzogen').includes('aufnehmen');

const gruppenVon = async (c: Context<MitLeitung>) => {
	const r = await c.env.DB.prepare('SELECT id, name FROM gruppen WHERE raum = ?1 ORDER BY name')
		.bind(c.get('ich').raum)
		.all<{ id: string; name: string }>();
	return r.results.filter((g) => darfGruppe(c.get('rollen'), g.id));
};

/** Passkey oder eingeschaltete Code-App: ohne das gäbe es kein Admin-Konto (`z` ist das Konto). */
const GESCHUETZT = `(EXISTS (SELECT 1 FROM passkeys WHERE zugang = z.id)
	OR EXISTS (SELECT 1 FROM zweite_faktoren WHERE zugang = z.id AND aktiv_seit IS NOT NULL))`;

const hatRolle = (konto: string, ...arten: RollenArt[]) =>
	`EXISTS (SELECT 1 FROM rollen WHERE zugang = ${konto} AND art IN (${arten.map((a) => `'${a}'`).join(', ')}))`;
const ursprung = (konto: string) =>
	`EXISTS (SELECT 1 FROM rollen WHERE zugang = ${konto} AND ursprung = 1)`;
/**
 * Darf `wer` das Konto `ziel` anfassen (Entscheidung 0021)? Beide sind Platzhalter
 * im SQL. Einen Ursprungs-Admin nie, andere Admins nur ein Ursprungs-Admin. Steht
 * in jeder Änderung selbst, damit auch gleichzeitige Anfragen daran scheitern.
 */
const darfAnfassen = (ziel: string, wer: string) =>
	`(${hatRolle(wer, 'admin')} AND NOT ${ursprung(ziel)} AND (${ursprung(wer)} OR NOT ${hatRolle(ziel, 'admin')}))`;

/** Alles für die Seite „Einladen“, nur aus den Gruppen, für die diese Person zuständig ist. */
leitung.get('/', async (c) => {
	const db = c.env.DB;
	const { id, raum } = c.get('ich');
	const admin = istAdmin(c.get('rollen'));
	const verwaltet = istVerwaltung(c.get('rollen'));
	const gruppen = await gruppenVon(c);
	const ids = JSON.stringify(gruppen.map((g) => g.id));
	const [einladungen, anfragen, konten] = await Promise.all([
		db
			.prepare(
				`SELECT id, art, rolle, gruppe, fuer, bis,
					coalesce((SELECT vorname || ' ' || nachname FROM kinder WHERE id = kind), '') AS kindname
				FROM einladungen WHERE raum = ?1 AND ${GILT} AND (?3 OR von = ?4 OR (art = 'gruppe' AND gruppe IN (SELECT value FROM json_each(?5))))
				ORDER BY erstellt DESC LIMIT 300`
			)
			.bind(raum, Date.now(), admin ? 1 : 0, id, ids)
			.all(),
		db
			.prepare(
				`SELECT a.id, a.art, a.gruppe, a.erstellt, a.vorname, a.nachname, a.geburtsdatum, z.name, z.email FROM anfragen a
				JOIN zugaenge z ON z.id = a.zugang
				WHERE z.raum = ?1 AND a.gruppe IN (SELECT value FROM json_each(?2))
				ORDER BY a.erstellt LIMIT 300`
			)
			.bind(raum, ids)
			.all(),
		verwaltet
			? db
					.prepare(
						`SELECT z.id, z.name, z.email, z.testkonto, ${GESCHUETZT} AS geschuetzt,
							(SELECT json_group_array(json_object('art', art, 'gruppe', gruppe)) FROM rollen WHERE zugang = z.id) AS rollen,
							${ENTZOGEN('z.id')} AS entzogen, ${ursprung('z.id')} AS ursprung,
							(SELECT json_group_array(k.vorname) FROM kind_konten kk JOIN kinder k ON k.id = kk.kind AND k.weg_am IS NULL WHERE kk.zugang = z.id) AS kinder
						FROM zugaenge z WHERE z.raum = ?1
							AND (?2 OR EXISTS (SELECT 1 FROM rollen WHERE zugang = z.id AND art IN ('admin', 'verantwortlich', 'gl', 'minis')))
						ORDER BY z.name LIMIT 1000`
					)
					.bind(raum, admin ? 1 : 0)
					.all<{
						id: string;
						name: string;
						email: string;
						testkonto: number;
						geschuetzt: number;
						rollen: string;
						entzogen: string;
						ursprung: number;
						kinder: string;
					}>()
			: null
	]);
	return c.json({
		admin,
		verwaltet,
		ursprung: istUrsprung(c.get('rollen')),
		entzogen: c.get('entzogen'),
		gruppen,
		einladungen: einladungen.results,
		anfragen: anfragen.results,
		konten:
			konten?.results.map((k) => ({
				...k,
				testkonto: !!k.testkonto,
				geschuetzt: !!k.geschuetzt,
				ursprung: !!k.ursprung,
				entzogen: JSON.parse(k.entzogen) as GlRecht[],
				ich: k.id === id,
				// Verantwortliche sehen, wer mitleitet. Adresse und Familie gehen nur den Admin etwas an.
				email: admin ? k.email : '',
				rollen: (JSON.parse(k.rollen) as Rolle[]).filter((x) => admin || istLeitung([x])),
				kinder: admin ? (JSON.parse(k.kinder) as string[]) : []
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
	const kind = d.kind === undefined ? null : String(d.kind);
	const familie = rolle === 'eltern' || rolle === 'jugend';
	if (familie && !darfAufnehmen(c)) return nein(c);
	// Ohne Kind gäbe es nur eine Rolle, die nichts öffnet (Entscheidung 0011).
	if (familie && kind === null) return c.json({ fehler: 'kind-waehlen' }, 409);
	if (kind !== null) {
		const k =
			familie &&
			(await db
				.prepare(
					`SELECT k.geburtsdatum FROM kinder k JOIN kind_gruppen kg ON kg.kind = k.id
					WHERE k.id = ?1 AND k.raum = ?2 AND k.status = 'aktiv' AND kg.gruppe = ?3`
				)
				.bind(kind, raum, gruppe)
				.first<{ geburtsdatum: string | null }>());
		if (!k) return nein(c);
		if (rolle === 'jugend' && k.geburtsdatum && k.geburtsdatum > tagVor(14))
			return c.json({ fehler: 'zu-jung' }, 409);
	}
	const code = alsUrl(zufall(32));
	const jetzt = Date.now();
	const r = await db.batch([
		aufraeumen(db, jetzt),
		db
			.prepare(
				`INSERT INTO einladungen (id, raum, pruefwert, art, rolle, gruppe, fuer, von, erstellt, bis, kind)
				SELECT ?1, ?2, ?3, 'person', ?4, ?5, ?6, ?7, ?8, ?9, ?10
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
				jetzt + GUELTIG_MS,
				kind
			),
		protokoll(c as unknown as C, kind ? 'einladung-erstellt' : 'leitung-eingeladen', kind ?? '', {
			gruppe
		})
	]);
	return r[1].meta.changes
		? c.json({ code, bis: jetzt + GUELTIG_MS })
		: c.json({ fehler: 'zu-viele-einladungen' }, 409);
});

/** Ein neuer Gruppen-Code ersetzt den alten sofort. */
leitung.post('/gruppencode', async (c) => {
	const { gruppe } = await daten(c as unknown as Context<MitPfeffer>);
	const g = (await gruppenVon(c)).find((x) => x.id === gruppe);
	if (!g || !darfAufnehmen(c)) return nein(c);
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
			),
		protokoll(c as unknown as C, 'gruppencode-erstellt', '', { gruppe: g.id })
	]);
	return c.json({
		code: code.replace(/(.{5})(?=.)/g, '$1-'),
		bis: jetzt + GUELTIG_MS
	});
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
	await db.batch([
		db.prepare('DELETE FROM einladungen WHERE id = ?1').bind(String(id)),
		protokoll(c as unknown as C, 'einladung-zurueckgezogen', '', {
			gruppe: e.gruppe
		})
	]);
	return c.json({ ok: true });
});

/**
 * Bestätigen verbindet das Konto mit einem Kind: mit einem, das die Leitung aus
 * ihrer Gruppe auswählt, sonst wird es neu angelegt. Ablehnen löscht ein Konto,
 * das sonst nichts hat: Niemand braucht es.
 */
leitung.post('/anfrage', async (c) => {
	const d = await daten(c as unknown as Context<MitPfeffer>);
	const db = c.env.DB;
	const id = String(d.id);
	const { raum } = c.get('ich');
	const a = await db
		.prepare(
			`SELECT a.zugang, a.art, a.gruppe, a.vorname FROM anfragen a JOIN zugaenge z ON z.id = a.zugang
			WHERE a.id = ?1 AND z.raum = ?2`
		)
		.bind(id, raum)
		.first<{ zugang: string; art: Als; gruppe: string; vorname: string }>();
	if (!a || !darfGruppe(c.get('rollen'), a.gruppe) || !darfAufnehmen(c)) return nein(c);
	if (typeof d.annehmen !== 'boolean') return c.json({ fehler: 'ungültig' }, 400);
	const weg = db.prepare('DELETE FROM anfragen WHERE id = ?1').bind(id);
	if (!d.annehmen) {
		await db.batch([
			weg,
			protokoll(c as unknown as C, 'anmeldung-abgelehnt', '', {
				gruppe: a.gruppe
			}),
			db
				.prepare(
					`DELETE FROM zugaenge WHERE id = ?1 AND testkonto = 0
						AND NOT EXISTS (SELECT 1 FROM rollen WHERE zugang = ?1)
						AND NOT EXISTS (SELECT 1 FROM kind_konten WHERE zugang = ?1)
						AND NOT EXISTS (SELECT 1 FROM anfragen WHERE zugang = ?1)`
				)
				.bind(a.zugang)
		]);
		return c.json({ ok: true });
	}
	const jetzt = Date.now();
	const kind = d.kind === undefined ? crypto.randomUUID() : String(d.kind);
	if (d.kind !== undefined) {
		const k = await db
			.prepare(
				`SELECT k.geburtsdatum, EXISTS (SELECT 1 FROM kind_konten s WHERE s.kind = k.id AND s.art = 'selbst') AS selbst
				FROM kinder k JOIN kind_gruppen kg ON kg.kind = k.id
				WHERE k.id = ?1 AND k.raum = ?2 AND k.status = 'aktiv' AND kg.gruppe = ?3`
			)
			.bind(kind, raum, a.gruppe)
			.first<{ geburtsdatum: string | null; selbst: number }>();
		if (!k) return nein(c);
		if (a.art === 'jugend' && k.selbst) return c.json({ fehler: 'schon-verbunden' }, 409);
		if (a.art === 'jugend' && k.geburtsdatum && k.geburtsdatum > tagVor(14))
			return c.json({ fehler: 'zu-jung' }, 409);
	} else if (!a.vorname) return c.json({ fehler: 'kind-waehlen' }, 409);
	// Alles hängt an der Anfrage: Beantworten zwei sie gleichzeitig, entsteht nur ein Kind.
	const neu =
		d.kind === undefined
			? [
					db
						.prepare(
							`INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, erstellt)
							SELECT ?2, ?3, vorname, nachname, geburtsdatum, ?4 FROM anfragen WHERE id = ?1`
						)
						.bind(id, kind, raum, jetzt),
					db
						.prepare(
							`INSERT INTO kind_gruppen (kind, gruppe) SELECT ?2, gruppe FROM anfragen WHERE id = ?1`
						)
						.bind(id, kind)
				]
			: [
					db
						.prepare(
							`UPDATE kinder SET geburtsdatum = (SELECT geburtsdatum FROM anfragen WHERE id = ?1), stand = stand + 1
							WHERE id = ?2 AND ${DATUM_OFFEN}
								AND EXISTS (SELECT 1 FROM anfragen WHERE id = ?1 AND geburtsdatum IS NOT NULL)`
						)
						.bind(id, kind)
				];
	await db.batch([
		...neu,
		db
			.prepare(
				`INSERT OR IGNORE INTO kind_konten (kind, zugang, art, erstellt)
				SELECT ?2, zugang, CASE art WHEN 'jugend' THEN 'selbst' ELSE 'eltern' END, ?3
				FROM anfragen WHERE id = ?1`
			)
			.bind(id, kind, jetzt),
		db
			.prepare(
				`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am)
				SELECT ?2, ?3, ?4, 'anmeldung-bestaetigt', ?5, ?6 FROM anfragen WHERE id = ?1`
			)
			.bind(id, crypto.randomUUID(), raum, c.get('ich').id, kind, jetzt),
		weg
	]);
	return c.json({ ok: true, kind });
});

/** Link für ein vergessenes Passwort: nur der Admin, nie für sich selbst. Ein neuer ersetzt den alten. */
leitung.post('/passwort-link', async (c) => {
	if (!istAdmin(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'passwort-link');
	if (r instanceof Response) return r;
	const db = c.env.DB;
	const code = alsUrl(zufall(32));
	const jetzt = Date.now();
	const bis = jetzt + LINK_MS;
	const [, neu] = await db.batch([
		db.prepare('DELETE FROM passwort_links WHERE bis <= ?1').bind(jetzt),
		db
			.prepare(
				`INSERT INTO passwort_links (zugang, pruefwert, von, bis)
				SELECT id, ?3, ?4, ?5 FROM zugaenge WHERE id = ?1 AND raum = ?2 AND id <> ?4 AND ${darfAnfassen('?1', '?4')}
				ON CONFLICT (zugang) DO UPDATE SET pruefwert = excluded.pruefwert, von = excluded.von, bis = excluded.bis`
			)
			.bind(String(r.d.id), r.z.raum, await linkWert(c.get('pfeffer'), code), r.z.id, bis),
		db
			.prepare(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT ?1, raum, id, ?4, 'link-erstellt', ?5 FROM zugaenge
					WHERE id = ?2 AND raum = ?3 AND id <> ?4 AND ${darfAnfassen('?2', '?4')}`
			)
			.bind(crypto.randomUUID(), String(r.d.id), r.z.raum, r.z.id, jetzt)
	]);
	return neu.meta.changes ? c.json({ code, bis }) : nein(c);
});

/** Admin-Rechte gibt und nimmt nur ein Ursprungs-Admin. `?3` ist, wer es tut, und muss es noch sein. */
const NOCH_URSPRUNG = ursprung('?3');
const protokollZeile = `INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
	SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0`;

/** Admin-Rechte geben oder nehmen (Entscheidungen 0014 und 0021), nie sich selbst und nie über Bereiche hinweg. */
leitung.post('/admin', async (c) => {
	if (!istUrsprung(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'admin-rolle');
	if (r instanceof Response) return r;
	const { an } = r.d;
	if (typeof an !== 'boolean') return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const id = String(r.d.id);
	const ziel = await db
		.prepare(
			`SELECT ${GESCHUETZT} AS geschuetzt, ${hatRolle('z.id', 'verantwortlich')} AS verantwortlich
			FROM zugaenge z WHERE id = ?1 AND raum = ?2 AND testkonto = 0 AND id <> ?3 AND NOT ${ursprung('z.id')}`
		)
		.bind(id, r.z.raum, r.z.id)
		.first<{ geschuetzt: number; verantwortlich: number }>();
	if (!ziel) return nein(c);
	if (an && !ziel.verantwortlich) return nein(c);
	if (an && !ziel.geschuetzt) return c.json({ fehler: 'konto-ungeschuetzt' }, 409);
	const jetzt = Date.now();
	const aktion = an ? 'admin-gegeben' : 'admin-entzogen';
	const eintrag = crypto.randomUUID();
	const [neu] = await db.batch([
		an
			? db
					.prepare(
						`INSERT OR IGNORE INTO rollen (zugang, art, erstellt)
						SELECT z.id, 'admin', ?4 FROM zugaenge z WHERE z.id = ?1 AND z.raum = ?2
							AND ${GESCHUETZT} AND ${hatRolle('?1', 'verantwortlich')} AND ${NOCH_URSPRUNG}`
					)
					.bind(id, r.z.raum, r.z.id, jetzt)
			: db
					.prepare(
						`DELETE FROM rollen WHERE zugang = ?1 AND art = 'admin' AND ursprung = 0
							AND ?2 = (SELECT raum FROM zugaenge WHERE id = ?1) AND ${NOCH_URSPRUNG}`
					)
					.bind(id, r.z.raum, r.z.id),
		// Ab hier zählt `changes()` nicht mehr die Rolle.
		db.prepare(protokollZeile).bind(eintrag, r.z.raum, id, r.z.id, aktion, jetzt),
		// Wer nur Admin war, bleibt Verantwortliche*r und steht nicht plötzlich ohne Rolle da.
		db
			.prepare(
				`INSERT OR IGNORE INTO rollen (zugang, art, erstellt)
				SELECT ?1, 'verantwortlich', ?3 FROM konto_protokoll WHERE id = ?2 AND aktion = 'admin-entzogen'`
			)
			.bind(id, eintrag, jetzt),
		// Einen Link für dieses Konto könnte noch jemand haben, der es jetzt nicht mehr anfassen darf.
		db
			.prepare(
				'DELETE FROM passwort_links WHERE zugang = ?1 AND EXISTS (SELECT 1 FROM konto_protokoll WHERE id = ?2)'
			)
			.bind(id, eintrag),
		// Was nur ein Admin ausstellen darf, gilt ohne Adminrechte nicht weiter.
		db
			.prepare(`DELETE FROM passwort_links WHERE von = ?1 AND NOT ${hatRolle('?1', 'admin')}`)
			.bind(id),
		db
			.prepare(
				`DELETE FROM einladungen WHERE von = ?1 AND einloesung IS NULL
					AND rolle IN ('verantwortlich', 'gl', 'minis') AND NOT ${hatRolle('?1', 'admin')}`
			)
			.bind(id)
	]);
	return neu.meta.changes ? c.json({ ok: true }) : nein(c);
});

/**
 * Einen anderen Admin zum Ursprungs-Admin machen: zusätzlich oder statt einem
 * selbst. Niemand nimmt die Rolle einem anderen, darum bleibt immer einer.
 */
leitung.post('/ursprung', async (c) => {
	if (!istUrsprung(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'ursprung');
	if (r instanceof Response) return r;
	const { modus } = r.d;
	if (modus !== 'zusaetzlich' && modus !== 'ersetzen') return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const id = String(r.d.id);
	const eintrag = crypto.randomUUID();
	const aktion = modus === 'ersetzen' ? 'ursprung-weitergegeben' : 'ursprung-hinzugefuegt';
	const gelungen = 'EXISTS (SELECT 1 FROM konto_protokoll WHERE id = ?2)';
	const [neu] = await db.batch([
		db
			.prepare(
				`UPDATE rollen SET ursprung = 1 WHERE zugang = ?1 AND art = 'admin' AND ursprung = 0
					AND EXISTS (SELECT 1 FROM zugaenge z WHERE z.id = ?1 AND z.raum = ?2 AND ${GESCHUETZT})
					AND ${NOCH_URSPRUNG}`
			)
			.bind(id, r.z.raum, r.z.id),
		db.prepare(protokollZeile).bind(eintrag, r.z.raum, id, r.z.id, aktion, Date.now()),
		...(modus === 'ersetzen'
			? [
					db
						.prepare(`UPDATE rollen SET ursprung = 0 WHERE zugang = ?1 AND ${gelungen}`)
						.bind(r.z.id, eintrag)
				]
			: []),
		db.prepare(`DELETE FROM passwort_links WHERE zugang = ?1 AND ${gelungen}`).bind(id, eintrag)
	]);
	return neu.meta.changes ? c.json({ ok: true }) : nein(c);
});

/** Die eigene Ursprungs-Rolle abgeben und normaler Admin bleiben: nur, wenn noch einer da ist. */
leitung.post('/ursprung/abgeben', async (c) => {
	if (!istUrsprung(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'ursprung');
	if (r instanceof Response) return r;
	const db = c.env.DB;
	const [weg] = await db.batch([
		db
			.prepare(
				`UPDATE rollen SET ursprung = 0 WHERE zugang = ?1 AND ursprung = 1 AND EXISTS (
					SELECT 1 FROM rollen a JOIN zugaenge z ON z.id = a.zugang
					WHERE a.ursprung = 1 AND a.zugang <> ?1 AND z.raum = ?2)`
			)
			.bind(r.z.id, r.z.raum),
		db
			.prepare(protokollZeile)
			.bind(crypto.randomUUID(), r.z.raum, r.z.id, r.z.id, 'ursprung-abgegeben', Date.now())
	]);
	return weg.meta.changes ? c.json({ ok: true }) : c.json({ fehler: 'letzter-ursprung' }, 409);
});

const LEITUNGSROLLE = "art IN ('verantwortlich', 'gl', 'minis')";
/**
 * Verantwortliche ändern nur, wer schon mitleitet und nicht selbst verantwortlich
 * ist, und machen niemanden dazu. Bei sich selbst ändert ein Admin nur Gruppen und
 * Minis: Sonst könnte ein Ursprungs-Admin nie eine Gruppe leiten.
 * `?1` Ziel, `?2` neue Rollen, `?3` wer es tut.
 */
const DARF_ROLLEN = `(${darfAnfassen('?1', '?3')}
	OR (?1 = ?3 AND ${hatRolle('?3', 'admin')} AND ${hatRolle('?1', 'verantwortlich')} =
		EXISTS (SELECT 1 FROM json_each(?2) WHERE value ->> '$.art' = 'verantwortlich'))
	OR (${hatRolle('?3', 'verantwortlich')}
	AND ${hatRolle('?1', 'gl', 'minis')} AND NOT ${hatRolle('?1', 'admin', 'verantwortlich')}
	AND NOT EXISTS (SELECT 1 FROM json_each(?2) WHERE value ->> '$.art' = 'verantwortlich')))`;

/**
 * Leitungsrollen eines bestehenden Kontos setzen. Familien- und Admin-Rollen
 * bleiben, wie sie sind.
 */
leitung.post('/rollen', async (c) => {
	if (!istVerwaltung(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'rollen-setzen');
	if (r instanceof Response) return r;
	const rollen = leitungsrollenAus(r.d.rollen);
	if (!rollen) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const id = String(r.d.id);
	const liste = JSON.stringify(rollen);
	const gruppen = JSON.stringify(rollen.flatMap((x) => x.gruppe || []));
	const ziel = await db
		.prepare(
			`SELECT (SELECT count(*) FROM gruppen WHERE raum = ?4 AND id IN (SELECT value FROM json_each(?5))) AS gruppen
			FROM zugaenge WHERE id = ?1 AND raum = ?4 AND testkonto = 0 AND ${DARF_ROLLEN}`
		)
		.bind(id, liste, r.z.id, r.z.raum, gruppen)
		.first<{ gruppen: number }>();
	if (!ziel || ziel.gruppen !== rollen.filter((x) => x.gruppe).length) return nein(c);
	const jetzt = Date.now();
	await db.batch([
		// Zuerst das Protokoll: Danach ist nicht mehr zu sehen, ob sich etwas ändert.
		db
			.prepare(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT ?4, ?5, ?1, ?3, 'rollen-geaendert', ?6 WHERE ${DARF_ROLLEN} AND EXISTS (
					SELECT art, gruppe FROM (
						SELECT art, gruppe FROM rollen WHERE zugang = ?1 AND ${LEITUNGSROLLE}
						UNION ALL SELECT value ->> '$.art', value ->> '$.gruppe' FROM json_each(?2)
					) GROUP BY art, gruppe HAVING count(*) = 1)`
			)
			.bind(id, liste, r.z.id, crypto.randomUUID(), r.z.raum, jetzt),
		// Erst dazugeben, dann wegnehmen: `DARF_ROLLEN` verlangt, dass die Person noch mitleitet.
		db
			.prepare(
				`INSERT OR IGNORE INTO rollen (zugang, art, gruppe, erstellt)
				SELECT z.id, e.value ->> '$.art', e.value ->> '$.gruppe', ?4 FROM json_each(?2) e
				JOIN zugaenge z ON z.id = ?1 WHERE ${DARF_ROLLEN}`
			)
			.bind(id, liste, r.z.id, jetzt),
		db
			.prepare(
				`DELETE FROM rollen WHERE zugang = ?1 AND ${LEITUNGSROLLE} AND ${DARF_ROLLEN}
					AND (art, gruppe) NOT IN (SELECT value ->> '$.art', value ->> '$.gruppe' FROM json_each(?2))`
			)
			.bind(id, liste, r.z.id),
		// Einladungen in Gruppen, die jemand nicht mehr leitet, gelten nicht weiter.
		db
			.prepare(
				`DELETE FROM einladungen WHERE von = ?1 AND einloesung IS NULL AND NOT EXISTS (
					SELECT 1 FROM rollen r WHERE r.zugang = ?1 AND (r.art IN ('admin', 'verantwortlich')
						OR (r.art = 'gl' AND r.gruppe = einladungen.gruppe)))`
			)
			.bind(id),
		wiederAlles(db, id)
	]);
	return c.json({ ok: true });
});

/** `?1` Ziel, `?3` wer es tut. Nur bei reinen Gruppenleitungen, damit nie beim eigenen Konto. */
const DARF_RECHTE = `(${darfAnfassen('?1', '?3')} AND ${hatRolle('?1', 'gl')}
	AND NOT ${hatRolle('?1', 'admin', 'verantwortlich')})`;

/** Einer Gruppenleitung einzelne Rechte nehmen oder zurückgeben: nur der Admin (Entscheidung 0035). */
leitung.post('/rechte', async (c) => {
	if (!istAdmin(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'rechte-setzen');
	if (r instanceof Response) return r;
	const entzogen = entzogenAus(r.d.entzogen);
	if (!entzogen) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const id = String(r.d.id);
	const liste = JSON.stringify(entzogen);
	const ziel = await db
		.prepare(
			`SELECT 1 FROM zugaenge WHERE id = ?1 AND raum = ?2 AND testkonto = 0 AND ${DARF_RECHTE}`
		)
		.bind(id, r.z.raum, r.z.id)
		.first();
	if (!ziel) return nein(c);
	await db.batch([
		// Zuerst das Protokoll: Danach ist nicht mehr zu sehen, ob sich etwas ändert.
		db
			.prepare(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT ?4, ?5, ?1, ?3, 'rechte-geaendert', ?6 WHERE ${DARF_RECHTE} AND EXISTS (
					SELECT recht FROM (
						SELECT recht FROM entzogene_rechte WHERE zugang = ?1
						UNION ALL SELECT value FROM json_each(?2)
					) GROUP BY recht HAVING count(*) = 1)`
			)
			.bind(id, liste, r.z.id, crypto.randomUUID(), r.z.raum, Date.now()),
		db
			.prepare(
				`INSERT OR IGNORE INTO entzogene_rechte (zugang, recht)
				SELECT ?1, value FROM json_each(?2) WHERE ${DARF_RECHTE}`
			)
			.bind(id, liste, r.z.id),
		db
			.prepare(
				`DELETE FROM entzogene_rechte WHERE zugang = ?1 AND ${DARF_RECHTE}
					AND recht NOT IN (SELECT value FROM json_each(?2))`
			)
			.bind(id, liste, r.z.id),
		// Wer niemanden mehr aufnehmen darf, soll das auch nicht über alte Links tun.
		db
			.prepare(
				`DELETE FROM einladungen WHERE von = ?1 AND einloesung IS NULL AND ${DARF_RECHTE.replaceAll('?3', '?2')}
					AND EXISTS (SELECT 1 FROM entzogene_rechte WHERE zugang = ?1 AND recht = 'aufnehmen')`
			)
			.bind(id, r.z.id)
	]);
	return c.json({ ok: true });
});

/** Konto löschen: nur der Admin, mit Passwort und Code. Sitzungen, Rollen und Passkeys gehen mit. */
leitung.post('/entfernen', async (c) => {
	if (!istAdmin(c.get('rollen'))) return nein(c);
	const r = await starkBestaetigt(c as unknown as Context<MitPfeffer>, 'konto-loeschen');
	if (r instanceof Response) return r;
	const [weg] = await c.env.DB.batch([
		c.env.DB.prepare(
			`DELETE FROM zugaenge WHERE id = ?1 AND raum = ?2 AND testkonto = 0 AND id <> ?3 AND ${darfAnfassen('?1', '?3')}`
		).bind(String(r.d.id), r.z.raum, r.z.id),
		// Ohne Namen: Wer gelöscht ist, soll auch hier nicht mehr stehen.
		protokoll(c as unknown as C, 'konto-entfernt', '')
	]);
	return weg.meta.changes ? c.json({ ok: true }) : nein(c);
});
