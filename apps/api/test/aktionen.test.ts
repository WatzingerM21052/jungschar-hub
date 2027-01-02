import { describe, expect, it } from 'vitest';
import { tagVor } from '../src/kindrechte';
import { schreiben } from '../src/testraum';
import { RAUM, testWelt, type Person } from './welt';

/* Anmeldungen zu Aktionen (Entscheidung 0016): wer darf was, und wer erfährt was. */
const { w, person, kind, satz, zahl, ohneLogin } = testWelt('aktionen', ['aktion_anmeldungen']);
const aktion = (mehr: object = {}, id = 'lager') =>
	satz('aktionen', id, {
		titel: 'Lager',
		plaetze: 2,
		angemeldet: 99,
		anmeldeschluss: tagVor(-1),
		...mehr
	});
const L = (k: string, a = 'lager') => ({ aktion: a, kind: k });

describe('Anmelden', () => {
	it('Familie meldet ihr Kind an, der Rest erfährt nur die Zahl', async () => {
		const [mutter, andere] = [await person('mutter'), await person('andere')];
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins', [[andere]]);
		await aktion();
		expect((await mutter.ruf('/anmelden', L('lena'))).d).toEqual({
			zahl: 1,
			dabei: true,
			wartet: false
		});
		const m = (await mutter.ruf('')).d;
		expect(m.aktionen).toMatchObject([{ id: 'lager', titel: 'Lager', angemeldet: 1 }]);
		expect(m.meine).toEqual([{ aktion: 'lager', kind: 'lena', wartet: false, team: '' }]);
		expect(m.kinder).toEqual([{ id: 'lena', vorname: 'lena', selbst: false, karte: false }]);
		const a = await andere.ruf('');
		expect(a.d.aktionen[0].angemeldet).toBe(1);
		expect(JSON.stringify(a.d)).not.toContain('lena');
		expect(
			await w.db.prepare('SELECT aktion, kind, aktion_id, zugang FROM zugriffe').first()
		).toEqual({
			aktion: 'aktion-angemeldet',
			kind: 'lena',
			aktion_id: 'lager',
			zugang: 'z-mutter'
		});
	});

	it('nur für das eigene, aktive Kind im selben Raum', async () => {
		const mutter = await person('mutter');
		const admin = await person('admin', [['admin']]);
		const fremd = await person('fremd', [], { raum: 'testdaten' });
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins');
		await kind('alt', 'eins', [[fremd]], { raum: 'testdaten' });
		await aktion();
		expect((await mutter.ruf('/anmelden', L('ben'))).status).toBe(404);
		expect((await mutter.ruf('/anmelden', L('gibtsnicht'))).status).toBe(404);
		expect((await fremd.ruf('/anmelden', L('lena'))).status).toBe(404);
		expect((await fremd.ruf('/anmelden', L('alt'))).status).toBe(404);
		// Die Leitung sieht das Kind, meldet aber nicht für die Familie an.
		expect((await admin.ruf('/anmelden', L('ben'))).status).toBe(409);
		await w.db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'lena'").run();
		expect((await mutter.ruf('/anmelden', L('lena'))).status).toBe(409);
		expect((await mutter.ruf('/anmelden', { aktion: 'lager' })).status).toBe(400);
		expect(await zahl('aktion_anmeldungen')).toBe(0);
		expect(await zahl('zugriffe')).toBe(0);
	});

	it('am Tag des Anmeldeschlusses noch, danach und ohne gültiges Datum nicht', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion({ anmeldeschluss: tagVor(0) }, 'heute');
		const gestern = new Date(Date.parse(tagVor(0)) - 86_400_000).toISOString().slice(0, 10);
		await aktion({ anmeldeschluss: gestern }, 'gestern');
		await aktion({ anmeldeschluss: undefined }, 'ohne');
		await aktion({ anmeldeschluss: 'zzz' }, 'falsch');
		expect((await mutter.ruf('/anmelden', L('lena', 'heute'))).status).toBe(200);
		for (const a of ['gestern', 'ohne', 'falsch']) {
			const r = await mutter.ruf('/anmelden', L('lena', a));
			expect([a, r.status, r.d.fehler]).toEqual([a, 409, 'geschlossen']);
		}
	});

	it('gelöschte Aktion gibt es nicht mehr', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await w.db.prepare('UPDATE saetze SET geloescht = 1').run();
		expect((await mutter.ruf('/anmelden', L('lena'))).status).toBe(404);
		expect((await mutter.ruf('')).d.aktionen).toEqual([]);
	});

	it('ab 18 mit eigenem Konto entscheidet das Mitglied allein', async () => {
		const [mutter, jonas] = [await person('mutter'), await person('jonas')];
		await kind('jonas', 'eins', [[mutter], [jonas, 'selbst']], { geboren: tagVor(18) });
		await aktion();
		expect((await mutter.ruf('/anmelden', L('jonas'))).status).toBe(404);
		expect((await jonas.ruf('/anmelden', L('jonas'))).status).toBe(200);
	});
});

