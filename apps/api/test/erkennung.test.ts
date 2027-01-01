import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/index';
import { alsBase64 } from '../src/krypto';
import { jpeg, segment } from './testbild';
import { RAUM, testWelt, type Person } from './welt';

/* Foto zum Erkennen (Prüfliste F5, Entscheidung 0037). */
const { w, person, kind, zahl } = testWelt('erkennung', ['schalter', 'konto_protokoll']);
type Wer =
	| 'admin'
	| 'verantwortlich'
	| 'gl'
	| 'andereGl'
	| 'adminGl'
	| 'schwach'
	| 'minis'
	| 'mutter'
	| 'fremd';
let p: Record<Wer, Person>;
const B = 'https://app.example';
const quadrat = jpeg({ breite: 256, hoehe: 256 });

const roh = (wer: Person, pfad: string, init: RequestInit = {}) =>
	app.request(
		`${B}/api/${pfad}`,
		{ ...init, headers: { Origin: B, Cookie: `__Host-sitzung=${wer.id.slice(2)}` } },
		w.env
	);
const laden = async (wer: Person, bild = quadrat, id = 'ida') => {
	const form = new FormData();
	form.set('bild', new File([bild], 'bild.jpg', { type: 'image/jpeg' }));
	return (await roh(wer, `erkennung/foto/${id}`, { method: 'POST', body: form })).status;
};
const sehen = async (wer: Person, id = 'ida') => (await roh(wer, `erkennung/foto/${id}`)).status;
const zustimmen = async (wer: Person, an = true, id = 'ida') =>
	(await wer.ruf('/zustimmung', { id, an })).status;
const schalten = async (wer: Person, an: boolean) => (await wer.ruf('/schalter', { an })).status;
const sql = (s: string) => w.db.prepare(s).run();
const fotos = () => zahl('erkennungsfotos');
const inListe = async (wer: Person, id = 'ida') => {
	const d = (await (await roh(wer, 'kinder?nach=')).json()) as {
		erkennung: boolean;
		kinder: { id: string; erkennungsfoto: number | null; erkennungSeiten: string[] }[];
	};
	return { an: d.erkennung, ...d.kinder.find((k) => k.id === id) };
};

beforeEach(async () => {
	const neu = async (n: Wer, rollen: [string, string?][] = [], stark = true) =>
		[n, await person(n, rollen, { stark })] as const;
	p = Object.fromEntries(
		await Promise.all([
			neu('admin', [['admin']]),
			neu('verantwortlich', [['verantwortlich']]),
			neu('gl', [['gl', 'eins']]),
			neu('andereGl', [['gl', 'zwei']]),
			neu('adminGl', [['admin'], ['gl', 'eins']]),
			neu('schwach', [['gl', 'eins']], false),
			neu('minis', [['minis']]),
			neu('mutter', [], false),
			neu('fremd', [], false)
		])
	) as Record<Wer, Person>;
	await kind('ida', 'eins', [[p.mutter]]);
	await schalten(p.admin, true);
});

describe('Ansehen', () => {
	it('nur die Familie und wer eine Gruppe des Kindes leitet, nicht die Verwaltung', async () => {
		await zustimmen(p.mutter);
		expect(await laden(p.mutter)).toBe(200);
		const darf = ['gl', 'adminGl', 'mutter'];
		for (const [n, wer] of Object.entries(p))
			expect([n, await sehen(wer)]).toEqual([n, darf.includes(n) ? 200 : 404]);
		// Die Liste sagt dasselbe wie der Abruf.
		for (const n of ['gl', 'adminGl', 'mutter', 'admin', 'verantwortlich'] as const)
			expect([n, !!(await inListe(p[n])).erkennungsfoto]).toEqual([n, darf.includes(n)]);
		expect((await inListe(p.gl)).erkennungSeiten).toEqual([]);
		expect((await inListe(p.mutter)).erkennungSeiten).toEqual(['eltern']);
	});

	it('kommt unverändert zurück, ohne Zwischenspeicher, und liegt verschlüsselt da', async () => {
		await zustimmen(p.mutter);
		const gross = jpeg({ breite: 200, hoehe: 200, inhalt: 'x'.repeat(100_000) });
		expect(await laden(p.mutter, gross)).toBe(200);
		const r = await roh(p.gl, 'erkennung/foto/ida');
		expect(new Uint8Array(await r.arrayBuffer())).toEqual(gross);
		expect(r.headers.get('Cache-Control')).toBe('no-store');
		const inhalt = await w.db.prepare('SELECT inhalt FROM erkennungsfotos').first<string>('inhalt');
		expect(inhalt).not.toContain(alsBase64(gross).slice(0, 40));
	});
});

