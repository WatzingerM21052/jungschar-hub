import { describe, expect, it } from 'vitest';
import { ANSICHT_KIND, erlaubt, KOPF } from '../src/elternansicht';
import app from '../src/index';
import { RAUM, testWelt, type Person } from './welt';

/* „Als Elternteil ansehen“ (Entscheidung 0031): sehen wie Eltern, nie mehr und nie schreiben. */
const { w, person, kind, satz, zahl } = testWelt('post', ['post']);
const B = 'https://app.example';

async function wie(p: Person | null, gruppe: string, pfad: string, daten?: unknown, methode = '') {
	const r = await app.request(
		`${B}/api/${pfad}`,
		{
			method: methode || (daten === undefined ? 'GET' : 'POST'),
			headers: {
				Origin: B,
				'Content-Type': 'application/json',
				[KOPF]: encodeURIComponent(gruppe),
				...(p ? { Cookie: `__Host-sitzung=${p.id.slice(2)}` } : {})
			},
			body: daten === undefined ? undefined : JSON.stringify(daten)
		},
		w.env
	);
	const text = await r.text();
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return { status: r.status, text, d: (text.startsWith('{') ? JSON.parse(text) : {}) as any };
}
const brief = (id: string, gruppen: string[]) => ({
	id,
	art: 'info',
	titel: `Titel ${id}`,
	inhalt: { text: 'Bitte ein Glas mitgeben' },
	gruppen
});