describe('Warteliste und Abmelden', () => {
	it('wer zuerst kommt, hat den Platz; wird einer frei, rückt jemand nach', async () => {
		const mutter = await person('mutter');
		for (const k of ['a', 'b', 'c']) await kind(k, 'eins', [[mutter]]);
		await aktion({ plaetze: 2 });
		const wartet = [];
		for (const k of ['c', 'a', 'b']) {
			wartet.push((await mutter.ruf('/anmelden', L(k))).d.wartet);
			await w.db
				.prepare('UPDATE aktion_anmeldungen SET am = ?2 WHERE kind = ?1')
				.bind(k, wartet.length)
				.run();
		}
		expect(wartet).toEqual([false, false, true]);
		// Noch einmal anmelden ändert den Platz in der Reihe nicht.
		expect((await mutter.ruf('/anmelden', L('c'))).d).toMatchObject({ zahl: 3, wartet: false });
		expect(await zahl('zugriffe')).toBe(3);
		expect((await mutter.ruf('/abmelden', L('c'))).d).toEqual({
			zahl: 2,
			dabei: false,
			wartet: false
		});
		expect((await mutter.ruf('')).d.meine.map((m: { wartet: boolean }) => m.wartet)).toEqual([
			false,
			false
		]);
	});

	it('nach dem Anmeldeschluss nur noch die Leitung der Gruppe', async () => {
		const mutter = await person('mutter');
		const gl = await person('gl', [['gl', 'eins']]);
		const andereGl = await person('andereGl', [['gl', 'zwei']]);
		const schwach = await person('schwach', [['gl', 'eins']], { stark: false });
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await aktion({ anmeldeschluss: '2020-01-01' });
		expect((await mutter.ruf('/abmelden', L('lena'))).status).toBe(409);
		expect((await andereGl.ruf('/abmelden', L('lena'))).status).toBe(404);
		expect((await schwach.ruf('/abmelden', L('lena'))).status).toBe(404);
		expect(await zahl('aktion_anmeldungen')).toBe(1);
		expect((await gl.ruf('/abmelden', L('lena'))).status).toBe(200);
		expect(await zahl("zugriffe WHERE aktion = 'aktion-abgemeldet' AND zugang = 'z-gl'")).toBe(1);
	});
});

