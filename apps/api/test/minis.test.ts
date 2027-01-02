import { beforeEach, expect, it } from 'vitest';
import { alteDiensteLoeschen } from '../src/aufraeumen';
import { tagVor } from '../src/kindrechte';
import { tagPlus, wochenBeginn } from '../../web/src/lib/minis/dienstwochen';
import { testWelt, type Person } from './welt';

/* Minis-Dienstplan (Entscheidung 0020). „eins“ ist die Minis-Gruppe. */
const { w, person, kind, satz, zahl, ohneLogin } = testWelt('minis', [
	...['minis_vertretungen', 'minis_kind', 'minis_saetze', 'minis_stand']
]);
const SONNTAG = tagPlus(wochenBeginn(tagVor(0)), 14);
const TERMIN = { gottesdienst: true, start: `${SONNTAG}T09:30`, titel: 'Messe', ort: 'Kirche' };
const LEER = {
	...{ saetze: [], saetzeWeg: [], zeilen: [], zeilenWeg: [] },
	...{ vertretungen: [], vertretungenWeg: [] }
};
const WOCHE = {
	...{ sammlung: 'wochen', id: 'w1', tag: SONNTAG },
	json: JSON.stringify({ beginn: SONNTAG })
};
const dabei = (id: string, pos = 0) => ({
	...{ sammlung: 'einteilung', id: 'w1', kind: id, pos, tag: SONNTAG, json: '{}' }
});
let chef: Person;
let mutter: Person;
let vater: Person;
const speichern = async (daten: object, stand?: number, wer = chef) =>
	wer.ruf('/speichern', { stand: stand ?? (await chef.ruf('')).d.stand, ...LEER, ...daten });
/** Lena und Emil dienen, Ben ist frei. */
async function plan() {
	await satz('termine', 't1', TERMIN);
	await kind('lena', 'eins', [[mutter]]);
	await kind('emil', 'eins');
	await kind('ben', 'eins', [[vater]]);
	const e = await speichern({ saetze: [WOCHE], zeilen: [dabei('lena'), dabei('emil', 1)] });
	expect(e.status).toBe(200);
}
const vertretungen = async (p = chef) => (await p.ruf('')).d.vertretungen;
const status = async (p: Person, pfad: string, daten: object) => (await p.ruf(pfad, daten)).status;
const LENA = { woche: 'w1', termin: 't1', kind: 'lena' };

beforeEach(async () => {
	await w.db.prepare("UPDATE gruppen SET minis = (id = 'eins')").run();
	chef = await person('chef', [['minis']]);
	mutter = await person('mutter');
	vater = await person('vater');
});

it('nur mit Login und nur für die Minis', async () => {
	expect(await ohneLogin()).toBe(401);
	await kind('anna', 'zwei', [[mutter]]);
	const fremde = [
		mutter,
		await person('gl', [['gl', 'eins']]),
		await person('schwach', [['admin']], { stark: false })
	];
	for (const p of fremde) {
		const leer = { fuehrt: false, gruppe: null, eigene: [], kinder: [], termine: [], zeilen: [] };
		expect(await p.ruf(''), p.id).toMatchObject({ status: 200, d: leer });
		expect((await speichern({ saetze: [WOCHE] }, 0, p)).status, p.id).toBe(404);
	}
	expect(await zahl('minis_saetze')).toBe(0);
});

it('die Minis-Gruppe legt nur die Verwaltung fest, es gibt höchstens eine', async () => {
	const admin = await person('admin', [['admin']]);
	expect(await status(chef, '/gruppe', { gruppe: 'zwei' })).toBe(404);
	expect(await status(admin, '/gruppe', { gruppe: 'gibtsnicht' })).toBe(404);
	const jetzt = async () =>
		(await w.db.prepare('SELECT id FROM gruppen WHERE minis = 1').all()).results.map((g) => g.id);
	expect(await jetzt()).toEqual(['eins']);
	expect(await status(admin, '/gruppe', { gruppe: 'zwei' })).toBe(200);
	expect(await jetzt()).toEqual(['zwei']);
	expect(await status(admin, '/gruppe', { gruppe: null })).toBe(200);
	expect(await jetzt()).toEqual([]);
});

