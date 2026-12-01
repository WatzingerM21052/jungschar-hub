import { beforeEach, describe, expect, it } from 'vitest';
import { tagPlus, wochenBeginn } from '../minis/dienstwochen';
import { VOR_DIENST_STANDARD } from '../minis/vordienst';
import { alleGottesdienste, jetztLokal } from './minisAktionen.svelte';
import {
	darfGewandMelden,
	darfGewandZurueckziehen,
	gewandErledigen,
	gewandMelden,
	gewandSetzen,
	gewandVon,
	gewandZurueckziehen,
	offeneGewandMeldung,
	offeneGewandMeldungen,
	vorDienstJetzt,
	vorDienstTextSetzen
} from './minisGewand.svelte';
import { demo, demoZuruecksetzen, kennungenFuerKind } from './zustand.svelte';

/* Rework P9f2b (Spez. §1): Gewand und „Vor dem Dienst“ in der Testversion. */
const alsElias = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-elias';
};
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};

beforeEach(() => demoZuruecksetzen());

describe('P9f2b Gewand', () => {
	it('Startdaten: keine offene Meldung, leerer Verlauf, Standardtext', () => {
		expect(demo.minisGewandMeldungen).toEqual([]);
		expect(demo.minisGewandVerlauf).toEqual([]);
		expect(demo.minisVorDienstText).toBeNull();
	});

	it('Leitung setzt die Größe, Verlauf mit Datum, Umkehr; ungültig oder als Familie: null', () => {
		alsLeitung();
		expect(gewandSetzen('k-elias', '')).toBeNull();
		expect(gewandSetzen('k-elias', '12345678901')).toBeNull();
		expect(gewandSetzen('k-elias', '140')).toBeNull(); // unverändert
		expect(gewandSetzen('k-elias', ' 140 ')).toBeNull(); // unverändert (getrimmt)
		const u = gewandSetzen('k-elias', '145');
		expect(u).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('145');
		expect(demo.minisGewandVerlauf.at(-1)).toMatchObject({ miniId: 'k-elias', groesse: '145' });
		u!();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('140');
		expect(demo.minisGewandVerlauf).toHaveLength(0);
		expect(gewandSetzen('k-elias', null)).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBeUndefined();
		expect(demo.minisMerkmale['k-elias'].obermini).toBe(true);
		expect(gewandSetzen('k-gibtsnicht', '140')).toBeNull();
		alsElias();
		expect(gewandSetzen('k-elias', '150')).toBeNull();
	});

	it('Größe sehen: eigenes Kind und Leitung, fremdes Kind nicht', () => {
		alsElias();
		expect(gewandVon('k-elias')).toBe('140');
		expect(gewandVon('k-hannah')).toBeUndefined();
		alsLeitung();
		expect(gewandVon('k-hannah')).toBe('135');
	});

	it('Familie meldet einmal, zieht zurück, Umkehr; fremdes Kind: null', () => {
		alsElias();
		expect(darfGewandMelden('k-elias')).toBe(true);
		const u = gewandMelden('k-elias');
		expect(u).not.toBeNull();
		expect(offeneGewandMeldung('k-elias')).toMatchObject({ miniId: 'k-elias', groesse: '140' });
		expect(darfGewandMelden('k-elias')).toBe(false);
		expect(gewandMelden('k-elias')).toBeNull();
		expect(gewandMelden('k-hannah')).toBeNull();
		expect(darfGewandZurueckziehen('k-elias')).toBe(true);
		const z = gewandZurueckziehen('k-elias');
		expect(z).not.toBeNull();
		expect(offeneGewandMeldung('k-elias')).toBeUndefined();
		expect(gewandZurueckziehen('k-elias')).toBeNull();
		z!();
		expect(offeneGewandMeldung('k-elias')).toBeDefined();
		// Umkehr des Meldens entfernt die Meldung wieder.
		u!();
		expect(offeneGewandMeldung('k-elias')).toBeUndefined();
	});

	it('Leitung erledigt mit neuer Größe: Merkmal, Glocke ohne Namen an die Familie, Umkehr', () => {
		alsElias();
		gewandMelden('k-elias');
		alsLeitung();
		const [m] = offeneGewandMeldungen();
		const u = gewandErledigen(m.id, { ergebnis: 'neu', groesse: '145' });
		expect(u).not.toBeNull();
		expect(gewandErledigen(m.id, { ergebnis: 'passt' })).toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('145');
		expect(offeneGewandMeldungen()).toHaveLength(0);
		expect(demo.minisGewandMeldungen[0].erledigt).toMatchObject({
			ergebnis: 'neu',
			groesse: '145'
		});
		const glocke = demo.meldungen.find((x) => x.id === `minis-gewand:${m.id}`);
		expect(glocke?.text).toBe('Gewandgröße aktualisiert: 145');
		expect(glocke?.text).not.toContain('Elias');
		expect(glocke?.an).toEqual(kennungenFuerKind('k-elias'));
		u!();
		expect(offeneGewandMeldungen()).toHaveLength(1);
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('140');
		expect(demo.meldungen.some((x) => x.id === `minis-gewand:${m.id}`)).toBe(false);
	});

	it('„Passt noch“: Größe bleibt, Glocke „passt noch“; als Familie nicht erledigen', () => {
		alsElias();
		gewandMelden('k-elias');
		const id = demo.minisGewandMeldungen[0].id;
		expect(gewandErledigen(id, { ergebnis: 'passt' })).toBeNull();
		expect(offeneGewandMeldungen()).toEqual([]);
		alsLeitung();
		expect(gewandErledigen(id, { ergebnis: 'neu', groesse: '   ' })).toBeNull();
		expect(gewandErledigen(id, { ergebnis: 'passt' })).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('140');
		expect(demo.meldungen.find((x) => x.id === `minis-gewand:${id}`)?.text).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});

	it('P9f2c: Freitext „m“ wird „M“, „x l“ gleich „XL“; Glocke mit der Größe', () => {
		alsLeitung();
		expect(gewandSetzen('k-elias', ' m ')).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe('M');
		expect(gewandSetzen('k-elias', 'M')).toBeNull();
		expect(gewandSetzen('k-elias', 'Gr. 3')).not.toBeNull();
		expect(gewandVon('k-elias')).toBe('Gr. 3');
		expect(gewandSetzen('k-elias', 'XL')).not.toBeNull();
		alsElias();
		gewandMelden('k-elias');
		alsLeitung();
		const [m] = offeneGewandMeldungen();
		expect(m.groesse).toBe('XL');
		gewandErledigen(m.id, { ergebnis: 'neu', groesse: 'x l' });
		expect(demo.minisGewandMeldungen[0].erledigt).toMatchObject({ ergebnis: 'passt' });
	});

	it('„Erledigt“ mit der schon eingetragenen Größe gilt als „passt noch“ (K3)', () => {
		alsElias();
		gewandMelden('k-elias');
		alsLeitung();
		const [m] = offeneGewandMeldungen();
		expect(gewandErledigen(m.id, { ergebnis: 'neu', groesse: '140' })).not.toBeNull();
		expect(demo.minisGewandMeldungen[0].erledigt).toMatchObject({ ergebnis: 'passt' });
		expect(demo.minisGewandVerlauf).toEqual([]);
		expect(demo.meldungen.find((x) => x.id === `minis-gewand:${m.id}`)?.text).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});

	it('Umkehr von „Erledigt“ öffnet keine zweite Meldung je Kind (K5)', () => {
		alsElias();
		gewandMelden('k-elias');
		alsLeitung();
		const [m] = offeneGewandMeldungen();
		const u = gewandErledigen(m.id, { ergebnis: 'passt' });
		alsElias();
		expect(gewandMelden('k-elias')).not.toBeNull();
		alsLeitung();
		u!();
		expect(offeneGewandMeldungen()).toHaveLength(1);
		expect(demo.minisGewandMeldungen.find((x) => x.id === m.id)?.erledigt).toBeDefined();
	});

	it('Text „Vor dem Dienst“: Leitung setzt, Standard wieder mit null, Familie nicht, zu lang nicht', () => {
		alsLeitung();
		expect(vorDienstTextSetzen('x'.repeat(301))).toBeNull();
		expect(vorDienstTextSetzen(VOR_DIENST_STANDARD)).toBeNull(); // gilt als Standard, unverändert
		const u = vorDienstTextSetzen('Bitte pünktlich.');
		expect(demo.minisVorDienstText).toBe('Bitte pünktlich.');
		u!();
		expect(demo.minisVorDienstText).toBeNull();
		vorDienstTextSetzen('Bitte pünktlich.');
		expect(vorDienstTextSetzen(null)).not.toBeNull();
		expect(demo.minisVorDienstText).toBeNull();
		alsElias();
		expect(vorDienstTextSetzen('Hallo')).toBeNull();
	});

	it('vorDienstJetzt: eigene Woche ab dem Sonntag davor, Gewand je Kind, Oberminis des Teams', () => {
		const heute = jetztLokal().slice(0, 10);
		const beginn = tagPlus(wochenBeginn(heute), 7);
		demo.dienstwochen = [
			{ id: 'dw-test', beginn, minis: ['k-elias', 'k-hannah', 'k-jonas'], veroeffentlicht: true }
		];
		alsElias();
		expect(vorDienstJetzt()).toEqual({
			text: VOR_DIENST_STANDARD,
			woche: expect.objectContaining({ id: 'dw-test' }),
			kinder: [{ id: 'k-elias', gewand: '140' }],
			oberminis: ['k-elias', 'k-hannah']
		});
		alsLeitung();
		expect(vorDienstJetzt()).toBeUndefined();
	});

	it('vorDienstJetzt: dieselbe Woche wie die Dienst-Karte, eine Vertretung davor verdrängt sie nicht (W1)', () => {
		// Elias vertritt in der laufenden (fremden) Woche, seine eigene beginnt am Sonntag.
		const heute = jetztLokal().slice(0, 10);
		const diese = wochenBeginn(heute);
		const fremd = { id: 'dw-fremd', beginn: diese, minis: ['k-jonas'], veroeffentlicht: true };
		const eigene = {
			id: 'dw-eigen',
			beginn: tagPlus(diese, 7),
			minis: ['k-elias'],
			veroeffentlicht: true
		};
		const gd = alleGottesdienste().find(
			(g) => g.start.slice(0, 10) >= diese && g.start.slice(0, 10) < eigene.beginn
		);
		expect(gd).toBeDefined();
		demo.dienstwochen = [fremd, eigene];
		demo.vertretungen = [
			{
				id: 'v-test',
				dienstwocheId: fremd.id,
				gottesdienstId: gd!.id,
				von: 'k-jonas',
				uebernimmt: 'k-elias',
				bestaetigt: true
			}
		];
		alsElias();
		expect(vorDienstJetzt()?.woche.id).toBe('dw-eigen');
	});
});
