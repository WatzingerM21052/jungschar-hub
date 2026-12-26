import { describe, expect, it } from 'vitest';
import { tagVor } from '../src/kindrechte';
import { INHALT_MAX } from '../src/post';
import { testWelt, type Person } from './welt';

/* Elternbriefe und Infos (Entscheidung 0019): immer an ganze Gruppen, gelesen wird je Konto. */
const { w, person, kind, zahl, ohneLogin } = testWelt('post', ['post']);
const P = (gruppen: string[], mehr: object = {}) => ({
	id: 'p1',
	art: 'info',
	titel: 'Laternen',
	inhalt: { text: 'Bitte ein Glas mitgeben' },
	gruppen,
	...mehr
});
const meine = async (p: Person) => (await p.ruf('')).d.post as Record<string, unknown>[];
const ids = async (p: Person) => (await meine(p)).map((x) => x.id);

async function familien() {
	const [mutter, andere] = [await person('mutter'), await person('andere')];
	await kind('lena', 'eins', [[mutter]]);
	await kind('ben', 'zwei', [[andere]]);
	return { mutter, andere };
}

describe('Schicken', () => {
	it('kommt bei den Familien der Gruppe an und sonst nirgends', async () => {
		const { mutter, andere } = await familien();
		const gl = await person('gl', [['gl', 'eins']]);
		expect((await gl.ruf('/schicken', P(['eins']))).status).toBe(200);
		expect(await meine(mutter)).toMatchObject([
			{
				id: 'p1',
				art: 'info',
				titel: 'Laternen',
				von: 'gl',
				inhalt: { text: 'Bitte ein Glas mitgeben' },
				gruppen: ['eins'],
				bekommt: true,
				leitung: false,
				gelesen: false,
				zurueck: null
			}
		]);
		expect(await meine(andere)).toEqual([]);
		expect(await meine(gl)).toMatchObject([{ eigene: true, bekommt: false, leitung: true }]);
		expect(await meine(await person('glzwei', [['gl', 'zwei']]))).toEqual([]);
	});

	it('ein zweiter Versuch schickt nichts doppelt und erweitert keine Empfänger', async () => {
		const { andere } = await familien();
		const admin = await person('admin', [['admin']]);
		const erst = await admin.ruf('/schicken', P(['eins']));
		expect(await admin.ruf('/schicken', P(['eins', 'zwei'], { titel: 'Anders' }))).toEqual(erst);
		expect(await ids(andere)).toEqual([]);
		expect(await meine(admin)).toMatchObject([{ titel: 'Laternen' }]);
		expect(await zahl("zugriffe WHERE aktion = 'info-geschickt' AND aktion_id = 'p1'")).toBe(1);
		// Fremde Kennung: kein Hinweis, dass es sie gibt.
		const gl = await person('gl', [['gl', 'eins']]);
		expect((await gl.ruf('/schicken', P(['eins']))).status).toBe(404);
	});

	it('nur an Gruppen, die man alle leitet, Briefe nur von der Verwaltung', async () => {
		const { mutter } = await familien();
		const gl = await person('gl', [['gl', 'eins']]);
		for (const [p, daten] of [
			[gl, P(['eins', 'zwei'])],
			[gl, P(['zwei'])],
			[gl, P(['gibtsnicht'])],
			[gl, P(['eins'], { art: 'brief' })],
			[mutter, P(['eins'])],
			[await person('schwach', [['admin']], { stark: false }), P(['eins'])],
			[await person('fremd', [['admin']], { raum: 'testdaten' }), P(['eins'])]
		] as const)
			expect((await p.ruf('/schicken', daten)).status, `${p.id} ${daten.gruppen}`).toBe(404);
		expect(await zahl('post')).toBe(0);
		expect(await zahl('post_gruppen')).toBe(0);
		expect(await zahl('zugriffe')).toBe(0);
	});

	it('lehnt Unvollständiges und zu Großes ab', async () => {
		const admin = await person('admin', [['admin']]);
		for (const mehr of [
			{ titel: ' ' },
			{ titel: 'x'.repeat(201) },
			{ art: 'sms' },
			{ inhalt: 'text' },
			{ inhalt: { text: 'x'.repeat(INHALT_MAX) } },
			{ gruppen: [] },
			{ id: '' }
		])
			expect((await admin.ruf('/schicken', P(['eins'], mehr))).status).toBe(400);
		expect(
			(await admin.ruf('/schicken', P(['eins'], { inhalt: { text: 'ü'.repeat(50_000) } }))).status
		).toBe(200);
		expect(await ohneLogin()).toBe(401);
	});
});

