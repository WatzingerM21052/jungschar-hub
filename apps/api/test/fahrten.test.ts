import { describe, expect, it } from 'vitest';
import { alteFahrtenLoeschen } from '../src/fahrten';
import { tagVor } from '../src/kindrechte';
import { testWelt } from './welt';

/* Fahrgemeinschaften (Entscheidung 0050): nur angemeldete Familien, nach der Aktion weg. */
const { w, person, kind, satz, zahl } = testWelt('fahrten', ['aktion_anmeldungen']);

const FAHRT = { art: 'biete', plaetze: 3, name: 'Eva', ort: 'Kirchenplatz', telefon: '0660 123' };
const E = (kind: string, mehr: object = {}) => ({
	aktion: 'lager',
	kind,
	fahrt: { ...FAHRT, ...mehr }
});
const L = { aktion: 'lager' };

async function aktion(ende = tagVor(-1)) {
	await satz('aktionen', 'lager', { id: 'lager', titel: 'Lager', ende: `${ende}T12:00` });
}
const anmelden = (kind: string) =>
	w.db
		.prepare(
			"INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am) VALUES ('betrieb', 'lager', ?1, 'z', 1)"
		)
		.bind(kind)
		.run();

async function familien() {
	const [mutter, andere] = [await person('mutter'), await person('andere')];
	await kind('lena', 'eins', [[mutter]]);
	await kind('ben', 'zwei', [[andere]]);
	await aktion();
	await anmelden('lena');
	return { mutter, andere };
}

describe('Fahrgemeinschaften', () => {
	it('anbieten, ändern, löschen; andere sehen es erst mit Anmeldung und ohne Kind', async () => {
		const { mutter, andere } = await familien();
		expect((await mutter.ruf('/speichern', E('lena'))).status).toBe(200);
		expect((await mutter.ruf('/speichern', E('lena', { plaetze: 2 }))).status).toBe(200);
		expect((await mutter.ruf('', L)).d).toEqual({
			darf: ['lena'],
			fahrten: [{ ...FAHRT, plaetze: 2, kind: 'lena' }]
		});
		expect((await andere.ruf('', L)).d).toEqual({ darf: [], fahrten: [] });
		await anmelden('ben');
		expect((await andere.ruf('', L)).d).toEqual({
			darf: ['ben'],
			fahrten: [{ ...FAHRT, plaetze: 2, kind: '' }]
		});
		expect((await andere.ruf('/loeschen', { ...L, kind: 'lena' })).status).toBe(404);
		expect((await mutter.ruf('/loeschen', { ...L, kind: 'lena' })).status).toBe(200);
		expect(await zahl('aktion_fahrten')).toBe(0);
	});

	it('steht verschlüsselt in der Datenbank', async () => {
		const { mutter } = await familien();
		await mutter.ruf('/speichern', E('lena'));
		const z = await w.db.prepare('SELECT * FROM aktion_fahrten').first();
		expect(JSON.stringify(z)).not.toMatch(/Eva|0660|Kirchenplatz/);
	});

	it('Leitung, Fremde und Jugendliche unter 18 sehen und ändern nichts', async () => {
		const { mutter, andere } = await familien();
		await mutter.ruf('/speichern', E('lena'));
		const [admin, selbst] = [await person('admin', [['admin']]), await person('selbst')];
		await w.db
			.prepare(
				"INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES ('lena', 'z-selbst', 'selbst', 0)"
			)
			.run();
		await w.db
			.prepare("UPDATE kinder SET geburtsdatum = ?1 WHERE id = 'lena'")
			.bind(tagVor(15))
			.run();
		for (const p of [admin, selbst, andere]) {
			expect((await p.ruf('', L)).d).toEqual({ darf: [], fahrten: [] });
			expect((await p.ruf('/speichern', E('lena'))).status).toBe(404);
			expect((await p.ruf('/loeschen', { ...L, kind: 'lena' })).status).toBe(404);
		}
		await w.db
			.prepare("UPDATE kinder SET geburtsdatum = ?1 WHERE id = 'lena'")
			.bind(tagVor(18))
			.run();
		expect((await selbst.ruf('', L)).d.darf).toEqual(['lena']);
	});

	it('falsche Angaben nimmt der Server nicht an', async () => {
		const { mutter } = await familien();
		for (const falsch of [
			{ art: 'x' },
			{ plaetze: 0 },
			{ plaetze: 9 },
			{ plaetze: '2' },
			{ name: ' ' },
			{ telefon: 'ruf an' },
			{ telefon: '' },
			{ ort: 'x'.repeat(81) }
		])
			expect((await mutter.ruf('/speichern', E('lena', falsch))).status).toBe(400);
	});

	it('mit der Abmeldung und nach der Aktion ist es weg', async () => {
		const { mutter } = await familien();
		await mutter.ruf('/speichern', E('lena'));
		await alteFahrtenLoeschen(w.db);
		expect(await zahl('aktion_fahrten')).toBe(1);
		await w.db
			.prepare("UPDATE saetze SET json = json_set(json, '$.ende', '2020-01-01T10:00')")
			.run();
		expect((await mutter.ruf('', L)).d).toEqual({ darf: [], fahrten: [] });
		await alteFahrtenLoeschen(w.db);
		expect(await zahl('aktion_fahrten')).toBe(0);
		await aktion();
		await mutter.ruf('/speichern', E('lena'));
		await w.db.prepare('DELETE FROM aktion_anmeldungen').run();
		expect(await zahl('aktion_fahrten')).toBe(0);
	});
});
