import { describe, expect, it } from 'vitest';
import { ANFRAGE_MS, alteAlbenLoeschen } from '../src/aufraeumen';
import { alteBilderLoeschen } from '../src/bilder';
import { alteFotosLoeschen } from '../src/fotos';
import app from '../src/index';
import { FOTO_FASSUNG } from '../../web/src/lib/verwaltung/fotoZustimmung';
import { tagVor } from '../src/kindrechte';
import { jpeg, segment } from './testbild';
import { testWelt, type Person } from './welt';

/* Fotos in Alben (Entscheidung 0029): Schalter, Freigabe und Zustimmung, bei jedem Abruf. */
const { w, person, kind, satz, zahl } = testWelt('fotos', [
	'foto_kinder',
	'fotos',
	'alben',
	'schalter',
	'aktion_anmeldungen',
	'bilder'
]);
const B = 'https://app.example';
const F = (n: number) => `11111111-1111-4111-8111-11111111111${n}`;
const anfrage = (p: Person, pfad: string, init: RequestInit = {}) =>
	app.request(
		`${B}/api${pfad}`,
		{
			...init,
			headers: {
				Origin: B,
				Cookie: `__Host-sitzung=${p.id.slice(2)}`,
				...init.headers
			}
		},
		w.env
	);
const json = (p: Person, pfad: string, d: object) =>
	anfrage(p, pfad, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(d)
	});
const laden = async (p: Person, id = F(1), { album = 'a1', gross = jpeg(), text = '' } = {}) => {
	const body = new FormData();
	body.set('gross', new File([gross], 'IMG_Ida.jpg'));
	body.set('klein', new File([jpeg({ inhalt: 'k' })], 'k.jpg'));
	body.set('text', text);
	return (await anfrage(p, `/fotos/${id}?album=${album}`, { method: 'POST', body })).status;
};
const holen = async (p: Person, id = F(1), headers = {}) =>
	(await anfrage(p, `/fotos/${id}/gross`, { headers })).status;
const liste = async (p: Person, album = 'a1') =>
	(await p.ruf(`/album/${album}`)).d.fotos as Record<string, unknown>[];
const zustimmen = async (p: Person, id: string, zugestimmt = true, mehr = {}) =>
	(
		await json(p, '/kinder/fotos', {
			id,
			zugestimmt,
			anmerkung: '',
			fassung: FOTO_FASSUNG,
			...mehr
		})
	).status;
const frei = async (p: Person, frei = true, fotos = [F(1)]) =>
	(await p.ruf('/freigeben', { fotos, frei })).status;
const markieren = async (p: Person, kinder: string[], text = '') =>
	(await p.ruf('/bearbeiten', { id: F(1), text, kinder })).status;
const album = (id = 'a1', sichtbarkeit = 'jungschar', aktion: string | null = null) =>
	w.db
		.prepare(
			`INSERT INTO alben (id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt)
			VALUES (?1, 'betrieb', 'Lager', '2026-07-10', ?2, ?3, 'zeltlager', 0)`
		)
		.bind(id, sichtbarkeit, aktion)
		.run();
/** Schalter an, Album da, zwei Leitungen und die Familie von Ida (8). */
async function welt() {
	await album();
	await w.db.prepare('UPDATE speicher SET bytes = 0').run();
	const admin = await person('admin', [['admin']]);
	const gl = await person('gl', [['gl', 'eins']]);
	const gl2 = await person('gl2', [['gl', 'zwei']]);
	const familie = await person('familie');
	await kind('Ida', 'eins', [[familie]], { geboren: tagVor(8) });
	expect((await admin.ruf('/schalter', { an: true })).status).toBe(200);
	return { admin, gl, gl2, familie };
}

describe('Schalter', () => {
	it('bedient nur ein Admin, ohne ihn lädt niemand etwas hoch', async () => {
		await album();
		const admin = await person('admin', [['admin']]);
		const vera = await person('vera', [['verantwortlich']]);
		const schwach = await person('schwach', [['admin']], { stark: false });
		for (const p of [vera, schwach])
			expect((await p.ruf('/schalter', { an: true })).status).toBe(404);
		expect(await laden(admin)).toBe(404);
		await admin.ruf('/schalter', { an: true });
		expect(await laden(admin)).toBe(200);
	});

	it('aus verbirgt für Familien sofort alles, die Leitung kann noch aufräumen', async () => {
		const { admin, gl, familie } = await welt();
		await laden(admin);
		await frei(admin);
		expect(await holen(familie)).toBe(200);
		await admin.ruf('/schalter', { an: false });
		expect(await holen(familie)).toBe(404);
		expect(await liste(familie)).toEqual([]);
		expect(await liste(gl)).toHaveLength(1);
		expect((await gl.ruf('/weg', { fotos: [F(1)], weg: true })).status).toBe(200);
	});
});

