import { beforeEach, describe, expect, it } from 'vitest';
import {
	bestandNachGroesse,
	freieGewaender,
	gewandDes,
	naechsteNummer,
	nummerFehler
} from '../minis/sakristei';
import {
	beiEhemaligen,
	gewandAnlegen,
	gewandAusmustern,
	gewandBearbeiten,
	gewandLoeschen,
	gewandTauschen,
	gewandZuordnen,
	gewandZurueckholen,
	sakristeiJetzt
} from './minisSakristei.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};
const nr = (n: number) => demo.minisGewaender.find((g) => g.nummer === n)!;
const stand = () => JSON.stringify(demo.minisGewaender);

describe('Sakristei-Bestand (Entscheidung 28.11.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		alsLeitung();
	});

	it('Überblick je Größe: gesamt, frei, Reparatur; Ausgemusterte zählen nicht', () => {
		expect(bestandNachGroesse(demo.minisGewaender)).toEqual([
			{ groesse: '130', gesamt: 3, frei: 2, reparieren: 0 },
			{ groesse: '135', gesamt: 2, frei: 1, reparieren: 0 },
			{ groesse: '140', gesamt: 2, frei: 1, reparieren: 0 },
			{ groesse: '145', gesamt: 2, frei: 1, reparieren: 1 },
			{ groesse: '150', gesamt: 2, frei: 1, reparieren: 0 },
			{ groesse: '155', gesamt: 2, frei: 2, reparieren: 0 },
			{ groesse: '160', gesamt: 1, frei: 1, reparieren: 0 }
		]);
	});

	it('frei heißt: niemandem gegeben, nicht zur Reparatur, nicht ausgemustert', () => {
		expect(freieGewaender(demo.minisGewaender, '145').map((g) => g.nummer)).toEqual([8]);
		expect(freieGewaender(demo.minisGewaender, '125')).toEqual([]);
		expect(gewandDes(demo.minisGewaender, 'k-elias')?.nummer).toBe(6);
	});

	it('Nummern: eindeutig, 1 bis 999, Vorschlag ist die nächste', () => {
		expect(naechsteNummer(demo.minisGewaender)).toBe(16);
		expect(nummerFehler(demo.minisGewaender, 7)).toBe('Nr. 7 gibt es schon.');
		expect(nummerFehler(demo.minisGewaender, 7, 'gw-7')).toBeNull();
		expect(nummerFehler(demo.minisGewaender, 0)).toMatch(/1 bis 999/);
		expect(nummerFehler(demo.minisGewaender, 2.5)).toMatch(/1 bis 999/);
	});

	it('anlegen und bearbeiten prüft Nummer und Größe, Rückgängig stellt her', () => {
		const vorher = stand();
		expect(gewandAnlegen({ nummer: 7, groesse: '140', zustand: 'gut' })).toBeNull();
		expect(gewandAnlegen({ nummer: 20, groesse: '', zustand: 'gut' })).toBeNull();
		const neu = gewandAnlegen({ nummer: 20, groesse: 'm', zustand: 'gut' })!;
		expect(demo.minisGewaender.find((g) => g.id === neu.id)?.groesse).toBe('M');
		neu.umkehr();
		expect(stand()).toBe(vorher);
		const um = gewandBearbeiten('gw-9', { nummer: 9, groesse: '145', zustand: 'gut' })!;
		expect(nr(9).zustand).toBe('gut');
		um();
		expect(stand()).toBe(vorher);
	});

	it('ein Mini trägt höchstens ein Gewand; das alte ist danach frei', () => {
		const vorher = stand();
		const um = gewandZuordnen('gw-7', 'k-elias')!;
		expect(nr(7).miniId).toBe('k-elias');
		expect(nr(6).miniId).toBeUndefined();
		um();
		expect(stand()).toBe(vorher);
		expect(gewandZuordnen('gw-7', 'gibt-es-nicht')).toBeNull();
		expect(gewandZuordnen('gw-6', 'k-elias')).toBeNull();
	});

	it('Wunsch 30.11.: Gewand geben setzt die Gewandgröße des Minis, Rückgängig beides', () => {
		const merkmale = () => JSON.stringify(demo.minisMerkmale['k-elias'] ?? {});
		const vorher = merkmale();
		const verlauf = demo.minisGewandVerlauf.length;
		const groesse = nr(7).groesse;
		const um = gewandZuordnen('gw-7', 'k-elias')!;
		expect(demo.minisMerkmale['k-elias']?.gewand).toBe(groesse);
		expect(demo.minisGewandVerlauf.length).toBe(verlauf + (vorher.includes(groesse) ? 0 : 1));
		um();
		expect(merkmale()).toBe(vorher);
		expect(demo.minisGewandVerlauf.length).toBe(verlauf);
	});

	it('Wunsch 30.11.: Größe eines vergebenen Gewands ändern zieht beim Träger mit', () => {
		const vorher = JSON.stringify(demo.minisMerkmale['k-elias'] ?? {});
		const g = nr(6);
		const um = gewandBearbeiten(g.id, { nummer: 6, groesse: '160', zustand: g.zustand })!;
		expect(demo.minisMerkmale['k-elias']?.gewand).toBe('160');
		um();
		expect(JSON.stringify(demo.minisMerkmale['k-elias'] ?? {})).toBe(vorher);
	});

	it('ausmustern statt löschen: wer es trug, hat keins; zurückholen geht', () => {
		const um = gewandAusmustern('gw-6')!;
		expect(nr(6).ausgemustert).toBeTruthy();
		expect(nr(6).miniId).toBeUndefined();
		expect(gewandDes(demo.minisGewaender, 'k-elias')).toBeUndefined();
		um();
		expect(nr(6).miniId).toBe('k-elias');
		expect(gewandZurueckholen('gw-15')).not.toBeNull();
		expect(nr(15).ausgemustert).toBeUndefined();
	});

	it('löschen (aus Versehen angelegt): weg samt Zuordnung, Rückgängig an derselben Stelle', () => {
		const vorher = stand();
		const r = gewandLoeschen('gw-2')!;
		expect(r.gewand.miniId).toBe('k-jonas');
		expect(demo.minisGewaender.some((g) => g.id === 'gw-2')).toBe(false);
		expect(gewandDes(demo.minisGewaender, 'k-jonas')).toBeUndefined();
		r.umkehr();
		expect(stand()).toBe(vorher);
		expect(gewandLoeschen('gibt-es-nicht')).toBeNull();
	});

	it('„Gewand wird zu klein“: freies passendes wird getauscht, sonst nichts', () => {
		const vorher = stand();
		const t = gewandTauschen('k-elias', '145')!;
		expect(t.neu.nummer).toBe(8);
		expect(t.alt?.nummer).toBe(6);
		expect(nr(8).miniId).toBe('k-elias');
		expect(nr(6).miniId).toBeUndefined();
		t.umkehr();
		expect(stand()).toBe(vorher);
		expect(gewandTauschen('k-elias', '170')).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('nur die Leitung mit Recht am Plan sieht und ändert den Bestand', () => {
		demo.rolle = 'eltern';
		demo.hauptrolle = 'eltern';
		demo.ichId = 'p-sandra';
		expect(sakristeiJetzt()).toEqual([]);
		expect(gewandZuordnen('gw-7', 'k-elias')).toBeNull();
		expect(gewandAusmustern('gw-7')).toBeNull();
		expect(gewandLoeschen('gw-7')).toBeNull();
	});

	it('Kind löschen gibt das Gewand frei, Wiederherstellen gibt es zurück', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-elias', '2026-11-28')).toBe(true);
		expect(nr(6).miniId).toBeUndefined();
		expect(beiEhemaligen()).toEqual([]);
		expect(wiederherstellen(demo.papierkorb.at(-1)!.id, '2026-11-28')).toBe(true);
		expect(nr(6).miniId).toBe('k-elias');
	});
});
