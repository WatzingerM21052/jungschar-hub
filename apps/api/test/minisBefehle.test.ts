import { beforeEach, describe, expect, it } from 'vitest';
import { beispielplan } from '../../web/src/lib/echt/minisBeispiel';
import {
	zeilenAus,
	zustandAus,
	type KindArt,
	type MinisZustand,
	type SatzArt
} from '../../web/src/lib/echt/minisZeilen';
import { tagPlus, wochenBeginn } from '../../web/src/lib/minis/dienstwochen';
import { alteDiensteLoeschen } from '../src/aufraeumen';
import { jetztInWien } from '../src/minisLage';
import { testWelt, type Person } from './welt';

/*
 * Minis-Plan, zweiter Teil (Entscheidung 0020): Extra-Dienste, Proben, Ferien,
 * Gewand, Abschiede und „Wer war da?“. Lena gehört der Mutter, Ben dem Vater.
 */
const { w, person, kind, satz, zahl } = testWelt('minis', [
	...['minis_vertretungen', 'minis_kind', 'minis_saetze', 'minis_stand', 'raeume']
]);
const HEUTE = jetztInWien().slice(0, 10);
const SONNTAG = tagPlus(wochenBeginn(HEUTE), 14);
const GESTERN = tagPlus(HEUTE, -1);
let chef: Person;
let mutter: Person;
let vater: Person;

const zeile = (sammlung: KindArt, id: string, k: string, wert: object = {}, pos = 0) => ({
	...{ sammlung, id, kind: k, pos, tag: '', json: JSON.stringify(wert) }
});
const sache = (sammlung: SatzArt, id: string, wert: object, tag = '') => ({
	...{ sammlung, id, tag, json: JSON.stringify(wert) }
});
const LEER = {
	...{ saetze: [], saetzeWeg: [], zeilen: [], zeilenWeg: [] },
	...{ vertretungen: [], vertretungenWeg: [] }
};
async function speichern(daten: object) {
	const { stand } = (await chef.ruf('')).d;
	expect((await chef.ruf('/speichern', { stand, ...LEER, ...daten })).status).toBe(200);
}
/** Der Plan, wie ihn dieses Konto sieht. */
const sicht = async (p = chef): Promise<MinisZustand> =>
	zustandAus((await p.ruf('')).d as unknown as Parameters<typeof zustandAus>[0]);
const status = async (p: Person, pfad: string, daten: object) => (await p.ruf(pfad, daten)).status;
const termin = (id: string, tag: string, art: object) =>
	satz('termine', id, { start: `${tag}T10:00`, titel: id, ort: 'Kirche', ...art });
const EXTRA = { gruppe: 'minis', extra: true };
const abgesagt = (id: string) =>
	w.db
		.prepare(
			"INSERT INTO saetze (raum, sammlung, id, json, pos, stand) VALUES ('betrieb', 'abgesagt', ?1, ?2, 0, 1)"
		)
		.bind(id, JSON.stringify(id))
		.run();

beforeEach(async () => {
	await w.db.prepare("UPDATE gruppen SET minis = (id = 'eins')").run();
	chef = await person('chef', [['minis']]);
	mutter = await person('mutter');
	vater = await person('vater');
	await kind('lena', 'eins', [[mutter]]);
	await kind('emil', 'eins');
	await kind('ben', 'eins', [[vater]]);
});

