import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tagVor } from '../src/kindrechte';
import { tagPlus, wochenBeginn } from '../../web/src/lib/minis/dienstwochen';
import { testWelt, type Person } from './welt';

/* Wochenordnung der Pfarre (Entscheidung 0042). Die Pfarrseite ist nachgestellt. */
const { w, person, satz, zahl, ohneLogin } = testWelt('wochenordnung', []);
const SEITE = 'https://pfarre.example/gottesdienst';
const SONNTAG = tagPlus(wochenBeginn(tagVor(0)), 14);
const link = (href: string) => `<p><a href="${href}" class='k'>Download Wochenordnung KW 2</a></p>`;
const LISTE = [
	...['https://pfarre.example/dl/neu/02_Woche_pdf', 'https://fremd.example/dl/boese/1_pdf'],
	...['/dl/alt/01_Woche_pdf', '/dl/uralt/53_Woche_pdf', '/admin/geheim']
]
	.map(link)
	.join('');
let chef: Person;
let gerufen: string[];
let antwort: (adresse: string) => Response;

beforeEach(async () => {
	w.env.WOCHENORDNUNG = SEITE;
	chef = await person('chef', [['minis']]);
	gerufen = [];
	antwort = (a) =>
		a === SEITE
			? new Response(LISTE)
			: new Response('"%PDF"', { headers: { 'content-type': 'application/pdf' } });
	vi.stubGlobal('fetch', async (a: string) => {
		gerufen.push(a);
		return antwort(a);
	});
});
afterEach(() => vi.unstubAllGlobals());

const TERMIN = { id: 'g1', start: `${SONNTAG}T09:30`, ende: null, titel: 'Messe', ort: 'Kirche' };
const senden = async (p: Person, ...termine: object[]) =>
	(await p.ruf('/uebernehmen', { termine })).status;
const gespeichert = async (id: string) =>
	JSON.parse(
		(await w.db
			.prepare("SELECT json FROM saetze WHERE sammlung = 'termine' AND id = ?1")
			.bind(id)
			.first<string>('json'))!
	);

it('nur wer den Minis-Plan führt, und nur mit starkem Login', async () => {
	expect(await ohneLogin()).toBe(401);
	for (const p of [
		await person('mutter'),
		await person('gl', [['gl', 'eins']]),
		await person('schwach', [['minis']], { stark: false })
	]) {
		expect((await p.ruf('')).status, p.id).toBe(404);
		expect((await p.ruf('/pdf?blatt=/dl/neu/02_Woche_pdf')).status, p.id).toBe(404);
		expect(await senden(p, TERMIN), p.id).toBe(404);
	}
	expect(gerufen).toEqual([]);
	expect(await zahl("saetze WHERE sammlung = 'termine'")).toBe(0);
});

it('zeigt die zwei neuesten Blätter und holt nur, was auf der Liste steht', async () => {
	const da = ['/dl/neu/02_Woche_pdf', '/dl/alt/01_Woche_pdf'];
	expect((await chef.ruf('')).d.blaetter).toEqual(da);
	expect((await chef.ruf(`/pdf?blatt=${da[0]}`)).status).toBe(200);
	gerufen = [];
	for (const blatt of ['/dl/boese/1_pdf', '/admin/geheim', 'https://fremd.example/x', ''])
		expect((await chef.ruf(`/pdf?blatt=${encodeURIComponent(blatt)}`)).status, blatt).toBe(404);
	expect(new Set(gerufen)).toEqual(new Set([SEITE]));
});

it('Pfarrseite weg oder kein PDF: klare Absage. Ohne Adresse gibt es keine Blätter', async () => {
	const liste = antwort;
	antwort = (a) => (a === SEITE ? liste(a) : new Response('<html>'));
	expect((await chef.ruf('/pdf?blatt=/dl/neu/02_Woche_pdf')).status).toBe(502);
	antwort = () => new Response('', { status: 500 });
	expect((await chef.ruf('')).status).toBe(502);
	w.env.WOCHENORDNUNG = '';
	expect((await chef.ruf('')).d.blaetter).toEqual([]);
});

it('trägt Gottesdienste ein und verschiebt nur die Uhrzeit, der Rest bleibt', async () => {
	expect(await senden(chef, TERMIN)).toBe(200);
	expect(await gespeichert('g1')).toEqual({
		...{ id: 'g1', start: TERMIN.start, titel: 'Messe', ort: 'Kirche' },
		...{ gruppe: 'minis', gottesdienst: true }
	});
	const alt = { gottesdienst: true, gruppe: 'pfarre', feiertag: true, hinweis: 'Kerzen' };
	await satz('termine', 'g2', { ...alt, start: `${SONNTAG}T10:00`, titel: 'Hochfest', ort: 'Dom' });
	expect(await senden(chef, { ...TERMIN, id: 'g2', titel: 'Anders' })).toBe(200);
	expect(await gespeichert('g2')).toMatchObject({
		...{ ...alt, start: TERMIN.start, titel: 'Hochfest', ort: 'Dom' }
	});
});

it('fremde Termine, Vergangenes und Unsinn bleiben draußen', async () => {
	await satz('termine', 'stunde', { start: TERMIN.start, gruppe: 'eins', titel: 'X', ort: 'Y' });
	expect(await senden(chef, { ...TERMIN, id: 'stunde' })).toBe(404);
	for (const falsch of [
		{ start: `${tagVor(1)}T09:30` },
		{ start: 'morgen' },
		{ titel: ' ' },
		{ titel: 'x'.repeat(500) },
		{ id: '' }
	])
		expect(await senden(chef, { ...TERMIN, ...falsch }), JSON.stringify(falsch)).toBe(400);
	expect(await senden(chef)).toBe(400);
	expect(await senden(chef, TERMIN, TERMIN)).toBe(400);
	expect(await zahl("saetze WHERE sammlung = 'termine'")).toBe(1);
});
