import { describe, expect, it } from 'vitest';
import { ANFRAGE_MS, alteAlbenLoeschen } from '../src/aufraeumen';
import { tagVor } from '../src/kindrechte';
import { testWelt, type Person } from './welt';

/* Galerie (Entscheidung 0024): Wer ein Album sieht, entscheidet der Server. */
const { w, person, kind, satz, zahl, ohneLogin } = testWelt('galerie', [
	'alben',
	'aktion_anmeldungen'
]);
const A = (mehr: object = {}) => ({
	id: 'a1',
	neu: true,
	titel: 'Seelager',
	tag: '2026-07-10',
	sichtbarkeit: 'jungschar',
	aktion: null,
	bild: 'zeltlager',
	...mehr
});
const N = (mehr: object = {}) => A({ sichtbarkeit: 'teilnehmende', aktion: 'see', ...mehr });
const alle = async (p: Person) => (await p.ruf('')).d.alben as Record<string, unknown>[];
const ids = async (p: Person) => (await alle(p)).map((a) => a.id);
const aktion = (plaetze = 5) => satz('aktionen', 'see', { titel: 'Seelager', plaetze });
const angemeldet = (kindId: string, am: number) =>
	w.db
		.prepare(
			"INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am) VALUES ('betrieb', 'see', ?1, 'x', ?2)"
		)
		.bind(kindId, am)
		.run();

describe('Anlegen und ändern', () => {
	it('darf die Leitung der Jungschar, reine Minis-Verantwortliche nicht', async () => {
		for (const [art, gruppe] of [['admin'], ['verantwortlich'], ['gl', 'eins']] as [
			string,
			string?
		][]) {
			const p = await person(art, [[art, gruppe]]);
			expect((await p.ruf('/speichern', A({ id: art }))).status, art).toBe(200);
			expect((await p.ruf('')).d.leitung, art).toBe(true);
		}
		const minis = await person('minis', [['minis']]);
		expect((await minis.ruf('/speichern', A({ id: 'm' }))).status).toBe(404);
		expect((await minis.ruf('')).d.leitung).toBe(false);
		expect(await zahl('alben')).toBe(3);
	});

	it('nicht für Familien, schwache Sitzungen, fremde Räume und ohne Login', async () => {
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/speichern', A());
		const familie = await person('familie');
		await kind('Ida', 'eins', [[familie]]);
		const fremd = await person('fremd', [['admin']], { raum: 'testdaten' });
		for (const p of [familie, await person('schwach', [['admin']], { stark: false }), fremd]) {
			expect((await p.ruf('/speichern', A({ neu: false, titel: 'X' }))).status, p.id).toBe(404);
			expect((await p.ruf('/speichern', A({ titel: 'X' }))).status, p.id).toBe(404);
			expect((await p.ruf('/weg', { id: 'a1', weg: true })).status, p.id).toBe(404);
		}
		expect(await alle(fremd)).toEqual([]);
		expect(await alle(admin)).toMatchObject([{ titel: 'Seelager' }]);
		expect(await ohneLogin()).toBe(401);
	});

	it('ein zweiter Versuch legt nichts doppelt an, Ändern geht nur bei Vorhandenem', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', A());
		await gl.ruf('/speichern', A());
		expect(await zahl('alben')).toBe(1);
		expect((await gl.ruf('/speichern', A({ neu: false, titel: 'Am See' }))).status).toBe(200);
		expect(await alle(gl)).toEqual([
			{
				id: 'a1',
				titel: 'Am See',
				tag: '2026-07-10',
				sichtbarkeit: 'jungschar',
				bild: 'zeltlager',
				erstellt: expect.any(Number),
				anzahl: 0
			}
		]);
		expect((await gl.ruf('/speichern', A({ id: 'nix', neu: false }))).status).toBe(404);
	});

	it('lehnt Unvollständiges ab, auch „Öffentlich“ und „Nur wer dabei war“ ohne Aktion', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		for (const mehr of [
			{ titel: ' ' },
			{ titel: 'x'.repeat(51) },
			{ tag: '2026-02-30' },
			{ bild: 'https://boese.example/x.png' },
			{ sichtbarkeit: 'oeffentlich' },
			{ sichtbarkeit: 'teilnehmende' },
			{ aktion: 5 },
			{ aktion: undefined },
			{ id: '' },
			{ neu: undefined }
		])
			expect((await gl.ruf('/speichern', A(mehr))).status, JSON.stringify(mehr)).toBe(400);
		// Eine Aktion, die es nicht gibt.
		expect((await gl.ruf('/speichern', N())).status).toBe(404);
		expect(await zahl('alben')).toBe(0);
	});

	it('ist die Aktion inzwischen gelöscht, lässt sich das Album trotzdem ändern', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await aktion();
		await gl.ruf('/speichern', N());
		await w.db.prepare('UPDATE saetze SET geloescht = 1').run();
		expect((await gl.ruf('/speichern', N({ neu: false, titel: 'Neu' }))).status).toBe(200);
	});
});