describe('Wer sieht was?', () => {
	it('ohne Bestätigung keine Aktionen, ohne Login gar nichts', async () => {
		await aktion();
		const neu = await person('neu');
		expect((await neu.ruf('')).d).toEqual({
			aktionen: [],
			meine: [],
			kinder: [],
			beitraege: []
		});
		expect(await ohneLogin()).toBe(401);
	});

	it('Liste: GL nur die eigene Gruppe und die Zahl aller, Familien nie', async () => {
		const mutter = await person('mutter', [['eltern', 'eins']]);
		const gl = await person('gl', [['gl', 'eins']]);
		const admin = await person('admin', [['admin']]);
		const schwach = await person('schwach', [['admin']], { stark: false });
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'zwei', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await mutter.ruf('/anmelden', L('ben'));
		const namen = async (p: Person) => {
			const r = await p.ruf('/liste', { aktion: 'lager' });
			return [r.status, r.d.zahl, r.d.kinder?.map((k: { kind: string }) => k.kind).sort()];
		};
		expect(await namen(gl)).toEqual([200, 2, ['lena']]);
		expect(await namen(admin)).toEqual([200, 2, ['ben', 'lena']]);
		expect(await namen(mutter)).toEqual([404, undefined, undefined]);
		expect(await namen(schwach)).toEqual([404, undefined, undefined]);
	});
});

describe('Löschen', () => {
	const loeschen = (s: string, id: string) =>
		schreiben(w.db, RAUM, 1, [{ s, id, j: null, pos: 0, basis: 1 }] as never);
	it('Aktion und Termin bleiben, solange jemand angemeldet ist', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await satz('termine', 't1', { aktionId: 'lager' });
		await satz('termine', 't2', {});
		await w.db
			.prepare('INSERT OR REPLACE INTO raeume (raum, stand, epoche) VALUES (?1, 1, 1)')
			.bind(RAUM)
			.run();
		await mutter.ruf('/anmelden', L('lena'));
		const da = () => zahl('saetze WHERE geloescht = 0');
		await loeschen('aktionen', 'lager');
		await loeschen('termine', 't1');
		expect(await da()).toBe(3);
		await loeschen('termine', 't2');
		expect(await da()).toBe(2);
		await mutter.ruf('/abmelden', L('lena'));
		await loeschen('termine', 't1');
		await loeschen('aktionen', 'lager');
		expect(await da()).toBe(0);
	});

	it('mit dem Kind verschwindet auch seine Anmeldung', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await w.db.prepare("DELETE FROM kinder WHERE id = 'lena'").run();
		expect(await zahl('aktion_anmeldungen')).toBe(0);
	});
});

describe('Wer war da', () => {
	const da = (wer: Person, kinder: string[], ist = true, a = 'lager') =>
		wer.ruf('/da', { aktion: a, kinder, da: ist });
	const wer = async (p: Person) =>
		(await p.ruf('/liste', { aktion: 'lager' })).d.kinder
			.filter((k: { da: boolean }) => k.da)
			.map((k: { kind: string }) => k.kind);
	async function lager(beginn = tagVor(0)) {
		const mutter = await person('mutter');
		const gl = await person('gl', [['gl', 'eins']]);
		const admin = await person('admin', [['admin']]);
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'zwei', [[mutter]]);
		await kind('ohne', 'eins');
		await aktion({ beginn: `${beginn}T09:00` });
		for (const k of ['lena', 'ben']) await mutter.ruf('/anmelden', L(k));
		return { mutter, gl, admin };
	}

	it('die Leitung hakt nur angemeldete Kinder ihrer Gruppe ab, die Familie erfährt nichts', async () => {
		const { mutter, gl, admin } = await lager();
		expect((await da(gl, ['lena', 'ben', 'ohne'])).d).toEqual({ geaendert: ['lena'] });
		expect((await da(gl, ['lena'])).d).toEqual({ geaendert: [] });
		expect((await da(gl, ['ben'])).status).toBe(404);
		expect((await da(mutter, ['lena'])).status).toBe(404);
		expect(await wer(admin)).toEqual(['lena']);
		expect(JSON.stringify((await mutter.ruf('')).d)).not.toContain('"da"');
		expect((await da(admin, ['lena', 'ben'], false)).d).toEqual({ geaendert: ['lena'] });
		expect(await wer(admin)).toEqual([]);
	});

	it('erst ab dem ersten Tag, und nicht ohne das Recht', async () => {
		const { gl, admin } = await lager(tagVor(-1));
		expect((await da(admin, ['lena'])).status).toBe(404);
		await aktion({ beginn: `${tagVor(3)}T09:00` });
		await w.db
			.prepare("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-gl', 'anwesenheit')")
			.run();
		expect((await da(gl, ['lena'])).status).toBe(404);
		expect((await da(admin, ['lena'])).status).toBe(200);
		await w.db.prepare('DELETE FROM entzogene_rechte').run();
		expect((await da(admin, [], true)).status).toBe(400);
		expect((await admin.ruf('/da', { aktion: 'lager', kinder: ['lena'] })).status).toBe(400);
	});
});