describe('Hochladen', () => {
	it('nur die Leitung, ohne Zusatzdaten und ohne den Dateinamen', async () => {
		const { gl, familie } = await welt();
		const minis = await person('minis', [['minis']]);
		for (const p of [familie, minis]) expect(await laden(p)).toBe(404);
		const mitOrt = jpeg({
			breite: 800,
			hoehe: 500,
			zusatz: [segment(0xe1, 'Exif GPS')]
		});
		expect(await laden(gl, F(1), { gross: mitOrt, text: ' Am See ' })).toBe(200);
		expect(await liste(gl)).toMatchObject([
			{
				id: F(1),
				breite: 800,
				hoehe: 500,
				text: 'Am See',
				frei: false,
				kinder: []
			}
		]);
		const da = await (await anfrage(gl, `/fotos/${F(1)}/gross`)).text();
		expect(da).not.toContain('GPS');
		expect(JSON.stringify(await w.db.prepare('SELECT * FROM fotos').all())).not.toContain('IMG_');
	});

	it('ein zweiter Versuch belegt nichts doppelt, Kaputtes und fremde Alben gehen nicht', async () => {
		const { gl } = await welt();
		await laden(gl);
		const einmal = await w.db.prepare('SELECT bytes FROM speicher').first('bytes');
		expect(await laden(gl)).toBe(200);
		expect(await w.db.prepare('SELECT bytes FROM speicher').first('bytes')).toBe(einmal);
		expect(await laden(gl, F(2), { gross: new Uint8Array([1, 2, 3]) })).toBe(400);
		expect(await laden(gl, F(2), { album: 'nix' })).toBe(404);
		expect(await laden(gl, F(2), { text: 'x'.repeat(121) })).toBe(400);
		expect(await zahl('fotos')).toBe(1);
	});
});

describe('Freigabe', () => {
	it('braucht eine zweite Person, ein Admin gibt auch eigene Fotos frei', async () => {
		const { admin, gl, gl2, familie } = await welt();
		await laden(gl);
		expect(await liste(familie)).toEqual([]);
		expect(await holen(familie)).toBe(404);
		expect(await frei(gl)).toBe(404);
		expect(await liste(gl)).toMatchObject([{ darfFreigeben: false }]);
		expect(await frei(familie)).toBe(404);
		expect(await frei(gl2)).toBe(200);
		// Familien erfahren weder Namen noch Stand der Freigabe.
		expect(await liste(familie)).toEqual([
			{ id: F(1), breite: 600, hoehe: 400, sekunden: 0, text: '' }
		]);
		expect(await frei(gl, false)).toBe(200);
		expect(await holen(familie)).toBe(404);
		await laden(admin, F(2));
		expect(await frei(admin, true, [F(1), F(2)])).toBe(200);
		expect(await liste(familie)).toHaveLength(2);
	});

	it('bei mehreren zählen nur die, die man freigeben darf', async () => {
		const { gl, gl2 } = await welt();
		await laden(gl, F(1));
		await laden(gl2, F(2));
		expect((await gl.ruf('/freigeben', { fotos: [F(1), F(2)], frei: true })).d.anzahl).toBe(1);
		expect((await liste(gl)).map((f) => f.frei)).toEqual([false, true]);
	});
});

