import type { D1Database } from '@cloudflare/workers-types';
import type { Context, Hono } from 'hono';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { ENTWURF_TAGE, FRIST_TAGE, SPERRE_TAGE } from '../../web/src/lib/verwaltung/uebergabe';
import type { MitLeitung } from './einladungen';
import type { App, Env } from './index';
import { tagVor } from './kindrechte';
import { daten, starkBestaetigt, type Aktion, type MitPfeffer } from './konto';
import { mailen, nebenbei, zurApp } from './mail';
import { jetztInWien } from './minisLage';
import { zustellenAb } from './pushMelden';
import { BETRIEB, GESCHUETZT, hatRolle, istAdmin, istVerwaltung } from './rollen';

/*
 * Admin-Übergabe (Entscheidung 0056): Fällt der Admin aus, beantragen zwei
 * Verantwortliche gemeinsam, dass jemand von den Verantwortlichen zusätzlich Admin
 * wird. Jeder Admin kann 14 Tage lang widersprechen. Jede Bedingung steht im SQL
 * der Änderung selbst, damit auch gleichzeitige Anfragen daran scheitern.
 * Was Rollenwechsel mit einem offenen Antrag machen, regeln Auslöser (0041).
 */
type C = Context<MitLeitung>;
const nein = (c: C) => c.json({ fehler: 'kein-zutritt' }, 403);
const OFFEN = "status IN ('entwurf', 'laeuft')";
/** Verantwortlich, aber nicht Admin. */
const NUR_VERANTWORTLICH = (konto: string) =>
	`(${hatRolle(konto, 'verantwortlich')} AND NOT ${hatRolle(konto, 'admin')})`;
/** Nach einem Widerspruch kann dasselbe Paar 90 Tage lang keinen Antrag gemeinsam stellen. */
const GESPERRT = (a: string, b: string, grenze: string) =>
	`EXISTS (SELECT 1 FROM uebergaben s WHERE s.status = 'widersprochen' AND s.sperre_aufgehoben IS NULL
		AND s.erledigt > ${grenze} AND ${a} IN (s.von, s.bestaetigt_von) AND ${b} IN (s.von, s.bestaetigt_von))`;
const PROTOKOLL = `INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
	SELECT ?1, raum, ziel, ?3, ?4, ?5 FROM uebergaben WHERE id = ?2 AND changes() > 0`;
const protokoll = (db: D1Database, antrag: string, von: string | null, aktion: string) =>
	db.prepare(PROTOKOLL).bind(crypto.randomUUID(), antrag, von, aktion, Date.now());

/** Nachricht an alle mit dieser Rolle, ohne Namen. Höchstens einmal je Schlüssel. */
async function bescheid(
	env: Env,
	an: 'admin' | 'verantwortlich',
	schluessel: string,
	titel: string,
	text: string,
	ausser = ''
): Promise<void> {
	const jetzt = jetztInWien();
	const bis = `${tagPlus(jetzt.slice(0, 10), 3)}T12:00`;
	const neu = await env.DB.prepare(
		`INSERT INTO push_meldungen (zugang, schluessel, titel, text, weg, ab, bis)
			SELECT DISTINCT r.zugang, ?3, ?4, ?5, '/leitung/verwaltung#anfragen', ?6, ?7
			FROM rollen r JOIN zugaenge z ON z.id = r.zugang
			WHERE z.raum = ?1 AND r.art = ?2 AND r.zugang <> ?8 ON CONFLICT (zugang, schluessel) DO NOTHING
			RETURNING (SELECT email FROM zugaenge WHERE id = zugang) AS email`
	)
		.bind(BETRIEB, an, schluessel, titel, text, zustellenAb(jetzt, bis), bis, ausser)
		.all<{ email: string }>();
	// Nicht jeder hat Nachrichten am Handy eingeschaltet, darum auch per E-Mail.
	await Promise.all(
		neu.results.map(({ email }) =>
			mailen(env, {
				an: email,
				betreff: titel,
				text: `Hallo!\n\n${text}\n\nMehr dazu steht in der App: ${zurApp(env, '/leitung/verwaltung#anfragen')}`
			})
		)
	);
}
const datum = (tag: string) =>
	new Date(`${tag}T12:00Z`).toLocaleDateString('de-AT', { day: 'numeric', month: 'long' });
