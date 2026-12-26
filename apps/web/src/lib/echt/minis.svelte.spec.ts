import { flushSync } from 'svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { demo, demoZuruecksetzen } from '../demo/zustand.svelte';
import { alleMinis, darfPlanFuehren, istMeinMini } from '../demo/minisAktionen.svelte';
import { merkmalSetzen } from '../demo/minisPlanAktionen.svelte';
import { alleMeldungenSchliessen, meldungen } from '../meldung.svelte';
import { geraet } from '../testraum/art';
import type { KontoStand } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
import type { MinisBefehl, ServerMinis } from '../testraum/minis';
import {
	alleBefehlen,
	minisBefehlen,
	minisBekannt,
	minisBeobachten,
	minisJetztSpeichern,
	minisLaden,
	minisStatus,
	serverMinisSetzen
} from './minis.svelte';

/* Minis-Dienstplan im echten Konto (Entscheidung 0020), der Server ist nachgebaut. */
const WOCHE = { sammlung: 'wochen', id: 'w1', tag: '2027-01-09', json: '{"beginn":"2027-01-03"}' };
const antwort = (mehr: Partial<ServerMinis> = {}): ServerMinis => ({
	...{
		fuehrt: true,
		gruppe: 'g1',
		stand: 3,
		eigene: ['lena'],
		termine: [],
		minisTermine: [],
		saetze: [WOCHE]
	},
	kinder: [
		{ id: 'lena', name: 'Lena', familie: 'f1' },
		{ id: 'emil', name: 'Emil', familie: 'f1' }
	],
	zeilen: [
		{ sammlung: 'einteilung', id: 'w1', kind: 'lena', pos: 0, tag: '2027-01-09', json: '{}' }
	],
	vertretungen: [],
	...mehr
});
let server: { holen: () => ServerMinis | null; post: (pfad: string, d: never) => [number, object] };
const geschickt: { pfad: string; daten: Record<string, unknown> }[] = [];
let ende = () => {};

beforeEach(() => {
	vi.useFakeTimers();
	geraet.echt = true;
	geschickt.length = 0;
	server = { holen: antwort, post: () => [200, { stand: 4 }] };
	vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
		if (init.method !== 'POST') {
			const d = server.holen();
			if (!d) throw new Error('kein Netz');
			return new Response(JSON.stringify(d));
		}
		const pfad = url.split('/api/minis')[1];
		const daten = JSON.parse(init.body as string);
		geschickt.push({ pfad, daten });
		const [status, d] = server.post(pfad, daten as never);
		return new Response(JSON.stringify(d), { status });
	});
	serverMinisSetzen(null);
});
afterEach(() => {
	ende();
	ende = () => {};
	alleMeldungenSchliessen();
	serverMinisSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});
async function starten() {
	await minisLaden();
	ende = minisBeobachten();
	flushSync();
	await vi.advanceTimersByTimeAsync(1_000);
}
/** Lässt die Wartezeit ablaufen und die Antwort ankommen. */
async function warten(ms = 1_000) {
	flushSync();
	await vi.advanceTimersByTimeAsync(ms);
	await minisJetztSpeichern();
}
const texte = () => meldungen.liste.map((m) => m.text).join(' ');

it('ohne Antwort ist der Plan unbekannt, nicht leer', async () => {
	server.holen = () => null;
	expect(await minisLaden()).toBe(false);
	expect(minisBekannt()).toBe(false);
	server.holen = antwort;
	expect(await minisLaden()).toBe(true);
	expect(minisBekannt()).toBe(true);
	expect(alleMinis()).toMatchObject([
		{ id: 'lena', name: 'Lena', familie: 'f1' },
		{ id: 'emil', name: 'Emil', familie: 'f1' }
	]);
	expect(istMeinMini('lena')).toBe(true);
	expect(istMeinMini('emil')).toBe(false);
});

it('bloßes Öffnen speichert nichts, eine Änderung nur sich selbst', async () => {
	await starten();
	expect(geschickt).toEqual([]);
	expect(merkmalSetzen('emil', 'obermini', true)).not.toBeNull();
	await warten();
	expect(geschickt).toHaveLength(1);
	expect(geschickt[0].daten).toMatchObject({ stand: 3, saetze: [], zeilenWeg: [] });
	// Das Merkmal selbst und sein Eintrag im Verlauf, sonst nichts.
	expect(geschickt[0].daten.zeilen).toMatchObject([
		{ sammlung: 'merkmale', kind: 'emil' },
		{ sammlung: 'merkmalVerlauf', kind: 'emil' }
	]);
	expect(minisStatus()).toBe('gespeichert');
	merkmalSetzen('emil', 'obermini', false);
	await warten();
	expect(geschickt[1].daten).toMatchObject({ stand: 4, zeilenWeg: [{ kind: 'emil' }] });
});

it('hat jemand anderes geändert, gilt dessen Fassung, und das steht auch da', async () => {
	await starten();
	server.post = () => [409, { fehler: 'inzwischen-geaendert' }];
	server.holen = () => antwort({ stand: 9, zeilen: [] });
	merkmalSetzen('emil', 'obermini', true);
	await minisJetztSpeichern();
	expect(geschickt).toHaveLength(1);
	expect(demo.minisMerkmale).toEqual({});
	expect(demo.dienstwochen[0].minis).toEqual([]);
	expect(texte()).toContain('nicht gespeichert');
	expect(minisStatus()).toBe('gespeichert');
});

it('ohne Netz bleibt die Änderung da und kommt später an', async () => {
	await starten();
	const ok = server.post;
	server.post = () => {
		throw new Error('kein Netz');
	};
	merkmalSetzen('emil', 'obermini', true);
	await minisJetztSpeichern();
	expect(minisStatus()).toBe('wartet');
	await minisLaden();
	expect(demo.minisMerkmale.emil).toEqual({ obermini: true });
	server.post = ok;
	await warten(5_000);
	expect(minisStatus()).toBe('gespeichert');
});