describe('Hochladen', () => {
	it('nur die Familie, nur mit Einwilligung', async () => {
		expect(await laden(p.mutter)).toBe(404);
		await zustimmen(p.mutter);
		for (const n of ['admin', 'verantwortlich', 'gl', 'fremd'] as const) {
			expect([n, await laden(p[n])]).toEqual([n, 404]);
			expect([n, await zustimmen(p[n])]).toEqual([n, 404]);
			expect([n, (await p[n].ruf('/loeschen', { id: 'ida' })).status]).toEqual([n, 404]);
		}
		expect(await fotos()).toBe(0);
	});

	it('nur ein kleines quadratisches JPEG, Zusatzdaten fallen weg', async () => {
		await zustimmen(p.mutter);
		for (const falsch of [
			jpeg({ breite: 256, hoehe: 200 }),
			jpeg({ breite: 300, hoehe: 300 }),
			new Uint8Array(new TextEncoder().encode('<svg onload=alert(1)>'))
		])
			expect(await laden(p.mutter, falsch)).toBe(400);
		await laden(
			p.mutter,
			jpeg({ breite: 256, hoehe: 256, zusatz: [segment(0xe1, 'Exif GPS 48.2')] })
		);
		const r = await roh(p.gl, 'erkennung/foto/ida');
		expect(new Uint8Array(await r.arrayBuffer())).toEqual(quadrat);
	});
});

describe('Alter', () => {
	it('zwischen 14 und 17 braucht es beide, und jede Seite widerruft allein', async () => {
		const max = await person('max', [], { stark: false });
		const jahr = new Date().getFullYear() - 16;
		await kind('max', 'eins', [[p.mutter], [max, 'selbst']], { geboren: `${jahr}-01-01` });
		await zustimmen(p.mutter, true, 'max');
		expect(await laden(p.mutter, quadrat, 'max')).toBe(404);
		await zustimmen(max, true, 'max');
		expect(await laden(max, quadrat, 'max')).toBe(200);
		expect(await sehen(p.gl, 'max')).toBe(200);
		expect(await zustimmen(max, false, 'max')).toBe(200);
		expect(await fotos()).toBe(0);
		expect(await sehen(p.gl, 'max')).toBe(404);
		// Ab 18 entscheidet nur noch das Mitglied.
		await sql("UPDATE kinder SET geburtsdatum = '2000-01-01' WHERE id = 'max'");
		expect(await zustimmen(p.mutter, true, 'max')).toBe(404);
		await zustimmen(max, true, 'max');
		await laden(max, quadrat, 'max');
		expect(await sehen(p.mutter, 'max')).toBe(404);
		expect(await sehen(p.gl, 'max')).toBe(200);
	});
});

describe('Weg damit', () => {
	beforeEach(async () => {
		await zustimmen(p.mutter);
		await laden(p.mutter);
		expect(await fotos()).toBe(1);
	});

	it('Widerruf löscht sofort, Löschen lässt die Einwilligung', async () => {
		expect((await p.mutter.ruf('/loeschen', { id: 'ida' })).status).toBe(200);
		expect([await fotos(), await zahl('erkennung_zustimmungen')]).toEqual([0, 1]);
		await laden(p.mutter);
		await zustimmen(p.mutter, false);
		expect([await fotos(), await zahl('erkennung_zustimmungen')]).toEqual([0, 0]);
	});

	it('beim Austritt, im Papierkorb und mit dem Kind', async () => {
		await sql("UPDATE kinder SET tshirt = 'M' WHERE id = 'ida'");
		expect(await fotos()).toBe(1);
		await sql("UPDATE kinder SET status = 'gesperrt' WHERE id = 'ida'");
		expect(await fotos()).toBe(0);
		await sql("UPDATE kinder SET status = 'aktiv' WHERE id = 'ida'");
		await laden(p.mutter);
		await sql("UPDATE kinder SET weg_am = 1, weg_bis = 2 WHERE id = 'ida'");
		expect(await fotos()).toBe(0);
	});
});

describe('Schalter', () => {
	it('ist am Anfang aus, und nur der Admin schaltet', async () => {
		await sql('DELETE FROM schalter');
		expect((await inListe(p.mutter)).an).toBe(false);
		for (const n of ['verantwortlich', 'gl', 'mutter'] as const)
			expect(await schalten(p[n], true)).toBe(404);
		expect(await zustimmen(p.mutter)).toBe(404);
		expect(await laden(p.mutter)).toBe(404);
	});

	it('aus: niemand sieht etwas, widerrufen und löschen geht trotzdem', async () => {
		await zustimmen(p.mutter);
		await laden(p.mutter);
		await schalten(p.admin, false);
		for (const wer of [p.gl, p.mutter]) expect(await sehen(wer)).toBe(404);
		expect(await fotos()).toBe(1);
		expect(await zustimmen(p.mutter, false)).toBe(200);
		expect(await fotos()).toBe(0);
	});
});

it('ins Protokoll kommt nur, dass sich etwas geändert hat', async () => {
	await zustimmen(p.mutter);
	await zustimmen(p.mutter);
	await laden(p.mutter);
	const r = await w.db
		.prepare(`SELECT aktion FROM zugriffe WHERE raum = '${RAUM}' ORDER BY am`)
		.all<{ aktion: string }>();
	expect(r.results.map((x) => x.aktion).sort()).toEqual([
		'erkennung-eingeschaltet',
		'foto-zustimmung',
		'kind-bearbeitet'
	]);
});
