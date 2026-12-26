import { describe, expect, it } from 'vitest';
import { BETRIEB_SAMMLUNGEN } from '../testraum/sammlungen';
import { beispielplan as plan } from './minisBeispiel';
import { unterschied, zeilenAus as zerlegen, zustandAus, type MinisZustand } from './minisZeilen';

const zeilenAus = (z: MinisZustand) => zerlegen(z, (t) => (t === 't1' ? '2027-01-03' : ''));

const leer = (): MinisZustand => zustandAus({ saetze: [], zeilen: [], vertretungen: [] });
/** Einmal über den Server: So kommt der Stand wieder an. */
const hinUndHer = (z: MinisZustand) => zustandAus(JSON.parse(JSON.stringify(zeilenAus(z))));

describe('Minis-Plan als Zeilen', () => {
	it('kommt vollständig zurück, leere Merkmale fallen weg', () => {
		const soll = plan();
		delete soll.minisMerkmale.emil;
		expect(hinUndHer(plan())).toEqual(soll);
		expect(leer()).toMatchObject({ dienstwochen: [], minisEntwurf: null, minisGeaendert: [] });
	});

	it('nach dem Laden gibt es nichts zu speichern', () => {
		for (const z of [leer(), plan()]) {
			const da = zeilenAus(hinUndHer(z));
			expect(unterschied(da, zeilenAus(hinUndHer(hinUndHer(z))))).toBeNull();
		}
	});

	it('schickt nur, was sich geändert hat', () => {
		const alt = zeilenAus(plan());
		const z = plan();
		z.dienstwochen[0].minis = ['emil'];
		z.vertretungen[0] = { ...z.vertretungen[0], uebernimmt: 'emil', bestaetigt: true };
		z.zeitraeume = [];
		const a = unterschied(alt, zeilenAus(z))!;
		expect(a.saetze).toEqual([]);
		expect(a.zeilen).toMatchObject([{ sammlung: 'einteilung', id: 'w1', kind: 'emil', pos: 0 }]);
		expect(a.zeilenWeg).toEqual([
			{ sammlung: 'einteilung', id: 'w1', kind: 'lena' },
			{ sammlung: 'zeitraeume', id: 'z1', kind: 'emil' }
		]);
		expect(a.vertretungen).toEqual(z.vertretungen);
		expect(a.vertretungenWeg).toEqual([]);
	});

	it('Kinder stehen nur in eigenen Zeilen, außer im Entwurf', () => {
		const ohneEntwurf = zeilenAus(plan()).saetze.filter((s) => s.sammlung !== 'entwurf');
		expect(JSON.stringify(ohneEntwurf)).not.toMatch(/\b(lena|emil|ben)\b/);
	});

	it('ein Kind bleibt mit Meldung und Absprung zugleich erhalten', () => {
		const z = plan();
		z.minisExtras[0].abgesprungen = ['lena'];
		expect(hinUndHer(z).minisExtras).toEqual(z.minisExtras);
	});

	it('ein verschobener Termin allein ist keine Änderung am Plan', () => {
		const spaeter = zerlegen(plan(), () => '2027-05-05');
		expect(unterschied(zeilenAus(plan()), spaeter)).toBeNull();
	});

	it('nichts davon läuft über den allgemeinen Abgleich', () => {
		const minis = [...Object.keys(plan()), 'kinder'];
		expect(BETRIEB_SAMMLUNGEN.filter((s) => minis.includes(s) || s.startsWith('minis'))).toEqual(
			[]
		);
	});
});
