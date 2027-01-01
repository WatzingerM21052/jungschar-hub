import { describe, expect, it } from 'vitest';
import app from '../src/index';
import { alteBilderLoeschen, FREI_MS } from '../src/bilder';
import { SPEICHER_MAX } from '../src/lager';
import { tagVor } from '../src/kindrechte';
import { jpeg, segment } from './testbild';
import { testWelt, type Person } from './welt';

/* Eigene Bilder (Entscheidung 0028): privat, geprüft und nie über der Obergrenze. */
const { w, person, satz, zahl } = testWelt('bilder', ['bilder', 'alben', 'fundstuecke']);
const B = 'https://app.example';
const A = '11111111-1111-4111-8111-111111111111';
const Z = '22222222-2222-4222-8222-222222222222';
const TAG = 24 * 60 * 60_000;

const anfrage = (p: Person | null, pfad: string, init: RequestInit = {}) =>
	app.request(
		`${B}/api${pfad}`,
		{
			...init,
			headers: {
				Origin: B,
				...(p ? { Cookie: `__Host-sitzung=${p.id.slice(2)}` } : {}),
				...(init.headers as Record<string, string>)
			}
		},
		w.env
	);
const holen = (p: Person | null, id = A, g = 'gross', headers = {}) =>
	anfrage(p, `/bilder/${id}/${g}`, { headers });
const laden = async (p: Person | null, id = A, gross = jpeg(), klein = jpeg({ inhalt: 'k' })) => {
	const body = new FormData();
	body.set('gross', new File([gross], 'IMG_Ida.jpg'));
	body.set('klein', new File([klein], 'k.jpg'));
	return (await anfrage(p, `/bilder/${id}`, { method: 'POST', body })).status;
};
const belegt = () => w.db.prepare('SELECT bytes FROM speicher').first<number>('bytes');
const leer = () => w.db.prepare('UPDATE speicher SET bytes = 0').run();
const imLager = async (id = A) => (await w.env.DATEIEN!.list({ prefix: `bilder/${id}/` })).objects;
const nacht = (nach = 0) => alteBilderLoeschen(w.db, w.env.DATEIEN, Date.now() + nach);

describe('Hochladen', () => {
	it('darf jede Leitung, sehen darf es jedes Konto im selben Bereich', async () => {
		await leer();
		for (const [i, art] of ['admin', 'verantwortlich', 'gl', 'minis'].entries()) {
			const p = await person(art, [[art, art === 'gl' ? 'eins' : undefined]]);
			expect(await laden(p, A.replace(/1$/, String(i))), art).toBe(200);
		}
		const familie = await person('familie');
		const r = await holen(familie, A.replace(/1$/, '0'));
		expect(r.status).toBe(200);
		expect(new Uint8Array(await r.arrayBuffer())).toEqual(jpeg());
		expect(r.headers.get('Content-Type')).toBe('image/jpeg');
		expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(r.headers.get('Cache-Control')).toBe('private, no-cache');
	});

	it('nicht für Familien, schwache Sitzungen, das Testkonto und ohne Login', async () => {
		const familie = await person('familie');
		const schwach = await person('schwach', [['admin']], { stark: false });
		const test = await person('test', [['admin']], { raum: 'testdaten' });
		for (const p of [familie, schwach, test]) expect(await laden(p), p.id).toBe(404);
		expect(await laden(null)).toBe(401);
		expect(await zahl('bilder')).toBe(0);
	});

	it('Fremde und Ausgeloggte sehen nichts', async () => {
		await laden(await person('admin', [['admin']]));
		expect((await holen(await person('test', [['admin']], { raum: 'testdaten' }))).status).toBe(
			404
		);
		expect((await holen(null)).status).toBe(401);
		expect((await holen(null, A, 'gross', { 'If-None-Match': `"${A}-gross"` })).status).toBe(401);
	});

	it('Ort und Kamera sind nach dem Hochladen weg', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin, A, jpeg({ zusatz: [segment(0xe1, 'Exif GPS 48.2')] }));
		expect(await (await holen(admin)).text()).not.toContain('GPS');
	});

	it('nimmt nur echte JPEG, eine richtige Kennung und erlaubte Größen', async () => {
		const admin = await person('admin', [['admin']]);
		const html = new Uint8Array(new TextEncoder().encode('<html></html>'));
		expect(await laden(admin, A, html)).toBe(400);
		expect(await laden(admin, A, jpeg(), html)).toBe(400);
		expect(await laden(admin, 'nix')).toBe(400);
		expect(await laden(admin, A, jpeg({ inhalt: 'x'.repeat(1_500_001) }))).toBe(400);
		expect(await laden(admin, A, jpeg({ inhalt: 'x'.repeat(2_000_000) }))).toBe(413);
		expect((await holen(admin, A, 'original')).status).toBe(404);
		expect(await zahl('bilder')).toBe(0);
	});

	it('kennt der Browser das Bild schon, wird es nicht noch einmal geschickt', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		const etag = (await holen(admin)).headers.get('ETag')!;
		const r = await holen(admin, A, 'gross', { 'If-None-Match': etag });
		expect(r.status).toBe(304);
		expect(r.headers.get('Cache-Control')).toBe('private, no-cache');
	});
});