describe('Lesen', () => {
	it('Briefe bekommen Eltern, nicht das Konto des Kindes, Infos beide', async () => {
		const [mutter, max] = [await person('mutter'), await person('max')];
		await kind('max', 'eins', [[mutter], [max, 'selbst']]);
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/schicken', P(['eins']));
		await admin.ruf('/schicken', P(['eins'], { id: 'b1', art: 'brief', inhalt: { brief: 1 } }));
		expect((await ids(mutter)).sort()).toEqual(['b1', 'p1']);
		expect(await ids(max)).toEqual(['p1']);
		expect((await meine(mutter)).find((x) => x.id === 'b1')).not.toHaveProperty('inhalt');
		expect((await mutter.ruf('/lesen', { post: 'b1' })).d).toEqual({ inhalt: { brief: 1 } });
		expect((await max.ruf('/lesen', { post: 'b1' })).status).toBe(404);
		// Volljährig mit eigenem Konto: Die Eltern bekommen nichts mehr.
		await w.db.prepare('UPDATE kinder SET geburtsdatum = ?1').bind(tagVor(18)).run();
		expect(await ids(mutter)).toEqual([]);
	});

	it('richtet sich nach der jetzigen Gruppe, gesperrte Kinder zählen nicht', async () => {
		const { mutter } = await familien();
		await (await person('admin', [['admin']])).ruf('/schicken', P(['eins']));
		await w.db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'lena'").run();
		expect(await ids(mutter)).toEqual([]);
		await w.db.prepare("UPDATE kinder SET status = 'aktiv' WHERE id = 'lena'").run();
		expect(await ids(mutter)).toEqual(['p1']);
		await w.db.prepare("UPDATE kind_gruppen SET gruppe = 'zwei' WHERE kind = 'lena'").run();
		expect(await ids(mutter)).toEqual([]);
	});
});

describe('Zurückziehen', () => {
	it('bei den Familien weg, für die Leitung noch da', async () => {
		const { mutter } = await familien();
		const gl = await person('gl', [['gl', 'eins']]);
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/schicken', P(['eins', 'zwei']));
		await admin.ruf('/schicken', P(['eins'], { id: 'b1', art: 'brief' }));
		// Eine der beiden Gruppen reicht nicht, und Briefe zieht nur die Verwaltung zurück.
		for (const id of ['p1', 'b1'])
			expect((await gl.ruf('/zurueckziehen', { post: id })).status).toBe(404);
		expect((await mutter.ruf('/zurueckziehen', { post: 'p1' })).status).toBe(404);
		expect((await admin.ruf('/zurueckziehen', { post: 'p1' })).status).toBe(200);
		expect((await admin.ruf('/zurueckziehen', { post: 'p1' })).status).toBe(404);
		expect(await ids(mutter)).toEqual(['b1']);
		expect((await mutter.ruf('/lesen', { post: 'p1' })).status).toBe(404);
		const alt = (await meine(gl)).find((x) => x.id === 'p1');
		expect(alt).toMatchObject({ zurueckVon: 'admin', leitung: true });
		expect(alt?.zurueck).toBeGreaterThan(0);
	});
});

describe('Gelesen', () => {
	it('je Konto, nur bei eigener Post, und die Leitung sieht nur ihre Familien', async () => {
		const { mutter, andere } = await familien();
		const gl = await person('gl', [['gl', 'eins']]);
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/schicken', P(['eins']));
		expect((await andere.ruf('/gelesen', { post: 'p1', ja: true })).status).toBe(404);
		expect((await gl.ruf('/gelesen', { post: 'p1', ja: true })).status).toBe(404);
		for (let i = 0; i < 2; i++)
			expect((await mutter.ruf('/gelesen', { post: 'p1', ja: true })).status).toBe(200);
		expect(await meine(mutter)).toMatchObject([{ gelesen: true }]);
		expect((await gl.ruf('/lesestand', { post: 'p1' })).d.familien).toMatchObject([
			{ name: 'mutter', kinder: ['lena'], gelesen: expect.any(Number) }
		]);
		await mutter.ruf('/gelesen', { post: 'p1', ja: false });
		expect(await zahl('post_gelesen')).toBe(0);

		await admin.ruf('/schicken', P(['eins', 'zwei'], { id: 'p2' }));
		const namen = async (p: Person) =>
			(await p.ruf('/lesestand', { post: 'p2' })).d.familien.map((f: { name: string }) => f.name);
		expect(await namen(gl)).toEqual(['mutter']);
		expect(await namen(admin)).toEqual(['andere', 'mutter']);
		expect((await mutter.ruf('/lesestand', { post: 'p2' })).status).toBe(404);
	});
});
