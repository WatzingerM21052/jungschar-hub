import { beforeEach, describe, expect, it } from 'vitest';
import { rezepteAlsDatei, rezepteAusDatei } from '../rezepte/erkennen';
import { einkaufRezeptDazu, lagerPortionen } from './lagerorgaAktionen.svelte';
import { aehnlicheRezepte, rezeptBild, START_REZEPTE } from './rezepte';
import {
	rezeptGeplantIn,
	rezeptKopieren,
	rezeptLoeschen,
	rezeptSaeubern,
	rezeptSpeichern,
	sammlungLoeschen,
	sammlungRezepteSetzen,
	sammlungSpeichern,
	sammlungUmschalten,
	sammlungenVon
} from './rezepteAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/* Rezepte ausbauen (Block E2c, 19.12.): Bild, Ähnliche, Sammlungen, Lager-Einkauf. */
const LAGER = 'lager-2027';
const r = (id: string) => demo.rezepte.find((x) => x.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Neue Felder', () => {
	it('Säubern lässt nur bekannte Werte durch und kürzt Texte', () => {
		const s = rezeptSaeubern({
			name: 'Test',
			beschreibung: 'x'.repeat(500),
			tipp: '  viel  Platz  ',
			schwierigkeit: 'extrem' as never,
			bild: 'raumschiff' as never
		})!;
		expect(s.beschreibung).toHaveLength(200);
		expect(s.tipp).toBe('viel Platz');
		expect(s).not.toHaveProperty('schwierigkeit');
		expect(s).not.toHaveProperty('bild');
		expect(rezeptSaeubern({ name: 'T', schwierigkeit: 'mittel', bild: 'grill' })).toMatchObject({
			schwierigkeit: 'mittel',
			bild: 'grill'
		});
	});

	it('geleerte Felder verschwinden beim Bearbeiten', () => {
		const k = r('kaiserschmarrn');
		expect(k.tipp).toBeTruthy();
		const res = rezeptSpeichern({ ...k, tipp: '', beschreibung: '', schwierigkeit: undefined });
		expect(res).not.toBeNull();
		expect(r('kaiserschmarrn')).not.toHaveProperty('tipp');
		expect(r('kaiserschmarrn')).not.toHaveProperty('beschreibung');
		expect(r('kaiserschmarrn')).not.toHaveProperty('schwierigkeit');
		res!.umkehr();
		expect(r('kaiserschmarrn').tipp).toBeTruthy();
	});

	it('ID aus dem Namen: Umlaute als ae/oe/ue, höchstens 30 Zeichen, ohne Strich am Ende', () => {
		const res = rezeptSpeichern({ ...rezeptSaeubern({ name: 'Gemüsereis für die Lagerküche' })! });
		expect(res!.id).toBe('gemuesereis-fuer-die-lagerkuec');
		const zwei = rezeptSpeichern({ ...rezeptSaeubern({ name: 'Süße Grüße, Öfen & mehr!' })! });
		expect(zwei!.id).toBe('suesse-gruesse-oefen-mehr');
	});

	it('„Sammlungen“ wird nie eine Rezept-ID (feste Unterseite)', () => {
		const res = rezeptSpeichern({ ...rezeptSaeubern({ name: 'Sammlungen' })! });
		expect(res!.id).toBe('sammlungen-2');
	});

	it('Datei trägt die neuen Felder, alte Dateien gehen weiter', () => {
		const datei = rezepteAlsDatei([r('kaiserschmarrn')]);
		const zurueck = rezepteAusDatei(datei).rezepte[0];
		expect(zurueck).toMatchObject({ tipp: r('kaiserschmarrn').tipp, schwierigkeit: 'mittel' });
		const alt = JSON.stringify({
			format: 'jungschar-hub-rezepte',
			version: 1,
			rezepte: [{ name: 'Alt', zutaten: [], zubereitung: [] }]
		});
		expect(rezepteAusDatei(alt).rezepte[0]).toMatchObject({ name: 'Alt' });
		expect(rezepteAusDatei(alt).rezepte[0].tipp).toBeUndefined();
	});

	it('Kopie bekommt eigene ID und „(Kopie)“, Rückgängig nimmt sie weg', () => {
		const n = demo.rezepte.length;
		const k = rezeptKopieren('curry')!;
		expect(r(k.id).name).toBe('Gemüsecurry mit Reis (Kopie)');
		expect(r(k.id).zutaten).toEqual(r('curry').zutaten);
		k.umkehr();
		expect(demo.rezepte).toHaveLength(n);
	});
});

describe('Bild und Ähnliche', () => {
	it('leitet die Art aus Name und Mahlzeit ab, Wahl gewinnt', () => {
		const bild = (name: string, mahlzeiten: never[] = []) => rezeptBild({ name, mahlzeiten });
		expect(bild('Spaghetti Bolognese')).toBe('nudeln');
		expect(bild('Grillabend mit Kartoffelsalat')).toBe('grill');
		expect(bild('Kaiserschmarrn mit Apfelmus')).toBe('suess');
		expect(bild('Gemüsecurry mit Reis')).toBe('topf');
		expect(bild('Palatschinken mit Marmelade')).toBe('palatschinken');
		expect(bild('Würstel mit Semmel')).toBe('wuerstel');
		expect(bild('Wanderjause')).toBe('jause');
		expect(bild('Irgendwas', ['Frühstück' as never])).toBe('fruehstueck');
		expect(bild('Irgendwas')).toBe('topf');
		expect(rezeptBild({ name: 'Spaghetti', mahlzeiten: [], bild: 'salat' })).toBe('salat');
	});

	it('ähnliche: ohne sich selbst und ohne Archiv, gleiche Mahlzeit vorn', () => {
		r('tomatensosse').archiviert = true;
		const liste = aehnlicheRezepte(demo.rezepte, r('bolognese'));
		expect(liste.map((x) => x.id)).not.toContain('bolognese');
		expect(liste.map((x) => x.id)).not.toContain('tomatensosse');
		expect(liste).toHaveLength(4);
		expect(liste[0].mahlzeiten.some((m) => r('bolognese').mahlzeiten.includes(m))).toBe(true);
	});

	it('jedes Startrezept hat eine Beschreibung', () => {
		for (const x of START_REZEPTE) expect(x.beschreibung, x.id).toBeTruthy();
	});
});

