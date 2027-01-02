import { describe, expect, it } from 'vitest';
import { arbeitsjahrBeginn } from '../src/anwesenheit';
import { tagVor } from '../src/kindrechte';
import { schreiben } from '../src/testraum';
import { RAUM, testWelt } from './welt';

/* Anwesenheit (Entscheidung 0018): nur die Leitung der Gruppe, nur vergangene Stunden. */
const { w, person, kind, satz, zahl } = testWelt('anwesenheit', [
	'anwesenheit',
	'anwesenheit_listen'
]);
const HEUTE = tagVor(0);
const MORGEN = new Date(Date.now() + 26 * 3_600_000).toISOString().slice(0, 10);
const stunde = (id = 's1', mehr: object = {}, raum = RAUM) =>
	satz('termine', id, { start: `${HEUTE}T17:00`, titel: 'Stunde', gruppe: 'eins', ...mehr }, raum);
const S = (kinder: string[], da = true, termin = 's1') => ({ termin, kinder, da });

describe('Eintragen', () => {
	it('merkt sich, wer da war, und sagt genau, was sich geändert hat', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await stunde();
		await kind('lena', 'eins');
		await kind('ben', 'eins');
		expect((await gl.ruf('/setzen', S(['lena']))).d).toEqual({ geaendert: ['lena'], neu: true });
		const zweites = (await gl.ruf('/setzen', S(['lena', 'ben']))).d;
		expect(zweites).toEqual({ geaendert: ['ben'], neu: false });
		expect((await gl.ruf('/setzen', S(['lena', 'ben']))).d.geaendert).toEqual([]);
		expect((await gl.ruf('/setzen', S(['ben'], false))).d.geaendert).toEqual(['ben']);
		const r = await gl.ruf('/stunden', { gruppe: 'eins' });
		expect(r.d.stunden).toEqual([
			{
				termin: { id: 's1', start: `${HEUTE}T17:00`, titel: 'Stunde', gruppe: 'eins' },
				abgesagt: false,
				eingetragen: true,
				da: ['lena']
			}
		]);
		expect((await gl.ruf('')).d).toEqual({ listen: [{ termin: 's1', da: 1 }] });
	});

	it('der Rückblick zählt nur die eigenen Kinder', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		const mutter = await person('mutter');
		await stunde();
		await stunde('alt', { start: '2020-05-01T17:00' });
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins');
		for (const t of ['s1', 'alt']) await gl.ruf('/setzen', S(['lena', 'ben'], true, t));
		const { stunden } = (await mutter.ruf('/rueckblick')).d;
		expect(stunden).toHaveLength(2);
		expect(stunden).toContainEqual({ kind: 'lena', jahr: HEUTE.slice(0, 4), zahl: 1 });
		expect(stunden).toContainEqual({ kind: 'lena', jahr: '2020', zahl: 1 });
		expect((await gl.ruf('/rueckblick')).d).toEqual({ stunden: [] });
	});

	it('niemand da ist etwas anderes als noch offen', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		await stunde();
		await kind('lena', 'eins');
		const lies = async () => (await gl.ruf('/stunden', { gruppe: 'eins' })).d.stunden[0];
		expect(await lies()).toMatchObject({ eingetragen: false, da: [] });
		await gl.ruf('/setzen', S(['lena'], false));
		expect(await lies()).toMatchObject({ eingetragen: true, da: [] });
		await gl.ruf('/setzen', S(['lena']));
		await gl.ruf('/leeren', { termin: 's1', nurLeer: true });
		expect(await lies()).toMatchObject({ eingetragen: true, da: ['lena'] });
		expect((await gl.ruf('/leeren', { termin: 's1' })).status).toBe(200);
		expect(await lies()).toMatchObject({ eingetragen: false, da: [] });
	});

	it('nicht für Zukunft, abgesagte Stunden, Feiertage und fremde Räume', async () => {
		const admin = await person('admin', [['admin']]);
		await kind('lena', 'eins');
		await stunde('morgen', { start: `${MORGEN}T17:00` });
		await stunde('aus');
		await satz('abgesagt', 'aus', {});
		await stunde('frei', { feiertag: true });
		await stunde('fremd', {}, 'testdaten');
		for (const t of ['morgen', 'aus', 'frei', 'fremd', 'gibtsnicht'])
			expect((await admin.ruf('/setzen', S(['lena'], true, t))).status, t).toBe(404);
		expect(await zahl('anwesenheit_listen')).toBe(0);
		const { stunden } = (await admin.ruf('/stunden', { gruppe: 'eins' })).d;
		expect(stunden).toMatchObject([
			{ termin: { id: 'aus' }, abgesagt: true },
			{ termin: { id: 'morgen' }, abgesagt: false }
		]);
	});

	it('nur aktive Kinder dieser Gruppe', async () => {
		const admin = await person('admin', [['admin']]);
		await stunde();
		await kind('lena', 'eins');
		await kind('weg', 'eins');
		await kind('anders', 'zwei');
		await w.db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'weg'").run();
		expect((await admin.ruf('/setzen', S(['weg', 'anders']))).status).toBe(404);
		expect(await zahl('anwesenheit_listen')).toBe(0);
		expect((await admin.ruf('/setzen', S(['lena', 'weg', 'anders']))).d.geaendert).toEqual([
			'lena'
		]);
	});

	it('weist falsche Eingaben ab', async () => {
		const admin = await person('admin', [['admin']]);
		for (const d of [{}, S([]), S(Array(151).fill('x')), { ...S(['x']), da: 1 }])
			expect((await admin.ruf('/setzen', d)).status).toBe(400);
	});
});

