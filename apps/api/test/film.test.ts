import { describe, expect, it } from 'vitest';
import { FOTO_FASSUNG } from '../../web/src/lib/verwaltung/fotoZustimmung';
import { FILM_MAX, filmSauber } from '../src/film';
import { alteFotosLoeschen } from '../src/fotos';
import app from '../src/index';
import { ABGEBROCHEN_MS } from '../src/lager';
import { jpeg } from './testbild';
import { testWelt, type Person } from './welt';

/* Videos in Alben (Entscheidung 0044): dieselben Regeln wie Fotos, dazu der Film. */
const { w, person, kind, zahl } = testWelt('fotos', ['foto_kinder', 'fotos', 'alben', 'schalter']);
const B = 'https://app.example';
const F = '11111111-1111-4111-8111-111111111111';

const box = (art: string, ...inhalt: (number[] | Uint8Array)[]): number[] => {
	const d = inhalt.flatMap((x) => [...x]);
	const n = d.length + 8;
	return [
		n >>> 24,
		(n >> 16) & 255,
		(n >> 8) & 255,
		n & 255,
		...new TextEncoder().encode(art),
		...d
	];
};
const worte = (t: string) => [...new TextEncoder().encode(t)];
const spur = (art: string, ...mehr: number[][]) =>
	box(
		'trak',
		box('tkhd', [1]),
		box('mdia', box('hdlr', [0, 0, 0, 0, 0, 0, 0, 0], worte(art))),
		...mehr
	);
const mp4 = (...mehr: number[][]) =>
	new Uint8Array([
		...box('ftyp', worte('isom')),
		...box('moov', box('mvhd', [1]), spur('vide'), spur('soun'), ...mehr),
		...box('mdat', worte('0123456789'))
	]);
const FILM = mp4();

const anfrage = (p: Person | null, pfad: string, init: RequestInit = {}) =>
	app.request(
		`${B}/api${pfad}`,
		{
			...init,
			headers: {
				Origin: B,
				...(p ? { Cookie: `__Host-sitzung=${p.id.slice(2)}` } : {}),
				...init.headers
			}
		},
		w.env
	);
const standbild = async (p: Person, film = FILM.length, sekunden = 12) => {
	const body = new FormData();
	body.set('gross', new File([jpeg()], 'g.jpg'));
	body.set('klein', new File([jpeg({ inhalt: 'k' })], 'k.jpg'));
	const pfad = `/fotos/${F}?album=a1&film=${film}&sekunden=${sekunden}`;
	return (await anfrage(p, pfad, { method: 'POST', body })).status;
};
const film = async (p: Person, body = FILM) =>
	(await anfrage(p, `/filme/${F}`, { method: 'POST', body: body as Uint8Array<ArrayBuffer> }))
		.status;
const holen = (p: Person | null, range?: string, wo = `/fotos/${F}/film`) =>
	anfrage(p, wo, { headers: range ? { Range: range } : {} });

async function welt(sichtbarkeit = 'jungschar') {
	await w.db
		.prepare(
			`INSERT INTO alben (id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt)
			VALUES ('a1', 'betrieb', 'Lager', '2026-07-10', ?1, NULL, 'zeltlager', 0)`
		)
		.bind(sichtbarkeit)
		.run();
	await w.db.prepare('UPDATE speicher SET bytes = 0').run();
	const admin = await person('admin', [['admin']]);
	const gl = await person('gl', [['gl', 'eins']]);
	const familie = await person('familie');
	await kind('Ida', 'eins', [[familie]]);
	await admin.ruf('/schalter', { an: true });
	return { admin, gl, familie };
}

describe('filmSauber', () => {
	it('nimmt nur das schlichte MP4 der App', () => {
		expect(filmSauber(FILM)).toBe(true);
		for (const [was, schlecht] of Object.entries({
			ort: mp4(box('udta', box('©xyz', worte('+48.2+013.7/')))),
			meta: mp4(box('meta', worte('Kamera'))),
			spurMeta: mp4(spur('vide', box('udta', worte('x')))),
			gps: mp4(spur('meta')),
			extra: new Uint8Array([...FILM, ...box('uuid', worte('x'))]),
			abgeschnitten: FILM.slice(0, -3),
			andere: new TextEncoder().encode('<html>'),
			leer: new Uint8Array()
		}))
			expect(filmSauber(schlecht), was).toBe(false);
	});
});