describe('Geplant in', () => {
	it('nennt Lager, Tag und Mahlzeit, Alternative markiert', () => {
		const tomate = rezeptGeplantIn('tomatensosse');
		expect(tomate).toHaveLength(1);
		expect(tomate[0]).toMatchObject({
			aktionId: LAGER,
			datum: '2027-07-12',
			alternative: true
		});
		expect(tomate[0].mahlzeit).toMatch(/Abend/);
		expect(rezeptGeplantIn('palatschinken')).toEqual([]);
	});
});

describe('Sammlungen', () => {
	it('anlegen, umbenennen, löschen, alles mit Rückgängig; Rezepte bleiben', () => {
		const neu = sammlungSpeichern({ name: 'Schnell am Abend' })!;
		expect(neu.id).toBe('schnell-am-abend');
		const zwei = sammlungSpeichern({ name: 'Schnell am Abend' })!;
		expect(zwei.id).toBe('schnell-am-abend-2');
		const um = sammlungSpeichern({
			id: neu.id,
			name: 'Schnell',
			beschreibung: 'unter 30 Minuten'
		})!;
		expect(demo.rezeptSammlungen.find((s) => s.id === neu.id)).toMatchObject({
			name: 'Schnell',
			beschreibung: 'unter 30 Minuten'
		});
		um.umkehr();
		expect(demo.rezeptSammlungen.find((s) => s.id === neu.id)?.name).toBe('Schnell am Abend');
		const n = demo.rezepte.length;
		const weg = sammlungLoeschen('lagerkueche-klassiker')!;
		expect(demo.rezeptSammlungen.some((s) => s.id === 'lagerkueche-klassiker')).toBe(false);
		expect(demo.rezepte).toHaveLength(n);
		weg();
		expect(demo.rezeptSammlungen[0].id).toBe('lagerkueche-klassiker');
	});

	it('umschalten und setzen, Reihenfolge bleibt, Unbekanntes fällt weg', () => {
		const u = sammlungUmschalten('fleischlos', 'jause', true)!;
		expect(sammlungenVon('jause').map((s) => s.id)).toEqual(['fleischlos']);
		u();
		expect(sammlungenVon('jause')).toEqual([]);
		expect(sammlungUmschalten('fleischlos', 'curry', true)).toBeNull();
		sammlungRezepteSetzen('fleischlos', ['jause', 'laibchen', 'gibts-nicht', 'curry']);
		expect(demo.rezeptSammlungen.find((s) => s.id === 'fleischlos')!.rezepte).toEqual([
			'curry',
			'laibchen',
			'jause'
		]);
	});

	it('endgültig gelöschtes Rezept verlässt die Sammlungen, Rückgängig legt es zurück', () => {
		r('palatschinken').archiviert = true;
		const u = rezeptLoeschen('palatschinken')!;
		expect(sammlungenVon('palatschinken')).toEqual([]);
		u();
		expect(demo.rezeptSammlungen.find((s) => s.id === 'fleischlos')!.rezepte).toEqual([
			'tomatensosse',
			'curry',
			'laibchen',
			'palatschinken'
		]);
	});

	it('Familien dürfen nichts ändern', () => {
		anmelden('eltern');
		expect(sammlungSpeichern({ name: 'X' })).toBeNull();
		expect(sammlungUmschalten('fleischlos', 'jause', true)).toBeNull();
	});
});

describe('Auf Lager-Einkauf', () => {
	it('legt Zutaten für N Personen als eigene Posten an, ohne „nach Bedarf“', () => {
		r('curry').zutaten.push({ name: 'Salz', menge: 0, einheit: 'g', abteilung: 'Gewürze & Öl' });
		const vorher = demo.lagerorga[LAGER].einkaufExtra.length;
		const res = einkaufRezeptDazu(LAGER, 'curry', 10)!;
		const neu = demo.lagerorga[LAGER].einkaufExtra.slice(vorher);
		expect(res.anzahl).toBe(neu.length);
		expect(neu.some((x) => x.text.includes('Salz'))).toBe(false);
		expect(neu.every((x) => x.text.endsWith('(Gemüsecurry mit Reis)'))).toBe(true);
		res.umkehr();
		expect(demo.lagerorga[LAGER].einkaufExtra).toHaveLength(vorher);
	});

	it('Portionen = Kinder + Leitung; ohne Recht nichts', () => {
		expect(lagerPortionen(LAGER)).toBeGreaterThan(demo.lagerorga[LAGER].leitung);
		anmelden('eltern');
		expect(einkaufRezeptDazu(LAGER, 'curry', 10)).toBeNull();
	});
});
