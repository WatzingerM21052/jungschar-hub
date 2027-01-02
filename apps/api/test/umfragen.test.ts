import { beforeEach, describe, expect, it } from 'vitest';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { tagVor } from '../src/kindrechte';
import { alteUmfragenLoeschen } from '../src/umfragen';
import { testWelt } from './welt';

/* Umfragen (Entscheidung 0052): nur die eigenen Gruppen, nie wer wie gestimmt hat. */
const { w, person, kind, zahl } = testWelt('umfragen', ['umfragen', 'gruppen']);
const heute = tagVor(0);
const U = (mehr: object = {}) => ({
	id: 'u1',
	umfrage: {
		frage: 'Wohin?',
		antworten: ['See', 'Wald'],
		mehrfach: false,
		bis: tagPlus(heute, 7),
		gruppen: ['eins'],
		...mehr
	}
});
const S = (...antworten: string[]) => ({ id: 'u1', antworten });

beforeEach(async () => {
	await w.db.batch(
		['eins', 'zwei'].map((g) =>
			w.db
				.prepare(
					"INSERT INTO gruppen (id, raum, name, symbol, stand) VALUES (?1, 'betrieb', ?1, '', 1)"
				)
				.bind(g)
		)
	);
});
async function leute() {
	const [mutter, vater, fremd] = [
		await person('mutter'),
		await person('vater'),
		await person('fremd')
	];
	const gl = await person('gl', [['gl', 'eins']]);
	await kind('lena', 'eins', [[mutter], [vater]]);
	await kind('ben', 'zwei', [[fremd]]);
	return { mutter, vater, fremd, gl };
}

describe('Umfragen', () => {
	it('fragen, abstimmen, ändern, zurücknehmen; Zahlen erst nach der eigenen Stimme', async () => {
		const { mutter, vater, gl } = await leute();
		expect((await gl.ruf('/anlegen', U())).status).toBe(200);
		expect((await gl.ruf('/anlegen', U())).status).toBe(200);
		expect(await zahl('umfragen')).toBe(1);
		expect((await mutter.ruf('/stimmen', S('a1'))).status).toBe(200);
		expect((await vater.ruf('')).d.umfragen).toMatchObject([
			{ frage: 'Wohin?', bekommt: true, leitung: false, meine: [], zahlen: null, stimmen: null }
		]);
		await vater.ruf('/stimmen', S('a1'));
		await vater.ruf('/stimmen', S('a2'));
		expect((await vater.ruf('')).d.umfragen).toMatchObject([
			{ meine: ['a2'], zahlen: { a1: 1, a2: 1 }, stimmen: 2 }
		]);
		await vater.ruf('/stimmen', S());
		const fuerGl = (await gl.ruf('')).d.umfragen;
		expect(fuerGl).toMatchObject([
			{ bekommt: false, leitung: true, zahlen: { a1: 1 }, stimmen: 1, gruppen: ['eins'] }
		]);
		expect(JSON.stringify(fuerGl)).not.toContain('mutter');
	});

	it('fremde Gruppen sehen nichts und stimmen nicht mit, nur die Leitung fragt und löscht', async () => {
		const { mutter, fremd, gl } = await leute();
		expect((await gl.ruf('/anlegen', U({ gruppen: ['eins', 'zwei'] }))).status).toBe(404);
		expect((await mutter.ruf('/anlegen', U())).status).toBe(404);
		await gl.ruf('/anlegen', U());
		expect((await fremd.ruf('')).d.umfragen).toEqual([]);
		expect((await fremd.ruf('/stimmen', S('a1'))).status).toBe(404);
		expect((await gl.ruf('/stimmen', S('a1'))).status).toBe(404);
		expect((await mutter.ruf('/loeschen', { id: 'u1' })).status).toBe(404);
		expect((await gl.ruf('/loeschen', { id: 'u1' })).status).toBe(200);
		expect(await zahl('umfragen')).toBe(0);
	});

	it('eine Umfrage an mehrere Gruppen löscht nur, wer alle leitet', async () => {
		const { gl } = await leute();
		const admin = await person('admin', [['admin']]);
		expect((await admin.ruf('/anlegen', U({ gruppen: ['eins', 'zwei'] }))).status).toBe(200);
		expect((await gl.ruf('')).d.umfragen).toMatchObject([{ leitung: false, zahlen: {} }]);
		expect((await gl.ruf('/loeschen', { id: 'u1' })).status).toBe(404);
		expect((await admin.ruf('/loeschen', { id: 'u1' })).status).toBe(200);
	});

	it('mehrere Antworten nur, wo erlaubt, und nur bekannte', async () => {
		const { mutter, gl } = await leute();
		await gl.ruf('/anlegen', U());
		await mutter.ruf('/stimmen', S('a2'));
		for (const falsch of [S('a1', 'a2'), S('x')])
			expect((await mutter.ruf('/stimmen', falsch)).status).toBe(404);
		expect((await mutter.ruf('')).d.umfragen).toMatchObject([{ meine: ['a2'] }]);
		await gl.ruf('/anlegen', { ...U({ mehrfach: true }), id: 'u2' });
		expect((await mutter.ruf('/stimmen', { ...S('a1', 'a2'), id: 'u2' })).status).toBe(200);
	});

	it('falsche Angaben und entzogenes Recht', async () => {
		const { gl } = await leute();
		for (const falsch of [
			{ frage: ' ' },
			{ antworten: ['nur eine', ' '] },
			{ antworten: ['gleich', 'gleich'] },
			{ bis: tagPlus(heute, -1) },
			{ bis: tagPlus(heute, 91) },
			{ bis: 'morgen' },
			{ gruppen: [] },
			{ mehrfach: 1 }
		])
			expect((await gl.ruf('/anlegen', U(falsch))).status).toBe(400);
		await w.db
			.prepare("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-gl', 'planen')")
			.run();
		expect((await gl.ruf('/anlegen', U())).status).toBe(404);
	});

	it('nach dem Ende nur noch das Ergebnis, 30 Tage später ist alles gelöscht', async () => {
		const { mutter, vater, gl } = await leute();
		await gl.ruf('/anlegen', U());
		await mutter.ruf('/stimmen', S('a1'));
		const bis = (tag: string) => w.db.prepare('UPDATE umfragen SET bis = ?1').bind(tag).run();
		await bis(tagPlus(heute, -1));
		expect((await vater.ruf('/stimmen', S('a2'))).status).toBe(404);
		expect((await vater.ruf('')).d.umfragen).toMatchObject([{ zahlen: { a1: 1 }, stimmen: 1 }]);
		await bis(tagPlus(heute, -30));
		await alteUmfragenLoeschen(w.db);
		expect(await zahl('umfragen')).toBe(1);
		await bis(tagPlus(heute, -31));
		expect((await vater.ruf('')).d.umfragen).toEqual([]);
		await alteUmfragenLoeschen(w.db);
		expect(await zahl('umfrage_stimmen')).toBe(0);
	});
});
