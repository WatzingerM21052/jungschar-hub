import { describe, expect, it } from 'vitest';
import { startKinder } from '../demo/verwaltung';
import {
	anmerkungBereinigt,
	darfInAlbum,
	FOTO_ANMERKUNG_MAX,
	fotoAnmerkungen,
	fotoRegel,
	fotosMarke,
	fotoSeiteSetzen,
	fotoSeiteUebernehmen,
	fotoStand,
	fotosWirksam,
	fotosZusammenfassung,
	fotoWiderrufSchluessel
} from './fotos';
import type { FotoSeitenStand, Kind } from './modell';

const TAG = '2026-10-20';
const kind = (id: string): Kind => structuredClone(startKinder.find((k) => k.id === id)!);

/** Eine Seite: zugestimmt (mit Anmerkung) oder „keine Fotos“. */
function seite(zugestimmt: boolean, anmerkung?: string, am = '2026-09-01'): FotoSeitenStand {
	return { am, herkunft: 'app', zugestimmt, ...(anmerkung ? { anmerkung } : {}) };
}

describe('anmerkungBereinigt', () => {
	it('trimmt, leer heißt keine, kürzt auf die Höchstlänge', () => {
		expect(anmerkungBereinigt('  bitte nur Gruppenfotos  ')).toBe('bitte nur Gruppenfotos');
		expect(anmerkungBereinigt('   ')).toBeUndefined();
		expect(anmerkungBereinigt(undefined)).toBeUndefined();
		expect(anmerkungBereinigt('x'.repeat(FOTO_ANMERKUNG_MAX + 50))).toHaveLength(
			FOTO_ANMERKUNG_MAX
		);
	});
});

describe('fotoRegel, fotosWirksam und fotoStand (Altersregel)', () => {
	it('unter 14 (Lena): nur die Eltern-Seite zählt', () => {
		const lena = kind('k-lena');
		lena.einwilligung.fotoSeiten = { eltern: seite(true) };
		expect(fotoRegel(lena, TAG)).toBe('eltern');
		expect(fotosWirksam(lena, TAG)).toBe(true);
		lena.einwilligung.fotoSeiten = { selbst: seite(true) };
		expect(fotosWirksam(lena, TAG)).toBe(false);
		expect(fotoStand(lena, TAG)).toBe('offen');
	});

	it('ohne eigenes Konto (Hannah, 18): die Eltern-Seite', () => {
		const hannah = kind('k-hannah');
		hannah.einwilligung.fotoSeiten = { eltern: seite(true) };
		expect(fotoRegel(hannah, TAG)).toBe('eltern');
		expect(fotosWirksam(hannah, TAG)).toBe(true);
	});

	it('14–17 mit eigenem Konto (Sophie): gilt nur, wenn beide zustimmen', () => {
		const sophie = kind('k-sophie');
		expect(fotoRegel(sophie, TAG)).toBe('beide');
		sophie.einwilligung.fotoSeiten = { eltern: seite(true), selbst: seite(true) };
		expect(fotosWirksam(sophie, TAG)).toBe(true);
		expect(fotoStand(sophie, TAG)).toBe('ja');
		sophie.einwilligung.fotoSeiten = { eltern: seite(true), selbst: seite(false) };
		expect(fotosWirksam(sophie, TAG)).toBe(false);
		expect(fotoStand(sophie, TAG)).toBe('nein');
		sophie.einwilligung.fotoSeiten = { eltern: seite(true) };
		expect(fotosWirksam(sophie, TAG)).toBe(false);
		expect(fotoStand(sophie, TAG)).toBe('offen');
	});

	it('14–17: ein Nein schlägt ein fehlendes Gegenüber („nein“, nicht „offen“)', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = { selbst: seite(false) };
		expect(fotoStand(sophie, TAG)).toBe('nein');
	});

	it('ab 18 mit eigenem Konto (Elias): nur die eigene Seite', () => {
		const elias = kind('k-elias');
		elias.einwilligung.fotoSeiten = { eltern: seite(false), selbst: seite(true) };
		expect(fotoRegel(elias, TAG)).toBe('selbst');
		expect(fotosWirksam(elias, TAG)).toBe(true);
		elias.einwilligung.fotoSeiten = { eltern: seite(true) };
		expect(fotosWirksam(elias, TAG)).toBe(false);
	});
});

