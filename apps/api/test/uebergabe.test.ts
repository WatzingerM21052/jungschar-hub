import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { tagVor } from '../src/kindrechte';
import { pruefwert, VERFAHREN } from '../src/konto';
import { alsBase64, pfefferAus } from '../src/krypto';
import { uebergabenPruefen } from '../src/uebergabe';
import { postfach } from './postfach';
import { testWelt, type Person } from './welt';

/* Admin-Übergabe (Entscheidung 0056): zu zweit beantragen, 14 Tage Widerspruch, dann Admin. */
const { w, person } = testWelt('leitung', [
	...[
		'rollen',
		'sitzungen',
		'uebergaben',
		'konto_protokoll',
		'passkeys',
		'push_meldungen',
		'fehlversuche'
	]
]);
const heute = tagVor(0);
const schluessel = alsBase64(new Uint8Array(32).fill(1));
let [admin, anna, ben, cleo] = [] as unknown as Person[];

const post = postfach();

beforeEach(async () => {
	post.briefe.length = 0;
	Object.assign(w.env, {
		...{ MAIL_KONTO: 'app@example.org', MAIL_PASSWORT: 'x', MAIL_VERBINDEN: post.verbinden }
	});
	const pfeffer = (await pfefferAus(w.env.PFEFFER!))!;
	const neu = async (name: string, rolle: string) => {
		const p = await person(name, [[rolle]]);
		const wert = alsBase64(await pruefwert(pfeffer, p.id, new Uint8Array(32).fill(1)));
		await w.db.batch([
			w.db
				.prepare('UPDATE zugaenge SET verfahren = ?2, pruefwert = ?3 WHERE id = ?1')
				.bind(p.id, JSON.stringify(VERFAHREN), wert),
			w.db
				.prepare(
					"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES ('pk-' || ?1, ?1, '', 0, '[]', '', 0)"
				)
				.bind(p.id)
		]);
		return p;
	};
	admin = await neu('admin', 'admin');
	[anna, ben, cleo] = [
		await neu('anna', 'verantwortlich'),
		await neu('ben', 'verantwortlich'),
		await neu('cleo', 'verantwortlich')
	];
});

const mit = (id: string) => ({ id, schluessel });
const beantragen = (p: Person, ziel: Person) => p.ruf('/uebergabe/beantragen', mit(ziel.id));
const antrag = async (p: Person) => (await p.ruf('/uebergabe')).d.antrag;
const istAdmin = async (p: Person) =>
	!!(await w.db
		.prepare("SELECT 1 FROM rollen WHERE zugang = ?1 AND art = 'admin'")
		.bind(p.id)
		.first());
const meldungen = async (p: Person) =>
	(
		await w.db
			.prepare('SELECT titel, text FROM push_meldungen WHERE zugang = ?1 ORDER BY nr')
			.bind(p.id)
			.all<{ titel: string; text: string }>()
	).results;
const protokoll = async () =>
	(await w.db.prepare('SELECT aktion FROM konto_protokoll').all<{ aktion: string }>()).results.map(
		(r) => r.aktion
	);
async function laeuft() {
	expect((await beantragen(anna, cleo)).status).toBe(200);
	const a = await antrag(ben);
	expect((await ben.ruf('/uebergabe/bestaetigen', mit(a.id))).status).toBe(200);
	return a.id as string;
}