describe('Platz', () => {
	it('ein zweiter Versuch belegt nichts doppelt, fremde Bilder lassen sich nicht überschreiben', async () => {
		await leer();
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		const einmal = await belegt();
		expect(einmal).toBe(jpeg().length + jpeg({ inhalt: 'k' }).length);
		expect(await laden(admin)).toBe(200);
		expect(await laden(await person('gl', [['gl', 'eins']]), A)).toBe(404);
		expect(await belegt()).toBe(einmal);
	});

	it('ein abgebrochenes Hochladen ist nicht sichtbar und lässt sich fertig machen', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		await w.db.prepare('UPDATE bilder SET fertig = 0').run();
		expect((await holen(admin)).status).toBe(404);
		expect(await laden(admin)).toBe(200);
		expect((await holen(admin)).status).toBe(200);
	});

	it('über der Obergrenze wird nichts mehr gespeichert', async () => {
		const admin = await person('admin', [['admin']]);
		await w.env.DATEIEN!.delete([`bilder/${A}/gross.jpg`, `bilder/${A}/klein.jpg`]);
		await w.db
			.prepare('UPDATE speicher SET bytes = ?1')
			.bind(SPEICHER_MAX - 10)
			.run();
		expect(await laden(admin)).toBe(507);
		expect(await zahl('bilder')).toBe(0);
		expect(await imLager()).toEqual([]);
		await leer();
	});
});

describe('Verwenden und aufräumen', () => {
	const album = (bild: string) => ({
		id: 'a1',
		neu: true,
		titel: 'See',
		tag: '2026-07-10',
		sichtbarkeit: 'jungschar',
		aktion: null,
		bild
	});
	const fund = (bild: string) => ({
		id: 'f1',
		neu: true,
		was: 'Haube',
		beschreibung: '',
		wo: '',
		gefunden: tagVor(0),
		bild
	});
	const speichern = async (p: Person, wo: string, daten: object) =>
		(
			await anfrage(p, `/${wo}/speichern`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(daten)
			})
		).status;

	it('Alben und Fundstücke nehmen nur Bilder, die es gibt', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		expect(await speichern(admin, 'galerie', album(`eigen:${Z}`))).toBe(404);
		expect(await speichern(admin, 'fundbuero', fund(`eigen:${Z}`))).toBe(404);
		expect(await speichern(admin, 'galerie', album('eigen:../x'))).toBe(400);
		expect(await speichern(admin, 'galerie', album(`eigen:${A}`))).toBe(200);
		expect(await speichern(admin, 'fundbuero', fund(`eigen:${A}`))).toBe(200);
	});

	it('Verwendetes bleibt, Unbenutztes geht nach der Frist samt Datei', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin, A);
		await laden(admin, Z);
		await satz('aktionen', 'see', { titel: 'See', motiv: `eigen:${A}` });
		await nacht();
		await nacht(FREI_MS - TAG);
		expect(await zahl('bilder')).toBe(2);
		await nacht(FREI_MS + TAG);
		expect((await holen(admin, A)).status).toBe(200);
		expect((await holen(admin, Z)).status).toBe(404);
		expect(await imLager(A)).toHaveLength(2);
		expect(await imLager(Z)).toEqual([]);
		expect(await belegt()).toBe(jpeg().length + jpeg({ inhalt: 'k' }).length);
	});

	it('Gruppen und Abzeichen behalten ihr Bild, auch eine Gruppe im Papierkorb', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin, A);
		await laden(admin, Z);
		const gruppe = (symbol: string) =>
			speichern(admin, 'kinder/gruppe', { name: 'Bären', alterVon: 8, alterBis: 10, symbol });
		expect(await gruppe('eigen:0b0e3b1e-9a7e-4a62-8f0f-2f6f5b0c9d11')).toBe(404);
		expect(await gruppe('motiv:../x')).toBe(400);
		expect(await gruppe('motiv:tierpark')).toBe(200);
		expect(await gruppe(`eigen:${A}`)).toBe(200);
		await satz('abzeichenKatalog', 'neu', { titel: 'Neu', motiv: `eigen:${Z}` });
		await nacht();
		await nacht(FREI_MS + TAG);
		expect(await zahl('bilder')).toBe(2);
		await w.db.batch([
			w.db.prepare(
				`INSERT INTO gruppen_papierkorb SELECT id, raum, name, symbol, alter_von, alter_bis, minis, stand, '{}', 1, 2, NULL
				FROM gruppen WHERE symbol LIKE 'eigen:%'`
			),
			w.db.prepare("DELETE FROM gruppen WHERE name = 'Bären'")
		]);
		await nacht();
		await nacht(FREI_MS + TAG);
		expect(await zahl('bilder')).toBe(2);
		await w.db.prepare('DELETE FROM gruppen_papierkorb').run();
	});

	it('wird ein Bild wieder verwendet, beginnt die Frist von vorne', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		await nacht();
		await speichern(admin, 'galerie', album(`eigen:${A}`));
		await nacht(FREI_MS + TAG);
		expect(await zahl('bilder WHERE frei_seit IS NULL')).toBe(1);
	});

	it('ausgetragene Fundstücke verlieren ihr Bild und lassen sich trotzdem zurückholen', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		await speichern(admin, 'fundbuero', fund(`eigen:${A}`));
		await w.db.prepare("UPDATE fundstuecke SET weg = 'abgeholt', weg_am = 1").run();
		await nacht();
		await nacht(FREI_MS + TAG);
		expect(await zahl('bilder')).toBe(0);
		expect(await zahl('fundstuecke WHERE bild IS NULL')).toBe(1);
	});

	it('scheitert der Speicher, bleibt die Zeile für die nächste Nacht', async () => {
		const admin = await person('admin', [['admin']]);
		await laden(admin);
		await nacht();
		const kaputt = { delete: () => Promise.reject(new Error('weg')) };
		await expect(alteBilderLoeschen(w.db, kaputt, Date.now() + FREI_MS + TAG)).rejects.toThrow();
		expect(await zahl('bilder')).toBe(1);
	});
});
