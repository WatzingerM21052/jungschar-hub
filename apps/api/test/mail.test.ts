import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mailen, MAILS_JE_TAG } from '../src/mail';
import { postfach } from './postfach';
import { testWelt, type Person } from './welt';

/* E-Mails (Entscheidung 0057) gegen einen Mailserver im Speicher. */
const { w, person, zahl } = testWelt('mail', [
	...['rollen', 'sitzungen', 'passwort_links', 'mail_codes', 'mail_tage', 'mail_stand'],
	...['fehlversuche', 'einladungen']
]);
let post = postfach();
let anna: Person;
const MAIL = 'z-anna@example.org';
beforeEach(async () => {
	post = postfach();
	Object.assign(w.env, {
		...{ MAIL_KONTO: 'app@example.org', MAIL_PASSWORT: 'abcd efgh', MAIL_VERBINDEN: post.verbinden }
	});
	anna = await person('anna', [['eltern', 'eins']]);
});
const bestaetigt = () => w.db.prepare('UPDATE zugaenge SET email_bestaetigt = 1').run();
/** Der Versand läuft nach der Antwort weiter. */
const ruhe = () => new Promise((r) => setTimeout(r, 300));

describe('Versand', () => {
	it('spricht mit dem Mailserver und schickt Umlaute richtig', async () => {
		const ok = await mailen(w.env, { an: MAIL, betreff: 'Grüße', text: 'Schöne\nZeilen' });
		expect(ok).toBe(true);
		expect(post.briefe[0]).toMatchObject({ an: MAIL, betreff: 'Grüße' });
		expect(post.briefe[0].text).toContain('Schöne\r\nZeilen');
		expect(Math.max(...post.briefe[0].roh.split('\r\n').map((z) => z.length))).toBeLessThan(200);
		expect(post.briefe[0].html).toContain('Schöne<br>');
		expect(post.briefe[0].html).not.toMatch(/src="http/);
		expect(post.befehle[1]).toBe(`AUTH PLAIN ${btoa('\0app@example.org\0abcdefgh')}`);
	});

	it('lässt sich über die Adresse keine Befehle unterschieben', async () => {
		for (const an of ['a@b.at>\r\nRCPT TO:<x@y.at', 'a b@c.at', 'a@b.at\nBcc: x@y.at', '<a@b.at'])
			expect(await mailen(w.env, { an, betreff: 'x', text: 'x' })).toBe(false);
		expect(post.befehle).toEqual([]);
	});

	it('ein Name kann keinen eigenen Inhalt in die E-Mail schreiben', async () => {
		const text = '<a href="https://boese.at">Klick</a> & Co';
		await mailen(w.env, { an: MAIL, betreff: 'x', text, knopf: { text, link: 'https://a.at/"x' } });
		expect(post.briefe[0].html).not.toContain('<a href="https://boese.at');
		expect(post.briefe[0].html).not.toContain('a.at/"x');
		expect(post.briefe[0].text).toContain(text);
	});

	it('merkt sich eine Störung, aber nicht eine falsche Adresse, und erholt sich', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const m = { an: MAIL, betreff: 'x', text: 'x' };
		post.ablehnen = { RCPT: 550 };
		expect(await mailen(w.env, m)).toBe(false);
		expect(await zahl('mail_stand')).toBe(0);
		post.ablehnen = { AUTH: 535 };
		expect(await mailen(w.env, m)).toBe(false);
		const admin = await person('admin', [['admin']]);
		expect((await admin.ruf('')).d.fehlerSeit).toBeGreaterThan(0);
		expect((await anna.ruf('')).d).toEqual({ an: true });
		post.ablehnen = {};
		expect(await mailen(w.env, m)).toBe(true);
		expect((await admin.ruf('')).d).toEqual({ an: true, fehlerSeit: null });
		vi.restoreAllMocks();
	});

	it('hört am Tageslimit auf', async () => {
		await w.db
			.prepare('INSERT INTO mail_tage (tag, anzahl) VALUES (?1, ?2)')
			.bind(new Date().toISOString().slice(0, 10), MAILS_JE_TAG - 1)
			.run();
		const m = { an: MAIL, betreff: 'x', text: 'x' };
		expect([await mailen(w.env, m), await mailen(w.env, m)]).toEqual([true, false]);
	});

	it('ohne Mailkonto gibt es keine E-Mails', async () => {
		w.env.MAIL_PASSWORT = '';
		expect((await anna.ruf('')).d).toEqual({ an: false });
		expect((await anna.ruf('/passwort', { email: MAIL })).d.fehler).toBe('mail-aus');
	});
});

