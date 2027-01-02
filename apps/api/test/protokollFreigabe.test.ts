import { beforeEach, describe, expect, it } from 'vitest';
import { RAUM, testWelt, type Person } from './welt';

/* Kind-Protokoll für die Familie, PDF und Archiv (Entscheidung 0027). */
const { w, person, kind, zahl } = testWelt('protokoll', ['konto_protokoll']);
const TAG = 24 * 60 * 60_000;
let p: Record<'admin' | 'verantwortlich' | 'gl' | 'mutter' | 'vater' | 'fremd', Person>;

const eintrag = (id: string, zugang: string, k: string, am = Date.now() - 1000) =>
	w.db
		.prepare(
			"INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am) VALUES (?1, ?2, ?3, 'kind-bearbeitet', ?4, ?5)"
		)
		.bind(id, RAUM, zugang, k, am)
		.run();
const frei = (wer: Person, konten: string[], k = 'ida') =>
	wer.ruf('/freigabe', { kind: k, konten });
const sehen = (wer: Person, k = 'ida') => wer.ruf('/familie', { kind: k });

beforeEach(async () => {
	const [admin, verantwortlich, gl, mutter, vater, fremd] = await Promise.all([
		person('admin', [['admin']]),
		person('verantwortlich', [['verantwortlich']]),
		person('gl', [['gl', 'eins']]),
		person('mutter', [], { stark: false }),
		person('vater', [], { stark: false }),
		person('fremd', [['admin']], { raum: 'anderer' })
	]);
	p = { admin, verantwortlich, gl, mutter, vater, fremd };
	await kind('ida', 'eins', [[mutter], [vater]]);
	await kind('jan', 'eins', [[mutter]]);
	await eintrag('a', 'z-gl', 'ida');
	await eintrag('b', 'z-vater', 'ida', Date.now() - 2000);
	await eintrag('c', 'z-gl', 'jan');
});

describe('Freigabe', () => {
	it('ohne Freigabe sieht die Familie nichts, danach nur das eigene Kind und das freigegebene Konto', async () => {
		expect((await sehen(p.mutter)).status).toBe(404);
		expect((await frei(p.verantwortlich, ['z-mutter'])).status).toBe(200);
		const r = await sehen(p.mutter);
		expect(r.status).toBe(200);
		expect(r.d.name).toBe('ida Muster');
		expect(r.d.eintraege.map((e: { id: string }) => e.id).slice(1)).toEqual(['a', 'b']);
		for (const wer of [p.vater, p.gl, p.fremd, p.admin])
			expect((await sehen(wer)).status).toBe(404);
		expect((await sehen(p.mutter, 'jan')).status).toBe(404);
	});

	it('nennt die Leitung und das eigene Konto, nie das andere Elternteil', async () => {
		await frei(p.admin, ['z-mutter', 'z-vater']);
		const namen = async (wer: Person) =>
			Object.fromEntries(
				(await sehen(wer)).d.eintraege.map((e: { id: string; werName: string }) => [
					e.id,
					e.werName
				])
			);
		expect(await namen(p.mutter)).toMatchObject({ a: 'gl', b: 'Ein Konto der Familie' });
		expect(await namen(p.vater)).toMatchObject({ a: 'gl', b: 'vater' });
		expect(JSON.stringify((await sehen(p.mutter)).d)).not.toContain('vater');
	});

	it('geben nur Admin und Verantwortliche, und nur an Konten dieses Kindes', async () => {
		for (const wer of [p.gl, p.mutter, p.fremd]) {
			expect((await frei(wer, ['z-mutter'])).status).toBe(404);
			expect((await wer.ruf('/freigabe/stand', { kind: 'ida' })).status).toBe(404);
			expect((await wer.ruf('/pdf', { kind: 'ida' })).status).toBe(404);
		}
		expect((await frei(p.admin, ['z-gl'])).status).toBe(404);
		expect((await frei(p.admin, ['z-vater'], 'jan')).status).toBe(404);
		expect(await zahl('protokoll_freigaben')).toBe(0);
		expect(await zahl('zugriffe')).toBe(3);
	});

	it('steht einmal im Protokoll, Zurücknehmen auch', async () => {
		await frei(p.admin, ['z-mutter']);
		await frei(p.admin, ['z-mutter']);
		expect(await zahl("zugriffe WHERE aktion = 'kind-protokoll-freigegeben'")).toBe(1);
		const { konten } = (await p.admin.ruf('/freigabe/stand', { kind: 'ida' })).d;
		expect(konten).toMatchObject([
			{ id: 'z-mutter', seit: expect.any(Number) },
			{ id: 'z-vater', seit: null }
		]);
		await frei(p.admin, []);
		await frei(p.admin, []);
		expect(await zahl("zugriffe WHERE aktion = 'kind-protokoll-zurueckgenommen'")).toBe(1);
		expect((await sehen(p.mutter)).status).toBe(404);
	});

	it('wirkt nicht mehr, wenn das Kind volljährig ist und selbst ein Konto hat, oder im Papierkorb liegt', async () => {
		const max = await person('max', [], { stark: false });
		await kind('max', 'eins', [[p.mutter], [max, 'selbst']], { geboren: '2015-01-01' });
		await frei(p.admin, ['z-mutter', 'z-max'], 'max');
		expect((await sehen(p.mutter, 'max')).status).toBe(200);
		await w.db.prepare("UPDATE kinder SET geburtsdatum = '2000-01-01' WHERE id = 'max'").run();
		expect((await sehen(p.mutter, 'max')).status).toBe(404);
		expect((await sehen(max, 'max')).status).toBe(200);
		await w.db.prepare("UPDATE kinder SET weg_am = 1, weg_bis = 2 WHERE id = 'max'").run();
		expect((await sehen(max, 'max')).status).toBe(404);
	});
});

it('das PDF steht im Protokoll', async () => {
	expect((await p.verantwortlich.ruf('/pdf', { kind: 'ida' })).status).toBe(200);
	expect(await zahl("zugriffe WHERE aktion = 'kind-protokoll-geschickt' AND kind = 'ida'")).toBe(1);
});

it('das Archiv hat nur, was älter als ein Jahr ist, und nur der Admin bekommt es', async () => {
	await eintrag('alt', 'z-gl', 'ida', Date.now() - 400 * TAG);
	const r = await p.admin.ruf('/liste', { zeitraum: 'archiv' });
	expect(r.d.eintraege.map((e: { id: string }) => e.id)).toEqual(['alt']);
	expect((await p.verantwortlich.ruf('/liste', { zeitraum: 'archiv' })).status).toBe(404);
	expect((await p.admin.ruf('/liste', { zeitraum: 'archiv', kind: 'ida' })).status).toBe(400);
	expect(await zahl("zugriffe WHERE aktion = 'protokoll-archiv-heruntergeladen'")).toBe(1);
	expect((await p.admin.ruf('/liste', { zeitraum: 'jahr' })).d.archiv).toBe(1);
	expect((await p.verantwortlich.ruf('/liste', { zeitraum: 'jahr' })).d.archiv).toBe(0);
});
