import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/index';
import { tagVor } from '../src/kindrechte';
import { testWelt, type Person } from './welt';

/* Kalender-Abo (Entscheidung 0048): wer bekommt was, und wann gilt ein Link nicht mehr. */
const { w, person, kind, satz, ohneLogin } = testWelt('kalender-abo', [
	...['kind_gruppen', 'rollen', 'kalender_abos', 'minis_saetze', 'minis_kind']
]);
const START = `${tagVor(-1)}T16:00`;
const termin = (id: string, gruppe: string, mehr: object = {}) =>
	satz('termine', id, { start: START, titel: id, ort: 'Pfarrheim', gruppe, ...mehr });
const holen = async (code: string) =>
	app.request(`https://app.example/api/kalender-abo/datei/${code}.ics`, {}, w.env);
const neu = async (p: Person) => (await p.ruf('/neu', {})).d.code as string;
const titel = async (p: Person) =>
	[...(await (await holen(await neu(p))).text()).matchAll(/SUMMARY:(.+)\r/g)]
		.map((m) => m[1])
		.sort();

beforeEach(async () => {
	await w.db.prepare("UPDATE gruppen SET minis = (id = 'zwei')").run();
	await termin('stunde-eins', 'eins', { hinweis: 'Jause, bitte', fuer: ['fremdes-kind'] });
	await termin('stunde-zwei', 'zwei');
	await termin('messe', 'minis', { gottesdienst: true });
	await termin('andere-messe', 'minis', { gottesdienst: true });
	await termin('pfarrfest', 'pfarre');
});

describe('Kalender-Abo', () => {
	it('Familie bekommt ihre Gruppe und die Pfarre, ohne Namen', async () => {
		const mutter = await person('mutter', [['eltern', 'eins']]);
		await kind('lena', 'eins', [[mutter]]);
		await satz('abgesagt', 'pfarrfest', {});
		const r = await holen(await neu(mutter));
		expect(r.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8');
		expect(r.headers.get('Cache-Control')).toBe('no-store');
		const t = await r.text();
		expect([...t.matchAll(/SUMMARY:(.+)\r/g)].map((m) => m[1]).sort()).toEqual([
			'Abgesagt: pfarrfest',
			'stunde-eins'
		]);
		expect(t).toContain('DESCRIPTION:Jause\\, bitte');
		expect(t).not.toMatch(/lena|mutter|fremdes-kind/);
	});

	it('Mini-Familie bekommt nur die Gottesdienste, bei denen ihr Kind dient', async () => {
		const vater = await person('vater');
		await kind('ben', 'zwei', [[vater]]);
		expect(await titel(vater)).toEqual(['pfarrfest', 'stunde-zwei']);
		const tag = START.slice(0, 10);
		const d = new Date(`${tag}T12:00Z`);
		d.setUTCDate(d.getUTCDate() - d.getUTCDay());
		const woche = d.toISOString().slice(0, 10);
		await w.db.batch([
			w.db
				.prepare(
					"INSERT INTO minis_saetze (raum, sammlung, id, tag, json) VALUES ('betrieb', 'wochen', 'w1', ?1, ?2)"
				)
				.bind(woche, JSON.stringify({ id: 'w1', beginn: woche, ausgabeId: 'a', team: 0 })),
			w.db
				.prepare(
					"INSERT INTO minis_kind (raum, sammlung, id, kind, pos, tag, json) VALUES ('betrieb', 'einteilung', 'w1', 'ben', 0, ?1, '{}')"
				)
				.bind(woche)
		]);
		expect(await titel(vater)).toEqual([
			'Ministrieren: andere-messe',
			'Ministrieren: messe',
			'pfarrfest',
			'stunde-zwei'
		]);
	});

	it('Leitungsrechte gelten nur, wenn der Link mit Passkey oder Code erstellt ist', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		expect(await titel(gl)).toEqual(['pfarrfest', 'stunde-eins']);
		const admin = await person('admin', [['admin']]);
		expect(await titel(admin)).toHaveLength(5);
		const schwach = await person('schwach', [['admin']], { stark: false });
		expect(await titel(schwach)).toEqual(['pfarrfest']);
		// Ein starker Link wird ohne Passkey oder Code nicht wieder hergezeigt.
		await w.db.prepare("UPDATE sitzungen SET stark = 0 WHERE zugang = 'z-admin'").run();
		const d = (await admin.ruf('')).d;
		expect(d.aktiv).toBe(true);
		expect(d.code).toBeUndefined();
		// Ohne Rolle sieht auch der alte Link nichts mehr.
		const code = await neu(gl);
		await w.db.prepare("DELETE FROM rollen WHERE zugang = 'z-gl'").run();
		expect(await (await holen(code)).text()).not.toContain('SUMMARY');
	});

	it('zeigt denselben Link wieder, ein neuer oder beendeter macht den alten ungültig', async () => {
		const p = await person('p', [['eltern', 'eins']]);
		expect((await p.ruf('')).d).toEqual({ aktiv: false });
		const alt = await neu(p);
		expect(alt).toMatch(/^[\w-]{43}$/);
		expect((await p.ruf('')).d).toEqual({ aktiv: true, abgerufen: null, code: alt });
		expect((await holen(alt)).status).toBe(200);
		expect((await p.ruf('')).d.abgerufen).toBeGreaterThan(0);
		const zweiter = await neu(p);
		expect((await holen(alt)).status).toBe(404);
		expect((await holen(zweiter)).status).toBe(200);
		await p.ruf('/beenden', {});
		expect((await holen(zweiter)).status).toBe(404);
		// Der Link steht nicht in der Datenbank.
		await neu(p);
		const zeile = JSON.stringify(await w.db.prepare('SELECT * FROM kalender_abos').first());
		expect(zeile).not.toContain((await p.ruf('')).d.code);
	});

	it('ohne Login, in anderen Räumen und mit erfundenen Links gibt es nichts', async () => {
		const fremd = await person('fremd', [['admin']], { raum: 'testdaten' });
		expect((await fremd.ruf('/neu', {})).status).toBe(403);
		expect(await ohneLogin()).toBe(401);
		for (const x of ['x', 'a'.repeat(43), `${'a'.repeat(43)}%27`])
			expect((await holen(x)).status).toBe(404);
	});
});
