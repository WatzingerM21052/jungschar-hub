import { describe, expect, it } from 'vitest';
import { tagVor } from '../src/kindrechte';
import { RAUM, testWelt } from './welt';

/* Abzeichen (Entscheidung 0018): vergeben nur an Kinder, die man leitet, sehen kann sie die Familie. */
const { w, person, kind, satz, zahl } = testWelt('abzeichen', ['abzeichen_vergaben']);
const HEUTE = tagVor(0);
const art = (id = 'lager', mehr: object = {}, raum = RAUM) =>
	satz('abzeichenKatalog', id, { titel: 'Lager', wofuer: 'dabei gewesen', ...mehr }, raum);
const V = (kinder: string[], datum = HEUTE, abzeichen = 'lager') => ({ abzeichen, kinder, datum });
const protokoll = async () =>
	(
		await w.db
			.prepare('SELECT aktion, kind FROM zugriffe ORDER BY am, kind')
			.all<{ aktion: string; kind: string }>()
	).results.map((x) => `${x.aktion} ${x.kind}`);

describe('Vergeben und abnehmen', () => {
	it('einmal je Tag, mit Protokoll nur für echte Änderungen', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await art();
		await kind('ben', 'eins');
		await kind('lena', 'eins');
		expect((await gl.ruf('/vergeben', V(['lena']))).d).toEqual({ geaendert: ['lena'] });
		expect((await gl.ruf('/vergeben', V(['lena', 'ben']))).d).toEqual({ geaendert: ['ben'] });
		expect((await gl.ruf('/vergeben', V(['lena'], '2026-08-01'))).d.geaendert).toEqual(['lena']);
		expect(await protokoll()).toHaveLength(3);
		expect(await zahl("zugriffe WHERE aktion_id = 'lager'")).toBe(3);
		expect((await gl.ruf('/liste', { gruppe: 'eins' })).d).toMatchObject({
			katalog: [{ id: 'lager', titel: 'Lager' }],
			vergaben: [
				{ kind: 'lena', id: 'lager', datum: '2026-08-01' },
				{ kind: 'ben', id: 'lager', datum: HEUTE },
				{ kind: 'lena', id: 'lager', datum: HEUTE }
			]
		});
		expect((await gl.ruf('/abnehmen', V(['lena', 'ben']))).d.geaendert.sort()).toEqual([
			'ben',
			'lena'
		]);
		expect((await gl.ruf('/abnehmen', V(['lena']))).d.geaendert).toEqual([]);
		expect((await protokoll()).filter((x) => x.startsWith('abzeichen-abgenommen'))).toHaveLength(2);
		expect(await zahl('abzeichen_vergaben')).toBe(1);
	});

	it('nur, was im Katalog steht, und nie in der Zukunft', async () => {
		const admin = await person('admin', [['admin']]);
		await kind('lena', 'eins');
		await art('alt', { geloescht: true });
		await art('fremd', {}, 'testdaten');
		for (const id of ['alt', 'fremd', 'gibtsnicht'])
			expect((await admin.ruf('/vergeben', V(['lena'], HEUTE, id))).status, id).toBe(404);
		for (const datum of ['2999-01-01', '2026-02-30', 'heute'])
			expect((await admin.ruf('/vergeben', V(['lena'], datum))).status, datum).toBe(400);
		expect(await protokoll()).toEqual([]);
	});

	it('nicht für gesperrte Kinder', async () => {
		const admin = await person('admin', [['admin']]);
		await art();
		await kind('lena', 'eins');
		await w.db.prepare("UPDATE kinder SET status = 'gesperrt'").run();
		expect((await admin.ruf('/vergeben', V(['lena']))).d.geaendert).toEqual([]);
	});
});

describe('Rechte', () => {
	it('andere Leitung, schwache Sitzung, Eltern und fremder Raum können nichts', async () => {
		const mutter = await person('mutter');
		const admin = await person('admin', [['admin']]);
		await art();
		await kind('lena', 'eins', [[mutter]]);
		await admin.ruf('/vergeben', V(['lena']));
		for (const p of [
			mutter,
			await person('glzwei', [['gl', 'zwei']]),
			await person('schwach', [['gl', 'eins']], { stark: false }),
			await person('fremd', [['admin']], { raum: 'testdaten' })
		]) {
			expect((await p.ruf('/liste', { gruppe: 'eins' })).status, p.id).toBe(404);
			expect((await p.ruf('/vergeben', V(['lena'], '2026-08-01'))).status, p.id).toBe(404);
			expect((await p.ruf('/abnehmen', V(['lena']))).status, p.id).toBe(404);
		}
		expect(await zahl('abzeichen_vergaben')).toBe(1);
	});
});

describe('Abenteuer-Pass', () => {
	it('zeigt der Familie nur eigene Kinder, auch Abzeichen, die nicht mehr im Katalog sind', async () => {
		const [mutter, andere] = [await person('mutter'), await person('andere')];
		const admin = await person('admin', [['admin']]);
		await art();
		await art('anderes');
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins', [[andere]]);
		await admin.ruf('/vergeben', V(['lena', 'ben']));
		await art('lager', { geloescht: true });
		const { d } = await mutter.ruf('/pass');
		expect(d.kinder).toEqual([{ id: 'lena', vorname: 'lena', gruppen: ['eins'] }]);
		expect(d.vergaben).toEqual([{ kind: 'lena', id: 'lager', datum: HEUTE }]);
		expect(d.katalog).toMatchObject([{ id: 'lager', geloescht: true }]);
		expect((await admin.ruf('/pass')).d).toEqual({ kinder: [], vergaben: [], katalog: [] });
	});

	it('mit 18 und eigenem Konto sieht ihn nur noch das Mitglied selbst', async () => {
		const [mutter, max] = [await person('mutter'), await person('max')];
		await kind('max', 'eins', [[mutter], [max, 'selbst']], { geboren: tagVor(18) });
		expect((await mutter.ruf('/pass')).d.kinder).toEqual([]);
		expect((await max.ruf('/pass')).d.kinder).toHaveLength(1);
	});
});