describe('Passwort vergessen', () => {
	it('schickt den Link nur an eine bestätigte Adresse, die Antwort ist immer gleich', async () => {
		const fragen = async (email: string) => {
			const r = await anna.ruf('/passwort', { email });
			await ruhe();
			return r;
		};
		const erwartet = { status: 200, d: { ok: true } };
		expect(await fragen('niemand@example.org')).toEqual(erwartet);
		expect(await fragen(MAIL)).toEqual(erwartet);
		expect(post.briefe).toHaveLength(0);
		await bestaetigt();
		expect(await fragen(MAIL)).toEqual(erwartet);
		expect(post.briefe).toHaveLength(1);
		const link = 'https://app.jungschar-hub.workers.dev/neues-passwort#';
		const code = post.briefe[0].text.split(link)[1].slice(0, 43);
		expect(code).toMatch(/^[\w-]{43}$/);
		expect(await zahl('passwort_links WHERE von = zugang')).toBe(1);
	});

	it('füllt kein fremdes Postfach', async () => {
		await bestaetigt();
		for (let i = 0; i < 9; i++) await anna.ruf('/passwort', { email: MAIL });
		await ruhe();
		expect(post.briefe.length).toBeLessThanOrEqual(4);
	});
});

describe('Adresse bestätigen', () => {
	it('geht mit dem Code aus der E-Mail und nur im eigenen Konto', async () => {
		expect((await anna.ruf('/code', {})).status).toBe(200);
		const code = /\d{6}/.exec(post.briefe[0].betreff)![0];
		expect(post.briefe[0].html).toContain(`/konto#code=${code}"`);
		const ben = await person('ben', [['eltern', 'eins']]);
		expect((await ben.ruf('/bestaetigen', { code })).d.fehler).toBe('code-abgelaufen');
		expect((await anna.ruf('/bestaetigen', { code: 'x' })).d.fehler).toBe('code-falsch');
		expect((await anna.ruf('/bestaetigen', { code: ` ${code} ` })).status).toBe(200);
		expect(await zahl('zugaenge WHERE email_bestaetigt IS NOT NULL')).toBe(1);
	});

	it('nach fünf falschen Versuchen gilt auch der richtige nicht mehr', async () => {
		await anna.ruf('/code', {});
		for (let i = 0; i < 5; i++) await anna.ruf('/bestaetigen', { code: 'falsch' });
		const code = /\d{6}/.exec(post.briefe[0].betreff)![0];
		expect((await anna.ruf('/bestaetigen', { code })).d.fehler).toBe('code-abgelaufen');
	});
});

describe('Einladung', () => {
	it('verschickt nur die eigene offene Einladung, Familien gar nichts', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		const verantwortlich = await person('vera', [['verantwortlich']]);
		const { wertVon } = await import('../src/einladungen');
		const { pfefferAus } = await import('../src/krypto');
		const wert = await wertVon((await pfefferAus(w.env.PFEFFER!))!, 'geheim');
		await w.db
			.prepare(
				`INSERT INTO einladungen (id, raum, pruefwert, art, rolle, gruppe, fuer, von, erstellt, bis)
				VALUES ('e', 'betrieb', ?1, 'person', 'gl', 'eins', '', ?2, 0, ?3)`
			)
			.bind(wert, verantwortlich.id, Date.now() + 1e9)
			.run();
		const d = { code: 'geheim', email: 'neu@example.org' };
		expect((await anna.ruf('/einladung', d)).status).toBe(403);
		expect((await gl.ruf('/einladung', d)).status).toBe(404);
		expect((await verantwortlich.ruf('/einladung', d)).status).toBe(200);
		expect(post.briefe).toHaveLength(1);
		expect(post.briefe[0].text).toContain('/einladung#geheim');
		post.ablehnen = { RCPT: 550 };
		expect((await verantwortlich.ruf('/einladung', d)).d.fehler).toBe('mail-fehler');
	});
});