const anAdmins = (env: Env, id: string, nr: number, bestaetigt: string) =>
	bescheid(
		env,
		'admin',
		`uebergabe ${id} ${nr}`,
		'Admin-Übergabe beantragt',
		`Bis ${datum(tagPlus(bestaetigt, FRIST_TAGE - 1))} kannst du widersprechen.`
	);

type Zeile = {
	id: string;
	ziel: string;
	von: string;
	bestaetigt_von: string | null;
	gestellt: string;
	bestaetigt: string | null;
	status: string;
	erledigt: string | null;
	ziel_name: string;
	von_name: string;
	zweit_name: string | null;
};

async function stand(c: C) {
	const ich = c.get('ich');
	const admin = istAdmin(c.get('rollen'));
	const heute = tagVor(0);
	const r = await c.env.DB.prepare(
		`SELECT u.id, u.ziel, u.von, u.bestaetigt_von, u.gestellt, u.bestaetigt, u.status, u.erledigt,
			z.name AS ziel_name, v.name AS von_name, b.name AS zweit_name
		FROM uebergaben u JOIN zugaenge z ON z.id = u.ziel JOIN zugaenge v ON v.id = u.von
			LEFT JOIN zugaenge b ON b.id = u.bestaetigt_von
		WHERE u.raum = ?1 AND ((u.status = 'entwurf' AND u.gestellt > ?2) OR u.status = 'laeuft'
			OR (u.status = 'widersprochen' AND u.sperre_aufgehoben IS NULL AND u.erledigt > ?3))`
	)
		.bind(ich.raum, tagPlus(heute, -ENTWURF_TAGE), tagPlus(heute, -SPERRE_TAGE))
		.all<Zeile>();
	const a = r.results.find((z) => z.status !== 'widersprochen');
	const sperren = r.results.filter((z) => z.status === 'widersprochen');
	const gesperrt = (x: string, y: string) =>
		sperren.some(
			(s) => [s.von, s.bestaetigt_von].includes(x) && [s.von, s.bestaetigt_von].includes(y)
		);
	return {
		antrag: a
			? {
					...{ id: a.id, ziel: a.ziel, zielName: a.ziel_name },
					...{ vonName: a.von_name, zweitName: a.zweit_name },
					laeuft: a.status === 'laeuft',
					/** Läuft er, ab wann die Person Admin ist, sonst wann er ohne Bestätigung verfällt. */
					bis: a.bestaetigt ? tagPlus(a.bestaetigt, FRIST_TAGE) : tagPlus(a.gestellt, ENTWURF_TAGE),
					bestaetigen:
						a.status === 'entwurf' && !admin && a.von !== ich.id && !gesperrt(a.von, ich.id),
					zurueckziehen: a.von === ich.id || a.bestaetigt_von === ich.id,
					widersprechen: admin && a.status === 'laeuft'
				}
			: null,
		sperren: sperren.map((s) => ({
			id: s.id,
			namen: [s.von_name, s.zweit_name],
			bis: tagPlus(s.erledigt!, SPERRE_TAGE - 1),
			aufheben: admin
		}))
	};
}