describe('Rechte', () => {
	it('andere Leitung, schwache Sitzung, Eltern und fremder Raum erfahren nichts', async () => {
		const mutter = await person('mutter');
		await stunde();
		await kind('lena', 'eins', [[mutter]]);
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/setzen', S(['lena']));
		for (const p of [
			mutter,
			await person('glzwei', [['gl', 'zwei']]),
			await person('schwach', [['gl', 'eins']], { stark: false }),
			await person('fremd', [['admin']], { raum: 'testdaten' })
		]) {
			expect((await p.ruf('/stunden', { gruppe: 'eins' })).status, p.id).toBe(404);
			expect((await p.ruf('/setzen', S(['lena'], false))).status, p.id).toBe(404);
			expect((await p.ruf('/leeren', { termin: 's1' })).status, p.id).toBe(404);
			expect((await p.ruf('')).d, p.id).toEqual({ listen: [] });
		}
		expect(await zahl('anwesenheit')).toBe(1);
	});
});

describe('Aufräumen', () => {
	it('eine Stunde mit Liste lässt sich nicht löschen, danach schon', async () => {
		const admin = await person('admin', [['admin']]);
		await stunde();
		await kind('lena', 'eins');
		await w.db
			.prepare("INSERT OR REPLACE INTO raeume (raum, stand, epoche) VALUES ('betrieb', 1, 1)")
			.run();
		await admin.ruf('/setzen', S(['lena'], false));
		const loeschen = () =>
			schreiben(w.db, RAUM, 1, [{ s: 'termine', id: 's1', pos: 0, basis: 1, j: null }]);
		const weg = () => zahl("saetze WHERE id = 's1' AND geloescht = 1");
		expect(((await loeschen()) as { abgelehnt: string }).abgelehnt).toContain('s1');
		expect(await weg()).toBe(0);
		await admin.ruf('/leeren', { termin: 's1' });
		await loeschen();
		expect(await weg()).toBe(1);
	});

	it('mit dem Kind verschwinden auch seine Einträge', async () => {
		const admin = await person('admin', [['admin']]);
		await stunde();
		await kind('lena', 'eins');
		await admin.ruf('/setzen', S(['lena']));
		await w.db.prepare('DELETE FROM kinder').run();
		expect(await zahl('anwesenheit')).toBe(0);
	});

	it('das Arbeitsjahr beginnt im September', () => {
		expect(arbeitsjahrBeginn('2026-08-31')).toBe('2025-09-01');
		expect(arbeitsjahrBeginn('2026-09-01')).toBe('2026-09-01');
	});
});
