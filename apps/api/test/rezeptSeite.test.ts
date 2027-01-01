import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { erlaubteAdresse, rezeptDaten } from '../src/rezeptSeite';
import { testWelt, type Person } from './welt';

/* Rezept per Link (Entscheidung 0043). Kein Test geht wirklich ins Netz. */
const { person, ohneLogin } = testWelt('rezept-seite', ['entzogene_rechte']);
const BLOCK = '{"@type":"Recipe","name":"Palatschinken"}';
const SEITE = `<h1>Geheim</h1><script type="application/ld+json">{"@type":"WebSite"}</script>
	<script type='application/ld+json' class="x">${BLOCK}</script><p>Ende</p>`;
const html = (t = SEITE) => new Response(t, { headers: { 'content-type': 'text/html' } });
const weiter = (location: string) => new Response(null, { status: 302, headers: { location } });
let gerufen: string[];
let antworten: Record<string, () => Response>;
let chef: Person;

beforeEach(async () => {
	gerufen = [];
	antworten = { 'https://kochen.example/a': () => html() };
	vi.stubGlobal('fetch', async (a: string) => {
		gerufen.push(a);
		const r = antworten[a];
		if (!r) throw new Error('nicht im Test vorgesehen');
		return r();
	});
	chef = await person('chef', [['gl', 'eins']]);
});
afterEach(() => vi.unstubAllGlobals());
const holen = (adresse: unknown, p = chef) => p.ruf('', { adresse });

it('gibt nur die Rezeptdaten weiter, nicht die Seite', async () => {
	expect(await holen('https://kochen.example/a')).toEqual({ status: 200, d: { bloecke: [BLOCK] } });
	expect(rezeptDaten('<p>nichts</p>')).toEqual([]);
	expect(rezeptDaten('<script type="application/ld+json">{"@type":"Recipe"')).toEqual([]);
});

it('nur für die Leitung mit starkem Login', async () => {
	expect(await ohneLogin()).toBe(401);
	for (const p of [
		await person('mutter'),
		await person('minis', [['minis']]),
		await person('schwach', [['admin']], { stark: false })
	])
		expect((await holen('https://kochen.example/a', p)).status, p.id).toBe(404);
	expect(gerufen).toEqual([]);
});

it.each([
	...['http://kochen.example/a', 'https://127.0.0.1/', 'https://2130706433/', 'https://0x7f.1/'],
	...['https://[::1]/', 'https://localhost/', 'https://router.local/', 'https://db.internal/'],
	...[
		'https://169.254.169.254/latest',
		'https://kochen.example:8443/',
		'https://a:b@kochen.example/'
	],
	...[
		'https://app.example/api/konto',
		'https://app.example./',
		'file:///etc/passwd',
		'quatsch',
		'',
		7
	]
])('abgelehnt: %s', async (adresse) => {
	expect((await holen(adresse)).status).toBe(400);
	expect(gerufen).toEqual([]);
});

it('prüft jede Weiterleitung neu und dreht sich nicht im Kreis', async () => {
	antworten['https://kurz.example/x'] = () => weiter('https://kochen.example/a');
	expect((await holen('https://kurz.example/x')).status).toBe(200);
	for (const ziel of ['http://kochen.example/a', 'https://10.0.0.1/', 'https://app.example/api']) {
		antworten['https://kurz.example/x'] = () => weiter(ziel);
		gerufen = [];
		expect((await holen('https://kurz.example/x')).d, ziel).toEqual({ bloecke: null });
		expect(gerufen).toEqual(['https://kurz.example/x']);
	}
	antworten['https://kurz.example/x'] = () => weiter('/x');
	gerufen = [];
	expect((await holen('https://kurz.example/x')).d).toEqual({ bloecke: null });
	expect(gerufen).toHaveLength(5);
});

it('andere Dateien, Fehler und riesige Seiten', async () => {
	antworten['https://kochen.example/a'] = () => new Response('%PDF');
	expect((await holen('https://kochen.example/a')).d).toEqual({ bloecke: null });
	antworten['https://kochen.example/a'] = () => new Response('weg', { status: 404 });
	expect((await holen('https://kochen.example/a')).d).toEqual({ bloecke: null });
	expect((await holen('https://unbekannt.example/')).d).toEqual({ bloecke: null });
	antworten['https://kochen.example/a'] = () => html('x'.repeat(3_100_000) + SEITE);
	expect(await holen('https://kochen.example/a')).toEqual({ status: 200, d: { bloecke: [] } });
});

it('gewöhnliche Adressen gehen durch', () => {
	for (const a of ['https://www.kochen.example/rezepte/1?a=b#c', ' https://xn--kche-0ra.example/ '])
		expect(erlaubteAdresse(a, 'app.example'), a).not.toBeNull();
});
