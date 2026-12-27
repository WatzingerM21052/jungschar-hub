import { describe, expect, it } from 'vitest';
import {
	ANFRAGE_MS,
	FUND_NAMEN_MS,
	alteFundeLoeschen,
	alteFundNamenLoeschen
} from '../src/aufraeumen';
import { tagVor } from '../src/kindrechte';
import { testWelt, type Person } from './welt';

/* Fundbüro (Entscheidung 0023): alle sehen die Sachen, Namen sieht nur die Leitung. */
const { w, person, zahl, ohneLogin } = testWelt('fundbuero', ['fundstuecke']);
const F = (mehr: object = {}) => ({
	id: 'f1',
	neu: true,
	was: 'Kappe',
	beschreibung: 'Grün',
	wo: 'Pfarrheim',
	gefunden: '2026-10-09',
	bild: 'kappe',
	...mehr
});
const alle = async (p: Person) => (await p.ruf('')).d.fundstuecke as Record<string, unknown>[];

describe('Eintragen', () => {
	it('darf jede Leitung, sehen kann es jedes Konto', async () => {
		for (const [art, gruppe] of [['admin'], ['verantwortlich'], ['gl', 'eins'], ['minis']] as [
			string,
			string?
		][]) {
			const p = await person(art, [[art, gruppe]]);
			expect((await p.ruf('/speichern', F({ id: art }))).status, art).toBe(200);
			expect((await p.ruf('')).d.leitung, art).toBe(true);
		}
		const familie = await person('familie');
		const { d } = await familie.ruf('');
		expect(d.leitung).toBe(false);
		expect(d.fundstuecke).toHaveLength(4);
		expect(d.fundstuecke).toContainEqual({
			id: 'gl',
			was: 'Kappe',
			beschreibung: 'Grün',
			wo: 'Pfarrheim',
			gefunden: '2026-10-09',
			bild: 'kappe',
			gemeldet: false,
			vonMir: false
		});
	});

	it('nicht für Familien, schwache Sitzungen, fremde Räume und ohne Login', async () => {
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/speichern', F());
		const fremd = await person('fremd', [['admin']], { raum: 'testdaten' });
		for (const p of [
			await person('familie'),
			await person('schwach', [['admin']], { stark: false }),
			fremd
		]) {
			expect((await p.ruf('/speichern', F({ neu: false, was: 'X' }))).status, p.id).toBe(404);
			expect((await p.ruf('/speichern', F({ was: 'X' }))).status, p.id).toBe(404);
			expect((await p.ruf('/weg', { id: 'f1', weg: 'abgeholt' })).status, p.id).toBe(404);
		}
		expect(await alle(fremd)).toEqual([]);
		expect(await alle(admin)).toMatchObject([{ was: 'Kappe' }]);
		expect(await ohneLogin()).toBe(401);
	});

	it('ein zweiter Versuch legt nichts doppelt an, Ändern geht nur bei Vorhandenem', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', F());
		await gl.ruf('/speichern', F());
		expect(await zahl('fundstuecke')).toBe(1);
		expect((await gl.ruf('/speichern', F({ neu: false, was: 'Haube', bild: null }))).status).toBe(
			200
		);
		expect(await alle(gl)).toMatchObject([{ was: 'Haube' }]);
		expect((await alle(gl))[0]).not.toHaveProperty('bild');
		expect((await gl.ruf('/speichern', F({ id: 'nix', neu: false }))).status).toBe(404);
	});

	it('lehnt Unvollständiges ab', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		for (const mehr of [
			{ was: ' ' },
			{ was: 'x'.repeat(41) },
			{ beschreibung: 'x'.repeat(81) },
			{ wo: 5 },
			{ gefunden: '2026-02-30' },
			{ gefunden: tagVor(-1) },
			{ bild: 'https://boese.example/x.png' },
			{ id: '' },
			{ neu: undefined }
		])
			expect((await gl.ruf('/speichern', F(mehr))).status, JSON.stringify(mehr)).toBe(400);
		expect(await zahl('fundstuecke')).toBe(0);
	});
});

