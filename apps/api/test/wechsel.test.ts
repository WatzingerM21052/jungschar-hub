import { beforeEach, describe, expect, it } from 'vitest';
import { RAUM, testWelt, type Person } from './welt';

const { w, person, kind, zahl, ohneLogin } = testWelt('wechsel', [
	'gruppen_wechsel',
	'entzogene_rechte'
]);
let p: Record<'alt' | 'neu' | 'admin' | 'mutter' | 'fremd' | 'schwach', Person>;
const sql = (s: string) => w.db.prepare(s).run();
const gruppen = async () =>
	(
		await w.db
			.prepare("SELECT gruppe FROM kind_gruppen WHERE kind = 'ida' ORDER BY gruppe")
			.all<{ gruppe: string }>()
	).results.map((r) => r.gruppe);
const aktionen = async () =>
	(
		await w.db.prepare('SELECT aktion FROM zugriffe ORDER BY am, aktion').all<{ aktion: string }>()
	).results.map((r) => r.aktion);
const vorschlagen = (wer = p.alt, mehr: object = {}) =>
	wer.ruf('/vorschlagen', { kind: 'ida', von: 'eins', nach: 'zwei', ...mehr });
const offen = async (wer: Person) => (await wer.ruf('')).d.wechsel;

beforeEach(async () => {
	const [alt, neu, admin, mutter, fremd, schwach] = await Promise.all([
		person('alt', [['gl', 'eins']]),
		person('neu', [['gl', 'zwei']]),
		person('admin', [['admin']]),
		person('mutter', [], { stark: false }),
		person('fremd', [['admin']], { raum: 'anderer' }),
		person('schwach', [['gl', 'eins']], { stark: false })
	]);
	p = { alt, neu, admin, mutter, fremd, schwach };
	await kind('ida', 'eins', [[mutter]], { geboren: '2010-01-01' });
});

describe('vorschlagen', () => {
	it('geht nur als Leitung der alten Gruppe', async () => {
		expect(await ohneLogin()).toBe(401);
		for (const wer of [p.neu, p.mutter, p.fremd, p.schwach])
			expect((await vorschlagen(wer)).status).toBe(404);
		expect((await vorschlagen()).status).toBe(200);
		expect((await vorschlagen()).status).toBe(409);
		expect(await zahl('gruppen_wechsel')).toBe(1);
		expect(await aktionen()).toEqual(['wechsel-vorgeschlagen']);
		expect(await gruppen()).toEqual(['eins']);
	});
	it('nicht ohne das Recht dazu', async () => {
		await sql("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-alt', 'wechsel')");
		expect((await vorschlagen()).status).toBe(404);
	});
	it('nicht in dieselbe, eine unbekannte oder eine schon besuchte Gruppe', async () => {
		expect((await vorschlagen(p.alt, { nach: 'eins' })).status).toBe(400);
		expect((await vorschlagen(p.alt, { nach: 'gibtsnicht' })).status).toBe(409);
		await sql("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('ida', 'zwei')");
		expect((await vorschlagen()).status).toBe(409);
	});
});

it('die neue Leitung sieht vorher nur Name und Alter, sonst niemand etwas', async () => {
	await vorschlagen();
	const [x] = await offen(p.neu);
	expect(Object.keys(x).sort()).toEqual(
		['alter', 'am', 'id', 'kind', 'nach', 'nachname', 'von', 'vonName', 'vorname'].sort()
	);
	expect(x).toMatchObject({ vorname: 'ida', von: 'eins', nach: 'zwei', vonName: 'alt' });
	expect(x.alter).toBeGreaterThan(15);
	expect(await offen(p.alt)).toHaveLength(1);
	expect(await offen(p.admin)).toHaveLength(1);
	for (const wer of [p.mutter, p.fremd, p.schwach]) expect(await offen(wer)).toEqual([]);
	expect((await p.mutter.ruf('')).d.gruppen).toEqual([]);
	expect((await p.neu.ruf('')).d.gruppen.map((g: { id: string }) => g.id)).toEqual([
		'eins',
		'zwei'
	]);
});

describe('beantworten', () => {
	let id = '';
	beforeEach(async () => {
		await vorschlagen();
		[{ id }] = await offen(p.neu);
	});
	it('annehmen kann nur die neue Leitung, und nur einmal', async () => {
		for (const wer of [p.alt, p.mutter, p.fremd, p.schwach])
			expect((await wer.ruf('/annehmen', { id })).status).toBe(404);
		expect((await p.neu.ruf('/annehmen', { id })).status).toBe(200);
		expect(await gruppen()).toEqual(['zwei']);
		expect(await zahl('gruppen_wechsel')).toBe(0);
		expect((await p.neu.ruf('/annehmen', { id })).status).toBe(404);
		expect((await aktionen()).filter((a) => a === 'wechsel-angenommen')).toHaveLength(1);
	});
	it('ablehnen kann die neue, zurückziehen die alte Leitung', async () => {
		expect((await p.alt.ruf('/ablehnen', { id })).status).toBe(404);
		expect((await p.neu.ruf('/zurueckziehen', { id })).status).toBe(404);
		expect((await p.neu.ruf('/ablehnen', { id })).status).toBe(200);
		expect(await gruppen()).toEqual(['eins']);
		await vorschlagen();
		[{ id }] = await offen(p.alt);
		expect((await p.alt.ruf('/zurueckziehen', { id })).status).toBe(200);
		expect(await zahl('gruppen_wechsel')).toBe(0);
	});
	it('nicht ohne das Recht dazu', async () => {
		await sql("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-neu', 'wechsel')");
		for (const weg of ['/annehmen', '/ablehnen'])
			expect((await p.neu.ruf(weg, { id })).status).toBe(404);
	});
	it.each([
		['das Kind die alte Gruppe verlässt', "DELETE FROM kind_gruppen WHERE kind = 'ida'"],
		['es nicht mehr dabei ist', "UPDATE kinder SET status = 'gesperrt' WHERE id = 'ida'"],
		['es im Papierkorb liegt', "UPDATE kinder SET weg_am = 1 WHERE id = 'ida'"]
	])('der Vorschlag verschwindet, wenn %s', async (_, s) => {
		await sql(s);
		expect(await zahl('gruppen_wechsel')).toBe(0);
		expect((await p.neu.ruf('/annehmen', { id })).status).toBe(404);
	});
	it('und wenn es die neue Gruppe nicht mehr gibt', async () => {
		await sql(`INSERT INTO gruppen (id, raum, name) VALUES ('drei', '${RAUM}', 'drei')`);
		await sql("UPDATE gruppen_wechsel SET nach = 'drei'");
		await sql("DELETE FROM gruppen WHERE id = 'drei'");
		expect(await zahl('gruppen_wechsel')).toBe(0);
	});
});
