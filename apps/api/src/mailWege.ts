import { Hono, type Context } from 'hono';
import { anschluss, versuchen, type Regel } from './bremse';
import { wertVon } from './einladungen';
import type { App } from './index';
import {
	daten as datenAus,
	emailForm,
	klein,
	mitPfeffer,
	zugangAus,
	type MitPfeffer
} from './konto';
import { alsBase64, zufall } from './krypto';
import { mailAn, mailen, nebenbei, zurApp } from './mail';
import { linkWert } from './neues-passwort';
import { alsUrl } from './passkeys';
import { istAdmin, istLeitung, rollenVon } from './rollen';

/* E-Mails, die jemand selbst auslöst (Entscheidung 0057). */
const STUNDE = 60 * 60_000;
const LINK_MS = STUNDE;
const CODE_MS = STUNDE / 2;
const CODE_VERSUCHE = 5;
/** Je Konto: Niemand soll ein fremdes Postfach füllen können. */
const JE_KONTO: Regel = { frei: 4, ersteMs: STUNDE, hoechstensMs: 24 * STUNDE };
const JE_ANSCHLUSS: Regel = {
	...{ frei: 15, ersteMs: 60_000, hoechstensMs: STUNDE, vergessenMs: STUNDE }
};
const EINLADEN: Regel = { frei: 40, ersteMs: STUNDE, hoechstensMs: 6 * STUNDE };

type C = Context<MitPfeffer>;
const daten = (c: C) => datenAus(c as unknown as Context<App>);
const ich = (c: C) => zugangAus(c as unknown as Context<App>);
const bremsen = async (c: C, regel: Regel, wofuer: string) =>
	versuchen(
		c.env.DB,
		alsBase64(await c.get('pfeffer')('bremse', `mail-${wofuer}`)),
		regel,
		Date.now()
	);
const warten = (c: C, ms: number) => {
	const sekunden = Math.ceil(ms / 1000);
	return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
};
const codeWert = async (c: C, zugang: string, code: string) =>
	alsBase64(await c.get('pfeffer')('mail-code', `${zugang}\n${code}`));

export const mailWege = new Hono<MitPfeffer>();
mailWege.use('*', klein, mitPfeffer);
mailWege.use('*', async (c, next) =>
	c.req.method === 'GET' || mailAn(c.env) ? next() : c.json({ fehler: 'mail-aus' }, 409)
);

/** Ob es E-Mails gibt. Der Admin erfährt auch, wenn sie gerade nicht hinausgehen. */
mailWege.get('/', async (c) => {
	const an = mailAn(c.env);
	const z = an ? await ich(c) : null;
	if (!z || !istAdmin(await rollenVon(c.env.DB, z.id)) || !z.stark) return c.json({ an });
	const s = await c.env.DB.prepare('SELECT fehler_seit FROM mail_stand').first<number>(
		'fehler_seit'
	);
	return c.json({ an, fehlerSeit: s ?? null });
});

/** Passwort vergessen. Die Antwort ist immer gleich und kommt, bevor nach dem Konto gesucht wird. */
mailWege.post('/passwort', async (c) => {
	const email = emailForm((await daten(c)).email);
	if (!email) return c.json({ fehler: 'ungültig' }, 400);
	const ms = await bremsen(c, JE_ANSCHLUSS, `ort\n${anschluss(c.req.header('CF-Connecting-IP'))}`);
	if (ms) return warten(c, ms);
	nebenbei(c, linkSchicken(c, email));
	return c.json({ ok: true });
});

async function linkSchicken(c: C, email: string): Promise<void> {
	const db = c.env.DB;
	const z = await db
		.prepare(
			'SELECT id FROM zugaenge WHERE email = ?1 AND testkonto = 0 AND email_bestaetigt IS NOT NULL'
		)
		.bind(email)
		.first<{ id: string }>();
	if (!z || (await bremsen(c, JE_KONTO, `passwort\n${z.id}`))) return;
	const code = alsUrl(zufall(32));
	await db
		.prepare(
			`INSERT INTO passwort_links (zugang, pruefwert, von, bis) VALUES (?1, ?2, ?1, ?3)
			ON CONFLICT (zugang) DO UPDATE SET pruefwert = excluded.pruefwert, von = excluded.von, bis = excluded.bis`
		)
		.bind(z.id, await linkWert(c.get('pfeffer'), code), Date.now() + LINK_MS)
		.run();
	await mailen(c.env, {
		an: email,
		betreff: 'Neues Passwort',
		text: 'Du hast dein Passwort vergessen? Kein Problem, hier vergibst du ein neues.',
		knopf: { text: 'Neues Passwort vergeben', link: zurApp(c.env, `/neues-passwort#${code}`) },
		gilt: 'Der Link gilt eine Stunde und nur einmal.',
		fremd: 'Warst du das nicht? Dann musst du nichts tun, dein Passwort bleibt, wie es ist.'
	});
}