it('Familien sehen Plan und Vornamen, von anderen Kindern sonst nichts', async () => {
	await plan();
	const zeile = (sammlung: string, id: string, k: string, json = '{}') => ({
		...{ sammlung, id, kind: k, pos: 0, tag: '', json }
	});
	const entwurf = { teams: [['lena']], wochen: [{ minis: ['lena'] }], merkmale: { lena: {} } };
	await speichern({
		saetze: [{ sammlung: 'entwurf', id: '', tag: '', json: JSON.stringify(entwurf) }],
		zeilen: [
			zeile('zeitraeume', 'z1', 'emil', '{"von":"2027-01-01","bis":"2027-01-02"}'),
			zeile('merkmale', '', 'lena', '{"obermini":true}'),
			zeile('merkmale', '', 'emil', '{"obermini":true}'),
			zeile('merkmale', '', 'ben', '{"inVorbereitung":true,"kann":["gewand"]}')
		]
	});
	await satz('termine', 't1', { ...TERMIN, fuer: ['emil'], programm: { id: 'x' } });
	const { d } = await mutter.ruf('');
	expect(d).toMatchObject({ fuehrt: false, gruppe: 'eins', eigene: ['lena'] });
	expect(d.termine).toEqual([{ id: 't1', start: TERMIN.start, titel: 'Messe', ort: 'Kirche' }]);
	expect(d.kinder).toEqual(['ben', 'emil', 'lena'].map((id) => ({ id, name: id })));
	expect(d.saetze.map((s: { sammlung: string }) => s.sammlung)).toEqual(['wochen']);
	const privat = d.zeilen.filter((z: { sammlung: string }) => z.sammlung !== 'einteilung');
	// Wer Obermini ist, steht am Plan.
	expect(privat.map((z: { kind: string }) => z.kind)).toEqual(['emil', 'lena']);
	expect(JSON.stringify(d)).not.toContain('2027-01-02');
	expect(JSON.stringify(d)).not.toContain('Muster');
	// Der Mini-Führerschein geht nur die eigene Familie etwas an (Entscheidung 0046).
	expect(JSON.stringify(d)).not.toContain('gewand');
});

it('mit altem Stand speichert die Leitung nichts, auch nicht zum Teil', async () => {
	await plan();
	const { stand } = (await chef.ruf('')).d;
	expect(await status(mutter, '/kann-nicht', LENA)).toBe(200);
	const e = await speichern({ zeilenWeg: [dabei('lena')], saetzeWeg: [WOCHE] }, stand);
	expect(e).toMatchObject({ status: 409, d: { fehler: 'inzwischen-geaendert' } });
	expect(await zahl('minis_kind')).toBe(2);
	expect(await zahl('minis_saetze')).toBe(1);
	expect(await vertretungen()).toHaveLength(1);
});

it('Kinder stehen nie in Sätzen, Fremde nie im Plan', async () => {
	await plan();
	const mit = { ...WOCHE, json: JSON.stringify({ beginn: SONNTAG, minis: ['lena'] }) };
	expect((await speichern({ saetze: [mit] })).status).toBe(400);
	expect((await speichern({ saetze: [{ ...WOCHE, sammlung: 'konten' }] })).status).toBe(400);
	await kind('anna', 'zwei');
	expect((await speichern({ zeilen: [dabei('anna')] })).status).toBe(409);
	const v = { id: 'v', dienstwocheId: 'w1', gottesdienstId: 't1', von: 'lena', tag: SONNTAG };
	const e = await speichern({ vertretungen: [{ ...v, uebernimmt: 'anna', bestaetigt: true }] });
	expect(e.status).toBe(409);
	expect(await zahl('minis_vertretungen')).toBe(0);
	expect(await zahl("minis_kind WHERE kind = 'anna'")).toBe(0);
});

it('Meldung, Übernahme, Bestätigung', async () => {
	await plan();
	expect(await status(vater, '/kann-nicht', LENA)).toBe(404);
	expect(await status(mutter, '/kann-nicht', { ...LENA, kind: 'emil' })).toBe(404);
	expect(await status(mutter, '/kann-nicht', LENA)).toBe(200);
	expect(await status(mutter, '/kann-nicht', LENA)).toBe(404);
	const [{ id }] = await vertretungen();
	expect(await status(mutter, '/uebernehmen', { id, kind: 'lena' })).toBe(404);
	expect(await status(vater, '/uebernehmen', { id, kind: 'emil' })).toBe(404);
	expect(await status(vater, '/uebernehmen', { id, kind: 'ben' })).toBe(200);
	expect(await vertretungen()).toMatchObject([{ uebernimmt: 'ben', bestaetigt: false }]);
	expect(await status(mutter, '/uebernahme-zurueck', { id })).toBe(404);
	expect(await status(vater, '/uebernahme-zurueck', { id })).toBe(200);
	expect(await status(vater, '/uebernehmen', { id, kind: 'ben' })).toBe(200);
	const [v] = await vertretungen();
	await speichern({ vertretungen: [{ ...v, bestaetigt: true, tag: SONNTAG }] });
	expect(await vertretungen()).toMatchObject([{ uebernimmt: 'ben', bestaetigt: true }]);
	// Bestätigtes ändert nur noch die Leitung.
	expect(await status(mutter, '/zurueckziehen', { id })).toBe(404);
	expect(await status(vater, '/uebernahme-zurueck', { id })).toBe(404);
	// Fällt der Ersatz weg, ist der Dienst wieder offen.
	await w.db.prepare("DELETE FROM kinder WHERE id = 'ben'").run();
	expect(await vertretungen()).toEqual([
		expect.objectContaining({ von: 'lena', bestaetigt: false })
	]);
	expect((await vertretungen())[0].uebernimmt).toBeUndefined();
});