describe('Das gehört uns!', () => {
	it('alle sehen, dass sich wer gemeldet hat, die Namen nur die Leitung', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', F());
		const [a, b, zuschauer] = [await person('anna'), await person('bernd'), await person('chris')];
		expect((await a.ruf('/melden', { id: 'f1', ja: true })).status).toBe(200);
		// Die richtige Familie kann sich auch danach noch melden.
		expect((await b.ruf('/melden', { id: 'f1', ja: true })).status).toBe(200);
		await b.ruf('/melden', { id: 'f1', ja: true });
		expect(await alle(a)).toMatchObject([{ gemeldet: true, vonMir: true }]);
		const { d } = await zuschauer.ruf('');
		expect(d.fundstuecke).toMatchObject([{ gemeldet: true, vonMir: false }]);
		expect(JSON.stringify(d)).not.toMatch(/anna|bernd|meldungen/);
		// Auch Leitende mit schwacher Sitzung sehen keine Namen.
		const schwach = await person('schwach', [['admin']], { stark: false });
		expect(JSON.stringify((await schwach.ruf('')).d)).not.toMatch(/anna|bernd/);
		expect((await alle(gl))[0].meldungen).toEqual([
			{ name: 'anna', am: expect.any(Number) },
			{ name: 'bernd', am: expect.any(Number) }
		]);
	});

	it('zurücknehmen gilt nur für die eigene Meldung', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', F());
		const [a, b] = [await person('anna'), await person('bernd')];
		await a.ruf('/melden', { id: 'f1', ja: true });
		await b.ruf('/melden', { id: 'f1', ja: false });
		expect(await alle(b)).toMatchObject([{ gemeldet: true, vonMir: false }]);
		await a.ruf('/melden', { id: 'f1', ja: false });
		expect(await alle(b)).toMatchObject([{ gemeldet: false }]);
	});

	it('nicht in fremden Räumen und nicht bei Ausgetragenem', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', F());
		const fremd = await person('fremd', [], { raum: 'testdaten' });
		expect((await fremd.ruf('/melden', { id: 'f1', ja: true })).status).toBe(404);
		await gl.ruf('/weg', { id: 'f1', weg: 'abgeholt' });
		const a = await person('anna');
		expect((await a.ruf('/melden', { id: 'f1', ja: true })).status).toBe(404);
		expect(await zahl('fund_meldungen')).toBe(0);
	});
});

describe('Austragen und löschen', () => {
	it('verschwindet für alle und kommt mit Rückgängig samt Meldungen zurück', async () => {
		const [gl, a] = [await person('gl', [['gl', 'eins']]), await person('anna')];
		await gl.ruf('/speichern', F());
		await a.ruf('/melden', { id: 'f1', ja: true });
		for (const weg of ['abgeholt', 'weitergegeben', 'geloescht']) {
			expect((await gl.ruf('/weg', { id: 'f1', weg })).status).toBe(200);
			expect(await alle(a)).toEqual([]);
			expect((await gl.ruf('/weg', { id: 'f1', weg })).status).toBe(404);
			expect((await gl.ruf('/weg', { id: 'f1', weg: null })).status).toBe(200);
			expect(await alle(a)).toMatchObject([{ id: 'f1', vonMir: true }]);
		}
		expect((await gl.ruf('/weg', { id: 'f1', weg: 'verbrannt' })).status).toBe(400);
		expect((await gl.ruf('/weg', { id: 'f1' })).status).toBe(400);
	});

	it('Gelöschtes verschwindet nach 30 Tagen ganz, Abgeholtes bleibt fürs Archiv', async () => {
		const [gl, a] = [await person('gl', [['gl', 'eins']]), await person('anna')];
		for (const id of ['f1', 'f2', 'f3']) {
			await gl.ruf('/speichern', F({ id }));
			await a.ruf('/melden', { id, ja: true });
		}
		await gl.ruf('/weg', { id: 'f1', weg: 'geloescht' });
		await gl.ruf('/weg', { id: 'f2', weg: 'abgeholt' });
		await alteFundeLoeschen(w.db);
		expect(await zahl('fundstuecke')).toBe(3);
		await alteFundeLoeschen(w.db, Date.now() + ANFRAGE_MS + 1000);
		expect(await zahl("fundstuecke WHERE id = 'f1'")).toBe(0);
		expect(await zahl('fundstuecke')).toBe(2);
		expect(await zahl('fund_meldungen')).toBe(2);
	});

	it('ein gelöschtes Konto nimmt seine Meldungen mit', async () => {
		const [gl, a] = [await person('gl', [['gl', 'eins']]), await person('anna')];
		await gl.ruf('/speichern', F());
		await a.ruf('/melden', { id: 'f1', ja: true });
		await w.db.prepare('DELETE FROM zugaenge WHERE id = ?1').bind(a.id).run();
		expect(await alle(gl)).toMatchObject([{ gemeldet: false, meldungen: [] }]);
	});
});

