import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { ABLAUF_MS, type Anbieter } from '../src/anbieter';
import { pruefwert } from '../src/konto';
import { abdruck, alsBase64, pfefferAus } from '../src/krypto';
import { alsUrl } from '../src/passkeys';
import { tabellenAnlegen } from './datenbank';

/* Google und GitHub sind nachgestellt: Was sie antworten, steht in `dort`. */
const B = 'https://app.example';
const b64 = (n: number) => btoa(String.fromCharCode(...new Uint8Array(32).fill(n)));
const RICHTIG = b64(1);
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;
let dort: { kennung: string | number; ausweis: Record<string, unknown>; kaputt?: 'code' | 'netz' };
let rufe: { adresse: string; daten: URLSearchParams; kopf: Headers }[];
let nonce = '';

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = {
		ALLOWED_ORIGIN: 'https://fremd.example',
		DB: db,
		PFEFFER: b64(9),
		GOOGLE_ID: 'google-id',
		GOOGLE_GEHEIMNIS: 'google-geheim',
		GITHUB_ID: 'github-id',
		GITHUB_GEHEIMNIS: 'github-geheim'
	};
	await tabellenAnlegen(db);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	await db.batch(['zugaenge', 'fehlversuche'].map((t) => db.prepare(`DELETE FROM ${t}`)));
	dort = { kennung: 4711, ausweis: {} };
	rufe = [];
	const echt = globalThis.fetch;
	vi.stubGlobal('fetch', async (wohin: string | URL | Request, init?: RequestInit) => {
		const adresse = wohin instanceof Request ? wohin.url : String(wohin);
		// Die Test-Datenbank spricht selbst über fetch.
		if (!/google|github/.test(adresse)) return echt(wohin, init);
		rufe.push({
			adresse,
			daten: new URLSearchParams(String(init?.body ?? '')),
			kopf: new Headers(init?.headers)
		});
		if (dort.kaputt === 'netz') throw new TypeError('offline');
		// So meldet GitHub einen falschen Code, mit Status 200.
		if (dort.kaputt === 'code') return Response.json({ error: 'bad_verification_code' });
		if (adresse === 'https://api.github.com/user')
			return Response.json({ id: dort.kennung, login: 'irgendwer', email: 'x@example.org' });
		if (adresse === 'https://github.com/login/oauth/access_token')
			return Response.json({ access_token: 'schluessel' });
		const inhalt = {
			iss: 'https://accounts.google.com',
			aud: 'google-id',
			exp: Math.floor(Date.now() / 1000) + 3600,
			nonce,
			sub: String(dort.kennung),
			...dort.ausweis
		};
		const teil = alsUrl(new TextEncoder().encode(JSON.stringify(inhalt)));
		return Response.json({ id_token: `kopf.${teil}.siegel` });
	});
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