describe('fotoAnmerkungen', () => {
	it('die Anmerkungen der zählenden Seiten, wenn die Zustimmung gilt', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = {
			eltern: seite(true, 'Bitte keine Fotos im Badegewand.'),
			selbst: seite(true, 'Nicht auf Instagram.')
		};
		expect(fotoAnmerkungen(sophie, TAG)).toEqual([
			{ seite: 'eltern', text: 'Bitte keine Fotos im Badegewand.' },
			{ seite: 'selbst', text: 'Nicht auf Instagram.' }
		]);
	});

	it('ohne wirksame Zustimmung keine Anmerkungen; nicht zählende Seiten zählen nicht', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = { eltern: seite(true, 'Nur Gruppenfotos.') };
		expect(fotoAnmerkungen(sophie, TAG)).toEqual([]);
		const elias = kind('k-elias');
		elias.einwilligung.fotoSeiten = { eltern: seite(true, 'Alt.'), selbst: seite(true) };
		expect(fotoAnmerkungen(elias, TAG)).toEqual([]);
	});
});

describe('fotosZusammenfassung und fotosMarke', () => {
	it('Familie: „Fotos erlaubt“ (mit Anmerkung) oder „Keine Fotos“', () => {
		expect(fotosZusammenfassung(true)).toBe('Fotos erlaubt');
		expect(fotosZusammenfassung(true, true)).toBe('Fotos erlaubt, mit Anmerkung');
		expect(fotosZusammenfassung(false, true)).toBe('Keine Fotos');
	});

	it('Leitung: „Fotos: ja“, „… · Anmerkung“, „Fotos: nein“, „Fotos: offen“', () => {
		expect(fotosMarke('ja')).toBe('Fotos: ja');
		expect(fotosMarke('ja', true)).toBe('Fotos: ja · Anmerkung');
		expect(fotosMarke('nein', true)).toBe('Fotos: nein');
		expect(fotosMarke('offen')).toBe('Fotos: offen');
	});
});

describe('darfInAlbum', () => {
	it('jede Stufe braucht dieselbe wirksame Zustimmung', () => {
		const lena = kind('k-lena');
		lena.einwilligung.fotoSeiten = { eltern: seite(true) };
		for (const stufe of ['teilnehmende', 'jungschar', 'oeffentlich'] as const)
			expect(darfInAlbum(lena, stufe, TAG)).toBe(true);
		lena.einwilligung.fotoSeiten = { eltern: seite(false) };
		for (const stufe of ['teilnehmende', 'jungschar', 'oeffentlich'] as const)
			expect(darfInAlbum(lena, stufe, TAG)).toBe(false);
	});
});

describe('fotoSeiteSetzen', () => {
	it('erste Wahl: Zustimmung mit Datum, Herkunft und bereinigter Anmerkung', () => {
		const r = fotoSeiteSetzen(
			undefined,
			{ zugestimmt: true, anmerkung: '  Nur Gruppen. ' },
			TAG,
			'app'
		);
		expect(r).toEqual({
			stand: { am: TAG, herkunft: 'app', zugestimmt: true, anmerkung: 'Nur Gruppen.' },
			geaendert: true,
			widerrufen: false
		});
	});

	it('erste Wahl „keine Fotos“ ist auch eine Wahl, aber kein Widerruf', () => {
		const r = fotoSeiteSetzen(undefined, { zugestimmt: false }, TAG, 'papier');
		expect(r.stand).toEqual({ am: TAG, herkunft: 'papier', zugestimmt: false });
		expect(r.geaendert).toBe(true);
		expect(r.widerrufen).toBe(false);
	});

	it('Zustimmung zurücknehmen ist ein Widerruf, die Anmerkung fällt weg', () => {
		const r = fotoSeiteSetzen(
			seite(true, 'Alt.'),
			{ zugestimmt: false, anmerkung: 'x' },
			TAG,
			'app'
		);
		expect(r.stand).toEqual({ am: TAG, herkunft: 'app', zugestimmt: false });
		expect(r.widerrufen).toBe(true);
	});

	it('nur die Anmerkung ändern: neue Fassung mit neuem Datum, kein Widerruf', () => {
		const r = fotoSeiteSetzen(
			seite(true, 'Alt.'),
			{ zugestimmt: true, anmerkung: 'Neu.' },
			TAG,
			'app'
		);
		expect(r.stand).toMatchObject({ am: TAG, zugestimmt: true, anmerkung: 'Neu.' });
		expect(r.geaendert).toBe(true);
		expect(r.widerrufen).toBe(false);
	});

	it('gleiche Wahl (auch mit Leerzeichen): keine Änderung, Datum bleibt', () => {
		const vorher = seite(true, 'Nur Gruppen.');
		const r = fotoSeiteSetzen(
			vorher,
			{ zugestimmt: true, anmerkung: ' Nur Gruppen. ' },
			TAG,
			'app'
		);
		expect(r.geaendert).toBe(false);
		expect(r.stand).toEqual(vorher);
		expect(r.stand).not.toBe(vorher);
	});
});