describe('Zustimmung', () => {
	it('ohne sie bleibt ein Foto mit markiertem Kind verborgen, ein Widerruf wirkt sofort', async () => {
		const { admin, familie } = await welt();
		await laden(admin);
		await markieren(admin, ['Ida']);
		await frei(admin);
		expect(await holen(familie)).toBe(404);
		expect(await liste(admin)).toMatchObject([
			{
				sichtbar: false,
				kinder: [{ id: 'Ida', name: 'Ida Muster', erlaubt: false }]
			}
		]);
		expect(await zustimmen(familie, 'Ida')).toBe(200);
		expect(await holen(familie)).toBe(200);
		const etag = (await anfrage(familie, `/fotos/${F(1)}/gross`)).headers.get('ETag')!;
		expect(await holen(familie, F(1), { 'If-None-Match': etag })).toBe(304);
		await zustimmen(familie, 'Ida', false);
		// Auch wer das Bild schon im Zwischenspeicher hat, bekommt kein „unverändert“ mehr.
		expect(await holen(familie, F(1), { 'If-None-Match': etag })).toBe(404);
		expect((await json(familie, '/galerie', {})).status).toBe(404);
		const g = (await (await anfrage(familie, '/galerie')).json()) as {
			alben: { anzahl: number }[];
		};
		expect(g.alben[0].anzahl).toBe(0);
	});

	it('ohne Eltern-Konto trägt die Leitung den Zettel ein, mit Konto entscheiden die Eltern', async () => {
		const { admin, gl, familie } = await welt();
		const zettel = async (p: Person, id: string, mehr = {}) =>
			(
				await json(p, '/kinder/fotos/papier', {
					...{ id, zugestimmt: true, anmerkung: 'nur Gruppenfotos', fassung: FOTO_FASSUNG },
					...mehr
				})
			).status;
		expect(await zettel(admin, 'Ida')).toBe(404);
		await kind('Zoe', 'zwei');
		// Weder die Familie noch die Leitung einer anderen Gruppe.
		for (const p of [familie, gl]) expect(await zettel(p, 'Zoe')).toBe(404);
		expect(await zettel(admin, 'Zoe', { fassung: 'alt' })).toBe(409);
		expect(await zettel(admin, 'Zoe')).toBe(200);
		const zeile = () =>
			w.db
				.prepare("SELECT zugestimmt, anmerkung, papier FROM foto_zustimmungen WHERE kind = 'Zoe'")
				.first();
		expect(await zeile()).toEqual({ zugestimmt: 1, anmerkung: 'nur Gruppenfotos', papier: 1 });
		// Verbindet sich später ein Elternteil, gilt dessen Wahl.
		await w.db
			.prepare(
				"INSERT INTO kind_konten (kind, zugang, art, erstellt) SELECT 'Zoe', zugang, 'eltern', 0 FROM kind_konten WHERE kind = 'Ida'"
			)
			.run();
		expect(await zettel(admin, 'Zoe')).toBe(404);
		expect(await zustimmen(familie, 'Zoe', false)).toBe(200);
		expect(await zeile()).toEqual({ zugestimmt: 0, anmerkung: '', papier: 0 });
	});

	it('ein gelöschtes Kind hat keine Zustimmung mehr', async () => {
		const { admin, familie } = await welt();
		await zustimmen(familie, 'Ida');
		await laden(admin);
		await markieren(admin, ['Ida']);
		await frei(admin);
		await kind('Max', 'eins', [[familie]]);
		expect(await holen(familie)).toBe(200);
		await w.db.prepare("DELETE FROM kinder WHERE id = 'Ida'").run();
		expect(await holen(familie)).toBe(404);
	});

	it('im Papierkorb gilt sie nicht, zurückgeholt schon wieder', async () => {
		const { admin, familie } = await welt();
		await laden(admin);
		await markieren(admin, ['Ida']);
		await frei(admin);
		await zustimmen(familie, 'Ida');
		// Auch eine andere Familie sieht das Foto dann nicht mehr.
		const andere = await person('andere', [], { stark: false });
		await kind('Ole', 'eins', [[andere]]);
		expect(await holen(andere)).toBe(200);
		const weg = { id: 'Ida', stand: 1, grund: 'leitung', tage: 30 };
		expect((await json(admin, '/papierkorb/loeschen', weg)).status).toBe(200);
		expect(await holen(andere)).toBe(404);
		expect((await liste(admin))[0]).toMatchObject({ sichtbar: false, kinder: [] });
		expect((await json(admin, '/papierkorb/zurueckholen', { id: 'Ida' })).status).toBe(200);
		expect(await holen(andere)).toBe(200);
	});
	it('folgt der Altersregel: unter 14 Eltern, dazwischen beide, ab 18 nur selbst', async () => {
		const eltern = await person('eltern');
		const ich = await person('ich');
		const gl = await person('gl', [['gl', 'eins']]);
		const gilt = async (id: string) =>
			(
				(await (await anfrage(gl, '/kinder')).json()) as {
					kinder: { id: string; fotos: { gilt: boolean } }[];
				}
			).kinder.find((k) => k.id === id)!.fotos.gilt;
		const beide: [Person, string?][] = [[eltern], [ich, 'selbst']];
		await kind('zwoelf', 'eins', beide, { geboren: tagVor(12) });
		expect(await zustimmen(ich, 'zwoelf')).toBe(404);
		await zustimmen(eltern, 'zwoelf');
		expect(await gilt('zwoelf')).toBe(true);

		for (const [id, geboren] of [
			['vierzehn', tagVor(14)],
			['ohneDatum', null]
		] as const) {
			await kind(id, 'eins', beide, { geboren });
			await zustimmen(eltern, id);
			expect(await gilt(id), id).toBe(false);
			await zustimmen(ich, id);
			expect(await gilt(id), id).toBe(true);
		}
		await kind('achtzehn', 'eins', beide, { geboren: tagVor(18) });
		expect(await zustimmen(eltern, 'achtzehn')).toBe(404);
		await zustimmen(ich, 'achtzehn');
		expect(await gilt('achtzehn')).toBe(true);
	});

	it('nur für das eigene Kind und den aktuellen Text, die Leitung sieht Anmerkungen', async () => {
		const { gl, gl2, familie } = await welt();
		expect(await zustimmen(gl, 'Ida')).toBe(404);
		expect(await zustimmen(familie, 'Ida', true, { fassung: 'alt' })).toBe(409);
		await zustimmen(familie, 'Ida', true, { anmerkung: 'nur Gruppenfotos' });
		expect((await gl.ruf('/kinder')).d.kinder).toEqual([
			{
				id: 'Ida',
				name: 'Ida Muster',
				erlaubt: true,
				anmerkung: 'nur Gruppenfotos'
			}
		]);
		expect((await gl2.ruf('/kinder')).d.kinder).toEqual([]);
		expect((await familie.ruf('/kinder')).d.kinder).toEqual([]);
		// Wer nicht zustimmt, hinterlässt auch keine Anmerkung.
		await zustimmen(familie, 'Ida', false, { anmerkung: 'bitte nicht' });
		expect(await zahl("foto_zustimmungen WHERE anmerkung <> ''")).toBe(0);
	});
});