describe('Laden und Speichern', () => {
	it('ein ganzer Plan kommt genau so zurück', async () => {
		const soll = beispielplan();
		delete soll.minisMerkmale.emil;
		// Eine Notiz verschwindet erst nach dem Dienst, die Vertretung braucht einen Tag.
		await termin('x1', SONNTAG, EXTRA);
		const z = zeilenAus(soll, () => SONNTAG);
		await speichern({
			...z,
			vertretungen: z.vertretungen.map((v) => ({ ...v, tag: SONNTAG }))
		});
		expect(await sicht()).toEqual(soll);
	});

	it('Familien sehen vom eigenen Kind alles bis auf den Abschiedsgrund, von anderen nur den Plan', async () => {
		await termin('x1', SONNTAG, EXTRA);
		const alle = (k: string): ReturnType<typeof zeile>[] => [
			zeile('extraMeldungen', 'x1', k, { meldung: { bestaetigt: true, eingeteilt: true } }),
			zeile('probenAntworten', 'p1', k, { kommt: false }),
			zeile('da', 't1', k),
			zeile('ferienAntworten', 'q1', k, { familie: 'f', wochen: [], am: 'x' }),
			zeile('merkmale', '', k, { obermini: true, gewand: '140' }),
			zeile('familien', '', k, { familie: 'h1' }),
			zeile('merkmalVerlauf', `m-${k}`, k, { am: 'x', art: 'obermini', wert: true }),
			zeile('abschiede', `a-${k}`, k, { ab: SONNTAG, grund: 'geheim', stand: 'offen' }),
			zeile('gewandMeldungen', `g-${k}`, k, { am: 'x' }),
			zeile('gewandVerlauf', `v-${k}`, k, { am: 'x', groesse: '140' }),
			zeile('gewandBei', `k-${k}`, k),
			zeile('zeitraeume', `z-${k}`, k, { von: SONNTAG, bis: SONNTAG })
		];
		await speichern({
			saetze: [
				sache('extras', 'x1', { art: 'taufe', gesucht: 3 }),
				sache('gewaender', 'k-emil', { nummer: 7 }),
				sache('entwurfText', '', { titel: 'Entwurf' })
			],
			zeilen: [...alle('lena'), ...alle('emil')]
		});
		const { d } = await mutter.ruf('');
		const von = (k: string) =>
			d.zeilen
				.filter((z: { kind: string }) => z.kind === k)
				.map((z: { sammlung: string }) => z.sammlung);
		expect(von('emil')).toEqual(['extraMeldungen', 'merkmale']);
		expect(von('lena')).not.toContain('gewandBei');
		expect(von('lena')).toHaveLength(10);
		expect(d.saetze.map((s: { sammlung: string }) => s.sammlung)).toEqual(['extras']);
		expect(JSON.stringify(d)).not.toContain('geheim');
		const emil = d.zeilen.filter((z: { kind: string }) => z.kind === 'emil');
		expect(emil.map((z: { json: string }) => JSON.parse(z.json))).toEqual([
			{ meldung: { bestaetigt: true } },
			{ obermini: true }
		]);
	});

	it('die Notiz verschwindet nach dem Dienst, auch wenn er verschoben wurde', async () => {
		const x = sache('extras', 'x1', { art: 'begraebnis', gesucht: 2, notiz: 'Familie Muster' });
		await speichern({ saetze: [{ ...x, tag: tagPlus(HEUTE, -10) }] });
		const notiz = async () => (await sicht()).minisExtras[0].notiz;
		const gespeichert = () => zahl("minis_saetze WHERE json LIKE '%Familie Muster%'");
		// Der Termin ist neu, die Zeile kennt noch den alten Tag.
		await termin('x1', SONNTAG, EXTRA);
		await alteDiensteLoeschen(w.db);
		expect(await notiz()).toBe('Familie Muster');
		await termin('x1', tagPlus(HEUTE, -5), EXTRA);
		expect(await notiz()).toBeUndefined();
		expect(await gespeichert()).toBe(1);
		await alteDiensteLoeschen(w.db);
		expect(await gespeichert()).toBe(0);
		expect((await sicht()).minisExtras).toHaveLength(1);
	});
});

