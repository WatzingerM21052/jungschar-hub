import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { tagVor } from '../src/kindrechte';
import { jetztInWien } from '../src/minisLage';
import { melden, zustellenAb } from '../src/pushMelden';
import { pushAdresse } from '../src/pushSenden';
import { testWelt, type Person } from './welt';

/* Nachrichten aufs Handy (Entscheidung 0055): wer wird wann geweckt, und was steht darin? */
const { w, person, kind, satz, zahl } = testWelt('push', [
	...['kind_gruppen', 'rollen', 'minis_saetze', 'minis_kind', 'sitzungen'],
	...['push_geraete', 'push_wahl', 'push_stand', 'push_meldungen', 'push_ausweis', 'push_tage'],
	...['post', 'anfragen']
]);
const heute = tagVor(0);
/** Ein Zeitpunkt, zu dem es in Österreich an diesem Tag so spät ist. */
function um(tag: string, uhr: string): number {
	const grob = Date.parse(`${tag}T${uhr}Z`);
	return [0, 1, 2]
		.map((h) => grob - h * 3_600_000)
		.find((t) => jetztInWien(t) === `${tag}T${uhr}`)!;
}
const TAG = tagPlus(heute, 4);
const termin = (id: string, gruppe: string, mehr: object = {}) =>
	satz('termine', id, { start: `${TAG}T16:00`, titel: id, ort: 'Pfarrheim', gruppe, ...mehr });
const adresse = (p: string) => `https://fcm.googleapis.com/fcm/send/${p}`;
const an = (p: Person, name: string) => p.ruf('/an', { adresse: adresse(name) });
const neues = async (p: Person) =>
	((await p.ruf('/neues', {})).d.meldungen as { titel: string; text: string }[]).map(
		(m) => m.titel
	);

let geweckt: { ziel: string; auth: string; inhalt: unknown }[];
let antwort: (ziel: string) => number;
const jetzt = (minuten = 0) => um(tagPlus(heute, 1), '12:00') + minuten * 60_000;
const lauf = (zeit = jetzt()) => melden(w.env, zeit);
const wer = () => geweckt.map((g) => g.ziel.split('/').at(-1)).sort();

beforeEach(async () => {
	const k = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
		'sign',
		'verify'
	])) as CryptoKeyPair;
	const roh = new Uint8Array((await crypto.subtle.exportKey('raw', k.publicKey)) as ArrayBuffer);
	w.env.PUSH_SCHLUESSEL = Buffer.from(roh).toString('base64url');
	w.env.PUSH_GEHEIMNIS = ((await crypto.subtle.exportKey('jwk', k.privateKey)) as { d: string }).d;
	geweckt = [];
	antwort = () => 201;
	vi.stubGlobal('fetch', async (ziel: string, init: RequestInit) => {
		const auth = (init.headers as Record<string, string>).Authorization;
		const [, t] = /^vapid t=([^,]+), k=/.exec(auth)!;
		const [kopf, inhalt, zeichen] = t.split('.');
		const gueltig = await crypto.subtle.verify(
			{ name: 'ECDSA', hash: 'SHA-256' },
			k.publicKey,
			Buffer.from(zeichen, 'base64url'),
			Buffer.from(`${kopf}.${inhalt}`)
		);
		expect(gueltig).toBe(true);
		expect(JSON.parse(Buffer.from(inhalt, 'base64url').toString()).aud).toBe(new URL(ziel).origin);
		geweckt.push({ ziel, auth, inhalt: init.body });
		return new Response(null, { status: antwort(ziel) });
	});
	await w.db.prepare("UPDATE gruppen SET minis = (id = 'zwei')").run();
});
afterEach(() => vi.unstubAllGlobals());

async function familien() {
	const [eins, zwei, ohne] = [await person('eins'), await person('zwei'), await person('ohne')];
	await kind('lena', 'eins', [[eins], [ohne]]);
	await kind('ben', 'zwei', [[zwei]]);
	await an(eins, 'eins');
	await an(zwei, 'zwei');
	return { eins, zwei, ohne };
}