describe('Markieren', () => {
	it('nur eigene Kinder, fremde Markierungen bleiben und verraten keinen Namen', async () => {
		const { admin, gl, gl2 } = await welt();
		await kind('Tom', 'zwei');
		await laden(admin);
		await markieren(gl, ['Ida', 'Tom'], 'Am See');
		expect(await zahl('foto_kinder')).toBe(1);
		await markieren(gl2, ['Tom'], 'Am See');
		expect(await zahl('foto_kinder')).toBe(2);
		expect(await liste(gl2)).toMatchObject([{ text: 'Am See', kinder: [{ name: 'Tom Muster' }] }]);
		await markieren(gl2, []);
		expect(await liste(admin)).toMatchObject([{ kinder: [{ id: 'Ida' }] }]);
	});
});

describe('Wer das Album sieht', () => {
	it('„Nur wer dabei war“ gilt auch für jedes einzelne Foto', async () => {
		const { admin, familie } = await welt();
		await satz('aktionen', 'see', { titel: 'See', plaetze: 5 });
		await album('a2', 'teilnehmende', 'see');
		await laden(admin, F(1), { album: 'a2' });
		await frei(admin);
		expect(await holen(familie)).toBe(404);
		expect((await familie.ruf('/album/a2')).status).toBe(404);
		await w.db
			.prepare(
				"INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am) VALUES ('betrieb', 'see', 'Ida', 'x', 1)"
			)
			.run();
		expect(await holen(familie)).toBe(200);
		const fremd = await person('fremd');
		expect(await holen(fremd)).toBe(404);
	});
});