describe('Archiv (Entscheidung 0025)', () => {
	const archiv = async (p: Person) =>
		(await p.ruf('/archiv')).d.erledigt as Record<string, unknown>[];

	it('die Leitung sieht alles Ausgetragene, andere nur, was sie gemeldet hatten', async () => {
		const [gl, a, b] = [
			await person('gl', [['gl', 'eins']]),
			await person('anna'),
			await person('bernd')
		];
		for (const id of ['f1', 'f2', 'f3', 'f4']) await gl.ruf('/speichern', F({ id }));
		await a.ruf('/melden', { id: 'f1', ja: true });
		await gl.ruf('/weg', { id: 'f1', weg: 'abgeholt' });
		await gl.ruf('/weg', { id: 'f2', weg: 'weitergegeben' });
		await gl.ruf('/weg', { id: 'f3', weg: 'geloescht' });

		const alles = await archiv(gl);
		expect(alles.map((f) => [f.id, f.art]).sort()).toEqual([
			['f1', 'abgeholt'],
			['f2', 'weitergegeben']
		]);
		expect(alles.find((f) => f.id === 'f1')).toMatchObject({
			von: 'gl',
			meldungen: [{ name: 'anna' }]
		});
		expect(await archiv(a)).toEqual([
			{
				id: 'f1',
				was: 'Kappe',
				beschreibung: 'Grün',
				wo: 'Pfarrheim',
				gefunden: '2026-10-09',
				art: 'abgeholt',
				am: expect.any(Number),
				vonMir: true
			}
		]);
		expect(await archiv(b)).toEqual([]);
		// Schwache Sitzung und fremder Raum bekommen nichts von der Leitung.
		expect(await archiv(await person('schwach', [['admin']], { stark: false }))).toEqual([]);
		expect(await archiv(await person('fremd', [['admin']], { raum: 'testdaten' }))).toEqual([]);
	});

	it('zurückgeholt ist es wieder im Fundbüro, nicht mehr weitergegeben', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', F());
		await gl.ruf('/weg', { id: 'f1', weg: 'weitergegeben' });
		await gl.ruf('/weg', { id: 'f1', weg: null });
		expect(await archiv(gl)).toEqual([]);
		await gl.ruf('/weg', { id: 'f1', weg: 'abgeholt' });
		expect(await archiv(gl)).toMatchObject([{ art: 'abgeholt' }]);
	});

	it('nach einem Jahr verschwinden die Namen, das Stück bleibt', async () => {
		const [gl, a] = [await person('gl', [['gl', 'eins']]), await person('anna')];
		for (const id of ['f1', 'f2']) {
			await gl.ruf('/speichern', F({ id }));
			await a.ruf('/melden', { id, ja: true });
		}
		await gl.ruf('/weg', { id: 'f1', weg: 'abgeholt' });
		await alteFundNamenLoeschen(w.db);
		expect(await zahl('fund_meldungen')).toBe(2);
		await alteFundNamenLoeschen(w.db, Date.now() + FUND_NAMEN_MS + 1000);
		// Was noch da liegt, behält seine Meldung: Die Übergabe ist noch offen.
		expect(await zahl("fund_meldungen WHERE fund = 'f2'")).toBe(1);
		expect(await zahl('fund_meldungen')).toBe(1);
		expect(await archiv(gl)).toMatchObject([{ id: 'f1', meldungen: [] }]);
		expect(await archiv(a)).toEqual([]);
	});
});

it('Austragen, Löschen und Zurückholen stehen im Protokoll (Entscheidung 0027)', async () => {
	const aktionen = async () =>
		(
			await w.db.prepare('SELECT aktion FROM zugriffe ORDER BY aktion').all<{ aktion: string }>()
		).results.map((x) => x.aktion);
	const a = await person('admin', [['admin']]);
	await a.ruf('/speichern', F());
	for (const weg of ['abgeholt', null, 'geloescht']) await a.ruf('/weg', { id: 'f1', weg });
	expect(await aktionen()).toEqual([
		'fundstueck-ausgetragen',
		'fundstueck-geloescht',
		'fundstueck-zurueckgeholt'
	]);
	await a.ruf('/weg', { id: 'nix', weg: 'abgeholt' });
	expect(await zahl('zugriffe')).toBe(3);
});