describe('Elternansicht', () => {
	it('zeigt ein Beispielkind und nur die Post der gewählten Gruppe', async () => {
		const admin = await person('admin', [['admin']]);
		await kind('lena', 'eins', [[await person('mutter')]]);
		await admin.ruf('/schicken', brief('p-eins', ['eins']));
		await admin.ruf('/schicken', brief('p-zwei', ['zwei']));
		const post = async (g: string) =>
			(await wie(admin, g, 'post')).d.post.map((p: { id: string }) => p.id);
		expect(await post('eins')).toEqual(['p-eins']);
		expect(await post('zwei')).toEqual(['p-zwei']);
		const { d, text } = await wie(admin, 'eins', 'kinder');
		expect(d.kinder.map((k: { id: string }) => k.id)).toEqual([ANSICHT_KIND]);
		expect(text).not.toContain('lena');
	});

	it('zeigt den Kalender der gewählten Gruppe', async () => {
		const admin = await person('admin', [['admin']]);
		const start = '2099-01-01T16:00';
		await satz('termine', 't-eins', { start, gruppe: 'eins' });
		await satz('termine', 't-zwei', { start, gruppe: 'zwei' });
		const { d } = await wie(admin, 'eins', 'termine');
		expect(d.termine.map((t: { id: string }) => t.id)).toEqual(['t-eins']);
	});

	it('kennt das eigene Konto nicht, auch nicht die eigenen Kinder', async () => {
		const admin = await person('admin', [['admin']]);
		await kind('eigenes', 'zwei', [[admin]]);
		const konto = await wie(admin, 'eins', 'konto');
		expect(konto.status).toBe(200);
		expect(konto.text).not.toMatch(/z-admin|admin@example\.org|"admin"/);
		expect((await wie(admin, 'eins', 'kinder')).text).not.toContain('eigenes');
	});

	it('steht nur offen, wer die Gruppe leitet', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		const status = async (p: Person | null, g = 'eins') => (await wie(p, g, 'kinder')).status;
		expect(await status(gl)).toBe(200);
		expect(await status(gl, 'zwei')).toBe(403);
		for (const g of ['', 'gibt-es-nicht', "' OR 1=1 --"]) expect(await status(gl, g)).toBe(403);
		expect(await status(await person('mutter', [['eltern', 'eins']]))).toBe(403);
		expect(await status(await person('schwach', [['admin']], { stark: false }))).toBe(403);
		expect(await status(await person('fremd', [['admin']], { raum: 'testdaten' }))).toBe(403);
		expect(await status(null)).toBe(401);
	});

	it('lässt nur die Liste zu, jeder andere Weg der API ist zu', async () => {
		const admin = await person('admin', [['admin']]);
		const wege = app.routes
			.filter((r) => r.method !== 'ALL' && r.path.startsWith('/api/'))
			.map((r) => [r.method, r.path.replace(/:[^/]+/g, 'x').replace(/\*/g, 'x')])
			.filter(([m, p]) => !erlaubt(m, p));
		expect(wege.length).toBeGreaterThan(40);
		for (const [methode, pfad] of wege) {
			const r = await wie(admin, 'eins', pfad.slice(5), undefined, methode);
			expect([methode, pfad, r.status, r.d.fehler]).toEqual([methode, pfad, 403, 'nur-ansehen']);
		}
	});

	it('beantwortet jeden erlaubten Weg und schreibt dabei nichts', async () => {
		const admin = await person('admin', [['admin']]);
		await admin.ruf('/schicken', brief('p-eins', ['eins']));
		await satz('aktionen', 'a1', { titel: 'Ausflug', gruppen: ['eins'] });
		const tabellen = (
			await w.db
				.prepare(
					"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf%'"
				)
				.all<{ name: string }>()
		).results.map((t) => t.name);
		const alles = async () => {
			const stand: Record<string, unknown> = {};
			for (const t of tabellen)
				stand[t] = (await w.db.prepare(`SELECT * FROM ${t}`).all()).results.map((z) => ({
					...z,
					gesehen: 0
				}));
			return stand;
		};
		const vorher = await alles();
		for (const weg of [
			'konto',
			'kinder',
			'aktionen',
			'post',
			'zusagen',
			'galerie',
			'fundbuero',
			'fundbuero/archiv',
			'abzeichen/pass',
			'minis'
		]) {
			expect(erlaubt('GET', `/api/${weg}`)).toBe(true);
			const r = await wie(admin, 'eins', weg);
			expect([weg, r.status]).toEqual([weg, 200]);
		}
		const lesen = await wie(admin, 'eins', 'post/lesen', { id: 'p-eins' });
		expect(lesen.status).toBeLessThan(500);
		for (const weg of ['fotos/album/x', 'anhaenge/liste/x'])
			expect((await wie(admin, 'eins', weg)).status).toBeLessThan(500);
		expect(await alles()).toEqual(vorher);
		expect(await zahl(`kinder WHERE raum = '${RAUM}'`)).toBe(0);
	});

	it('zeigt auch mit echten Einträgen nur, was Eltern sehen', async () => {
		const admin = await person('admin', [['admin']]);
		await kind('lena', 'eins', [[await person('mutter')]]);
		const F = '11111111-1111-4111-8111-111111111111';
		const heute = new Date().toISOString().slice(0, 10);
		await w.db.batch([
			w.db.prepare("UPDATE gruppen SET minis = 1 WHERE id = 'eins'"),
			...[
				['offen', 'jungschar', null],
				['dabei', 'teilnehmende', 'a1']
			].map(([id, sichtbarkeit, aktion]) =>
				w.db
					.prepare(
						`INSERT INTO alben (id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt)
						VALUES (?1, ?2, ?1, ?3, ?4, ?5, 'spiele', 0)`
					)
					.bind(id, RAUM, heute, sichtbarkeit, aktion)
			),
			w.db.prepare("INSERT OR REPLACE INTO schalter VALUES (?1, 'fotos', 1)").bind(RAUM),
			...[F, F.replace(/1$/, '2')].map((id, i) =>
				w.db
					.prepare(
						`INSERT INTO fotos (id, raum, album, bytes, breite, hoehe, erstellt, fertig, frei_am)
						VALUES (?1, ?2, 'offen', 9, 9, 9, 0, 1, ?3)`
					)
					.bind(id, RAUM, i ? null : 1)
			),
			w.db.prepare("INSERT INTO foto_kinder (foto, kind) VALUES (?1, 'lena')").bind(F),
			...[null, 'abgeholt'].map((weg, i) =>
				w.db
					.prepare(
						`INSERT INTO fundstuecke (id, raum, was, beschreibung, wo, gefunden, erstellt, weg, weg_am)
						VALUES (?1, ?2, 'Haube', '', 'Pfarrheim', ?3, ?4, ?5, ?6)`
					)
					.bind(`fund${i}`, RAUM, heute, Date.now(), weg, weg && Date.now())
			)
		]);
		try {
			const galerie = await wie(admin, 'eins', 'galerie');
			expect(galerie.status).toBe(200);
			expect(galerie.text).toContain('offen');
			expect(galerie.text).not.toContain('dabei');
			const album = await wie(admin, 'eins', 'fotos/album/offen');
			expect(album.status).toBe(200);
			expect(album.text).not.toMatch(/lena|darfFreigeben|111112/);
			const funde = await wie(admin, 'eins', 'fundbuero');
			expect([funde.status, funde.text.includes('fund0')]).toEqual([200, true]);
			expect((await wie(admin, 'eins', 'fundbuero/archiv')).status).toBe(200);
			expect((await wie(admin, 'eins', 'anhaenge/liste/extras')).status).toBe(200);
			const minis = await wie(admin, 'eins', 'minis');
			expect(minis.status).toBe(200);
			expect(minis.d).toMatchObject({ fuehrt: false, eigene: [ANSICHT_KIND] });
		} finally {
			await w.db.batch([
				w.db.prepare('UPDATE gruppen SET minis = 0'),
				...['foto_kinder', 'fotos', 'alben', 'schalter', 'fundstuecke'].map((t) =>
					w.db.prepare(`DELETE FROM ${t}`)
				)
			]);
		}
	});

	it('ohne Kopfzeile bleibt alles beim Alten', async () => {
		const admin = await person('admin', [['admin']]);
		await wie(admin, 'eins', 'kinder');
		expect((await admin.ruf('/schicken', brief('p-eins', ['eins']))).status).toBe(200);
	});
});
