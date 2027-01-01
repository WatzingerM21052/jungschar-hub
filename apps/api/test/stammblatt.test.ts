import { beforeEach, describe, expect, it } from 'vitest';
import { testWelt, type Person } from './welt';

const { w, person, kind, zahl, ohneLogin } = testWelt('stammblatt', [
	'stammblaetter',
	'entzogene_rechte'
]);
let p: Record<'mutter' | 'ida' | 'gl' | 'fremdeGl' | 'schwach' | 'andere', Person>;
const OMA = { name: 'Oma Test', beziehung: 'Oma', telefon: '+43 660 000' };
const JA = { alleinHeim: true, rad: false };
const lesen = (wer: Person, id = 'ida') => wer.ruf('', { id });
const speichern = (wer: Person, mehr: object = {}, id = 'ida') =>
	wer.ruf('/speichern', { id, stand: 0, erlaubnisse: JA, abholung: [OMA], ...mehr });
const aktionen = async () =>
	(
		await w.db.prepare('SELECT aktion FROM zugriffe ORDER BY am').all<{ aktion: string }>()
	).results.map((r) => r.aktion);
const geboren = (jahre: number) => `${new Date().getFullYear() - jahre}-01-01`;

beforeEach(async () => {
	const [mutter, ida, gl, fremdeGl, schwach, andere] = await Promise.all([
		person('mutter', [], { stark: false }),
		person('ida', [], { stark: false }),
		person('gl', [['gl', 'eins']]),
		person('fremdeGl', [['gl', 'zwei']]),
		person('schwach', [['gl', 'eins']], { stark: false }),
		person('andere', [], { stark: false })
	]);
	p = { mutter, ida, gl, fremdeGl, schwach, andere };
	await kind('ida', 'eins', [[mutter], [ida, 'selbst']], { geboren: geboren(15) });
	await kind('max', 'eins');
});

it('sieht und ändert nur, wen das Kind etwas angeht', async () => {
	expect(await ohneLogin()).toBe(401);
	for (const wer of [p.fremdeGl, p.schwach, p.andere]) {
		expect((await lesen(wer)).status).toBe(404);
		expect((await speichern(wer)).status).toBe(404);
		expect((await wer.ruf('/abholung', { id: 'ida' })).status).toBe(404);
		expect((await wer.ruf('/hinweis', { id: 'ida', stand: 0, hinweis: 'x' })).status).toBe(404);
	}
	expect(await zahl('stammblaetter')).toBe(0);
});

it('liegt verschlüsselt in der Datenbank', async () => {
	expect((await speichern(p.mutter)).status).toBe(200);
	await p.gl.ruf('/hinweis', { id: 'ida', stand: 0, hinweis: 'Heimweh am Abend' });
	const { results } = await w.db
		.prepare('SELECT inhalt FROM stammblaetter')
		.all<{ inhalt: string }>();
	expect(results).toHaveLength(2);
	expect(JSON.stringify(results)).not.toMatch(/Oma|660|alleinHeim|Heimweh/);
});

it('die Leitung sieht zuerst nur die Zahl, der Blick auf die Namen steht im Protokoll', async () => {
	await speichern(p.mutter);
	const { d } = await lesen(p.gl);
	expect(d).toMatchObject({ erlaubnisse: JA, abholer: 1, stand: 1 });
	expect(d).not.toHaveProperty('abholung');
	expect(d.darf).toEqual({ erlaubnisse: false, abholung: false, hinweis: true });
	expect((await p.gl.ruf('/abholung', { id: 'ida' })).d.abholung).toEqual([OMA]);
	expect(await aktionen()).toEqual(['stammblatt-geaendert', 'abholung-angesehen']);
	expect((await lesen(p.mutter)).d.abholung).toEqual([OMA]);
	expect(await aktionen()).toHaveLength(2);
});

describe('Erlaubnisse', () => {
	it('geben zwischen 14 und 17 nur die Eltern, die Abholung ändert auch das Mitglied', async () => {
		await speichern(p.mutter);
		expect((await speichern(p.ida, { stand: 1, erlaubnisse: { rad: true } })).status).toBe(404);
		const nur = { id: 'ida', stand: 1, abholung: [] };
		expect((await p.ida.ruf('/speichern', nur)).status).toBe(200);
		expect((await lesen(p.mutter)).d).toMatchObject({ erlaubnisse: JA, abholung: [] });
	});
	it('gibt ab 18 das Mitglied selbst', async () => {
		await w.db.prepare('UPDATE kinder SET geburtsdatum = ?1').bind(geboren(20)).run();
		expect((await speichern(p.mutter)).status).toBe(404);
		expect((await speichern(p.ida)).status).toBe(200);
	});
	it('trägt ohne verbundene Eltern die Leitung ein, sofern sie das Recht hat', async () => {
		expect((await speichern(p.gl)).status).toBe(404);
		expect((await speichern(p.gl, {}, 'max')).status).toBe(200);
		await w.db
			.prepare("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-gl', 'stammblatt')")
			.run();
		expect((await speichern(p.gl, { stand: 1 }, 'max')).status).toBe(404);
		expect((await lesen(p.gl, 'max')).d.darf).toEqual({
			erlaubnisse: false,
			abholung: false,
			hinweis: false
		});
	});
});

it('überschreibt nie etwas Neueres', async () => {
	await speichern(p.mutter);
	expect((await speichern(p.mutter)).status).toBe(409);
	expect((await speichern(p.mutter, { stand: 1 })).d.stand).toBe(2);
});

it('nimmt nur, was hineingehört', async () => {
	for (const falsch of [
		{ erlaubnisse: { fliegen: true } },
		{ erlaubnisse: { rad: 'ja' } },
		{ abholung: [{ ...OMA, telefon: 'ruf an' }] },
		{ abholung: [{ ...OMA, name: '' }] },
		{ abholung: Array(11).fill(OMA) }
	])
		expect((await speichern(p.mutter, falsch)).status).toBe(400);
	expect(
		(await p.gl.ruf('/hinweis', { id: 'ida', stand: 0, hinweis: 'x'.repeat(201) })).status
	).toBe(400);
});

it('Hinweis: schreibt die Leitung, die Familie liest mit', async () => {
	expect((await p.mutter.ruf('/hinweis', { id: 'ida', stand: 0, hinweis: 'x' })).status).toBe(404);
	expect((await p.gl.ruf('/hinweis', { id: 'ida', stand: 0, hinweis: ' Ruhig ' })).status).toBe(
		200
	);
	expect((await lesen(p.mutter)).d.hinweis).toBe('Ruhig');
});

it('mit dem Kind verschwindet auch das Stammblatt', async () => {
	await speichern(p.mutter);
	await w.db.prepare("DELETE FROM kinder WHERE id = 'ida'").run();
	expect(await zahl('stammblaetter')).toBe(0);
});
