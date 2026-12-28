import { describe, expect, it } from 'vitest';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { alteAnhaengeLoeschen, JE_ZIEL } from '../src/anhaenge';
import { ANFRAGE_MS } from '../src/aufraeumen';
import { FREI_MS } from '../src/bilder';
import app from '../src/index';
import { tagVor } from '../src/kindrechte';
import { jpeg, segment } from './testbild';
import { testWelt, type Person } from './welt';

/* Anhänge (Entscheidung 0029): PDF und Bilder bei Ideen und Extra-Diensten. */
const { w, person, kind, satz, zahl } = testWelt('anhaenge', ['anhaenge', 'minis_saetze']);
const B = 'https://app.example';
const A = (n: number | string) => `22222222-2222-4222-8222-2222222222${String(n).padStart(2, '0')}`;
const pdf = (mehr = '') => new TextEncoder().encode(`%PDF-1.7\n${mehr}\n%%EOF\n`);
const anfrage = (p: Person, pfad: string, init: RequestInit = {}) =>
	app.request(
		`${B}/api/anhaenge${pfad}`,
		{ ...init, headers: { Origin: B, Cookie: `__Host-sitzung=${p.id.slice(2)}` } },
		w.env
	);
const laden = async (
	p: Person,
	{ ort = 'spiele/s1', id = A(1), inhalt = pdf() as Uint8Array<ArrayBuffer>, name = 'Plan' } = {}
) => {
	const body = new FormData();
	body.set('datei', new File([inhalt], 'x.exe', { type: 'text/html' }));
	body.set('name', name);
	return (await anfrage(p, `/${ort}/${id}`, { method: 'POST', body })).status;
};
const holen = (p: Person, id = A(1)) => anfrage(p, `/datei/${id}`);
const liste = async (p: Person, was = 'spiele?ziel=s1') =>
	(await p.ruf(`/liste/${was}`)).d.anhaenge as Record<string, unknown>[];
const extra = (id: string, tag: string) =>
	w.db
		.prepare(
			"INSERT OR REPLACE INTO minis_saetze (raum, sammlung, id, tag, json) VALUES ('betrieb', 'extras', ?1, ?2, '{}')"
		)
		.bind(id, tag)
		.run();
const nacht = (nach = 0) => alteAnhaengeLoeschen(w.db, w.env.DATEIEN, Date.now() + nach);
const heute = tagVor(0);

describe('Ideen', () => {
	it('jede Leitung lädt hoch, ansehen kann es nur die Leitung', async () => {
		await satz('spiele', 's1', { titel: 'Ball' });
		const gl = await person('gl', [['gl', 'eins']]);
		const familie = await person('familie');
		await kind('Ida', 'eins', [[familie]]);
		expect(await laden(familie)).toBe(404);
		expect(await laden(gl, { name: 'Schatzkarte für Ida' })).toBe(200);
		expect(await liste(gl)).toMatchObject([
			{ name: 'Schatzkarte für Ida', typ: 'application/pdf' }
		]);
		expect(await liste(familie)).toEqual([]);
		expect((await holen(familie)).status).toBe(404);
		const r = await holen(gl);
		expect(r.status).toBe(200);
		expect(r.headers.get('Content-Type')).toBe('application/pdf');
		expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(r.headers.get('Content-Disposition')).toBe(
			"attachment; filename*=UTF-8''Schatzkarte%20f%C3%BCr%20Ida.pdf"
		);
	});

	it('nimmt nur echte PDF und JPEG, Bilder ohne Zusatzdaten', async () => {
		await satz('spiele', 's1', {});
		const gl = await person('gl', [['gl', 'eins']]);
		const text = (t: string) => new TextEncoder().encode(t) as Uint8Array<ArrayBuffer>;
		for (const inhalt of [text('<script>'), text('%PDF-1.7 abgeschnitten'), text('PK')])
			expect(await laden(gl, { inhalt })).toBe(400);
		for (const name of ['', '../x', 'a\nb', 'x'.repeat(81)])
			expect(await laden(gl, { name })).toBe(400);
		expect(await laden(gl, { ort: 'spiele/nix' })).toBe(404);
		expect(await laden(gl, { ort: 'kinder/s1' })).toBe(400);
		expect(await laden(gl, { inhalt: jpeg({ zusatz: [segment(0xe1, 'Exif GPS')] }) })).toBe(200);
		expect(await (await holen(gl)).text()).not.toContain('GPS');
	});

	it('umbenennen, löschen, zurückholen und höchstens zehn je Idee', async () => {
		await satz('spiele', 's1', {});
		const gl = await person('gl', [['gl', 'eins']]);
		for (let i = 0; i < JE_ZIEL; i++) expect(await laden(gl, { id: A(i) })).toBe(200);
		expect(await laden(gl, { id: A(50) })).toBe(409);
		expect((await gl.ruf('/name', { id: A(0), name: 'Neu' })).status).toBe(200);
		expect((await gl.ruf('/weg', { id: A(1), weg: true })).status).toBe(200);
		expect((await holen(gl, A(1))).status).toBe(404);
		expect(await liste(gl)).toHaveLength(9);
		expect((await gl.ruf('/weg', { id: A(1), weg: false })).status).toBe(200);
		expect((await liste(gl))[0].name).toBe('Neu');
	});
});

