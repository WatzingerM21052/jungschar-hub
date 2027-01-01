import { beforeEach, describe, expect, it } from 'vitest';
import { GL_LIEST, GL_SCHREIBT } from '../../web/src/lib/echt/glInhalte';
import { tagVor } from '../src/kindrechte';
import { BETRIEB_SAMMLUNGEN } from '../src/sammlungen';
import { RAUM, testWelt, type Person } from './welt';

/* Was Gruppenleitungen an den Inhalten sehen und ändern (Entscheidung 0036). */
const { w, person, satz } = testWelt('inhalte', ['rollen', 'entzogene_rechte', 'raeume']);
const MORGEN = `${tagVor(-1)}T16:00`;
const t = (gruppe: string, mehr: object = {}) => ({ start: MORGEN, titel: 'T', gruppe, ...mehr });
const aendern = async (p: Person, s: string, id: string, wert: unknown, basis = 0) =>
	(
		await p.ruf('', {
			epoche: 1,
			aenderungen: [{ s, id, pos: 0, j: wert === null ? null : JSON.stringify(wert), basis }]
		})
	).status;
const inhalt = (s: string, id: string) =>
	w.db
		.prepare('SELECT json, geloescht FROM saetze WHERE sammlung = ?1 AND id = ?2')
		.bind(s, id)
		.first<{ json: string; geloescht: number }>();

let gl: Person;
beforeEach(async () => {
	gl = await person('gl', [['gl', 'eins']]);
	await w.db.prepare('INSERT INTO raeume (raum, stand, epoche) VALUES (?1, 1, 1)').bind(RAUM).run();
});