it('ein Zeitraum meldet Ersatz, und wer verhindert ist, springt nicht ein', async () => {
	await plan();
	const zeit = { von: SONNTAG, bis: tagPlus(SONNTAG, 2) };
	expect(await status(mutter, '/zeitraum', { kind: 'emil', ...zeit })).toBe(404);
	expect(await status(mutter, '/zeitraum', { kind: 'lena', von: zeit.bis, bis: zeit.von })).toBe(
		400
	);
	expect(await status(mutter, '/zeitraum', { kind: 'lena', von: '', bis: '' })).toBe(400);
	expect(await status(mutter, '/zeitraum', { kind: 'lena', ...zeit })).toBe(200);
	const [v] = await vertretungen();
	expect(v).toMatchObject({ von: 'lena', automatisch: true });
	expect((await vertretungen(mutter))[0].automatisch).toBe(true);
	expect((await vertretungen(vater))[0]).not.toHaveProperty('automatisch');
	expect(await status(vater, '/zeitraum', { kind: 'ben', ...zeit })).toBe(200);
	expect(await status(vater, '/uebernehmen', { id: v.id, kind: 'ben' })).toBe(404);
	const eigen = (await vater.ruf('')).d.zeilen.find(
		(z: { sammlung: string }) => z.sammlung === 'zeitraeume'
	);
	expect(eigen.kind).toBe('ben');
	expect(await status(mutter, '/zeitraum-weg', { id: eigen.id })).toBe(404);
	expect(await status(vater, '/zeitraum-weg', { id: eigen.id })).toBe(200);
	expect(await status(vater, '/uebernehmen', { id: v.id, kind: 'ben' })).toBe(200);
});

it('nach dem Beginn meldet sich niemand mehr ab', async () => {
	await plan();
	await satz('termine', 't1', { ...TERMIN, start: `${tagPlus(tagVor(0), -1)}T09:30` });
	const gestern = wochenBeginn(tagPlus(tagVor(0), -1));
	await speichern({ saetze: [{ ...WOCHE, json: JSON.stringify({ beginn: gestern }) }] });
	expect(await status(mutter, '/kann-nicht', LENA)).toBe(404);
});

it('wer geht, verschwindet überall, auch aus dem Entwurf', async () => {
	await plan();
	const json = JSON.stringify({
		...{ id: 'e', teams: [['lena', 'emil'], ['ben']], angepasst: [] },
		...{ wochen: [{ id: 'x', minis: ['lena', 'emil'] }], merkmale: { lena: { obermini: true } } }
	});
	await speichern({ saetze: [{ sammlung: 'entwurf', id: '', tag: '', json }] });
	await status(mutter, '/kann-nicht', LENA);
	await w.db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'lena'").run();
	expect((await mutter.ruf('')).d).toMatchObject({ eigene: [], kinder: [], zeilen: [] });
	const { d } = await chef.ruf('');
	expect(JSON.stringify(d)).not.toContain('lena');
	const entwurf = d.saetze.find((s: { sammlung: string }) => s.sammlung === 'entwurf');
	expect(JSON.parse(entwurf.json)).toMatchObject({
		...{ teams: [['emil'], ['ben']], wochen: [{ minis: ['emil'] }], merkmale: {} }
	});
	await w.db.prepare("DELETE FROM kinder WHERE id = 'lena'").run();
	expect(await zahl('minis_vertretungen')).toBe(0);
	expect(await zahl("minis_kind WHERE kind = 'lena'")).toBe(0);
});

it('nach zwölf Monaten sind Dienste weg, Unbefristetes bleibt', async () => {
	await plan();
	await speichern({ saetze: [{ sammlung: 'geaendert', id: '', tag: '', json: '[]' }] });
	await alteDiensteLoeschen(w.db);
	expect(await zahl('minis_kind')).toBe(2);
	await alteDiensteLoeschen(w.db, Date.now() + 400 * 86_400_000);
	expect(await zahl('minis_kind')).toBe(0);
	expect(await zahl('minis_saetze')).toBe(1);
});
