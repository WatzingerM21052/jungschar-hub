import { describe, expect, it } from 'vitest';
import { GL_RECHTE, type GlRecht } from '../../web/src/lib/verwaltung/modell';
import { FOTO_FASSUNG } from '../../web/src/lib/verwaltung/fotoZustimmung';
import { testWelt, type Person } from './welt';

/*
 * Entzogene Rechte (Entscheidung 0035): Jede Änderung prüft der Server selbst,
 * Ansehen bleibt immer erlaubt.
 */
const { w, person, kind, satz } = testWelt('', [
	'anwesenheit',
	'anwesenheit_listen',
	'abzeichen_vergaben',
	'post',
	'einladungen'
]);
const ALLE = GL_RECHTE.map((r) => r.recht);
const entziehen = (p: Person, rechte: readonly GlRecht[]) =>
	w.db.batch([
		w.db.prepare('DELETE FROM entzogene_rechte WHERE zugang = ?1').bind(p.id),
		...rechte.map((r) =>
			w.db.prepare('INSERT INTO entzogene_rechte (zugang, recht) VALUES (?1, ?2)').bind(p.id, r)
		)
	]);

async function welt(
	rollen: [string, string?][] = [
		['gl', 'eins'],
		['gl', 'zwei']
	]
) {
	const gl = await person('gerda', rollen);
	await kind('lena', 'eins');
	await w.db.batch([
		w.db.prepare("UPDATE gruppen SET stand = 1, name = id WHERE raum = 'betrieb'"),
		w.db.prepare("INSERT INTO kind_gruppen (kind, gruppe) VALUES ('lena', 'zwei')")
	]);
	await satz('termine', 't1', {
		gruppe: 'eins',
		start: '2026-10-02T16:00',
		art: 'gruppenstunde'
	});
	await satz('abzeichenKatalog', 'feuer', { titel: 'Feuer' });
	return gl;
}
const INFO = {
	art: 'info',
	titel: 'Hallo',
	inhalt: { text: 'Hallo' },
	gruppen: ['eins']
};

/** Je Recht alle Wege, die es braucht. Jeder ändert etwas, wenn er erlaubt ist. */
const WEGE: Record<GlRecht, [string, object][]> = {
	aufnehmen: [
		['kinder/anlegen', { vorname: 'Mia', nachname: 'Muster', gruppe: 'eins' }],
		['leitung/einladen', { rolle: 'eltern', gruppe: 'eins', kind: 'lena' }],
		['leitung/gruppencode', { gruppe: 'eins' }],
		['leitung/anfrage', { id: 'a1', annehmen: true }]
	],
	stammblatt: [
		['kinder/name', { id: 'lena', vorname: 'Lena', nachname: 'Neu', stand: 1 }],
		['kinder/fotos/papier', { id: 'lena', zugestimmt: true, anmerkung: '', fassung: FOTO_FASSUNG }]
	],
	abzeichen: [
		['abzeichen/vergeben', { abzeichen: 'feuer', kinder: ['lena'], datum: '2026-10-02' }],
		['abzeichen/abnehmen', { abzeichen: 'feuer', kinder: ['lena'], datum: '2026-10-01' }]
	],
	anwesenheit: [
		['anwesenheit/setzen', { termin: 't1', kinder: ['lena'], da: true }],
		['anwesenheit/leeren', { termin: 't1' }]
	],
	wechsel: [['kinder/gruppe', { id: 'lena', gruppe: 'zwei', dabei: true }]],
	herausnehmen: [
		['kinder/gruppe', { id: 'lena', gruppe: 'zwei', dabei: false }],
		['kinder/sperren', { id: 'lena', gesperrt: true, stand: 1 }]
	],
	'gruppe-bearbeiten': [
		[
			'kinder/gruppe/speichern',
			{
				id: 'eins',
				name: 'Neu',
				symbol: '',
				alterVon: 6,
				alterBis: 9,
				stand: 1
			}
		]
	],
	planen: [
		['post/schicken', { ...INFO, id: 'p-neu' }],
		['post/zurueckziehen', { post: 'p-alt' }]
	]
};
const vorbereiten = async (gl: Person) => {
	const gast = await person('gast');
	await w.db.batch([
		w.db
			.prepare(
				"INSERT INTO anfragen (id, zugang, art, gruppe, erstellt, vorname, nachname) VALUES ('a1', ?1, 'eltern', 'eins', ?2, 'Ida', 'Muster')"
			)
			.bind(gast.id, Date.now()),
		w.db
			.prepare(
				"INSERT INTO abzeichen_vergaben (raum, kind, abzeichen, datum, zugang, am) VALUES ('betrieb', 'lena', 'feuer', '2026-10-01', ?1, 0)"
			)
			.bind(gl.id)
	]);
	expect((await gl.ruf('post/schicken', { ...INFO, id: 'p-alt' })).status).toBe(200);
	await w.db.prepare('DELETE FROM zugriffe').run();
};
/** Alles, was die Wege ändern könnten. */
const abbild = async () =>
	JSON.stringify(
		await Promise.all(
			[
				'kinder',
				'kind_gruppen',
				'gruppen',
				'foto_zustimmungen',
				'anwesenheit',
				'anwesenheit_listen',
				'abzeichen_vergaben',
				'post',
				'einladungen',
				'anfragen',
				'zugriffe'
			].map(async (t) => (await w.db.prepare(`SELECT * FROM ${t}`).all()).results)
		)
	);

describe.each(ALLE)('ohne „%s“', (recht) => {
	it.each(WEGE[recht])('ist /%s zu, und nur dieses Recht zählt', async (pfad, daten) => {
		const gl = await welt();
		await vorbereiten(gl);
		await entziehen(gl, [recht]);
		const vorher = await abbild();
		const r = await gl.ruf(pfad, daten);
		expect([403, 404]).toContain(r.status);
		expect(await abbild()).toBe(vorher);

		await entziehen(
			gl,
			ALLE.filter((x) => x !== recht)
		);
		expect((await gl.ruf(pfad, daten)).status).toBe(200);
	});
});

it('Ansehen bleibt ohne alle Rechte erlaubt', async () => {
	const gl = await welt();
	await entziehen(gl, ALLE);
	const { d } = await gl.ruf('kinder');
	expect(d.kinder.map((k: { id: string }) => k.id)).toEqual(['lena']);
	for (const [pfad, daten] of [
		['kinder/karte', { id: 'lena' }],
		['anwesenheit/stunden', { gruppe: 'eins' }],
		['abzeichen/liste', { gruppe: 'eins' }],
		['post', undefined],
		['leitung', undefined]
	] as const)
		expect((await gl.ruf(pfad, daten)).status, pfad).toBe(200);
});

it.each(['admin', 'verantwortlich'])(
	'%s hat immer alle Rechte, auch mit alten Einträgen',
	async (art) => {
		const chef = await welt([[art], ['gl', 'eins']]);
		await entziehen(chef, ALLE);
		expect((await chef.ruf('konto')).d.entzogen).toEqual([]);
		for (const recht of ['gruppe-bearbeiten', 'stammblatt', 'aufnehmen'] as const) {
			const [pfad, daten] = WEGE[recht][0];
			expect((await chef.ruf(pfad, daten)).status, pfad).toBe(200);
		}
	}
);
