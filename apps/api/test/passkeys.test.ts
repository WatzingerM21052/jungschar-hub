import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { schrittVon, totp } from '../src/faktor';
import { AUFGABE_MS, alsUrl, nameForm } from '../src/passkeys';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

const B = 'https://app.example';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
const RICHTIG = b64(1);
const FALSCH = b64(2);
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;
let nr = 0;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: 'https://fremd.example', DB: db, PFEFFER: b64(9) };
	await tabellenAnlegen(db);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	vi.useFakeTimers({ toFake: ['Date'], now: 1_900_000_000_000 + nr++ * 86_400_000 });
	await db.batch(
		['zugaenge', 'fehlversuche', 'verbrauchte_aufgaben'].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
});

function browser(ip = '10.0.0.1') {
	const cookies = new Map<string, string>();
	const ruf = async (pfad: string, daten?: unknown, kopf: Record<string, string> = {}) => {
		const r = await app.request(
			`${B}/api/konto${pfad}`,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					'CF-Connecting-IP': ip,
					Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
					...kopf
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		for (const s of r.headers.getSetCookie()) {
			const [, k, v] = s.match(/^([^=]+)=([^;]*)/)!;
			if (v && !/Max-Age=0/.test(s)) cookies.set(k, v);
			else cookies.delete(k);
		}
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Antworten verschiedener Form
		return { status: r.status, d: (await r.json()) as any };
	};
	return { ruf, drin: async () => (await ruf('')).status === 200 };
}
type Browser = ReturnType<typeof browser>;

/* Ein Gerät aus Software: rechnet, was sonst Fingerabdrucksensor und Sicherheitschip tun. */
type Baustein = number | string | Uint8Array | Map<number | string, Baustein>;
function cbor(x: Baustein): number[] {
	const kopf = (art: number, n: number) =>
		n < 24 ? [(art << 5) | n] : n < 256 ? [(art << 5) | 24, n] : [(art << 5) | 25, n >> 8, n & 255];
	if (typeof x === 'number') return x >= 0 ? kopf(0, x) : kopf(1, -1 - x);
	if (typeof x === 'string') {
		const b = new TextEncoder().encode(x);
		return [...kopf(3, b.length), ...b];
	}
	if (x instanceof Uint8Array) return [...kopf(2, x.length), ...x];
	return [...kopf(5, x.size), ...[...x].flatMap(([k, v]) => [...cbor(k), ...cbor(v)])];
}
const text = (s: string) => Uint8Array.from(new TextEncoder().encode(s));
const sha = async (b: Uint8Array<ArrayBuffer>) =>
	new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const ausUrl = (s: string) =>
	Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
/** WebCrypto liefert r und s hintereinander, Passkeys schicken sie als DER. */
const der = (roh: Uint8Array) => {
	const zahl = (b: Uint8Array) => {
		let i = 0;
		while (i < b.length - 1 && b[i] === 0) i++;
		const z = [...(b[i] & 128 ? [0] : []), ...b.slice(i)];
		return [2, z.length, ...z];
	};
	const alles = [...zahl(roh.slice(0, 32)), ...zahl(roh.slice(32))];
	return Uint8Array.from([48, alles.length, ...alles]);
};

type Abweichung = { herkunft?: string; rp?: string; geprueft?: boolean; aufgabe?: string };
async function geraet(art: 'ES256' | 'RS256' = 'ES256') {
	const ec = art === 'ES256';
	const verfahren = ec
		? { name: 'ECDSA', namedCurve: 'P-256' }
		: {
				name: 'RSASSA-PKCS1-v1_5',
				modulusLength: 2048,
				publicExponent: new Uint8Array([1, 0, 1]),
				hash: 'SHA-256'
			};
	const paar = (await crypto.subtle.generateKey(verfahren, true, [
		'sign',
		'verify'
	])) as CryptoKeyPair;
	const jwk = (await crypto.subtle.exportKey('jwk', paar.publicKey)) as unknown as Record<
		string,
		string
	>;
	const cose = new Map<number, Baustein>(
		ec
			? [
					[1, 2],
					[3, -7],
					[-1, 1],
					[-2, ausUrl(jwk.x)],
					[-3, ausUrl(jwk.y)]
				]
			: [
					[1, 3],
					[3, -257],
					[-1, ausUrl(jwk.n)],
					[-2, ausUrl(jwk.e)]
				]
	);
	const id = crypto.getRandomValues(new Uint8Array(32));
	let zaehler = 0;
	let nutzer = '';
	const daten = async (rp: string, geprueft: boolean, mehr: number[] = []) => {
		zaehler++;
		const fahnen = 1 | (geprueft ? 4 : 0) | (mehr.length ? 64 : 0);
		return Uint8Array.from([...(await sha(text(rp))), fahnen, 0, 0, 0, zaehler, ...mehr]);
	};
	const klient = (type: string, challenge: string, origin: string) =>
		text(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
	return {
		id: alsUrl(id),
		zurueckdrehen: () => (zaehler = 0),
		als: (n: string) => (nutzer = n),
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Optionen der Bibliothek
		async anlegen(o: any, x: Abweichung = {}) {
			nutzer = o.user.id;
			const mehr = [...new Array(16).fill(0), 0, id.length, ...id, ...cbor(cose)];
			const authData = await daten(x.rp ?? o.rp.id, x.geprueft ?? true, mehr);
			const objekt = new Map<string, Baustein>([
				['fmt', 'none'],
				['attStmt', new Map()],
				['authData', authData]
			]);
			return {
				id: alsUrl(id),
				rawId: alsUrl(id),
				type: 'public-key',
				clientExtensionResults: {},
				response: {
					clientDataJSON: alsUrl(
						klient('webauthn.create', x.aufgabe ?? o.challenge, x.herkunft ?? B)
					),
					attestationObject: alsUrl(Uint8Array.from(cbor(objekt))),
					transports: ['internal', 'erfunden']
				}
			};
		},
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Optionen der Bibliothek
		async einloggen(o: any, x: Abweichung = {}) {
			const authenticatorData = await daten(x.rp ?? o.rpId, x.geprueft ?? true);
			const c = klient('webauthn.get', x.aufgabe ?? o.challenge, x.herkunft ?? B);
			const roh = new Uint8Array(
				await crypto.subtle.sign(
					ec ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5',
					paar.privateKey,
					Uint8Array.from([...authenticatorData, ...(await sha(c))])
				)
			);
			return {
				id: alsUrl(id),
				rawId: alsUrl(id),
				type: 'public-key',
				clientExtensionResults: {},
				response: {
					clientDataJSON: alsUrl(c),
					authenticatorData: alsUrl(authenticatorData),
					signature: alsUrl(ec ? der(roh) : roh),
					userHandle: nutzer
				}
			};
		}
	};
}
type Geraet = Awaited<ReturnType<typeof geraet>>;

async function konto(email = 'test@example.org') {
	const b = browser();
	const salz = b64(3, 16);
	await testkontoAnlegen(db, env.PFEFFER!, { email, salz, schluessel: RICHTIG });
	const r = await b.ruf('/einloggen', { email, schluessel: RICHTIG });
	expect(r.status).toBe(200);
	return b;
}
const beginnen = async (b: Browser, mehr = {}) =>
	(await b.ruf('/passkeys/beginnen', { schluessel: RICHTIG, ...mehr })).d.optionen;
async function mitPasskey(art?: 'ES256' | 'RS256') {
	const b = await konto();
	const g = await geraet(art);
	const r = await b.ruf('/passkeys/anlegen', {
		antwort: await g.anlegen(await beginnen(b)),
		name: ' Mein \n Handy '
	});
	expect(r.status).toBe(200);
	return { b, g, liste: r.d.passkeys };
}
const aufgabe = async (b: Browser) => (await b.ruf('/passkeys/einloggen/beginnen', {})).d.optionen;
const rein = async (b: Browser, g: Geraet, x: Abweichung = {}) =>
	b.ruf('/passkeys/einloggen', { antwort: await g.einloggen(await aufgabe(b), x) });

describe('Passkey anlegen und verwenden', () => {
	for (const art of ['ES256', 'RS256'] as const)
		it(`${art}: ohne Passwort und Code einloggen`, async () => {
			const { g, liste } = await mitPasskey(art);
			expect(liste).toEqual([
				{ id: g.id, name: 'Mein Handy', erstellt: Date.now(), verwendet: null }
			]);
			const c = browser('10.0.0.2');
			expect((await rein(c, g)).d).toEqual({ email: 'test@example.org', testkonto: true });
			expect(await c.drin()).toBe(true);
			expect((await c.ruf('/passkeys')).d.passkeys[0].verwendet).toBe(Date.now());
			expect((await rein(browser(), g)).status).toBe(200);
		});
	it('verlangt vom Gerät immer Fingerabdruck, Gesicht, PIN oder Muster', async () => {
		const b = await konto();
		const o = await beginnen(b);
		expect(o.authenticatorSelection).toMatchObject({
			residentKey: 'required',
			userVerification: 'required'
		});
		expect(o.rp.id).toBe('app.example');
		const g = await geraet();
		const antwort = await g.anlegen(o, { geprueft: false });
		expect((await b.ruf('/passkeys/anlegen', { antwort })).d.fehler).toBe('passkey-falsch');
		const { g: h } = await mitPasskey();
		expect((await aufgabe(browser())).userVerification).toBe('required');
		expect((await rein(browser(), h, { geprueft: false })).status).toBe(401);
	});
	it('Anlegen braucht Login, Passwort und bei zweitem Faktor den Code', async () => {
		const b = await konto();
		expect((await browser().ruf('/passkeys/beginnen', { schluessel: RICHTIG })).status).toBe(401);
		expect((await b.ruf('/passkeys/beginnen', { schluessel: FALSCH })).d.fehler).toBe('falsch');
		const { d } = await b.ruf('/faktor/beginnen', { schluessel: RICHTIG });
		const bits = [...d.geheimnis]
			.map((z) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(z).toString(2).padStart(5, '0'))
			.join('');
		const code = () =>
			totp(
				Uint8Array.from(bits.match(/.{8}/g)!, (x) => parseInt(x, 2)),
				schrittVon(Date.now())
			);
		expect((await b.ruf('/faktor/einschalten', { code: await code() })).status).toBe(200);
		vi.setSystemTime(Date.now() + 60_000);
		expect((await b.ruf('/passkeys/beginnen', { schluessel: RICHTIG })).d.fehler).toBe(
			'code-falsch'
		);
		const o = await beginnen(b, { code: await code() });
		const g = await geraet();
		expect((await b.ruf('/passkeys/anlegen', { antwort: await g.anlegen(o) })).status).toBe(200);
		// Der Passkey zählt als beides: kein halber Schritt danach.
		const c = browser('10.0.0.2');
		expect((await rein(c, g)).d).toEqual({ email: 'test@example.org', testkonto: true });
		expect(await c.drin()).toBe(true);
	});
});

describe('Falsches wird abgelehnt', () => {
	it('fremde Adresse und fremde Kennung', async () => {
		const { b, g } = await mitPasskey();
		for (const x of [
			{ herkunft: 'https://boese.example' },
			{ herkunft: 'https://fremd.example' },
			{ rp: 'boese.example' }
		]) {
			expect((await rein(browser(), g, x)).d.fehler).toBe('passkey-falsch');
			const antwort = await (await geraet()).anlegen(await beginnen(b), x);
			expect((await b.ruf('/passkeys/anlegen', { antwort })).status).toBe(401);
		}
	});
	it('jede Aufgabe gilt einmal, auch bei gleichzeitigen Anfragen, und läuft ab', async () => {
		const { g } = await mitPasskey();
		const c = browser();
		const antwort = await g.einloggen(await aufgabe(c));
		const r = await Promise.all(
			[1, 2, 3].map(() => browser().ruf('/passkeys/einloggen', { antwort }))
		);
		expect(r.filter((x) => x.status === 200)).toHaveLength(1);
		const alt = await g.einloggen(await aufgabe(c));
		vi.setSystemTime(Date.now() + AUFGABE_MS + 1);
		expect((await c.ruf('/passkeys/einloggen', { antwort: alt })).status).toBe(401);
	});
	it('erfundene Aufgaben und solche für etwas anderes', async () => {
		const { b, g } = await mitPasskey();
		const zumEinloggen = (await aufgabe(b)).challenge;
		const o = await beginnen(b);
		expect((await rein(browser(), g, { aufgabe: o.challenge })).status).toBe(401);
		expect((await rein(browser(), g, { aufgabe: alsUrl(new Uint8Array(56)) })).status).toBe(401);
		const antwort = await (await geraet()).anlegen(o, { aufgabe: zumEinloggen });
		expect((await b.ruf('/passkeys/anlegen', { antwort })).status).toBe(401);
	});
	it('unbekannter Passkey, falscher Schlüssel, falsches Konto, zurückgedrehter Zähler', async () => {
		const { g } = await mitPasskey();
		const fremd = await geraet();
		expect((await rein(browser(), fremd)).status).toBe(401);
		const c = browser();
		const gut = await g.einloggen(await aufgabe(c));
		const schlecht = await fremd.einloggen(await aufgabe(c));
		const antwort = {
			...gut,
			response: { ...schlecht.response, userHandle: gut.response.userHandle }
		};
		expect((await c.ruf('/passkeys/einloggen', { antwort })).status).toBe(401);
		for (const x of [null, {}, { id: g.id }, { id: g.id, response: {} }, 'x'])
			expect((await c.ruf('/passkeys/einloggen', { antwort: x })).status).toBe(401);
		expect((await rein(c, g)).status).toBe(200);
		g.zurueckdrehen();
		expect((await rein(browser(), g)).status).toBe(401);
		vi.setSystemTime(Date.now() + 1);
		g.als(alsUrl(text('jemand-anderes')));
		expect((await rein(browser(), g)).status).toBe(401);
	});
	it('Aufgaben anfordern schreibt nichts in die Datenbank', async () => {
		for (let i = 0; i < 5; i++) await aufgabe(browser());
		for (const t of ['verbrauchte_aufgaben', 'fehlversuche'])
			expect(await db.prepare(`SELECT count(*) AS n FROM ${t}`).first('n')).toBe(0);
	});
});

describe('Mit Passkey statt Passwort und Code bestätigen', () => {
	const NEU = { neuSalz: b64(4, 16), neuSchluessel: b64(5) };
	const frage = (b: Browser, aktion: string) => b.ruf('/passkeys/bestaetigen', { aktion });
	const frisch = async (b: Browser, g: Geraet, aktion: string, x: Abweichung = {}) =>
		g.einloggen((await frage(b, aktion)).d.optionen, x);
	const faktorAn = async () => {
		const id = await db.prepare('SELECT id FROM zugaenge').first<string>('id');
		await db.prepare("INSERT INTO zweite_faktoren VALUES (?1, 'g', 1, 0, 3, 3)").bind(id).run();
	};

	it('neues Passwort ohne das alte: beendet andere Sitzungen, Passkey gilt weiter', async () => {
		const { b, g } = await mitPasskey();
		await faktorAn();
		const c = browser('10.0.0.2');
		await rein(c, g);
		expect((await frage(c, 'passwort')).d.optionen).toMatchObject({
			userVerification: 'required',
			allowCredentials: [{ id: g.id }]
		});
		const antwort = await frisch(c, g, 'passwort');
		expect((await c.ruf('/passwort', { antwort, ...NEU })).status).toBe(200);
		expect([await b.drin(), await c.drin()]).toEqual([false, true]);
		const login = (schluessel: string) =>
			browser('10.0.0.3').ruf('/einloggen', { email: 'test@example.org', schluessel });
		expect((await login(RICHTIG)).status).toBe(401);
		expect((await login(NEU.neuSchluessel)).d).toEqual({ weiter: 'code' });
		expect((await rein(browser(), g)).status).toBe(200);
		// Dieselbe Bestätigung gilt kein zweites Mal.
		expect((await c.ruf('/passwort', { antwort, ...NEU })).status).toBe(401);
	});
	it('gilt nur für die eine Aktion und nie zum Einloggen, auch umgekehrt', async () => {
		const { b, g } = await mitPasskey();
		const login = await g.einloggen(await aufgabe(b));
		expect((await b.ruf('/passwort', { antwort: login, ...NEU })).status).toBe(401);
		const andere = await frisch(b, g, 'passkey-loeschen');
		expect((await b.ruf('/passwort', { antwort: andere, ...NEU })).status).toBe(401);
		const passwort = await frisch(b, g, 'passwort');
		expect((await browser().ruf('/passkeys/einloggen', { antwort: passwort })).status).toBe(401);
		const ungeprueft = await frisch(b, g, 'passwort', { geprueft: false });
		expect((await b.ruf('/passwort', { antwort: ungeprueft, ...NEU })).status).toBe(401);
		expect((await frage(b, 'alles')).status).toBe(400);
	});
	it('ein falscher Passkey fällt nie auf das Passwort zurück', async () => {
		const { b } = await mitPasskey();
		const r = await b.ruf('/passwort', { antwort: null, schluessel: RICHTIG, ...NEU });
		expect(r.d.fehler).toBe('passkey-falsch');
	});
	it('nur eingeloggt und nur mit dem Passkey des eigenen Kontos', async () => {
		const { b, g } = await mitPasskey();
		expect((await frage(browser(), 'passwort')).status).toBe(401);
		const antwort = await frisch(b, g, 'passwort');
		expect((await browser().ruf('/passwort', { antwort, ...NEU })).status).toBe(401);
		// Der Passkey gehört inzwischen einem anderen Konto.
		await db.batch([
			db.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES ('x', 'x@example.org', 'testdaten', 's', '{}', 'p', 1, 5)`
			),
			db.prepare("UPDATE passkeys SET zugang = 'x'")
		]);
		expect((await b.ruf('/passwort', { antwort, ...NEU })).status).toBe(401);
		expect((await frage(b, 'passwort')).status).toBe(409);
	});
	it('Leitung, nur mit Passwort eingeloggt: Bestätigen macht die Sitzung stark', async () => {
		const { b, g } = await mitPasskey();
		await db.prepare('UPDATE sitzungen SET stark = 0').run();
		expect((await b.ruf('/passkeys/beginnen', { schluessel: RICHTIG })).d.fehler).toBe(
			'passkey-noetig'
		);
		const antwort = await frisch(b, g, 'passkey-anlegen');
		const { optionen } = (await b.ruf('/passkeys/beginnen', { antwort })).d;
		const zweiter = await geraet();
		const r = await b.ruf('/passkeys/anlegen', { antwort: await zweiter.anlegen(optionen) });
		expect(r.d.passkeys).toHaveLength(2);
	});
	it('zweiter Faktor: neue Notfallcodes nur, wenn er eingeschaltet ist, und ausschalten', async () => {
		const { b, g } = await mitPasskey();
		const codes = async () =>
			b.ruf('/faktor/notfallcodes', { antwort: await frisch(b, g, 'faktor-notfallcodes') });
		expect((await codes()).status).toBe(401);
		await faktorAn();
		expect((await codes()).d.notfallcodes).toHaveLength(10);
		const antwort = await frisch(b, g, 'faktor-ausschalten');
		expect((await b.ruf('/faktor/ausschalten', { antwort })).status).toBe(200);
		expect((await b.ruf('')).d).toMatchObject({ faktor: { aktiv: false }, passkeys: 1 });
		const an = await frisch(b, g, 'faktor-einrichten');
		expect((await b.ruf('/faktor/beginnen', { antwort: an })).d.geheimnis).toBeTruthy();
	});
	it('den letzten Passkey mit sich selbst löschen: Leitungsrechte gelten dann nicht mehr', async () => {
		const { b, g } = await mitPasskey();
		const antwort = await frisch(b, g, 'passkey-loeschen');
		expect((await b.ruf('/passkeys/loeschen', { antwort, id: g.id })).d.passkeys).toEqual([]);
		expect((await b.ruf('')).d.stark).toBe(false);
	});
	it('auch große Antworten kommen an, bei der Leitung und beim Konto', async () => {
		const { b, g } = await mitPasskey('RS256');
		const mehr = { polster: 'x'.repeat(4_000) };
		const r = await app.request(
			`${B}/api/leitung/passwort-link`,
			{
				method: 'POST',
				headers: { Origin: B, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
				body: JSON.stringify(mehr)
			},
			env
		);
		expect(r.status).toBe(401);
		const antwort = await frisch(b, g, 'passwort');
		expect((await b.ruf('/passwort', { antwort, ...NEU, ...mehr })).status).toBe(200);
	});
});

describe('Löschen', () => {
	it('braucht das Passwort, beendet andere Sitzungen, der Passkey öffnet nichts mehr', async () => {
		const { b, g } = await mitPasskey();
		const c = browser('10.0.0.2');
		await rein(c, g);
		const id = g.id;
		expect((await b.ruf('/passkeys/loeschen', { id, schluessel: FALSCH })).status).toBe(401);
		expect((await b.ruf('')).d.stark).toBe(true);
		expect((await b.ruf('/passkeys/loeschen', { id, schluessel: RICHTIG })).d.passkeys).toEqual([]);
		// Ohne Passkey und ohne Code-App gelten auch hier keine Leitungsrechte mehr.
		expect((await b.ruf('')).d.stark).toBe(false);
		expect([await b.drin(), await c.drin()]).toEqual([true, false]);
		expect((await rein(browser(), g)).status).toBe(401);
	});
	// Auch mit derselben E-Mail: So setzt man ein vergessenes Passwort neu.
	for (const email of ['test@example.org', 'neu@example.org'])
		it(`Konto gelöscht und neu angelegt (${email}): Alte Passkeys gelten nicht mehr`, async () => {
			const { g } = await mitPasskey();
			const b = await konto(email);
			expect((await rein(browser(), g)).status).toBe(401);
			expect((await b.ruf('/passkeys')).d.passkeys).toEqual([]);
		});
	it('Namen bleiben kurz und lesbar', () => {
		expect(nameForm('  PC\u0000\u202e im Büro ')).toBe('PC im Büro');
		expect(nameForm('x'.repeat(99))).toHaveLength(40);
		for (const x of ['', ' ', null, 5]) expect(nameForm(x)).toBe('Passkey');
	});
});