describe('Termine der Minis-Verantwortlichen', () => {
	const EINGABE = {
		...{ id: 'x1', start: `${SONNTAG}T14:00`, ende: null, titel: 'Taufe', ort: 'Kirche' },
		...{ probe: null, abgesagt: false }
	};
	const senden = (p: Person, termine: object[], weg: string[] = []) =>
		status(p, '/termine', { termine, weg });
	const imKalender = async (id: string) =>
		w.db
			.prepare("SELECT json, stand, geloescht FROM saetze WHERE sammlung = 'termine' AND id = ?1")
			.bind(id)
			.first<{ json: string; stand: number; geloescht: number }>();

	it('anlegen, verschieben, absagen, löschen; jedes Mal zählt der Kalender weiter', async () => {
		expect(await senden(mutter, [EINGABE])).toBe(404);
		expect(await senden(chef, [EINGABE])).toBe(200);
		const neu = (await imKalender('x1'))!;
		expect(JSON.parse(neu.json)).toEqual({
			...{ id: 'x1', start: EINGABE.start, titel: 'Taufe', ort: 'Kirche' },
			...EXTRA
		});
		expect(await senden(chef, [{ ...EINGABE, abgesagt: true, titel: 'Tauffeier' }])).toBe(200);
		expect((await imKalender('x1'))!.stand).toBeGreaterThan(neu.stand);
		expect((await mutter.ruf('')).d.minisTermine).toMatchObject([
			{ id: 'x1', titel: 'Tauffeier', extra: true, abgesagt: true }
		]);
		expect(await senden(chef, [], ['x1'])).toBe(200);
		expect((await imKalender('x1'))!.geloescht).toBe(1);
		expect((await chef.ruf('')).d.minisTermine).toEqual([]);
		expect(await zahl("saetze WHERE sammlung = 'abgesagt' AND geloescht = 0")).toBe(0);
	});

	it('andere Termine bleiben unberührt', async () => {
		await termin('messe', SONNTAG, { gottesdienst: true, gruppe: 'minis' });
		await termin('fest', SONNTAG, { gruppe: 'pfarre' });
		for (const id of ['messe', 'fest']) {
			expect(await senden(chef, [{ ...EINGABE, id }]), id).toBe(404);
			expect(await senden(chef, [], [id]), id).toBe(404);
			expect((await imKalender(id))!.geloescht).toBe(0);
		}
		const falsch = [{ start: 'morgen' }, { titel: ' ' }, { probe: 'fest' }, { abgesagt: 1 }];
		for (const f of falsch)
			expect(await senden(chef, [{ ...EINGABE, ...f }]), JSON.stringify(f)).toBe(400);
		expect(await zahl('saetze')).toBe(2);
	});
});