describe('Hochladen', () => {
	it('zählt erst mit dem Film als fertig, und der Platz ist gleich reserviert', async () => {
		const { admin, gl } = await welt();
		expect(await standbild(gl)).toBe(200);
		expect((await gl.ruf('/album/a1')).d.fotos).toEqual([]);
		expect(await film(admin)).toBe(404);
		expect(await film(gl, mp4(box('udta', worte('x'))))).toBe(400);
		expect(await film(gl)).toBe(200);
		expect(await film(gl)).toBe(200);
		expect((await gl.ruf('/album/a1')).d.fotos).toMatchObject([{ id: F, sekunden: 12 }]);
		const platz = await w.db
			.prepare('SELECT s.bytes = f.bytes AS gleich FROM speicher s, fotos f')
			.first<{ gleich: number }>();
		expect(platz?.gleich).toBe(1);
	});

	it('zu lang, zu groß oder ohne Länge geht nicht, Familien gar nicht', async () => {
		const { gl, familie } = await welt();
		expect(await standbild(gl, FILM.length, 121)).toBe(400);
		expect(await standbild(gl, FILM_MAX + 1)).toBe(400);
		expect(await standbild(gl, FILM.length, 0)).toBe(400);
		expect(await standbild(familie)).toBe(404);
		// Zu einem gewöhnlichen Foto lässt sich kein Film nachreichen.
		expect(await standbild(gl, 0, 0)).toBe(200);
		expect(await film(gl)).toBe(404);
	});

	it('ein angefangenes Video verschwindet nach einem Tag samt allen Dateien', async () => {
		const { gl } = await welt();
		await standbild(gl);
		const weg: string[] = [];
		const lager = { delete: async (k: string | string[]) => void weg.push(...[k].flat()) };
		await alteFotosLoeschen(w.db, lager, Date.now() + ABGEBROCHEN_MS + 1);
		expect(weg).toContain(`fotos/${F}/film.mp4`);
		expect(await zahl('fotos')).toBe(0);
	});
});

describe('Ansehen', () => {
	it('gilt wie beim Foto: erst nach der Freigabe, nie gegen die Zustimmung', async () => {
		const { admin, gl, familie } = await welt();
		await standbild(gl);
		await film(gl);
		expect((await holen(familie)).status).toBe(404);
		await admin.ruf('/freigeben', { fotos: [F], frei: true });
		expect((await holen(familie)).status).toBe(200);
		await admin.ruf('/bearbeiten', { id: F, text: '', kinder: ['Ida'] });
		expect((await holen(familie)).status).toBe(404);
		expect((await holen(gl)).status).toBe(200);
		expect((await holen(null)).status).toBe(401);
	});

	it('eine Zustimmung zum alten Text gilt für Fotos, aber nicht für Videos', async () => {
		const { admin, gl, familie } = await welt();
		await standbild(gl);
		await film(gl);
		await admin.ruf('/bearbeiten', { id: F, text: '', kinder: ['Ida'] });
		await admin.ruf('/freigeben', { fotos: [F], frei: true });
		const stimmtZu = (fassung: string) =>
			w.db
				.prepare(
					`INSERT OR REPLACE INTO foto_zustimmungen (kind, seite, zugestimmt, fassung, am)
					VALUES ('Ida', 'eltern', 1, ?1, 1)`
				)
				.bind(fassung)
				.run();
		await stimmtZu('fotos-2026-12');
		expect((await holen(familie)).status).toBe(404);
		await w.db.prepare('UPDATE fotos SET sekunden = 0').run();
		expect((await anfrage(familie, `/fotos/${F}/gross`)).status).toBe(200);
		await w.db.prepare('UPDATE fotos SET sekunden = 12').run();
		await stimmtZu(FOTO_FASSUNG);
		expect((await holen(familie)).status).toBe(200);
	});

	it('liefert Teile, wie es Handys verlangen', async () => {
		const { gl } = await welt();
		await standbild(gl);
		await film(gl);
		const n = FILM.length;
		for (const [range, von, bis] of [
			['bytes=0-1', 0, 1],
			['bytes=5-', 5, n - 1],
			['bytes=-4', n - 4, n - 1],
			['bytes=3-99999', 3, n - 1]
		] as const) {
			const r = await holen(gl, range);
			expect([r.status, r.headers.get('Content-Range')]).toEqual([206, `bytes ${von}-${bis}/${n}`]);
			expect(new Uint8Array(await r.arrayBuffer())).toEqual(FILM.slice(von, bis + 1));
		}
		for (const range of [`bytes=${n}-`, 'bytes=-', 'bytes=-0', 'zeilen=1-2', 'bytes=4-2'])
			expect((await holen(gl, range)).status, range).toBe(416);
	});

	it('im öffentlichen Album auch ohne Konto, in den anderen nicht', async () => {
		const { admin, gl } = await welt('oeffentlich');
		await standbild(gl);
		await film(gl);
		const offen = `/alben/foto/${F}/film`;
		expect((await holen(null, undefined, offen)).status).toBe(404);
		await admin.ruf('/freigeben', { fotos: [F], frei: true });
		expect((await holen(null, 'bytes=0-3', offen)).status).toBe(206);
		await w.db.prepare("UPDATE alben SET sichtbarkeit = 'jungschar'").run();
		expect((await holen(null, undefined, offen)).status).toBe(404);
	});
});