it('was der Server ablehnt, schickt die App nicht endlos', async () => {
	await starten();
	server.post = () => [400, { fehler: 'ungültig' }];
	merkmalSetzen('emil', 'obermini', true);
	await warten();
	await warten(120_000);
	expect(geschickt).toHaveLength(1);
	expect(minisStatus()).toBe('nicht-angenommen');
});

it('Familien: erst der Server, dann die Anzeige', async () => {
	server.holen = () => antwort({ fuehrt: false });
	await starten();
	expect(darfPlanFuehren()).toBe(false);
	const v = { id: 'v1', dienstwocheId: 'w1', gottesdienstId: 't1', von: 'lena', bestaetigt: false };
	const befehl = ['kann-nicht', { woche: 'w1', termin: 't1', kind: 'lena' }] as const;
	server.post = () => [404, { fehler: 'nicht-gefunden' }];
	expect(await minisBefehlen([...befehl])).toContain('Das geht nicht mehr');
	expect(demo.vertretungen).toEqual([]);
	server.post = () => [200, { stand: 4 }];
	server.holen = () => antwort({ fuehrt: false, stand: 4, vertretungen: [v] });
	expect(await minisBefehlen([...befehl])).toBeUndefined();
	expect(demo.vertretungen).toEqual([v]);
	expect(geschickt.every((g) => g.pfad === '/kann-nicht')).toBe(true);
	// Familien schicken nie den Plan selbst.
	demo.minisMerkmale.lena = { obermini: true };
	flushSync();
	await vi.advanceTimersByTimeAsync(2_000);
	expect(geschickt).toHaveLength(2);
});

const TERMIN = { id: 'x1', start: '2027-01-08T14:00', titel: 'Begräbnis', ort: 'Pfarrkirche' };
const HOCHZEIT = { ...TERMIN, id: 'x2', titel: 'Hochzeit' };

const konto = (art: 'admin' | 'minis') =>
	({
		...{ id: 'z1', name: 'Anna', email: 'a@example.org', testbereich: false, stark: true },
		...{ rollen: [{ id: 'r1', art, gruppe: null, gruppenname: '' }], kinder: [] }
	}) as unknown as KontoStand;

it('Minis-Verantwortliche ohne Verwaltung bekommen und speichern Extra-Termine hier', async () => {
	const kalender = demo.termine.filter((t) => !t.extra && !t.probe).length;
	kontoStand.wert = konto('minis');
	server.holen = () => antwort({ minisTermine: [{ ...TERMIN, extra: true, abgesagt: true }] });
	await starten();
	expect(demo.termine).toHaveLength(kalender + 1);
	expect(demo.termine.at(-1)).toEqual({ ...TERMIN, extra: true, gruppe: 'minis' });
	expect(demo.abgesagt).toContain('x1');
	expect(geschickt).toEqual([]);

	demo.termine = [
		...demo.termine.filter((t) => t.id !== 'x1'),
		{ ...HOCHZEIT, extra: true, gruppe: 'minis' }
	];
	demo.minisExtras = [{ terminId: 'x2', art: 'hochzeit', gesucht: 2, meldungen: [] }];
	await warten();
	// Zuerst der Termin, dann der Plan, der auf ihn verweist.
	expect(geschickt.map((g) => g.pfad)).toEqual(['/termine', '/speichern']);
	expect(geschickt[0].daten).toEqual({
		termine: [{ ...HOCHZEIT, ende: null, probe: null, abgesagt: false }],
		weg: ['x1']
	});
	expect(geschickt[1].daten).toMatchObject({ saetze: [{ sammlung: 'extras', id: 'x2' }] });
	await warten();
	expect(geschickt).toHaveLength(2);
	expect(minisStatus()).toBe('gespeichert');
	kontoStand.wert = undefined;
});

it.each([
	['Verwaltung', konto('admin')],
	['Konto lädt noch', undefined],
	['Konto nicht erreichbar', null]
])('der Kalender bleibt unberührt: %s', async (_name, wert) => {
	kontoStand.wert = wert;
	const vorher = JSON.stringify(demo.termine);
	server.holen = () => antwort({ minisTermine: [{ ...TERMIN, extra: true }] });
	await starten();
	expect(JSON.stringify(demo.termine)).toBe(vorher);
	demo.termine = demo.termine.filter((t) => !t.extra);
	await warten();
	expect(geschickt).toEqual([]);
	kontoStand.wert = undefined;
});

it('mehrere Befehle: beim ersten Nein ist Schluss, mit dem Grund', async () => {
	server.holen = () => antwort({ fuehrt: false });
	await starten();
	server.post = (_, d: { kind: string }) =>
		d.kind === 'emil' ? [404, { fehler: 'nicht-gefunden' }] : [200, { stand: 4 }];
	const gewand = (kind: string) => ['gewand', { kind }] as MinisBefehl;
	const fehler = await alleBefehlen([gewand('lena'), gewand('emil'), gewand('lena')]);
	expect(fehler).toContain('Das geht nicht mehr');
	expect(geschickt).toHaveLength(2);
});

it('ohne eigenen Satz gelten die OÖ-Ferien, erst eine Änderung wird gespeichert', async () => {
	await starten();
	expect(demo.minisFerien.length).toBeGreaterThan(10);
	expect(geschickt).toEqual([]);
	demo.minisFerien = demo.minisFerien.slice(1);
	await warten();
	expect(geschickt[0].daten).toMatchObject({ saetze: [{ sammlung: 'ferien' }] });
});