export function uebergabeWege(leitung: Hono<MitLeitung>): void {
	leitung.get('/uebergabe', async (c) =>
		istVerwaltung(c.get('rollen')) ? c.json(await stand(c)) : nein(c)
	);

	/** Beantragen und bestätigen verlangen eine frische Bestätigung: Es geht um alle Daten. */
	const bestaetigt = (c: C) =>
		starkBestaetigt(c as unknown as Context<MitPfeffer>, 'uebergabe' satisfies Aktion);

	leitung.post('/uebergabe/beantragen', async (c) => {
		if (!istVerwaltung(c.get('rollen')) || istAdmin(c.get('rollen'))) return nein(c);
		const r = await bestaetigt(c);
		if (r instanceof Response) return r;
		const db = c.env.DB;
		const ziel = String(r.d.id);
		const heute = tagVor(0);
		await entwuerfeVerfallen(db, heute);
		const z = await db
			.prepare(
				`SELECT ${GESCHUETZT} AS geschuetzt, EXISTS (SELECT 1 FROM uebergaben WHERE raum = ?2 AND ${OFFEN}) AS offen
				FROM zugaenge z WHERE z.id = ?1 AND z.raum = ?2 AND z.testkonto = 0 AND ${NUR_VERANTWORTLICH('z.id')}`
			)
			.bind(ziel, r.z.raum)
			.first<{ geschuetzt: number; offen: number }>();
		if (!z) return nein(c);
		if (z.offen) return c.json({ fehler: 'uebergabe-offen' }, 409);
		if (!z.geschuetzt) return c.json({ fehler: 'konto-ungeschuetzt' }, 409);
		const id = crypto.randomUUID();
		const [neu] = await db.batch([
			db
				.prepare(
					`INSERT OR IGNORE INTO uebergaben (id, raum, ziel, von, gestellt)
					SELECT ?1, ?2, ?3, ?4, ?5 WHERE ${NUR_VERANTWORTLICH('?3')} AND ${NUR_VERANTWORTLICH('?4')}`
				)
				.bind(id, r.z.raum, ziel, r.z.id, heute),
			protokoll(db, id, r.z.id, 'uebergabe-beantragt')
		]);
		if (!neu.meta.changes) return c.json({ fehler: 'uebergabe-offen' }, 409);
		const melden = bescheid(
			c.env,
			'verantwortlich',
			`uebergabe ${id} 0`,
			'Admin-Übergabe beantragt',
			'Eine zweite Person aus der Leitung muss bestätigen.',
			r.z.id
		);
		nebenbei(c, melden);
		return c.json({ ok: true });
	});

	leitung.post('/uebergabe/bestaetigen', async (c) => {
		if (!istVerwaltung(c.get('rollen')) || istAdmin(c.get('rollen'))) return nein(c);
		const r = await bestaetigt(c);
		if (r instanceof Response) return r;
		const db = c.env.DB;
		const id = String(r.d.id);
		const heute = tagVor(0);
		const [neu] = await db.batch([
			db
				.prepare(
					`UPDATE uebergaben SET status = 'laeuft', bestaetigt_von = ?3, bestaetigt = ?4
					WHERE id = ?1 AND raum = ?2 AND status = 'entwurf' AND von <> ?3 AND gestellt > ?5
						AND ${NUR_VERANTWORTLICH('?3')} AND ${NUR_VERANTWORTLICH('von')} AND ${NUR_VERANTWORTLICH('ziel')}
						AND NOT ${GESPERRT('uebergaben.von', '?3', '?6')}`
				)
				.bind(
					...[id, r.z.raum, r.z.id, heute],
					...[tagPlus(heute, -ENTWURF_TAGE), tagPlus(heute, -SPERRE_TAGE)]
				),
			protokoll(db, id, r.z.id, 'uebergabe-bestaetigt')
		]);
		if (!neu.meta.changes) return c.json({ fehler: 'uebergabe-vorbei' }, 409);
		nebenbei(c, anAdmins(c.env, id, 1, heute));
		return c.json({ ok: true });
	});

	/** Diese drei schützen nur und gehen darum ohne Passwort: `?3` ist, wer es tut, `?4` heute. */
	const schritt = (weg: string, aktion: string, sql: string) =>
		leitung.post(weg, async (c) => {
			const id = String((await daten(c as unknown as Context<App>)).id);
			const ich = c.get('ich');
			const db = c.env.DB;
			const [r] = await db.batch([
				db.prepare(sql).bind(id, ich.raum, ich.id, tagVor(0)),
				protokoll(db, id, ich.id, aktion)
			]);
			return r.meta.changes ? c.json({ ok: true }) : c.json({ fehler: 'uebergabe-vorbei' }, 409);
		});
	schritt(
		'/uebergabe/zurueckziehen',
		'uebergabe-zurueckgezogen',
		`UPDATE uebergaben SET status = 'zurueckgezogen', erledigt = ?4
		WHERE id = ?1 AND raum = ?2 AND ${OFFEN} AND ?3 IN (von, bestaetigt_von)`
	);
	schritt(
		'/uebergabe/widersprechen',
		'uebergabe-widersprochen',
		`UPDATE uebergaben SET status = 'widersprochen', erledigt = ?4
		WHERE id = ?1 AND raum = ?2 AND status = 'laeuft' AND ${hatRolle('?3', 'admin')}`
	);
	schritt(
		'/uebergabe/sperre-aufheben',
		'uebergabe-sperre-aufgehoben',
		`UPDATE uebergaben SET sperre_aufgehoben = ?4
		WHERE id = ?1 AND raum = ?2 AND status = 'widersprochen' AND sperre_aufgehoben IS NULL
			AND ${hatRolle('?3', 'admin')}`
	);
}