describe('Gruppen bei einer Aktion (Entscheidung 0045)', () => {
	const T = (team: unknown, ...kinder: string[]) => ({ aktion: 'lager', kinder, team });
	const teams = [
		{ id: 't1', name: 'Caspar', gebiet: 'Nord', begleitung: 'Eva' },
		{ id: 't2', name: 'Melchior', gebiet: 'Süd' }
	];
	async function vorbereiten() {
		const [mutter, andere] = [await person('mutter'), await person('andere')];
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'zwei', [[andere]]);
		await aktion({ art: 'gruppen', teams });
		await mutter.ruf('/anmelden', L('lena'));
		await andere.ruf('/anmelden', L('ben'));
		return { mutter, andere };
	}
	const teamVon = async (k: string) =>
		(await w.db.prepare('SELECT team FROM aktion_anmeldungen WHERE kind = ?1').bind(k).first())
			?.team;

	it('Familien erfahren nur die Gruppe ihres eigenen Kindes', async () => {
		const { mutter, andere } = await vorbereiten();
		const admin = await person('admin', [['admin']]);
		expect((await mutter.ruf('')).d.aktionen[0].teams).toEqual([]);
		expect((await admin.ruf('/team', T('t1', 'lena'))).d).toEqual({ geaendert: ['lena'] });
		await admin.ruf('/team', T('t2', 'ben'));
		const m = (await mutter.ruf('')).d;
		expect(m.aktionen[0].teams).toEqual([teams[0]]);
		expect(m.meine).toMatchObject([{ kind: 'lena', team: 't1' }]);
		expect(JSON.stringify((await andere.ruf('')).d)).not.toContain('Caspar');
		expect((await admin.ruf('/liste', { aktion: 'lager' })).d.kinder).toMatchObject([
			{ kind: 'lena', team: 't1' },
			{ kind: 'ben', team: 't2' }
		]);
		// Abgemeldet und wieder angemeldet: Die alte Gruppe gilt nicht mehr.
		await mutter.ruf('/abmelden', L('lena'));
		await mutter.ruf('/anmelden', L('lena'));
		expect(await teamVon('lena')).toBe('');
	});

	it('nur die Leitung teilt ein, und nur Kinder, die sie leitet', async () => {
		const { mutter } = await vorbereiten();
		const gl = await person('gl', [['gl', 'eins']]);
		const schwach = await person('schwach', [['admin']], { stark: false });
		const fremd = await person('fremd', [['admin']], { raum: 'testdaten' });
		for (const p of [mutter, schwach, fremd])
			expect((await p.ruf('/team', T('t1', 'lena'))).status).toBe(404);
		expect((await gl.ruf('/team', T('t1', 'lena', 'ben'))).d).toEqual({ geaendert: ['lena'] });
		expect([await teamVon('lena'), await teamVon('ben')]).toEqual(['t1', '']);
		expect((await gl.ruf('/team', T('', 'lena'))).status).toBe(200);
		await w.db
			.prepare("INSERT INTO entzogene_rechte (zugang, recht) VALUES ('z-gl', 'planen')")
			.run();
		expect((await gl.ruf('/team', T('t1', 'lena'))).status).toBe(404);
		for (const falsch of [T(5, 'lena'), T('x'.repeat(101), 'lena'), T('t1')])
			expect((await gl.ruf('/team', falsch)).status).toBe(400);
		expect(await teamVon('lena')).toBe('');
	});
});

