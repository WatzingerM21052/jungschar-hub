import type { D1Database } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { auspacken, pfefferAus } from '../src/krypto';
import { NICHT_GESICHERT, alteSicherungenLoeschen, sichern } from '../src/sicherung';
import { alsSql } from '../src/wiederherstellen';
import { tabellenAnlegen } from './datenbank';
import { RAUM, testWelt } from './welt';

const { w, person, kind } = testWelt('sicherung', [
	...['sicherungen', 'sicherung_dauer', 'geloescht_merker', 'konto_protokoll']
]);
const TAG = 24 * 60 * 60_000;
const NACHT = Date.parse('2027-01-03T03:00:00Z');

/** R2 im Speicher. */
function kiste() {
	const d = new Map<string, Uint8Array<ArrayBuffer>>();
	return {
		d,
		put: async (n: string, b: Uint8Array<ArrayBuffer>) => void d.set(n, b),
		delete: async (n: string[]) => n.forEach((x) => d.delete(x))
	};
}
type Kiste = ReturnType<typeof kiste>;
async function ganz(k: Kiste, jetzt = NACHT) {
	let laeufe = 1;
	while (!(await sichern(w.db, k as never, w.env.PFEFFER, jetzt)))
		if (++laeufe > 60) throw new Error('wird nie fertig');
	return laeufe;
}
const lesenAus =
	(k: Kiste, geheimnis = w.env.PFEFFER) =>
	async (name: string) => {
		const b = k.d.get(name);
		if (!b) throw new Error(`${name} fehlt`);
		return new TextDecoder().decode(await auspacken((await pfefferAus(geheimnis))!, name, b));
	};
const kennung = async () => (await w.db.prepare('SELECT id FROM sicherungen').first<string>('id'))!;
const allesAus = async (db: D1Database) => {
	const t = await db
		.prepare(
			`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%'
			AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY name`
		)
		.all<{ name: string }>();
	const namen = t.results.map((x) => x.name).filter((n) => !NICHT_GESICHERT.includes(n));
	const r = await db.batch(namen.map((n) => db.prepare(`SELECT * FROM "${n}"`)));
	return Object.fromEntries(
		namen.map((n, i) => [n, r[i].results.map((z) => JSON.stringify(z)).sort()])
	);
};

async function bestand() {
	const mama = await person('mama', [['admin']]);
	await person('weg');
	await kind('ida', 'eins', [[mama]]);
	await kind('tom', 'zwei', [[mama]]);
	// Genug für mehrere Stücke, mit Zeichen, an denen SQL scheitern könnte.
	const json = JSON.stringify({ text: `Ü'"; DROP\n${'x'.repeat(2000)}` });
	await w.db
		.prepare(
			`INSERT INTO saetze (raum, sammlung, id, json, pos, stand)
			SELECT ?1, 'spiele', 's' || value, ?2, value, value FROM json_each(?3)`
		)
		.bind(RAUM, json, JSON.stringify(Array.from({ length: 900 }, (_, i) => i)))
		.run();
}

describe('Sicherung', () => {
	it('kommt vollständig in eine leere Datenbank zurück, Gelöschtes nicht', async () => {
		await bestand();
		const k = kiste();
		expect(await ganz(k)).toBeGreaterThan(8);
		const vorher = await allesAus(w.db);
		expect(vorher.saetze).toHaveLength(900);

		const neu = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
		try {
			await tabellenAnlegen(neu.env.DB);
			const sql = await alsSql(await kennung(), lesenAus(k));
			expect(sql.join()).not.toContain('sitzungen');
			await neu.env.DB.batch(sql.map((x) => neu.env.DB.prepare(x)));
			expect(await allesAus(neu.env.DB)).toEqual(vorher);

			// Am nächsten Tag ist Tom weg. Aus der alten Sicherung kommt er nicht mehr zurück.
			const alte = await kennung();
			await w.db.prepare("DELETE FROM kinder WHERE id = 'tom'").run();
			await w.db.prepare("DELETE FROM zugaenge WHERE id = 'z-weg'").run();
			await ganz(k, NACHT + TAG);
			const spaeter = await alsSql(alte, lesenAus(k));
			await neu.env.DB.batch(spaeter.map((x) => neu.env.DB.prepare(x)));
			const da = await neu.env.DB.prepare('SELECT id FROM kinder').all();
			expect(da.results).toEqual([{ id: 'ida' }]);
			const leute = await neu.env.DB.prepare('SELECT id FROM zugaenge').all();
			expect(leute.results).toEqual([{ id: 'z-mama' }]);
		} finally {
			await neu.dispose();
		}
	}, 120_000);

	it('liegt nur verschlüsselt da und merkt fehlende oder vertauschte Teile', async () => {
		await bestand();
		const k = kiste();
		await ganz(k);
		const id = await kennung();
		for (const b of k.d.values()) expect(new TextDecoder().decode(b)).not.toMatch(/Muster|DROP/);
		await expect(alsSql(id, lesenAus(k, btoa('q'.repeat(32))))).rejects.toThrow();
		const [a, b] = [`sicherung/${id}/0`, `sicherung/${id}/1`];
		const [x, y] = [k.d.get(a)!, k.d.get(b)!];
		k.d.set(a, y).set(b, x);
		await expect(alsSql(id, lesenAus(k))).rejects.toThrow();
		k.d.set(a, x).delete(b);
		await expect(alsSql(id, lesenAus(k))).rejects.toThrow('fehlt');
	});

	it('läuft einmal am Tag und löscht, was zu alt ist', async () => {
		await person('mama', [['admin']]);
		const k = kiste();
		await ganz(k);
		const erste = await kennung();
		const n = k.d.size;
		expect(await sichern(w.db, k as never, w.env.PFEFFER, NACHT + 60_000)).toBe(true);
		expect(k.d.size).toBe(n);
		await alteSicherungenLoeschen(w.db, k as never, NACHT + 29 * TAG);
		expect(await kennung()).toBe(erste);
		await alteSicherungenLoeschen(w.db, k as never, NACHT + 30 * TAG);
		expect([...k.d.keys()]).toEqual(['sicherung/geloescht']);
		expect(await kennung()).toBeNull();
	});

	it('zeigt und ändert die Dauer nur dem Admin', async () => {
		const admin = await person('admin', [['admin']]);
		const gl = await person('gl', [['gl', 'eins']]);
		const schwach = await person('schwach', [['admin']], { stark: false });
		for (const p of [gl, schwach]) {
			expect((await p.ruf('')).status).not.toBe(200);
			expect((await p.ruf('/dauer', { tage: 10 })).status).not.toBe(200);
		}
		expect((await admin.ruf('')).d).toEqual({
			letzte: null,
			anzahl: 0,
			tage: 30,
			ueberfaellig: false
		});
		for (const tage of [6, 31, 7.5, '10'])
			expect((await admin.ruf('/dauer', { tage })).status).toBe(400);
		await w.db
			.prepare("INSERT INTO sicherungen (id, tag, begonnen, fertig) VALUES ('a', 'a', ?1, ?1)")
			.bind(Date.now() - 12 * TAG)
			.run();
		expect((await admin.ruf('')).d).toMatchObject({ anzahl: 1, ueberfaellig: true });
		expect((await admin.ruf('/dauer', { tage: 10 })).d).toEqual({ ok: true });
		expect((await admin.ruf('')).d).toMatchObject({ anzahl: 0, tage: 10 });
	});
});