describe('Inhalte für Gruppenleitungen', () => {
	it('kennt nur Sammlungen, die es gibt', () => {
		for (const s of GL_LIEST) expect(BETRIEB_SAMMLUNGEN).toContain(s);
		expect(new Set(GL_LIEST).size).toBe(GL_LIEST.length);
	});

	it('sieht alles außer Elternbriefen und Elternabenden', async () => {
		for (const s of BETRIEB_SAMMLUNGEN) await satz(s, 'x', { geheim: s });
		const { d } = await gl.ruf('?seit=0');
		expect(d.saetze.map((z: string[]) => z[0]).sort()).toEqual([...GL_LIEST].sort());
		expect(JSON.stringify(d)).not.toMatch(/elternbriefe|elternabende/);
	});

	it('ändert nicht, was nur die Verwaltung pflegt, und bekommt es auch so nicht zu sehen', async () => {
		for (const s of BETRIEB_SAMMLUNGEN.filter((x) => !GL_SCHREIBT.includes(x))) {
			await satz(s, 'x', { geheim: true });
			const r = await gl.ruf('', {
				epoche: 1,
				aenderungen: [{ s, id: 'x', pos: 0, j: '{}', basis: 0 }]
			});
			expect([s, r.status]).toEqual([s, 400]);
			expect(JSON.stringify(r.d)).not.toContain('geheim');
		}
	});

	it('führt Termine der eigenen Gruppe', async () => {
		expect(await aendern(gl, 'termine', 'a', t('eins'))).toBe(200);
		expect(await aendern(gl, 'eigeneTermine', 'a', 'a')).toBe(200);
		expect(await aendern(gl, 'abgesagt', 'a', 'a')).toBe(200);
		const stand = (await w.db
			.prepare("SELECT stand FROM saetze WHERE sammlung = 'termine'")
			.first('stand')) as number;
		expect(await aendern(gl, 'termine', 'a', t('eins', { titel: 'Neu' }), stand)).toBe(200);
		const neu = (await w.db
			.prepare("SELECT stand FROM saetze WHERE sammlung = 'termine'")
			.first('stand')) as number;
		expect(await aendern(gl, 'termine', 'a', null, neu)).toBe(200);
		expect(await aendern(gl, 'termineGeloescht', 'a', { termin: { id: 'a', ...t('eins') } })).toBe(
			200
		);
		expect((await inhalt('termine', 'a'))?.geloescht).toBe(1);
	});

	it('kommt an fremde, vergangene und besondere Termine nicht heran', async () => {
		await satz('termine', 'fremd', t('zwei'));
		for (const wert of [t('zwei', { titel: 'X' }), t('eins'), null])
			expect(await aendern(gl, 'termine', 'fremd', wert, 1)).toBe(400);
		expect(await aendern(gl, 'abgesagt', 'fremd', 'fremd')).toBe(400);
		expect(await aendern(gl, 'eigeneTermine', 'fremd', 'fremd')).toBe(400);
		expect(await aendern(gl, 'termineGeloescht', 'fremd', { termin: t('eins') })).toBe(400);
		expect(JSON.parse((await inhalt('termine', 'fremd'))!.json)).toMatchObject(t('zwei'));
		expect(await inhalt('abgesagt', 'fremd')).toBeNull();
		for (const wert of [
			t('zwei'),
			t('pfarre'),
			t('minis', { gottesdienst: true }),
			t('eins', { aktionId: 'lager' }),
			t('eins', { elternabendId: 'abend' }),
			t('eins', { start: '2020-01-01T16:00' }),
			t('eins', { start: undefined }),
			'kein Objekt'
		])
			expect(await aendern(gl, 'termine', 'neu', wert)).toBe(400);
		await satz('termine', 'alt', t('eins', { start: '2020-01-01T16:00' }));
		expect(await aendern(gl, 'termine', 'alt', t('eins'), 1)).toBe(400);
		expect(await inhalt('termine', 'neu')).toBeNull();
	});

	it('mit einem Verbot im Paket geht nichts davon durch', async () => {
		const r = await gl.ruf('', {
			epoche: 1,
			aenderungen: ['eins', 'zwei'].map((g) => ({
				...{ s: 'termine', id: g, pos: 0, basis: 0 },
				j: JSON.stringify(t(g))
			}))
		});
		expect(r.status).toBe(400);
		expect(await inhalt('termine', 'eins')).toBeNull();
	});

	it('wer auch die Minis führt, legt Gottesdienste an', async () => {
		const beides = await person('beides', [['gl', 'eins'], ['minis']]);
		expect(await aendern(beides, 'termine', 'm', t('minis', { gottesdienst: true }))).toBe(200);
		expect(await aendern(beides, 'termine', 'z', t('zwei'))).toBe(400);
	});

	it('ohne das Recht „planen“ bleiben nur die Ideen', async () => {
		await w.db
			.prepare("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-gl', 'planen')")
			.run();
		await satz('lagerplaene', 'l', { tage: [] });
		expect(await aendern(gl, 'termine', 'a', t('eins'))).toBe(400);
		expect(await aendern(gl, 'rezepte', 'r', { titel: 'R' })).toBe(400);
		expect(await aendern(gl, 'materialkiste', 'eins', ['Ball'])).toBe(400);
		expect(await aendern(gl, 'lagerplaene', 'l', { tage: [1] }, 1)).toBe(400);
		expect(await aendern(gl, 'spiele', 's', { titel: 'S' })).toBe(200);
	});

	it('plant im Lager mit, legt es aber nicht an und rührt die Kassa nicht an', async () => {
		const buchungen = [{ nr: 1, cent: 500 }];
		await satz('lagerorga', 'l', { todos: [], buchungen });
		await satz('lagerplaene', 'l', { tage: [] });
		const orga = (mehr: object) => ({ id: 'l', todos: ['Zelte'], buchungen, ...mehr });
		for (const b of [[], [{ nr: 1, cent: 400 }], undefined])
			expect(await aendern(gl, 'lagerorga', 'l', orga({ buchungen: b }), 1)).toBe(400);
		expect(await aendern(gl, 'lagerorga', 'l', null, 1)).toBe(400);
		expect(await aendern(gl, 'lagerplaene', 'neu', { tage: [] })).toBe(400);
		expect(await aendern(gl, 'lagerorga', 'l', orga({}), 1)).toBe(200);
		expect(await aendern(gl, 'lagerplaene', 'l', { tage: [1] }, 1)).toBe(200);
	});

	it('nur die Materialkiste der eigenen Gruppe', async () => {
		expect(await aendern(gl, 'materialkiste', 'eins', ['Ball'])).toBe(200);
		expect(await aendern(gl, 'materialkiste', 'zwei', ['Ball'])).toBe(400);
	});
});