describe('Extra-Dienste', () => {
	const LENA = { termin: 'x1', kind: 'lena' };
	const BEN = { termin: 'x1', kind: 'ben' };
	const meldungen = async () => (await sicht()).minisExtras[0].meldungen;
	const extra = async (tag = SONNTAG, zeilen: object[] = []) => {
		await termin('x1', tag, EXTRA);
		await speichern({ saetze: [sache('extras', 'x1', { art: 'taufe', gesucht: 1 })], zeilen });
	};

	it('melden in der Reihenfolge des Meldens, zurückziehen nur für das eigene Kind', async () => {
		await extra();
		expect(await status(vater, '/extra-melden', LENA)).toBe(404);
		expect(await status(vater, '/extra-melden', BEN)).toBe(200);
		expect(await status(vater, '/extra-melden', BEN)).toBe(404);
		expect(await status(mutter, '/extra-melden', LENA)).toBe(200);
		expect((await meldungen()).map((m) => m.miniId)).toEqual(['ben', 'lena']);
		expect((await sicht(mutter)).minisExtras[0].meldungen.map((m) => m.miniId)).toEqual(['lena']);
		expect(await status(mutter, '/extra-zurueck', BEN)).toBe(404);
		expect(await status(vater, '/extra-zurueck', BEN)).toBe(200);
		expect((await meldungen()).map((m) => m.miniId)).toEqual(['lena']);
	});

	it('nicht, wenn besetzt, abgesagt, vorbei, abgelehnt, verhindert oder ausgeschieden', async () => {
		await extra(SONNTAG, [
			zeile('extraMeldungen', 'x1', 'emil', { meldung: { bestaetigt: true } })
		]);
		expect(await status(mutter, '/extra-melden', LENA)).toBe(404);
		const nur = async (zeilen: object[]) => {
			await w.db.prepare('DELETE FROM minis_kind').run();
			await speichern({ zeilen });
			return status(mutter, '/extra-melden', LENA);
		};
		const abgelehnt = { meldung: { bestaetigt: false, abgelehnt: true } };
		expect(await nur([zeile('extraMeldungen', 'x1', 'lena', abgelehnt)])).toBe(404);
		const zeit = { von: SONNTAG, bis: SONNTAG };
		expect(await nur([zeile('zeitraeume', 'z', 'lena', zeit)])).toBe(404);
		const spaeterWeg = { ausgeschieden: { am: SONNTAG, gemeldetVon: 'familie' } };
		expect(await nur([zeile('merkmale', '', 'lena', spaeterWeg)])).toBe(404);
		await abgesagt('x1');
		expect(await nur([])).toBe(404);
		await w.db.prepare("DELETE FROM saetze WHERE sammlung = 'abgesagt'").run();
		await termin('x1', GESTERN, EXTRA);
		expect(await nur([])).toBe(404);
		await termin('x1', SONNTAG, EXTRA);
		expect(await nur([])).toBe(200);
	});

	it('eingeteilt: „Passt“ oder „Geht nicht“, danach darf man sich wieder melden', async () => {
		const eingeteilt = { meldung: { bestaetigt: true, eingeteilt: true } };
		await extra(SONNTAG, [zeile('extraMeldungen', 'x1', 'lena', eingeteilt)]);
		expect(await status(vater, '/extra-passt', LENA)).toBe(404);
		expect(await status(mutter, '/extra-passt', LENA)).toBe(200);
		expect(await meldungen()).toEqual([{ miniId: 'lena', bestaetigt: true }]);
		// Einmal zugesagt, geht es nur noch über „kann nicht“.
		expect(await status(mutter, '/extra-geht-nicht', LENA)).toBe(404);
		await speichern({ zeilen: [zeile('extraMeldungen', 'x1', 'lena', eingeteilt)] });
		expect(await status(mutter, '/extra-geht-nicht', LENA)).toBe(200);
		expect((await sicht()).minisExtras[0]).toMatchObject({ meldungen: [], abgesprungen: ['lena'] });
		expect(await status(mutter, '/extra-melden', LENA)).toBe(200);
		const x = (await sicht()).minisExtras[0];
		expect(x.meldungen).toEqual([{ miniId: 'lena', bestaetigt: false }]);
		expect(x.abgesprungen).toBeUndefined();
	});

	it('„kann nicht“ macht den bestätigten Platz frei und braucht im Dienst Ersatz', async () => {
		await termin('t1', SONNTAG, { gottesdienst: true });
		await extra(SONNTAG, [
			zeile('extraMeldungen', 'x1', 'lena', { meldung: { bestaetigt: true } }),
			zeile('einteilung', 'w1', 'lena')
		]);
		await speichern({ saetze: [sache('wochen', 'w1', { beginn: SONNTAG }, SONNTAG)] });
		const zeit = { kind: 'lena', von: SONNTAG, bis: SONNTAG };
		expect(await status(mutter, '/zeitraum', zeit)).toBe(200);
		const z = await sicht();
		expect(z.minisExtras[0]).toMatchObject({ meldungen: [], abgesprungen: ['lena'] });
		expect(z.vertretungen).toMatchObject([{ von: 'lena', automatisch: true }]);
	});
});

