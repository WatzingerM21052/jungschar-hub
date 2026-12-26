import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demo, demoZuruecksetzen } from '../demo/zustand.svelte';
import type { GruppenQuelle } from '../gruppe/quelle';
import { meldungen } from '../meldung.svelte';
import type { EchtesKind, Gruppe } from '../testraum/kinder';
import { serverQuelle } from './gruppenQuelle.svelte';
import { serverListen, serverListenSetzen } from './listen.svelte';

/* Ein kleiner Server: merkt sich Anwesenheit und Abzeichen und zählt die Anfragen. */
const gruppe = { id: 'g', name: 'Bären' } as Gruppe;
const kind = (id: string, mehr = {}) =>
	({ id, vorname: id, nachname: 'Test', status: 'aktiv', gruppen: ['g'], ...mehr }) as EchtesKind;
let da: Record<string, Set<string>>;
let vergaben: { kind: string; id: string; datum: string }[];
let rufe: { pfad: string; d: Record<string, unknown> }[];
let kaputt: boolean;
let warten: Promise<void> | null;

const antworten: Record<string, (d: Record<string, unknown>) => object> = {
	'/api/anwesenheit/stunden': () => ({
		stunden: ['s1', 's2'].map((id) => ({
			termin: { id, titel: 'Stunde', gruppe: 'g', start: '2026-12-01T17:00' },
			abgesagt: false,
			eingetragen: id in da,
			da: [...(da[id] ?? [])]
		}))
	}),
	'/api/abzeichen/liste': () => ({ katalog: [{ id: 'lager', titel: 'Lager' }], vergaben }),
	'/api/anwesenheit/setzen': (d) => {
		const t = d.termin as string;
		const neu = !(t in da);
		const liste = (da[t] ??= new Set());
		const geaendert = (d.kinder as string[]).filter((k) => liste.has(k) !== d.da);
		for (const k of geaendert)
			if (d.da) liste.add(k);
			else liste.delete(k);
		return { geaendert, neu };
	},
	'/api/anwesenheit/leeren': (d) => {
		if (!da[d.termin as string]?.size) delete da[d.termin as string];
		return { ok: true };
	},
	'/api/abzeichen/vergeben': (d) => {
		const geaendert = (d.kinder as string[]).filter(
			(k) => !vergaben.some((v) => v.kind === k && v.id === d.abzeichen && v.datum === d.datum)
		);
		for (const k of geaendert)
			vergaben.push({ kind: k, id: d.abzeichen as string, datum: d.datum as string });
		return { geaendert };
	}
};

async function quelle(kinder = [kind('a'), kind('b')]): Promise<GruppenQuelle> {
	const q = await serverQuelle(gruppe, kinder, false);
	if ('fehler' in q) throw new Error(q.fehler);
	return q;
}
const ruhig = (q: GruppenQuelle) => vi.waitFor(() => expect(q.speichert).toBe(false));
const gesetzt = () => rufe.filter((r) => r.pfad === '/api/anwesenheit/setzen').map((r) => r.d);

beforeEach(() => {
	demoZuruecksetzen();
	[da, vergaben, rufe, kaputt, warten] = [{}, [], [], false, null];
	meldungen.liste = [];
	serverListenSetzen({});
	vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
		const pfad = url.replace(/^https?:\/\/[^/]+/, '');
		const d = JSON.parse((init.body as string) ?? '{}');
		rufe.push({ pfad, d });
		await warten;
		if (kaputt && /setzen|vergeben/.test(pfad)) return new Response('{}', { status: 500 });
		return Response.json(antworten[pfad](d));
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverListenSetzen(null);
});

describe('Anwesenheit am Server', () => {
	it('zeigt nur aktive Kinder der Gruppe und nichts davon im Demo-Speicher', async () => {
		const vorher = JSON.stringify([demo.kinder, demo.anwesenheit, demo.abzeichen]);
		const q = await quelle([
			kind('a'),
			kind('weg', { status: 'gesperrt' }),
			kind('fremd', { gruppen: ['x'] })
		]);
		expect(q.kinder.map((k) => k.id)).toEqual(['a']);
		q.umschalten('s1', 'a');
		await ruhig(q);
		expect(JSON.stringify([demo.kinder, demo.anwesenheit, demo.abzeichen])).toBe(vorher);
	});

	it('zeigt Haken sofort und schickt schnelle Tipps gesammelt, der letzte zählt', async () => {
		const q = await quelle();
		let weiter = () => {};
		warten = new Promise((r) => (weiter = r));
		q.umschalten('s1', 'a');
		expect(q.anwesenheit.s1).toEqual(['a']);
		await vi.waitFor(() => expect(gesetzt()).toHaveLength(1));
		// Während die erste Anfrage läuft: b an, a aus, a wieder an, a aus.
		q.umschalten('s1', 'b');
		for (let i = 0; i < 3; i++) q.umschalten('s1', 'a');
		expect(q.speichert).toBe(true);
		weiter();
		await ruhig(q);
		expect(gesetzt().slice(1)).toEqual([
			{ termin: 's1', kinder: ['b'], da: true },
			{ termin: 's1', kinder: ['a'], da: false }
		]);
		expect([...da.s1]).toEqual(['b']);
		expect(q.anwesenheit.s1).toEqual(['b']);
		expect(serverListen()).toEqual({ s1: 1 });
	});

	it('lädt nach einem Fehler den echten Stand und sagt es', async () => {
		da = { s1: new Set(['b']) };
		const q = await quelle();
		kaputt = true;
		q.umschalten('s1', 'a');
		await ruhig(q);
		expect(q.anwesenheit.s1).toEqual(['b']);
		expect(meldungen.liste.at(-1)?.text).toMatch(/^Das wurde nicht gespeichert/);
	});

	it('Rückgängig nimmt nur die eigene Änderung zurück, eine neue Liste ist wieder offen', async () => {
		da = { s1: new Set(['a']) };
		const q = await quelle();
		(await q.setzen('s1', ['a', 'b'], true))!();
		await ruhig(q);
		expect([...da.s1]).toEqual(['a']);
		(await q.setzen('s2', ['a', 'b'], true))!();
		await ruhig(q);
		expect('s2' in da).toBe(false);
		expect('s2' in q.anwesenheit).toBe(false);
		expect(serverListen()).toEqual({ s1: 1 });
	});

	it('teilt große Gruppen auf', async () => {
		const viele = Array.from({ length: 320 }, (_, i) => kind(`k${i}`));
		const q = await quelle(viele);
		await q.setzen(
			's1',
			viele.map((k) => k.id),
			true
		);
		expect(gesetzt().map((d) => (d.kinder as string[]).length)).toEqual([150, 150, 20]);
		expect(q.anwesenheit.s1).toHaveLength(320);
	});
});

it('vergibt Abzeichen nur an Kinder, die es an dem Tag noch nicht haben', async () => {
	vergaben = [{ kind: 'a', id: 'lager', datum: '2026-08-01' }];
	const q = await quelle();
	expect(await q.vergeben('lager', ['a', 'b'], '2026-08-01')).toEqual(['b']);
	expect(q.abzeichen.b).toEqual([{ id: 'lager', datum: '2026-08-01' }]);
	expect(q.abzeichen.a).toHaveLength(1);
	kaputt = true;
	expect(await q.vergeben('lager', ['a'], '2026-09-01')).toBeNull();
});