describe('Aufräumen', () => {
	it('Dateien, Zeilen und Platz verschwinden, erst danach das Album', async () => {
		const { admin } = await welt();
		await laden(admin, F(1));
		await laden(admin, F(2));
		await admin.ruf('/weg', { fotos: [F(1)], weg: true });
		const nacht = async (nach: number) => {
			const jetzt = Date.now() + nach;
			await alteFotosLoeschen(w.db, w.env.DATEIEN, jetzt);
			await alteAlbenLoeschen(w.db, jetzt);
			await alteBilderLoeschen(w.db, w.env.DATEIEN, jetzt);
		};
		await nacht(0);
		expect(await zahl('fotos')).toBe(2);
		expect((await admin.ruf('/weg', { fotos: [F(1)], weg: false })).status).toBe(200);
		await admin.ruf('/weg', { fotos: [F(1)], weg: true });
		await nacht(ANFRAGE_MS + 1000);
		expect(await zahl('fotos')).toBe(1);
		expect((await w.env.DATEIEN!.list({ prefix: 'fotos/' })).objects).toHaveLength(2);
		const rest = await w.db.prepare('SELECT bytes FROM fotos').first('bytes');
		expect(await w.db.prepare('SELECT bytes FROM speicher').first('bytes')).toBe(rest);

		await w.db.prepare('UPDATE alben SET weg_am = 1').run();
		await alteAlbenLoeschen(w.db);
		expect(await zahl('alben')).toBe(1);
		await nacht(0);
		expect(await zahl('alben')).toBe(0);
		expect((await w.env.DATEIEN!.list({ prefix: 'fotos/' })).objects).toHaveLength(0);
		expect(await w.db.prepare('SELECT bytes FROM speicher').first('bytes')).toBe(0);
	});
});

describe('Öffentlich, ohne Konto', () => {
	const offen = (pfad = '') => app.request(`${B}/api/alben${pfad}`, {}, w.env);
	const bild = async (id = F(1)) => (await offen(`/foto/${id}/gross`)).status;
	const stufe = (s: string) =>
		w.db.prepare("UPDATE alben SET sichtbarkeit = ?1 WHERE id = 'a1'").bind(s).run();

	it('zeigt nur öffentliche Alben und darin nur, was Familien sehen dürfen', async () => {
		const { admin, familie } = await welt();
		await laden(admin, F(1), { text: 'Am See' });
		await laden(admin, F(2));
		await frei(admin);
		// „Alle Familien“ ist nicht öffentlich, auch nicht über die Adresse des Bildes.
		expect(await (await offen()).json()).toEqual({ alben: [] });
		expect((await offen('/a1')).status).toBe(404);
		expect(await bild()).toBe(404);

		await stufe('oeffentlich');
		expect(await (await offen()).json()).toEqual({
			alben: [{ id: 'a1', titel: 'Lager', tag: '2026-07-10', anzahl: 1, titelfoto: F(1) }]
		});
		const fotos = ((await (await offen('/a1')).json()) as { fotos: object[] }).fotos;
		expect(fotos).toHaveLength(1);
		expect(Object.keys(fotos[0]).sort()).toEqual(['breite', 'hoehe', 'id', 'sekunden', 'text']);
		const r = await offen(`/foto/${F(1)}/gross`);
		expect(r.status).toBe(200);
		expect(r.headers.get('X-Robots-Tag')).toContain('noindex');
		expect(r.headers.get('Cache-Control')).toBe('private, no-cache');
		// Noch nicht freigegeben.
		expect(await bild(F(2))).toBe(404);
		expect(await holen(familie)).toBe(200);
	});

	it('Zustimmung, Schalter und Löschen wirken sofort', async () => {
		const { admin, familie } = await welt();
		await laden(admin);
		await frei(admin);
		await stufe('oeffentlich');
		expect(await bild()).toBe(200);
		await markieren(admin, ['Ida']);
		expect(await bild()).toBe(404);
		expect(await (await offen()).json()).toEqual({ alben: [] });
		await zustimmen(familie, 'Ida');
		expect(await bild()).toBe(200);
		await zustimmen(familie, 'Ida', false);
		expect(await bild()).toBe(404);
		await zustimmen(familie, 'Ida');
		await admin.ruf('/schalter', { an: false });
		expect(await bild()).toBe(404);
		await admin.ruf('/schalter', { an: true });
		await json(admin, '/galerie/weg', { id: 'a1', weg: true });
		expect(await bild()).toBe(404);
	});

	it('Fremde Räume bleiben draußen', async () => {
		const { admin } = await welt();
		await laden(admin);
		await frei(admin);
		await stufe('oeffentlich');
		await w.db.batch([
			w.db.prepare("UPDATE alben SET raum = 'test'"),
			w.db.prepare("UPDATE fotos SET raum = 'test'")
		]);
		expect(await bild()).toBe(404);
		expect(await (await offen()).json()).toEqual({ alben: [] });
	});
});