it('Proben: antworten und umentscheiden, die Absage sieht nur die Leitung', async () => {
	await termin('p1', SONNTAG, { gruppe: 'minis', probe: 'probe' });
	const antwort = (p: Person, kommt: unknown) =>
		status(p, '/probe', { termin: 'p1', kind: 'lena', kommt });
	expect(await antwort(vater, true)).toBe(404);
	expect(await antwort(mutter, 'ja')).toBe(404);
	expect(await antwort(mutter, true)).toBe(200);
	expect(await antwort(mutter, false)).toBe(200);
	const soll = [{ terminId: 'p1', miniId: 'lena', kommt: false }];
	expect((await sicht()).minisProbenAntworten).toEqual(soll);
	expect((await sicht(vater)).minisProbenAntworten).toEqual([]);
	await abgesagt('p1');
	expect(await antwort(mutter, true)).toBe(404);
});

describe('Ferien-Abfrage', () => {
	const [W1, W2] = [SONNTAG, tagPlus(SONNTAG, 7)];
	const antworten = (wochen: string[], sonntage: string[] = [], p = mutter) =>
		status(p, '/ferien', { abfrage: 'q1', kind: 'lena', wochen, sonntage });
	beforeEach(async () => {
		await termin('t1', W1, { gottesdienst: true });
		await termin('t2', W2, { gottesdienst: true });
		const ferien = [{ id: 'f', name: 'Ferien', von: W1, bis: tagPlus(W2, 6) }];
		const abfrage = { wochen: [W1, W2], frist: tagPlus(HEUTE, 3), gestartet: 'x' };
		await speichern({
			saetze: [
				sache('ferien', '', ferien),
				sache('abfragen', 'q1', abfrage),
				...[W1, W2].map((b, i) => sache('wochen', `w${i}`, { beginn: b }, b))
			],
			zeilen: ['w0', 'w1'].map((id) => zeile('einteilung', id, 'lena'))
		});
	});

	it('zwei Wochen weg: zwei Zeiträume, zweimal Ersatz; die neue Antwort ersetzt die alte', async () => {
		expect(await antworten([W1], [], vater)).toBe(404);
		expect(await antworten([W2, W1])).toBe(200);
		let z = await sicht();
		expect(z.zeitraeume).toHaveLength(2);
		expect(z.vertretungen.map((v) => v.gottesdienstId)).toEqual(['t1', 't2']);
		expect(z.minisFerienAbfragen[0].antworten).toMatchObject([
			{ familie: 'z-mutter', miniId: 'lena', wochen: [W1, W2] }
		]);
		expect(await antworten([])).toBe(200);
		z = await sicht();
		expect(z.zeitraeume).toEqual([]);
		expect(z.minisFerienAbfragen[0].antworten).toMatchObject([{ miniId: 'lena', wochen: [] }]);
	});

	it('nur gefragte Wochen, nur bis zur Frist und nur wer noch dabei ist', async () => {
		expect(await antworten([tagPlus(W1, 21)])).toBe(404);
		expect(await antworten([], [tagPlus(W1, 3)])).toBe(404);
		const weg = { ausgeschieden: { am: W1, gemeldetVon: 'leitung' } };
		await speichern({ zeilen: [zeile('merkmale', '', 'lena', weg)] });
		expect(await antworten([W1])).toBe(404);
		await speichern({ zeilenWeg: [zeile('merkmale', '', 'lena')] });
		await w.db
			.prepare("UPDATE minis_saetze SET json = json_set(json, '$.frist', ?1) WHERE id = 'q1'")
			.bind(GESTERN)
			.run();
		expect(await antworten([W1])).toBe(404);
	});
});