describe('Nachrichten aufs Handy', () => {
	it('meldet eine Absage nur der betroffenen Gruppe, ohne Inhalt beim Push-Dienst', async () => {
		const { eins, zwei } = await familien();
		await termin('stunde', 'eins');
		await lauf();
		expect(geweckt).toEqual([]);

		await satz('abgesagt', 'stunde', {});
		await lauf(jetzt(5));
		expect(wer()).toEqual(['eins']);
		expect(geweckt[0].inhalt).toBeUndefined();
		expect(await neues(eins)).toEqual(['Abgesagt: stunde']);
		expect(await neues(eins)).toEqual([]);
		expect(await neues(zwei)).toEqual([]);
		await lauf(jetzt(10));
		expect(geweckt).toHaveLength(1);
	});

	it('meldet neue Zeit, neuen Ort und gelöschte Termine, aber keine neuen', async () => {
		const { eins } = await familien();
		await termin('stunde', 'eins');
		await termin('fest', 'pfarre');
		await lauf();
		await termin('stunde', 'eins', { start: `${TAG}T17:30`, ort: 'Wiese' });
		await termin('neu', 'eins');
		await w.db.prepare("UPDATE saetze SET geloescht = 1 WHERE id = 'fest'").run();
		await lauf(jetzt(5));
		expect(wer()).toEqual(['eins', 'zwei']);
		const r = (await eins.ruf('/neues', {})).d.meldungen;
		expect(r.map((m: { titel: string }) => m.titel).sort()).toEqual([
			'Abgesagt: fest',
			'Geändert: stunde'
		]);
		expect(JSON.stringify(r)).toMatch(/17:30, Wiese/);
		expect(JSON.stringify(r)).not.toContain('lena');
	});

	it('weckt niemanden, wenn es in der Zwischenzeit wieder passt', async () => {
		await familien();
		await termin('stunde', 'eins');
		await lauf();
		await satz('abgesagt', 'stunde', {});
		await w.db.prepare("DELETE FROM saetze WHERE sammlung = 'abgesagt'").run();
		await lauf(jetzt(5));
		expect(geweckt).toEqual([]);
	});

	it('Gottesdienst: nur Familien, deren Mini dient, und am Vorabend eine Erinnerung', async () => {
		const { zwei } = await familien();
		const andere = await person('andere');
		await kind('mia', 'zwei', [[andere]]);
		await an(andere, 'andere');
		await termin('messe', 'minis', { gottesdienst: true, start: `${TAG}T09:30` });
		const sonntag = [0, 1, 2, 3, 4, 5, 6]
			.map((n) => tagPlus(TAG, -n))
			.find((t) => new Date(`${t}T12:00Z`).getUTCDay() === 0)!;
		await w.db.batch([
			w.db
				.prepare(
					"INSERT INTO minis_saetze (raum, sammlung, id, tag, json) VALUES ('betrieb', 'wochen', 'w1', ?1, ?2)"
				)
				.bind(sonntag, JSON.stringify({ id: 'w1', beginn: sonntag, ausgabeId: 'a', team: 0 })),
			w.db
				.prepare(
					"INSERT INTO minis_kind (raum, sammlung, id, kind, pos, tag, json) VALUES ('betrieb', 'einteilung', 'w1', 'ben', 0, ?1, '{}')"
				)
				.bind(sonntag)
		]);
		await lauf();
		const abend = um(tagPlus(TAG, -1), '18:10');
		await lauf(um(tagPlus(TAG, -1), '17:50'));
		expect(geweckt).toEqual([]);
		await lauf(abend);
		expect(wer()).toEqual(['zwei']);
		expect(await neues(zwei)).toEqual(['Morgen Ministrieren']);
		await lauf(abend + 5 * 60_000);
		expect(geweckt).toHaveLength(1);

		await satz('abgesagt', 'messe', {});
		await lauf(abend + 10 * 60_000);
		expect(wer()).toEqual(['zwei', 'zwei']);
		expect(await neues(zwei)).toEqual(['Abgesagt: messe']);

		await w.db.batch(['push_tage', 'push_meldungen'].map((t) => w.db.prepare(`DELETE FROM ${t}`)));
		await w.db.prepare("DELETE FROM saetze WHERE sammlung = 'abgesagt'").run();
		await zwei.ruf('/thema', { thema: 'dienste', an: false });
		geweckt = [];
		await lauf(abend + 15 * 60_000);
		expect(await neues(zwei)).toEqual(['Findet doch statt: messe']);
	});

	it('jedes Thema lässt sich einzeln abschalten, für die anderen Geräte bleibt alles gleich', async () => {
		const { eins, ohne } = await familien();
		await an(ohne, 'ohne');
		await eins.ruf('/thema', { thema: 'absagen', an: false });
		await ohne.ruf('/thema', { thema: 'aenderungen', an: false });
		for (const d of [{ thema: 'alles', an: true }, { thema: 'absagen' }, { an: true }])
			expect((await eins.ruf('/thema', d)).status).toBe(400);
		await termin('stunde', 'eins');
		await termin('wiese', 'eins');
		await lauf();
		await satz('abgesagt', 'stunde', {});
		await termin('wiese', 'eins', { ort: 'Wiese' });
		await lauf(jetzt(5));
		expect(await neues(eins)).toEqual(['Geändert: wiese']);
		expect(await neues(ohne)).toEqual(['Abgesagt: stunde']);
	});

	it('erinnert am Vorabend an Termine, wenn man es einschaltet', async () => {
		const { eins, zwei } = await familien();
		const ohneWahl = await person('still', [['gl', 'eins']]);
		await an(ohneWahl, 'still');
		for (const p of [eins, zwei]) await p.ruf('/thema', { thema: 'termine', an: true });
		await termin('stunde', 'eins');
		await termin('weg', 'eins');
		await satz('abgesagt', 'weg', {});
		await termin('messe', 'minis', { gottesdienst: true });
		await termin('andermal', 'eins', { start: `${tagPlus(TAG, 1)}T16:00` });
		await lauf(um(tagPlus(TAG, -1), '18:10'));
		expect(wer()).toEqual(['eins']);
		const r = (await eins.ruf('/neues', {})).d.meldungen;
		expect(r).toMatchObject([{ titel: 'Morgen: stunde', text: '16:00, Pfarrheim' }]);
	});

	it('meldet neue Infos und Briefe nach fünf Minuten, Zurückgezogenes nie', async () => {
		const { eins, zwei } = await familien();
		const post = (id: string, art: string, am: number, zurueck: number | null = null) =>
			w.db.batch([
				w.db
					.prepare(
						`INSERT INTO post (id, raum, art, titel, inhalt, zugang, von, am, zurueck_am)
						VALUES (?1, 'betrieb', ?2, 'Titel ' || ?1, '{}', 'x', 'Leitung', ?3, ?4)`
					)
					.bind(id, art, am, zurueck),
				w.db.prepare("INSERT INTO post_gruppen (post, gruppe) VALUES (?1, 'eins')").bind(id)
			]);
		await post('a', 'info', jetzt());
		await post('b', 'brief', jetzt());
		await post('c', 'info', jetzt(), 1);
		await lauf(jetzt(6));
		expect(geweckt).toEqual([]);
		for (const p of [eins, zwei]) await p.ruf('/thema', { thema: 'neuigkeiten', an: true });
		await lauf(jetzt(4));
		expect(geweckt).toEqual([]);
		await lauf(jetzt(6));
		await lauf(jetzt(11));
		expect(wer()).toEqual(['eins']);
		expect((await neues(eins)).sort()).toEqual(['Neue Info', 'Neuer Elternbrief']);
	});

	it('meldet neue Anfragen nur der Leitung dieser Gruppe, ohne Namen', async () => {
		const [gl, andere, neu] = [
			await person('gl', [['gl', 'eins']]),
			await person('andere', [['gl', 'zwei']]),
			await person('neu')
		];
		for (const [p, name] of [
			[gl, 'gl'],
			[andere, 'andere']
		] as const) {
			await an(p, name);
			await p.ruf('/thema', { thema: 'anfragen', an: true });
		}
		await w.db
			.prepare(
				"INSERT INTO anfragen (id, zugang, art, gruppe, erstellt, vorname) VALUES ('a', ?1, 'eltern', 'eins', ?2, 'Lena')"
			)
			.bind(neu.id, jetzt())
			.run();
		await lauf(jetzt(6));
		expect(wer()).toEqual(['gl']);
		const r = (await gl.ruf('/neues', {})).d.meldungen;
		expect(r).toMatchObject([{ titel: 'Neue Anfrage', weg: '/konto/einladen' }]);
		expect(JSON.stringify(r)).not.toContain('Lena');
	});

	it('wartet in der Nacht bis zum Morgen, außer es eilt', () => {
		expect(zustellenAb('2027-01-05T12:00', '2027-01-09T16:00')).toBe('2027-01-05T12:00');
		expect(zustellenAb('2027-01-05T22:00', '2027-01-09T16:00')).toBe('2027-01-06T07:00');
		expect(zustellenAb('2027-01-05T05:00', '2027-01-09T16:00')).toBe('2027-01-05T07:00');
		expect(zustellenAb('2027-01-05T22:00', '2027-01-06T09:30')).toBe('2027-01-05T22:00');
	});

	it('versucht es bei Störungen noch einmal und vergisst Geräte, die es nicht mehr gibt', async () => {
		const { eins, zwei } = await familien();
		await termin('fest', 'pfarre');
		await lauf();
		await satz('abgesagt', 'fest', {});
		antwort = (z) => (z.endsWith('eins') ? 503 : 410);
		await lauf(jetzt(5));
		expect(wer()).toEqual(['eins', 'zwei']);
		expect(await zahl('push_geraete')).toBe(1);
		expect((await zwei.ruf('')).d.adresse).toBeNull();
		antwort = () => 201;
		await lauf(jetzt(10));
		expect(wer()).toEqual(['eins', 'eins', 'zwei']);
		expect(new Set(geweckt.map((g) => g.auth)).size).toBe(1);
		expect(await neues(eins)).toEqual(['Abgesagt: fest']);
	});

	it('nimmt nur echte Push-Dienste', async () => {
		const p = await person('eins');
		for (const x of [
			...[
				'http://fcm.googleapis.com/x',
				'https://fcm.googleapis.com.boese.at/x',
				'https://127.0.0.1/'
			],
			...['https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 7, '']
		]) {
			expect(pushAdresse(x)).toBeNull();
			expect((await p.ruf('/an', { adresse: x })).status).toBe(400);
		}
		expect(pushAdresse('https://web.push.apple.com/abc')).toBe('https://web.push.apple.com/abc');
	});

	it('endet beim Ausloggen, nicht beim Ablaufen, und zieht beim Kontowechsel um', async () => {
		const [a, b] = [await person('a'), await person('b')];
		await an(a, 'handy');
		expect((await a.ruf('')).d).toMatchObject({
			moeglich: true,
			themen: { absagen: true, aenderungen: true, dienste: true, termine: false }
		});
		await an(b, 'handy');
		expect((await a.ruf('')).d.adresse).toBeNull();
		expect((await b.ruf('')).d.adresse).toBe(adresse('handy'));
		await an(a, 'alt');
		await w.db.prepare("UPDATE sitzungen SET gesehen = 1 WHERE zugang = 'z-a'").run();
		await w.db.prepare('DELETE FROM sitzungen').run();
		const da = await w.db.prepare('SELECT zugang FROM push_geraete').all();
		expect(da.results).toEqual([{ zugang: 'z-a' }]);
	});

	it('gibt es ohne Schlüssel und für Testkonten nicht', async () => {
		const p = await person('eins');
		const test = await person('test', [], { raum: 'test' });
		expect((await test.ruf('')).status).toBe(403);
		delete w.env.PUSH_GEHEIMNIS;
		expect((await p.ruf('')).d).toEqual({ moeglich: false });
		await lauf();
		expect(geweckt).toEqual([]);
	});
});