describe('Mitbringliste (Entscheidung 0049)', () => {
	const B = (k: string, menge: unknown, ding = 'kuchen') => ({
		aktion: 'lager',
		kind: k,
		ding,
		menge
	});
	async function vorbereiten() {
		const [mutter, andere] = [await person('mutter'), await person('andere')];
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'zwei', [[andere]]);
		await aktion({
			plaetze: 9,
			ende: `${tagVor(-1)}T12:00`,
			beitraege: [{ id: 'kuchen', was: 'Kuchen', anzahl: 3 }]
		});
		await mutter.ruf('/anmelden', L('lena'));
		await andere.ruf('/anmelden', L('ben'));
		return { mutter, andere };
	}

	it('zusagen, ändern, nie mehr als gebraucht, andere ohne Namen', async () => {
		const { mutter, andere } = await vorbereiten();
		expect((await mutter.ruf('/beitrag', B('lena', 2))).d).toEqual({ menge: 2 });
		const zuviel = await andere.ruf('/beitrag', B('ben', 2));
		expect([zuviel.status, zuviel.d]).toEqual([409, { fehler: 'vergeben' }]);
		expect((await andere.ruf('/beitrag', B('ben', 1))).status).toBe(200);
		const d = (await andere.ruf('')).d;
		expect(d.beitraege).toHaveLength(2);
		expect(d.beitraege).toEqual(
			expect.arrayContaining([
				{ aktion: 'lager', ding: 'kuchen', kind: '', menge: 2 },
				{ aktion: 'lager', ding: 'kuchen', kind: 'ben', menge: 1 }
			])
		);
		expect((await mutter.ruf('/beitrag', B('lena', 1))).status).toBe(200);
		expect((await mutter.ruf('/beitrag', B('lena', 0))).status).toBe(200);
		expect(await zahl('aktion_beitraege')).toBe(1);
		// Wer sich abmeldet, bringt nichts mehr mit.
		await andere.ruf('/abmelden', L('ben'));
		expect(await zahl('aktion_beitraege')).toBe(0);
	});

	it('nur die eigene Familie eines angemeldeten Kindes, nur was auf der Liste steht', async () => {
		const { mutter } = await vorbereiten();
		const admin = await person('admin', [['admin']]);
		for (const r of [
			await mutter.ruf('/beitrag', B('ben', 1)),
			await admin.ruf('/beitrag', B('lena', 1)),
			await mutter.ruf('/beitrag', B('lena', 1, 'torte'))
		])
			expect(r.status).toBe(404);
		for (const falsch of [-1, 1.5, 51, '1', null])
			expect((await mutter.ruf('/beitrag', B('lena', falsch))).status).toBe(400);
		await mutter.ruf('/abmelden', L('lena'));
		expect((await mutter.ruf('/beitrag', B('lena', 1))).status).toBe(404);
		expect(await zahl('aktion_beitraege')).toBe(0);
	});

	it('nach der Aktion nicht mehr, die Leitung sieht nur ihre Kinder', async () => {
		const { mutter, andere } = await vorbereiten();
		const gl = await person('gl', [['gl', 'eins']]);
		await mutter.ruf('/beitrag', B('lena', 1));
		await andere.ruf('/beitrag', B('ben', 1));
		expect((await gl.ruf('/liste', { aktion: 'lager' })).d.beitraege).toEqual([
			{ ding: 'kuchen', kind: 'lena', menge: 1 }
		]);
		await w.db
			.prepare("UPDATE saetze SET json = json_set(json, '$.ende', '2020-01-01T10:00')")
			.run();
		expect((await mutter.ruf('/beitrag', B('lena', 2))).status).toBe(404);
	});
});