async function entwuerfeVerfallen(db: D1Database, heute: string): Promise<void> {
	const alt = await db
		.prepare("SELECT id FROM uebergaben WHERE status = 'entwurf' AND gestellt <= ?1")
		.bind(tagPlus(heute, -ENTWURF_TAGE))
		.all<{ id: string }>();
	for (const { id } of alt.results) await verfallen(db, id, heute);
}
const verfallen = (db: D1Database, id: string, heute: string) =>
	db.batch([
		db
			.prepare(
				`UPDATE uebergaben SET status = 'verfallen', erledigt = ?2 WHERE id = ?1 AND ${OFFEN}`
			)
			.bind(id, heute),
		protokoll(db, id, null, 'uebergabe-verfallen')
	]);

/** Jede Nacht: Verfallenes beenden, die Admins erinnern und nach 14 Tagen ohne Widerspruch umsetzen. */
export async function uebergabenPruefen(env: Env, heute = tagVor(0)): Promise<void> {
	const db = env.DB;
	await entwuerfeVerfallen(db, heute);
	const r = await db
		.prepare("SELECT id, bestaetigt FROM uebergaben WHERE status = 'laeuft'")
		.all<{ id: string; bestaetigt: string }>();
	for (const { id, bestaetigt } of r.results) {
		for (const tag of [7, 13]) {
			const am = tagPlus(bestaetigt, tag - 1);
			// Auch am Tag danach, falls ein Lauf ausgefallen ist. Doppelt kommt es nie.
			if (am <= heute && tagPlus(am, 1) >= heute) await anAdmins(env, id, tag, bestaetigt);
		}
		if (tagPlus(bestaetigt, FRIST_TAGE) > heute) continue;
		const [neu] = await db.batch([
			// Der Auslöser setzt den Antrag dabei auf „vollzogen“.
			db
				.prepare(
					`INSERT OR IGNORE INTO rollen (zugang, art, erstellt)
					SELECT z.id, 'admin', ?2 FROM uebergaben u JOIN zugaenge z ON z.id = u.ziel AND z.raum = u.raum
					WHERE u.id = ?1 AND u.status = 'laeuft' AND ${hatRolle('u.ziel', 'verantwortlich')}
						AND ${hatRolle('u.von', 'verantwortlich', 'admin')}
						AND ${hatRolle('u.bestaetigt_von', 'verantwortlich', 'admin')} AND ${GESCHUETZT}`
				)
				.bind(id, Date.now()),
			db.prepare(PROTOKOLL).bind(crypto.randomUUID(), id, null, 'uebergabe-vollzogen', Date.now()),
			// Einen Link für dieses Konto könnte noch jemand haben, der es jetzt nicht mehr anfassen darf.
			db
				.prepare(
					`DELETE FROM passwort_links WHERE zugang = (
						SELECT ziel FROM uebergaben WHERE id = ?1 AND status = 'vollzogen')`
				)
				.bind(id)
		]);
		if (!neu.meta.changes) {
			await verfallen(db, id, heute);
			continue;
		}
		await bescheid(
			env,
			'admin',
			`uebergabe ${id} fertig`,
			'Neuer Admin',
			'Die Admin-Übergabe ist abgeschlossen.'
		);
	}
}