/** Code an die eigene Adresse. Bestätigen kann ihn nur, wer eingeloggt ist, kein Fremder nach einem Tippfehler. */
mailWege.post('/code', async (c) => {
	const z = await ich(c);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (z.testkonto) return c.json({ fehler: 'kein-zutritt' }, 403);
	const ms = await bremsen(c, JE_KONTO, `code\n${z.id}`);
	if (ms) return warten(c, ms);
	const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
	await c.env.DB.prepare(
		`INSERT INTO mail_codes (zugang, pruefwert, bis) VALUES (?1, ?2, ?3)
		ON CONFLICT (zugang) DO UPDATE SET pruefwert = excluded.pruefwert, bis = excluded.bis, versuche = 0`
	)
		.bind(z.id, await codeWert(c, z.id, code), Date.now() + CODE_MS)
		.run();
	const ok = await mailen(c.env, {
		an: z.email,
		betreff: `Dein Code: ${code}`,
		titel: 'Bestätige deine E-Mail-Adresse',
		text: 'Mit diesem Code bestätigst du, dass die Adresse dir gehört. Über den Knopf ist er in der App schon eingetragen.',
		code,
		knopf: { text: 'In der App bestätigen', link: zurApp(c.env, `/konto#code=${code}`) },
		gilt: 'Der Code gilt eine halbe Stunde. Von Hand gibst du ihn unter „Konto & Sicherheit“ ein.',
		fremd: 'Warst du das nicht? Dann musst du nichts tun. Gib den Code an niemanden weiter.'
	});
	return ok ? c.json({ ok: true }) : c.json({ fehler: 'mail-fehler' }, 502);
});

mailWege.post('/bestaetigen', async (c) => {
	const z = await ich(c);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	const code = String((await daten(c)).code ?? '').replaceAll(/\s/g, '');
	const db = c.env.DB;
	// Zuerst zählen, dann vergleichen: Viele gleichzeitig kommen so nicht durch.
	const da = await db
		.prepare(
			`UPDATE mail_codes SET versuche = versuche + 1
			WHERE zugang = ?1 AND bis > ?2 AND versuche < ${CODE_VERSUCHE} RETURNING pruefwert`
		)
		.bind(z.id, Date.now())
		.first<string>('pruefwert');
	if (!da) return c.json({ fehler: 'code-abgelaufen' }, 409);
	if (da !== (await codeWert(c, z.id, code))) return c.json({ fehler: 'code-falsch' }, 401);
	await db.batch([
		db.prepare('UPDATE zugaenge SET email_bestaetigt = ?2 WHERE id = ?1').bind(z.id, Date.now()),
		db.prepare('DELETE FROM mail_codes WHERE zugang = ?1').bind(z.id)
	]);
	return c.json({ ok: true });
});

/** Eine gerade erstellte Einladung verschicken. Die Adresse wird nicht gespeichert. */
mailWege.post('/einladung', async (c) => {
	const z = await ich(c);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (!z.stark || !istLeitung(await rollenVon(c.env.DB, z.id)))
		return c.json({ fehler: 'kein-zutritt' }, 403);
	const d = await daten(c);
	const an = emailForm(d.email);
	if (!an || typeof d.code !== 'string') return c.json({ fehler: 'ungültig' }, 400);
	const e = await c.env.DB.prepare(
		`SELECT bis FROM einladungen WHERE pruefwert = ?1 AND von = ?2 AND art = 'person' AND bis > ?3`
	)
		.bind(await wertVon(c.get('pfeffer'), d.code), z.id, Date.now())
		.first<{ bis: number }>();
	if (!e) return c.json({ fehler: 'einladung-ungueltig' }, 404);
	const ms = await bremsen(c, EINLADEN, `einladung\n${z.id}`);
	if (ms) return warten(c, ms);
	const bis = new Date(e.bis).toLocaleDateString('de-AT', {
		...{ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Vienna' }
	});
	const ok = await mailen(c.env, {
		an,
		betreff: 'Einladung zum Jungschar-Hub',
		titel: 'Du bist eingeladen!',
		text: `${z.name} lädt dich zum Jungschar-Hub ein, der App unserer Jungschar.`,
		knopf: { text: 'Konto anlegen', link: zurApp(c.env, `/einladung#${d.code}`) },
		gilt: `Der Link gilt nur für dich, einmal und bis ${bis}. Gib ihn bitte nicht weiter.`,
		fremd: 'Kennst du uns nicht? Dann lösch diese Nachricht einfach.'
	});
	return ok ? c.json({ ok: true }) : c.json({ fehler: 'mail-fehler' }, 502);
});