describe('Wer war da?', () => {
	const abhaken = (p: Person, k: string, da: unknown) =>
		status(p, '/abhaken', { termin: 't1', kind: k, da });
	beforeEach(async () => {
		await termin('t1', GESTERN, { gottesdienst: true });
		const beginn = wochenBeginn(GESTERN);
		await speichern({
			saetze: [sache('wochen', 'w1', { beginn }, beginn)],
			zeilen: [
				...[zeile('einteilung', 'w1', 'lena'), zeile('einteilung', 'w1', 'emil', {}, 1)],
				...[zeile('merkmale', '', 'lena', { obermini: true })],
				...[zeile('merkmale', '', 'ben', { obermini: true })]
			]
		});
	});

	it('hakt nur ein eingeteilter Obermini ab, einmal und nur Eingeteilte', async () => {
		// Ben ist Obermini, dient aber nicht.
		expect(await abhaken(vater, 'ben', ['lena'])).toBe(404);
		expect(await abhaken(vater, 'lena', ['lena'])).toBe(404);
		expect(await abhaken(mutter, 'lena', ['lena', 'ben'])).toBe(404);
		expect(await abhaken(mutter, 'lena', 'alle')).toBe(404);
		expect(await abhaken(mutter, 'lena', ['emil', 'lena'])).toBe(200);
		expect(await abhaken(mutter, 'lena', ['lena'])).toBe(404);
		expect((await sicht()).minisAnwesenheit).toMatchObject([
			{ gottesdienstId: 't1', dienstwocheId: 'w1', da: ['emil', 'lena'], erfasstVon: 'obermini' }
		]);
	});

	it('andere Familien erfahren, dass abgehakt ist, aber nicht, wer fehlte', async () => {
		expect(await abhaken(mutter, 'lena', ['lena'])).toBe(200);
		expect((await sicht(vater)).minisAnwesenheit).toMatchObject([{ da: [] }]);
		expect((await sicht(mutter)).minisAnwesenheit).toMatchObject([{ da: ['lena'] }]);
	});
});

it('Gewand wird zu klein: eine offene Meldung je Kind', async () => {
	await speichern({ zeilen: [zeile('merkmale', '', 'lena', { gewand: '140' })] });
	const LENA = { kind: 'lena' };
	expect(await status(vater, '/gewand', LENA)).toBe(404);
	expect(await status(mutter, '/gewand', LENA)).toBe(200);
	expect(await status(mutter, '/gewand', LENA)).toBe(404);
	expect((await sicht()).minisGewandMeldungen).toMatchObject([{ miniId: 'lena', groesse: '140' }]);
	expect(await status(vater, '/gewand-zurueck', LENA)).toBe(404);
	expect(await status(mutter, '/gewand-zurueck', LENA)).toBe(200);
	expect((await sicht()).minisGewandMeldungen).toEqual([]);
});

it('Abschied: melden, zurückziehen, nach der Bestätigung nichts mehr', async () => {
	const melden = (d: object, p = mutter) => status(p, '/abschied', { kind: 'lena', ...d });
	const zurueck = (p = mutter) => status(p, '/abschied-zurueck', { kind: 'lena' });
	expect(await melden({ ab: SONNTAG }, vater)).toBe(404);
	expect(await melden({ ab: GESTERN })).toBe(404);
	expect(await melden({ ab: SONNTAG, grund: 'x'.repeat(201) })).toBe(404);
	expect(await melden({ ab: SONNTAG, grund: ' Chor ' })).toBe(200);
	expect(await melden({ ab: SONNTAG })).toBe(404);
	expect((await sicht()).minisAbschiede).toMatchObject([
		{ miniId: 'lena', ab: SONNTAG, grund: 'Chor', von: 'familie', stand: 'offen' }
	]);
	expect((await sicht(mutter)).minisAbschiede[0].grund).toBeUndefined();
	expect(await zurueck(vater)).toBe(404);
	expect(await zurueck()).toBe(200);
	const bestaetigt = { ab: GESTERN, von: 'familie', gemeldetAm: 'x', stand: 'bestaetigt' };
	const weg = { ausgeschieden: { am: GESTERN, gemeldetVon: 'familie' } };
	await speichern({
		zeilen: [zeile('abschiede', 'b', 'lena', bestaetigt), zeile('merkmale', '', 'lena', weg)]
	});
	expect(await zurueck()).toBe(404);
	expect(await status(mutter, '/gewand', { kind: 'lena' })).toBe(404);
	expect(await status(mutter, '/zeitraum', { kind: 'lena', von: SONNTAG, bis: SONNTAG })).toBe(404);
});