describe('fotoSeiteUebernehmen (Übernahme der alten Einwilligung)', () => {
	it('„Fotos ja“ wird eine Zustimmung mit demselben Datum', () => {
		expect(fotoSeiteUebernehmen({ am: '2026-09-01' })).toEqual({
			am: '2026-09-01',
			herkunft: 'app',
			zugestimmt: true
		});
	});

	it('widerrufen bleibt widerrufen; Erlaubnis „Fotos: nein“ heißt keine Fotos', () => {
		expect(
			fotoSeiteUebernehmen({ am: '2026-09-01', widerrufenAm: '2026-10-01' }, { herkunft: 'papier' })
		).toEqual({ am: '2026-10-01', herkunft: 'papier', zugestimmt: false });
		expect(fotoSeiteUebernehmen({ am: '2026-09-01' }, { erlaubnisNein: true })).toEqual({
			am: '2026-09-01',
			herkunft: 'app',
			zugestimmt: false
		});
	});

	it('nichts eingewilligt: keine Seite', () => {
		expect(fotoSeiteUebernehmen(undefined)).toBeUndefined();
	});
});

describe('Startdaten', () => {
	it('Lena und Anna Kraml: Fotos erlaubt', () => {
		expect(fotosWirksam(kind('k-lena'), TAG)).toBe(true);
		expect(fotosWirksam(kind('k-anna-k'), TAG)).toBe(true);
	});

	it('Ben und Max hatten „Fotos: nein“: keine Fotos', () => {
		expect(fotoStand(kind('k-ben'), TAG)).toBe('nein');
		expect(fotoStand(kind('k-max'), TAG)).toBe('nein');
	});

	it('Sophie: beide Seiten zugestimmt; Elias: eigene Seite', () => {
		expect(fotosWirksam(kind('k-sophie'), TAG)).toBe(true);
		expect(fotosWirksam(kind('k-elias'), TAG)).toBe(true);
	});

	it('Jonas, Noah, Paul, Hannah: noch nichts gewählt', () => {
		for (const id of ['k-jonas', 'k-noah', 'k-paul', 'k-hannah'])
			expect(kind(id).einwilligung.fotoSeiten).toBeUndefined();
	});

	it('mindestens ein Kind mit Anmerkung, jede mit gültiger Länge', () => {
		const mit = startKinder.filter((k) => fotoAnmerkungen(k, TAG).length > 0);
		expect(mit.length).toBeGreaterThan(0);
		for (const k of mit)
			for (const a of fotoAnmerkungen(k, TAG))
				expect(a.text.length).toBeLessThanOrEqual(FOTO_ANMERKUNG_MAX);
	});

	it('kein Kind hat mehr die Erlaubnis „fotos“', () => {
		for (const k of startKinder) expect(k.erlaubnisse).not.toHaveProperty('fotos');
	});
});

describe('fotoWiderrufSchluessel', () => {
	it('Eltern-Seite → fotos, eigene Seite → fotosSelbst (wie bisher in letzterWiderruf)', () => {
		expect(fotoWiderrufSchluessel('eltern')).toBe('fotos');
		expect(fotoWiderrufSchluessel('selbst')).toBe('fotosSelbst');
	});
});