function browser() {
	const cookies = new Map<string, { wert: string; streng: boolean }>();
	const ruf = async (pfad: string, daten?: unknown, vonFremd = false, kopf = {}) => {
		const r = await app.request(
			`${B}/api${pfad}`,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					...(daten === undefined ? {} : { Origin: B, 'Content-Type': 'application/json' }),
					'CF-Connecting-IP': '10.0.0.1',
					// Kommt man von einer fremden Seite, bleiben strenge Cookies daheim.
					Cookie: [...cookies]
						.filter(([, c]) => !vonFremd || !c.streng)
						.map(([k, c]) => `${k}=${c.wert}`)
						.join('; '),
					...kopf
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		for (const s of r.headers.getSetCookie()) {
			const [, k, wert] = s.match(/^([^=]+)=([^;]*)/)!;
			if (wert && !/Max-Age=0/.test(s)) cookies.set(k, { wert, streng: /SameSite=Strict/.test(s) });
			else cookies.delete(k);
		}
		const t = await r.text();
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Antworten verschiedener Form
		const d = (t.startsWith('{') ? JSON.parse(t) : {}) as any;
		return { status: r.status, d, ziel: r.headers.get('Location') };
	};
	/** Was man bei Google oder GitHub tut. Ergebnis: wohin uns der Server danach schickt. */
	const dortBestaetigen = async (
		a: Anbieter,
		adresse: string,
		mehr: Record<string, string> = {}
	) => {
		const q = new URL(adresse).searchParams;
		nonce = q.get('nonce') ?? '';
		const s = new URLSearchParams({ state: q.get('state')!, code: 'einmal', ...mehr });
		return (await ruf(`/anbieter/${a}/zurueck?${s}`, undefined, true)).ziel;
	};
	const einloggen = async (a: Anbieter, mehr?: Record<string, string>) =>
		dortBestaetigen(a, (await ruf(`/anbieter/${a}/einloggen`, {})).d.adresse, mehr);
	const verknuepfen = async (a: Anbieter) =>
		dortBestaetigen(
			a,
			(await ruf(`/anbieter/${a}/verknuepfen`, { schluessel: RICHTIG })).d.adresse
		);
	return { ruf, einloggen, verknuepfen, dortBestaetigen, cookies };
}

async function konto(name: string, { testkonto = 0 } = {}) {
	const pfeffer = (await pfefferAus(env.PFEFFER))!;
	await db
		.prepare(
			`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto)
			VALUES (?1, ?1 || '@example.org', ?1, ?3, '', '{}', ?2, 1, 0, ?4)`
		)
		.bind(
			name,
			alsBase64(await pruefwert(pfeffer, name, new Uint8Array(32).fill(1))),
			testkonto ? 'testdaten' : 'betrieb',
			testkonto
		)
		.run();
	const b = browser();
	expect(
		(await b.ruf('/konto/einloggen', { email: `${name}@example.org`, schluessel: RICHTIG })).status
	).toBe(200);
	return b;
}
const zeilen = async () =>
	(await db.prepare('SELECT anbieter, kennung, zugang FROM anbieter_konten').all()).results;

describe.each(['google', 'github'] as const)('%s', (a) => {
	it('verknüpfen, damit einloggen, wieder lösen', async () => {
		const eva = await konto('eva');
		expect(await eva.verknuepfen(a)).toBe(`/konto?anbieter=${a}&ergebnis=ok`);
		expect(await zeilen()).toEqual([{ anbieter: a, kennung: '4711', zugang: 'eva' }]);
		expect((await eva.ruf('/anbieter')).d).toMatchObject({
			moeglich: ['google', 'github'],
			verknuepft: [{ anbieter: a, verwendet: null }]
		});

		const neu = browser();
		expect(await neu.einloggen(a)).toBe(`/einloggen?anbieter=${a}&ergebnis=ok`);
		// Wie nach dem Passwort allein: eingeloggt, aber ohne Leitungsrechte.
		expect((await neu.ruf('/konto')).d).toMatchObject({ id: 'eva', stark: false });
		expect([...neu.cookies.keys()]).toEqual(['__Host-sitzung']);

		const r = await eva.ruf(`/anbieter/${a}/loesen`, { schluessel: RICHTIG });
		expect(r).toMatchObject({ status: 200, d: { verknuepft: [] } });
		expect((await neu.ruf('/konto')).status).toBe(401);
		expect((await eva.ruf('/konto')).status).toBe(200);
		expect(await browser().einloggen(a)).toBe(`/einloggen?anbieter=${a}&ergebnis=unbekannt`);
	});

	it('mit eingeschaltetem zweitem Faktor fehlt noch der Code', async () => {
		const eva = await konto('eva');
		await eva.verknuepfen(a);
		await db
			.prepare(
				"INSERT INTO zweite_faktoren (zugang, geheimnis, pfeffer, erstellt, aktiv_seit) VALUES ('eva', 'x', 1, 1, 1)"
			)
			.run();
		const neu = browser();
		expect(await neu.einloggen(a)).toBe(`/einloggen?anbieter=${a}&ergebnis=code`);
		expect((await neu.ruf('/konto')).status).toBe(401);
		expect([...neu.cookies.keys()]).toEqual(['__Host-halb']);
	});

	it('wer nicht verknüpft ist, bekommt kein Konto', async () => {
		await konto('eva');
		const b = browser();
		expect(await b.einloggen(a)).toBe(`/einloggen?anbieter=${a}&ergebnis=unbekannt`);
		expect((await b.ruf('/konto')).status).toBe(401);
		expect(await db.prepare('SELECT count(*) AS n FROM zugaenge').first('n')).toBe(1);
	});

	it('ein Konto dort gehört nur zu einem Konto hier', async () => {
		await (await konto('eva')).verknuepfen(a);
		const max = await konto('max');
		expect(await max.verknuepfen(a)).toBe(`/konto?anbieter=${a}&ergebnis=vergeben`);
		expect(await zeilen()).toHaveLength(1);
	});

	it('verknüpfen braucht eine frische Bestätigung und gilt nur für die Sitzung, die bestätigt hat', async () => {
		const eva = await konto('eva');
		const weg = `/anbieter/${a}/verknuepfen`;
		expect((await eva.ruf(weg, {})).status).toBe(400);
		expect((await eva.ruf(weg, { schluessel: b64(2) })).status).toBe(401);
		expect((await browser().ruf(weg, { schluessel: RICHTIG })).status).toBe(401);
		expect((await eva.ruf(`/anbieter/${a}/loesen`, {})).status).toBe(400);
		const { adresse } = (await eva.ruf(weg, { schluessel: RICHTIG })).d;
		await eva.ruf('/konto/ausloggen', {});
		expect(await eva.dortBestaetigen(a, adresse)).toBe(`/konto?anbieter=${a}&ergebnis=abgelaufen`);
		expect(await zeilen()).toEqual([]);
	});

	it('ein fremder, fehlender oder alter Rückweg fragt beim Anbieter gar nicht nach', async () => {
		const alt = `/einloggen?anbieter=${a}&ergebnis=abgelaufen`;
		expect(await browser().einloggen(a, { state: 'falsch' })).toBe(alt);
		expect((await browser().ruf(`/anbieter/${a}/zurueck?code=x&state=`)).ziel).toBe(alt);
		// Begonnen beim einen, zurück beim anderen.
		const b = browser();
		const andere = a === 'google' ? 'github' : 'google';
		const { adresse } = (await b.ruf(`/anbieter/${andere}/einloggen`, {})).d;
		expect(await b.dortBestaetigen(a, adresse)).toBe(alt);
		// Ein zweites Mal gilt derselbe Rückweg nicht.
		const c = browser();
		const zweimal = (await c.ruf(`/anbieter/${a}/einloggen`, {})).d.adresse;
		await c.dortBestaetigen(a, zweimal);
		rufe = [];
		expect(await c.dortBestaetigen(a, zweimal)).toBe(alt);
		vi.useFakeTimers({ toFake: ['Date'] });
		const d = browser();
		const spaet = (await d.ruf(`/anbieter/${a}/einloggen`, {})).d.adresse;
		vi.setSystemTime(Date.now() + ABLAUF_MS + 1);
		expect(await d.dortBestaetigen(a, spaet)).toBe(alt);
		expect(rufe).toEqual([]);
	});

	it('abgebrochen oder gestört: niemand ist eingeloggt', async () => {
		await (await konto('eva')).verknuepfen(a);
		const b = browser();
		expect(await b.einloggen(a, { code: '', error: 'access_denied' })).toMatch(/=abgebrochen$/);
		for (const kaputt of ['code', 'netz'] as const) {
			dort.kaputt = kaputt;
			expect(await b.einloggen(a)).toMatch(/=fehler$/);
		}
		expect((await b.ruf('/konto')).status).toBe(401);
	});

	it('schickt so wenig wie möglich und bindet den Code an diesen Browser', async () => {
		const b = browser();
		const q = new URL((await b.ruf(`/anbieter/${a}/einloggen`, {})).d.adresse).searchParams;
		expect(q.get('scope')).toBe(a === 'google' ? 'openid' : null);
		expect(q.get('redirect_uri')).toBe(`${B}/api/anbieter/${a}/zurueck`);
		await b.einloggen(a);
		const { daten } = rufe[0];
		expect(daten.get('redirect_uri')).toBe(q.get('redirect_uri'));
		expect(daten.get('client_secret')).toBe(`${a}-geheim`);
		expect(daten.get('code_verifier')).toMatch(/^[\w-]{43}$/);
	});

	it('ohne Geheimnis gibt es den Anbieter nicht', async () => {
		const vorher = env;
		env = { ...env, [a === 'google' ? 'GOOGLE_GEHEIMNIS' : 'GITHUB_GEHEIMNIS']: undefined };
		const b = browser();
		expect((await b.ruf('/anbieter')).d.moeglich).not.toContain(a);
		expect((await b.ruf(`/anbieter/${a}/einloggen`, {})).status).toBe(503);
		env = vorher;
	});
});

it('der Prüfwert in der Adresse passt zum Geheimnis, das erst beim Einlösen mitgeht', async () => {
	const b = browser();
	const { adresse } = (await b.ruf('/anbieter/github/einloggen', {})).d;
	await b.dortBestaetigen('github', adresse);
	expect(new URL(adresse).searchParams.get('code_challenge')).toBe(
		alsUrl(await abdruck(rufe[0].daten.get('code_verifier')!))
	);
});

it.each([
	['für eine andere App', { aud: 'andere' }],
	['von jemand anderem', { iss: 'https://boese.example' }],
	['abgelaufen', { exp: 1 }],
	['aus einem anderen Vorgang', { nonce: 'alt' }],
	['ohne Kennung', { sub: undefined }]
])('Google-Ausweis %s gilt nicht', async (_, ausweis) => {
	await (await konto('eva')).verknuepfen('google');
	dort.ausweis = ausweis;
	expect(await browser().einloggen('google')).toMatch(/=fehler$/);
});

it('das Testkonto, unbekannte Anbieter und fremde Seiten bleiben draußen', async () => {
	const test = await konto('test', { testkonto: 1 });
	expect((await test.ruf('/anbieter/google/verknuepfen', { schluessel: RICHTIG })).status).toBe(
		403
	);
	expect((await test.ruf('/anbieter/boese/einloggen', {})).status).toBe(400);
	expect(
		(await test.ruf('/anbieter/google/einloggen', {}, false, { Origin: 'https://x.example' }))
			.status
	).toBe(403);
});

it('wer schon einen Passkey hat und die Leitung ist, verknüpft nicht mit dem Passwort allein', async () => {
	const eva = await konto('eva');
	await db.batch([
		db.prepare("INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES ('eva', 'admin', '', 0)"),
		db.prepare(
			"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES ('p', 'eva', 'x', 0, '[]', 'P', 1)"
		)
	]);
	const r = await eva.ruf('/anbieter/google/verknuepfen', { schluessel: RICHTIG });
	expect(r).toMatchObject({ status: 403, d: { fehler: 'passkey-noetig' } });
});