describe('Extra-Dienste der Minis', () => {
	it('lädt nur hoch, wer den Plan führt, sehen können es auch die Familien der Minis', async () => {
		await w.db.prepare("UPDATE gruppen SET minis = 1 WHERE id = 'zwei'").run();
		await extra('t1', heute);
		const minis = await person('minis', [['minis']]);
		const gl = await person('gl', [['gl', 'eins']]);
		const miniFamilie = await person('mini');
		const andere = await person('andere');
		await kind('Mia', 'zwei', [[miniFamilie]]);
		await kind('Ida', 'eins', [[andere]]);
		expect(await laden(gl, { ort: 'extras/t1' })).toBe(404);
		expect(await laden(minis, { ort: 'extras/t1', name: 'Parte' })).toBe(200);
		for (const [p, status] of [
			[miniFamilie, 200],
			[andere, 404],
			[gl, 404]
		] as const) {
			expect((await holen(p)).status, p.id).toBe(status);
			expect(await liste(p, 'extras'), p.id).toHaveLength(status === 200 ? 1 : 0);
		}
		expect((await miniFamilie.ruf('/weg', { id: A(1), weg: true })).status).toBe(404);
		expect((await miniFamilie.ruf('/name', { id: A(1), name: 'X' })).status).toBe(404);
	});

	it('ist drei Tage nach dem Dienst weg, auch wenn der Termin verschoben wurde', async () => {
		const minis = await person('minis', [['minis']]);
		await extra('t1', tagPlus(heute, -3));
		expect(await laden(minis, { ort: 'extras/t1' })).toBe(200);
		await extra('t1', tagPlus(heute, -4));
		expect((await holen(minis)).status).toBe(404);
		await satz('termine', 't1', { start: `${heute}T10:00` });
		expect((await holen(minis)).status).toBe(200);
		await w.db.prepare('UPDATE anhaenge SET erstellt = 1').run();
		await nacht();
		expect(await zahl('anhaenge')).toBe(1);
		await w.db.prepare('DELETE FROM saetze').run();
		await nacht();
		expect(await zahl('anhaenge')).toBe(0);
		expect((await w.env.DATEIEN!.list({ prefix: 'anhaenge/' + A(1) })).objects).toHaveLength(0);
	});
});

it('Aufräumen: Gelöschtes nach 30 Tagen, Anhänge gelöschter Ideen später', async () => {
	await satz('spiele', 's1', {});
	const gl = await person('gl', [['gl', 'eins']]);
	await laden(gl, { id: A(1) });
	await laden(gl, { id: A(2) });
	await gl.ruf('/weg', { id: A(1), weg: true });
	await nacht();
	expect(await zahl('anhaenge')).toBe(2);
	await nacht(ANFRAGE_MS + 1000);
	expect(await zahl('anhaenge')).toBe(1);
	await w.db.prepare('UPDATE saetze SET geloescht = 1').run();
	await nacht();
	// Die Idee kommt zurück: Der Anhang bleibt.
	await w.db.prepare('UPDATE saetze SET geloescht = 0').run();
	await nacht(FREI_MS + 1000);
	expect(await zahl('anhaenge')).toBe(1);
	await w.db.prepare('UPDATE saetze SET geloescht = 1').run();
	await nacht();
	await nacht(FREI_MS + 1000);
	expect(await zahl('anhaenge')).toBe(0);
});
