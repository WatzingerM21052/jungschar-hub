import { expect, it } from 'vitest';
import { tagVor } from '../src/kindrechte';
import { testWelt, type Person } from './welt';

/* Zusagen zum Elternabend (Entscheidung 0019): nur mit gültiger Einladung, eine Antwort je Elternkonto. */
const { w, person, kind, zahl } = testWelt('zusagen', ['post', 'zusagen']);
/** Die Einladung liegt schon in der Post. */
async function einladung(gruppe = 'eins', mehr: { datum?: string; vorlage?: string } = {}) {
	const inhalt = {
		brief: { vorlage: mehr.vorlage ?? 'elternabend', bezug: { art: 'elternabend', id: 'ea' } },
		kontext: { elternabend: { datum: mehr.datum ?? tagVor(0) } }
	};
	await w.db.batch([
		w.db
			.prepare(
				"INSERT INTO post (id, raum, art, titel, inhalt, zugang, von, am) VALUES ('b', 'betrieb', 'brief', 'E', ?1, 'x', 'x', 1)"
			)
			.bind(JSON.stringify(inhalt)),
		w.db.prepare("INSERT INTO post_gruppen (post, gruppe) VALUES ('b', ?1)").bind(gruppe)
	]);
}
const antworten = async (p: Person, antwort: unknown) =>
	(await p.ruf('/antworten', { abend: 'ea', antwort })).status;

it('Familie sagt zu, ändert und nimmt zurück, die Leitung sieht den Stand', async () => {
	const [mutter, fremd] = [await person('mutter'), await person('fremd')];
	const gl = await person('gl', [['gl', 'eins']]);
	await kind('lena', 'eins', [[mutter]]);
	await kind('ben', 'zwei', [[fremd]]);
	expect(await antworten(mutter, 'ja')).toBe(404);
	await einladung();
	const stand = async () => (await gl.ruf('/stand', { abend: 'ea' })).d.familien;
	expect(await stand()).toMatchObject([{ name: 'mutter', kinder: ['lena'], antwort: null }]);
	expect(await antworten(mutter, 'ja')).toBe(200);
	expect(await antworten(mutter, 'nein')).toBe(200);
	expect(await stand()).toMatchObject([{ antwort: 'nein', herkunft: 'app' }]);
	expect((await mutter.ruf('')).d).toMatchObject({
		zusagen: [{ abend: 'ea', antwort: 'nein' }],
		stand: []
	});
	expect((await gl.ruf('')).d).toEqual({
		zusagen: [],
		stand: [{ abend: 'ea', gesamt: 1, ja: 0, nein: 1 }]
	});
	expect(await antworten(mutter, null)).toBe(200);
	expect(await zahl('zusagen')).toBe(0);
	expect(await antworten(mutter, 'vielleicht')).toBe(400);
	for (const p of [fremd, gl]) expect(await antworten(p, 'ja')).toBe(404);
});

it('nicht nach dem Abend und nicht nach dem Zurückziehen', async () => {
	const mutter = await person('mutter');
	await kind('lena', 'eins', [[mutter]]);
	await einladung('eins', { datum: '2026-01-01' });
	expect(await antworten(mutter, 'ja')).toBe(404);
	await w.db.prepare('DELETE FROM post').run();
	await einladung();
	await w.db.prepare('UPDATE post SET zurueck_am = 1').run();
	expect(await antworten(mutter, 'ja')).toBe(404);
	await w.db.prepare('DELETE FROM post').run();
	// Das Protokoll gehört zum selben Abend, ist aber keine Einladung.
	await einladung('eins', { vorlage: 'protokoll' });
	expect(await antworten(mutter, 'ja')).toBe(404);
});

it('vom Papier trägt nur die Leitung der Gruppe ein, nur für eingeladene Familien', async () => {
	const [mutter, fremd] = [await person('mutter'), await person('fremd')];
	const gl = await person('gl', [['gl', 'eins']]);
	await kind('lena', 'eins', [[mutter]]);
	await kind('ben', 'zwei', [[fremd]]);
	await einladung('eins', { datum: '2026-01-01' });
	const papier = async (p: Person, familie: Person, antwort: unknown = 'ja') =>
		(await p.ruf('/papier', { abend: 'ea', familie: familie.id, antwort })).status;
	expect(await papier(gl, mutter)).toBe(200);
	expect((await gl.ruf('/stand', { abend: 'ea' })).d.familien).toMatchObject([
		{ antwort: 'ja', herkunft: 'papier' }
	]);
	expect(await papier(gl, fremd)).toBe(404);
	for (const p of [
		mutter,
		await person('glzwei', [['gl', 'zwei']]),
		await person('schwach', [['admin']], { stark: false })
	]) {
		expect(await papier(p, mutter, 'nein'), p.id).toBe(404);
		expect((await p.ruf('/stand', { abend: 'ea' })).status, p.id).toBe(404);
	}
	expect(await papier(gl, mutter, null)).toBe(200);
	expect(await zahl('zusagen')).toBe(0);
});

it('nach einer neuen Einladung zählen alte Antworten nicht mehr', async () => {
	const mutter = await person('mutter');
	const gl = await person('gl', [['gl', 'eins']]);
	await kind('lena', 'eins', [[mutter]]);
	await einladung();
	expect(await antworten(mutter, 'ja')).toBe(200);
	await w.db
		.prepare('UPDATE post SET am = ?1')
		.bind(Date.now() + 60_000)
		.run();
	expect((await mutter.ruf('')).d.zusagen).toEqual([]);
	expect((await gl.ruf('')).d.stand).toMatchObject([{ gesamt: 1, ja: 0, nein: 0 }]);
	expect((await gl.ruf('/stand', { abend: 'ea' })).d.familien).toMatchObject([{ antwort: null }]);
});