describe('Wer ein Album sieht', () => {
	it('„Alle Familien“: bestätigte Konten, nicht wer noch wartet', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await gl.ruf('/speichern', A());
		const familie = await person('familie');
		await kind('Ida', 'eins', [[familie]]);
		expect(await ids(familie)).toEqual(['a1']);
		expect(await ids(await person('minis', [['minis']]))).toEqual(['a1']);
		expect(await alle(await person('wartet'))).toEqual([]);
	});

	it('„Nur wer dabei war“: nur mit festem Platz, nicht von der Warteliste', async () => {
		const gl = await person('gl', [['gl', 'zwei']]);
		await aktion(1);
		await gl.ruf('/speichern', N());
		const [dabei, warteliste, andere] = [
			await person('dabei'),
			await person('warteliste'),
			await person('andere')
		];
		await kind('Ida', 'eins', [[dabei]]);
		await kind('Jan', 'eins', [[warteliste]]);
		await kind('Leo', 'eins', [[andere]]);
		await angemeldet('Ida', 1);
		await angemeldet('Jan', 2);
		expect(await ids(gl)).toEqual(['a1']);
		expect(await ids(dabei)).toEqual(['a1']);
		expect(await ids(warteliste)).toEqual([]);
		expect(await ids(andere)).toEqual([]);
		// Minis-Verantwortliche und Leitende ohne zweiten Faktor waren nicht dabei.
		expect(await ids(await person('minis', [['minis']]))).toEqual([]);
		expect(await ids(await person('schwach', [['admin']], { stark: false }))).toEqual([]);
	});

	it('ab 18 mit eigenem Konto sieht es nur noch das Mitglied selbst', async () => {
		const gl = await person('gl', [['gl', 'zwei']]);
		await aktion();
		await gl.ruf('/speichern', N());
		const [mama, selbst] = [await person('mama'), await person('selbst')];
		await kind('Mia', 'eins', [[mama], [selbst, 'selbst']], {
			geboren: tagVor(19)
		});
		await angemeldet('Mia', 1);
		expect(await ids(selbst)).toEqual(['a1']);
		expect(await ids(mama)).toEqual([]);
	});
});

describe('Löschen', () => {
	it('verschwindet für alle, kommt mit Rückgängig zurück und ist nach 30 Tagen ganz weg', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		const familie = await person('familie');
		await kind('Ida', 'eins', [[familie]]);
		await gl.ruf('/speichern', A());
		await gl.ruf('/speichern', A({ id: 'a2' }));
		expect((await gl.ruf('/weg', { id: 'a1', weg: true })).status).toBe(200);
		expect(await ids(familie)).toEqual(['a2']);
		expect((await gl.ruf('/weg', { id: 'a1', weg: true })).status).toBe(404);
		expect((await gl.ruf('/speichern', A({ neu: false }))).status).toBe(404);
		expect((await gl.ruf('/weg', { id: 'a1', weg: false })).status).toBe(200);
		expect(await ids(familie)).toHaveLength(2);
		expect((await gl.ruf('/weg', { id: 'a1' })).status).toBe(400);
		await gl.ruf('/weg', { id: 'a1', weg: true });
		await alteAlbenLoeschen(w.db);
		expect(await zahl('alben')).toBe(2);
		await alteAlbenLoeschen(w.db, Date.now() + ANFRAGE_MS + 1000);
		expect(await zahl('alben')).toBe(1);
	});
});

it('Austragen, Löschen und Zurückholen stehen im Protokoll (Entscheidung 0027)', async () => {
	const aktionen = async () =>
		(
			await w.db.prepare('SELECT aktion FROM zugriffe ORDER BY aktion').all<{ aktion: string }>()
		).results.map((x) => x.aktion);
	const a = await person('admin', [['admin']]);
	await a.ruf('/speichern', A());
	for (const weg of [true, false]) await a.ruf('/weg', { id: 'a1', weg });
	expect(await aktionen()).toEqual(['album-geloescht', 'album-zurueckgeholt']);
	await a.ruf('/weg', { id: 'nix', weg: true });
	expect(await zahl('zugriffe')).toBe(2);
});