describe('Admin-Übergabe', () => {
	it('braucht zwei Verantwortliche, wartet 14 Tage und macht dann zum Admin', async () => {
		expect((await beantragen(anna, cleo)).status).toBe(200);
		const a = await antrag(anna);
		expect(a).toMatchObject({ zielName: 'cleo', laeuft: false, bestaetigen: false });
		expect((await anna.ruf('/uebergabe/bestaetigen', mit(a.id))).status).toBe(409);
		expect((await beantragen(ben, ben)).d.fehler).toBe('uebergabe-offen');
		expect(await meldungen(anna)).toEqual([]);
		expect(await meldungen(ben)).toHaveLength(1);
		expect((await ben.ruf('/uebergabe/bestaetigen', mit(a.id))).status).toBe(200);
		expect(await antrag(admin)).toMatchObject({
			...{ laeuft: true, widersprechen: true, bis: tagPlus(heute, 14) }
		});
		const gesagt = await meldungen(admin);
		expect(gesagt).toHaveLength(1);
		expect(JSON.stringify(gesagt)).not.toMatch(/anna|ben|cleo/);
		await vi.waitFor(() => expect(post.briefe.map((b) => b.an)).toContain('z-admin@example.org'));

		await uebergabenPruefen(w.env, tagPlus(heute, 6));
		await uebergabenPruefen(w.env, tagPlus(heute, 7));
		expect(await meldungen(admin)).toHaveLength(2);
		await uebergabenPruefen(w.env, tagPlus(heute, 12));
		expect(await meldungen(admin)).toHaveLength(3);
		await uebergabenPruefen(w.env, tagPlus(heute, 13));
		expect(await istAdmin(cleo)).toBe(false);
		await uebergabenPruefen(w.env, tagPlus(heute, 14));
		expect(await istAdmin(cleo)).toBe(true);
		expect(await antrag(admin)).toBeNull();
		expect((await protokoll()).sort()).toEqual([
			...['uebergabe-beantragt', 'uebergabe-bestaetigt', 'uebergabe-vollzogen']
		]);
	});

	it('ein Widerspruch beendet sie und sperrt dasselbe Paar 90 Tage', async () => {
		const id = await laeuft();
		expect((await cleo.ruf('/uebergabe/widersprechen', { id })).status).toBe(409);
		expect((await admin.ruf('/uebergabe/widersprechen', { id })).status).toBe(200);
		await uebergabenPruefen(w.env, tagPlus(heute, 20));
		expect(await istAdmin(cleo)).toBe(false);

		await beantragen(ben, cleo);
		const a = await antrag(anna);
		expect(a.bestaetigen).toBe(false);
		expect((await anna.ruf('/uebergabe/bestaetigen', mit(a.id))).status).toBe(409);
		expect((await antrag(cleo)).bestaetigen).toBe(true);
		expect((await anna.ruf('/uebergabe/sperre-aufheben', { id })).status).toBe(409);
		expect((await admin.ruf('/uebergabe/sperre-aufheben', { id })).status).toBe(200);
		expect((await anna.ruf('/uebergabe/bestaetigen', mit(a.id))).status).toBe(200);
	});

	it('endet, wenn jemand davon die Rolle verliert, auch wenn sie zurückkommt', async () => {
		await laeuft();
		await w.db.prepare('DELETE FROM rollen WHERE zugang = ?1').bind(ben.id).run();
		await w.db
			.prepare("INSERT INTO rollen (zugang, art, erstellt) VALUES (?1, 'verantwortlich', 0)")
			.bind(ben.id)
			.run();
		expect(await antrag(admin)).toBeNull();
		await uebergabenPruefen(w.env, tagPlus(heute, 14));
		expect(await istAdmin(cleo)).toBe(false);
	});

	it('verfällt ohne zweite Person nach sieben Tagen und ohne Passkey am Ende', async () => {
		await beantragen(anna, cleo);
		await uebergabenPruefen(w.env, tagPlus(heute, 6));
		expect(await antrag(anna)).not.toBeNull();
		await uebergabenPruefen(w.env, tagPlus(heute, 7));
		expect(await antrag(anna)).toBeNull();
		await laeuft();
		await w.db.prepare('DELETE FROM passkeys WHERE zugang = ?1').bind(cleo.id).run();
		await uebergabenPruefen(w.env, tagPlus(heute, 14));
		expect(await istAdmin(cleo)).toBe(false);
		expect(await antrag(anna)).toBeNull();
	});

	it('verlangt das Passwort und lässt Gruppenleitungen und Familien außen vor', async () => {
		const gl = await person('gl', [['gl', 'eins']]);
		expect((await gl.ruf('/uebergabe')).status).toBe(403);
		expect((await beantragen(gl, cleo)).status).toBe(403);
		expect((await beantragen(anna, gl)).status).toBe(403);
		expect((await beantragen(admin, cleo)).status).toBe(403);
		const falsch = { id: cleo.id, schluessel: alsBase64(new Uint8Array(32).fill(2)) };
		expect((await anna.ruf('/uebergabe/beantragen', falsch)).status).not.toBe(200);
		expect(await antrag(anna)).toBeNull();
		await w.db.prepare('DELETE FROM passkeys WHERE zugang = ?1').bind(cleo.id).run();
		expect((await beantragen(anna, cleo)).d.fehler).toBe('konto-ungeschuetzt');
	});

	it('zurückziehen kann nur, wer beantragt oder bestätigt hat', async () => {
		const id = await laeuft();
		expect((await cleo.ruf('/uebergabe/zurueckziehen', { id })).status).toBe(409);
		expect((await ben.ruf('/uebergabe/zurueckziehen', { id })).status).toBe(200);
		expect(await antrag(anna)).toBeNull();
	});
});
