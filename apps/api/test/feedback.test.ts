import { describe, expect, it } from 'vitest';
import * as app from '../../web/src/lib/feedback';
import { alteRueckmeldungenLoeschen, RUECKMELDUNG_MS } from '../src/aufraeumen';
import { BETREFF_MAX, JE_TAG, NACHRICHT_MAX } from '../src/feedback';
import { testWelt } from './welt';

/* Feedback & Kontakt (Entscheidung 0026): alle schreiben, nur Admin und Verantwortliche lesen. */
const { w, person, zahl, ohneLogin } = testWelt('feedback', ['rueckmeldungen']);
const N = (mehr: object = {}) => ({
	id: 'r1',
	art: 'fehler',
	betreff: 'Fehler',
	nachricht: 'Geht nicht.',
	seite: '/leitung/gruppe/[kind]',
	geraet: 'Firefox · Windows',
	...mehr
});

describe('Senden', () => {
	it('darf jedes Konto, auch ohne zweiten Faktor; lesen nur Admin und Verantwortliche', async () => {
		const familie = await person('familie', [], { stark: false });
		expect((await familie.ruf('/senden', N())).status).toBe(200);
		for (const art of ['admin', 'verantwortlich']) {
			const p = await person(art, [[art]]);
			expect((await p.ruf('')).d.rueckmeldungen, art).toMatchObject([
				{
					...N(),
					name: 'familie',
					email: 'z-familie@example.org',
					erledigt: null
				}
			]);
		}
		for (const p of [
			familie,
			await person('gl', [['gl', 'eins']]),
			await person('minis', [['minis']]),
			await person('schwach', [['admin']], { stark: false }),
			await person('fremd', [['admin']], { raum: 'testdaten' })
		]) {
			expect((await p.ruf('')).d.rueckmeldungen, p.id).toEqual([]);
			expect((await p.ruf('/erledigt', { id: 'r1', ja: true })).status, p.id).toBe(404);
		}
		expect(await ohneLogin()).toBe(401);
	});

	it('ein zweiter Versuch kommt nicht doppelt an, eine fremde Kennung überschreibt nichts', async () => {
		const a = await person('a');
		const b = await person('b');
		expect((await a.ruf('/senden', N())).status).toBe(200);
		expect((await a.ruf('/senden', N({ nachricht: 'Anders' }))).status).toBe(200);
		expect((await b.ruf('/senden', N({ nachricht: 'Fremd' }))).status).not.toBe(200);
		expect(await zahl("rueckmeldungen WHERE nachricht = 'Geht nicht.'")).toBe(1);
		expect(await zahl('rueckmeldungen')).toBe(1);
	});

	it('Seite und Gerät nur bei Fehlern, keine ganzen Adressen, nichts Leeres oder zu Langes', async () => {
		const a = await person('a');
		expect((await a.ruf('/senden', N({ art: 'kontakt' }))).status).toBe(200);
		expect(await zahl('rueckmeldungen WHERE seite IS NULL AND geraet IS NULL')).toBe(1);
		for (const falsch of [
			{ art: 'x' },
			{ betreff: ' ' },
			{ nachricht: '' },
			{ betreff: 'x'.repeat(BETREFF_MAX + 1) },
			{ nachricht: 'x'.repeat(NACHRICHT_MAX + 1) },
			{ seite: '/einladung#geheim' },
			{ seite: 'https://example.org' },
			{ geraet: 'x'.repeat(61) },
			{ id: '' }
		])
			expect(
				(await a.ruf('/senden', N({ id: 'neu', ...falsch }))).status,
				JSON.stringify(falsch).slice(0, 40)
			).toBe(400);
		// Die längste erlaubte Nachricht passt auch mit breiten Zeichen in eine Anfrage.
		const lang = await a.ruf('/senden', N({ id: 'lang', nachricht: 'ẞ'.repeat(NACHRICHT_MAX) }));
		expect(lang.status).toBe(200);
		expect([app.BETREFF_MAX, app.NACHRICHT_MAX]).toEqual([BETREFF_MAX, NACHRICHT_MAX]);
	});

	it('höchstens so viele am Tag, andere Konten betrifft das nicht', async () => {
		const a = await person('a');
		for (let i = 0; i < JE_TAG; i++)
			expect((await a.ruf('/senden', N({ id: `r${i}` }))).status).toBe(200);
		expect((await a.ruf('/senden', N({ id: 'zu-viel' }))).status).toBe(429);
		// Schon angekommen: Der zweite Versuch meldet trotzdem Erfolg.
		expect((await a.ruf('/senden', N({ id: 'r0' }))).status).toBe(200);
		expect((await (await person('b')).ruf('/senden', N({ id: 'b' }))).status).toBe(200);
	});
});

it('Erledigt und zurück, Offenes steht oben', async () => {
	const admin = await person('admin', [['admin']]);
	for (const id of ['r1', 'r2']) await admin.ruf('/senden', N({ id }));
	expect((await admin.ruf('/erledigt', { id: 'r1', ja: true })).status).toBe(200);
	const liste = async () => (await admin.ruf('')).d.rueckmeldungen;
	expect(await liste()).toMatchObject([
		{ id: 'r2', erledigt: null },
		{ id: 'r1', erledigt: expect.any(Number), erledigtVon: 'admin' }
	]);
	await admin.ruf('/erledigt', { id: 'r1', ja: false });
	expect((await liste()).every((r: { erledigt: unknown }) => r.erledigt === null)).toBe(true);
	expect((await admin.ruf('/erledigt', { id: 'x', ja: true })).status).toBe(404);
	expect((await admin.ruf('/erledigt', { id: 'r1' })).status).toBe(400);
});

it('Erledigtes verschwindet nach einem Jahr, Offenes nie von selbst, alles mit dem Konto', async () => {
	const admin = await person('admin', [['admin']]);
	const a = await person('a');
	for (const id of ['alt', 'offen']) await a.ruf('/senden', N({ id }));
	await admin.ruf('/erledigt', { id: 'alt', ja: true });
	await alteRueckmeldungenLoeschen(w.db, Date.now() + RUECKMELDUNG_MS - 60_000);
	expect(await zahl('rueckmeldungen')).toBe(2);
	await alteRueckmeldungenLoeschen(w.db, Date.now() + RUECKMELDUNG_MS + 60_000);
	expect(await zahl("rueckmeldungen WHERE id = 'offen'")).toBe(1);
	expect(await zahl('rueckmeldungen')).toBe(1);
	await w.db.prepare('DELETE FROM zugaenge WHERE id = ?1').bind(a.id).run();
	expect(await zahl('rueckmeldungen')).toBe(0);
});
