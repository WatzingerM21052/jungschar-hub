import { describe, expect, it } from 'vitest';
import { startKinder } from '../demo/verwaltung';
import {
	darfInAlbum,
	FOTO_PUNKTE,
	fotosMarke,
	fotoRegel,
	fotosBereinigt,
	fotoSeitePunkte,
	fotoSeiteSetzen,
	fotoSeiteUebernehmen,
	fotosWirksam,
	fotosZusammenfassung,
	fotoWiderrufSchluessel
} from './fotos';
import type { FotoPunkt, FotoSeitenStand, Kind } from './modell';

const TAG = '2026-10-20';
const kind = (id: string): Kind => structuredClone(startKinder.find((k) => k.id === id)!);
const menge = (...p: FotoPunkt[]) => new Set<FotoPunkt>(p);
const sortiert = (s: ReadonlySet<FotoPunkt>) => [...s].sort();

/** Eine Seite mit diesen (gültigen) Punkten, alle am selben Tag gewählt. */
function seite(
	punkte: FotoPunkt[],
	am = '2026-09-01',
	herkunft: 'app' | 'papier' = 'app'
): FotoSeitenStand {
	return { am, herkunft, punkte: Object.fromEntries(punkte.map((p) => [p, { am }])) };
}

describe('FOTO_PUNKTE (Spez. D2 §1)', () => {
	it('sieben Punkte in der Reihenfolge des Dialogs, Texte wörtlich', () => {
		expect(FOTO_PUNKTE.map((p) => p.punkt)).toEqual(['F1', 'F2', 'F7', 'F3', 'F4', 'F5', 'F6']);
		expect(Object.fromEntries(FOTO_PUNKTE.map((p) => [p.punkt, p.text]))).toEqual({
			F1: 'Darf bei Aktionen und Gruppenstunden fotografiert werden',
			F2: 'Fotos in der Galerie für Familien, die dabei waren',
			F7: '… auch für alle Familien der Jungschar',
			F3: 'Fotos im Pfarrblatt (ohne Namen)',
			F4: 'Fotos auf der Website der Pfarre (ohne Namen)',
			F5: 'Fotos auf Social Media der Pfarre bzw. Jungschar (ohne Namen)',
			F6: 'Vorname darf bei Veröffentlichungen genannt werden'
		});
	});
});

describe('fotosBereinigt: Voraussetzungen', () => {
	it('ohne F1 gilt gar nichts', () => {
		expect(sortiert(fotosBereinigt(['F2', 'F7', 'F3', 'F4', 'F5', 'F6']))).toEqual([]);
	});

	it('F7 braucht F1 und F2', () => {
		expect(sortiert(fotosBereinigt(['F1', 'F7']))).toEqual(['F1']);
		expect(sortiert(fotosBereinigt(['F1', 'F2', 'F7']))).toEqual(['F1', 'F2', 'F7']);
	});

	it('F6 braucht F1 und mindestens einen von F3, F4, F5', () => {
		expect(sortiert(fotosBereinigt(['F1', 'F2', 'F6']))).toEqual(['F1', 'F2']);
		expect(sortiert(fotosBereinigt(['F1', 'F3', 'F6']))).toEqual(['F1', 'F3', 'F6']);
		expect(sortiert(fotosBereinigt(['F1', 'F4', 'F6']))).toEqual(['F1', 'F4', 'F6']);
		expect(sortiert(fotosBereinigt(['F1', 'F5', 'F6']))).toEqual(['F1', 'F5', 'F6']);
	});

	it('F2 bis F5 brauchen nur F1', () => {
		expect(sortiert(fotosBereinigt(['F1', 'F2', 'F3', 'F4', 'F5']))).toEqual([
			'F1',
			'F2',
			'F3',
			'F4',
			'F5'
		]);
	});
});

describe('fotoSeitePunkte', () => {
	it('keine Seite: leer; widerrufene Punkte zählen nicht', () => {
		expect(fotoSeitePunkte(undefined).size).toBe(0);
		const s = seite(['F1', 'F2', 'F3']);
		s.punkte.F3 = { am: '2026-09-01', widerrufenAm: '2026-10-01' };
		expect(sortiert(fotoSeitePunkte(s))).toEqual(['F1', 'F2']);
	});

	it('ein widerrufenes F1 nimmt alles Abhängige mit', () => {
		const s = seite(['F1', 'F2', 'F7', 'F4', 'F6']);
		s.punkte.F1 = { am: '2026-09-01', widerrufenAm: '2026-10-01' };
		expect(fotoSeitePunkte(s).size).toBe(0);
	});
});

describe('fotoRegel und fotosWirksam (Spez. D2 §2, Altersregel)', () => {
	it('unter 14 (Lena): die Eltern-Seite', () => {
		const lena = kind('k-lena');
		lena.einwilligung.fotoSeiten = { eltern: seite(['F1', 'F2', 'F3', 'F6']) };
		expect(fotoRegel(lena, TAG)).toBe('eltern');
		expect(sortiert(fotosWirksam(lena, TAG))).toEqual(['F1', 'F2', 'F3', 'F6']);
	});

	it('unter 14: eine eigene Seite zählt nicht', () => {
		const lena = kind('k-lena');
		lena.einwilligung.fotoSeiten = { selbst: seite(['F1', 'F2']) };
		expect(fotosWirksam(lena, TAG).size).toBe(0);
	});

	it('ohne eigenes Konto (Hannah, 18): die Eltern-Seite', () => {
		const hannah = kind('k-hannah');
		hannah.einwilligung.fotoSeiten = { eltern: seite(['F1', 'F4']) };
		expect(fotoRegel(hannah, TAG)).toBe('eltern');
		expect(sortiert(fotosWirksam(hannah, TAG))).toEqual(['F1', 'F4']);
	});

	it('14–17 mit eigenem Konto (Sophie): je Punkt nur, was beide gewählt haben', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = {
			eltern: seite(['F1', 'F2', 'F4']),
			selbst: seite(['F1', 'F2'])
		};
		expect(fotoRegel(sophie, TAG)).toBe('beide');
		expect(sortiert(fotosWirksam(sophie, TAG))).toEqual(['F1', 'F2']);
	});

	it('14–17: fehlt eine Seite ganz, gilt nichts', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = { eltern: seite(['F1', 'F2']) };
		expect(fotosWirksam(sophie, TAG).size).toBe(0);
		sophie.einwilligung.fotoSeiten = { selbst: seite(['F1', 'F2']) };
		expect(fotosWirksam(sophie, TAG).size).toBe(0);
	});

	it('14–17: unterschiedliche Veröffentlichungen, F6 bleibt nur mit gemeinsamem Ort', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = {
			eltern: seite(['F1', 'F3', 'F6']),
			selbst: seite(['F1', 'F4', 'F6'])
		};
		// Beide haben F6, aber keinen gemeinsamen Ort: F6 gilt nicht.
		expect(sortiert(fotosWirksam(sophie, TAG))).toEqual(['F1']);
	});

	it('ab 18 mit eigenem Konto (Elias): nur die eigene Seite', () => {
		const elias = kind('k-elias');
		elias.einwilligung.fotoSeiten = {
			eltern: seite(['F1', 'F2', 'F3', 'F4', 'F5', 'F6']),
			selbst: seite(['F1', 'F2'])
		};
		expect(fotoRegel(elias, TAG)).toBe('selbst');
		expect(sortiert(fotosWirksam(elias, TAG))).toEqual(['F1', 'F2']);
		elias.einwilligung.fotoSeiten = { eltern: seite(['F1', 'F2']) };
		expect(fotosWirksam(elias, TAG).size).toBe(0);
	});

	it('ein widerrufener Punkt gilt nicht mehr', () => {
		const lena = kind('k-lena');
		const s = seite(['F1', 'F2', 'F3']);
		s.punkte.F2 = { am: '2026-09-01', widerrufenAm: '2026-10-15' };
		lena.einwilligung.fotoSeiten = { eltern: s };
		expect(sortiert(fotosWirksam(lena, TAG))).toEqual(['F1', 'F3']);
	});
});

describe('fotosZusammenfassung (Spez. D2 §3)', () => {
	it('ohne F1: „Keine Fotos“', () => {
		expect(fotosZusammenfassung(menge())).toBe('Keine Fotos');
	});

	it('nur F1: „Nur fotografieren, nicht zeigen“', () => {
		expect(fotosZusammenfassung(menge('F1'))).toBe('Nur fotografieren, nicht zeigen');
	});

	it('sonst die Orte, bei Veröffentlichungen mit oder ohne Vorname', () => {
		expect(fotosZusammenfassung(menge('F1', 'F2'))).toBe('Galerie');
		expect(fotosZusammenfassung(menge('F1', 'F2', 'F7'))).toBe('Galerie');
		expect(fotosZusammenfassung(menge('F1', 'F2', 'F3'))).toBe(
			'Galerie, Pfarrblatt · ohne Vorname'
		);
		expect(fotosZusammenfassung(menge('F1', 'F2', 'F3', 'F6'))).toBe(
			'Galerie, Pfarrblatt · mit Vorname'
		);
		expect(fotosZusammenfassung(menge('F1', 'F3', 'F4', 'F5'))).toBe(
			'Pfarrblatt, Website, Social Media · ohne Vorname'
		);
	});
});

describe('fotosMarke (Leitung, lesend)', () => {
	it('„Fotos: keine“ bzw. „Fotos: “ mit der Zusammenfassung', () => {
		expect(fotosMarke(menge())).toBe('Fotos: keine');
		expect(fotosMarke(menge('F1'))).toBe('Fotos: Nur fotografieren, nicht zeigen');
		expect(fotosMarke(menge('F1', 'F2', 'F3'))).toBe('Fotos: Galerie, Pfarrblatt · ohne Vorname');
	});
});

describe('darfInAlbum (Spez. D2 §2)', () => {
	const mit = (...p: FotoPunkt[]) => {
		const lena = kind('k-lena');
		lena.einwilligung.fotoSeiten = { eltern: seite(p) };
		return lena;
	};

	it('„Nur wer dabei war“ braucht F2', () => {
		expect(darfInAlbum(mit('F1', 'F2'), 'teilnehmende', TAG)).toBe(true);
		expect(darfInAlbum(mit('F1'), 'teilnehmende', TAG)).toBe(false);
	});

	it('„Alle Familien der Jungschar“ braucht F7', () => {
		expect(darfInAlbum(mit('F1', 'F2', 'F7'), 'jungschar', TAG)).toBe(true);
		expect(darfInAlbum(mit('F1', 'F2'), 'jungschar', TAG)).toBe(false);
	});

	it('„Öffentlich“ braucht F4', () => {
		expect(darfInAlbum(mit('F1', 'F4'), 'oeffentlich', TAG)).toBe(true);
		expect(darfInAlbum(mit('F1', 'F2', 'F7', 'F3', 'F5'), 'oeffentlich', TAG)).toBe(false);
	});

	it('nur wirksame Zustimmung zählt (14–17: beide Seiten)', () => {
		const sophie = kind('k-sophie');
		sophie.einwilligung.fotoSeiten = {
			eltern: seite(['F1', 'F2', 'F7']),
			selbst: seite(['F1', 'F2'])
		};
		expect(darfInAlbum(sophie, 'teilnehmende', TAG)).toBe(true);
		expect(darfInAlbum(sophie, 'jungschar', TAG)).toBe(false);
	});
});

describe('fotoSeiteSetzen (Widerruf einzelner Punkte)', () => {
	it('erste Wahl: alle Punkte mit Datum, Herkunft, bereinigt', () => {
		const r = fotoSeiteSetzen(undefined, ['F1', 'F7', 'F3'], TAG, 'app');
		expect(r.geaendert).toBe(true);
		expect(r.widerrufen).toBe(false);
		expect(r.stand).toEqual({
			am: TAG,
			herkunft: 'app',
			punkte: { F1: { am: TAG }, F3: { am: TAG } }
		});
	});

	it('erste Wahl ohne Punkte ist auch eine Wahl („Keine Fotos“)', () => {
		const r = fotoSeiteSetzen(undefined, [], TAG, 'app');
		expect(r.geaendert).toBe(true);
		expect(r.stand).toEqual({ am: TAG, herkunft: 'app', punkte: {} });
	});

	it('Abwählen eines Punkts widerruft ihn mit Datum, der Rest bleibt', () => {
		const r = fotoSeiteSetzen(seite(['F1', 'F2', 'F3']), ['F1', 'F2'], TAG, 'app');
		expect(r.widerrufen).toBe(true);
		expect(r.stand.punkte).toEqual({
			F1: { am: '2026-09-01' },
			F2: { am: '2026-09-01' },
			F3: { am: '2026-09-01', widerrufenAm: TAG }
		});
		expect(r.stand.am).toBe(TAG);
	});

	it('Abwählen von F1 widerruft alles, was davon abhängt', () => {
		const r = fotoSeiteSetzen(
			seite(['F1', 'F2', 'F7', 'F4', 'F6']),
			['F2', 'F7', 'F4', 'F6'],
			TAG,
			'app'
		);
		expect(r.widerrufen).toBe(true);
		for (const p of ['F1', 'F2', 'F7', 'F4', 'F6'] as const)
			expect(r.stand.punkte[p]).toEqual({ am: '2026-09-01', widerrufenAm: TAG });
		expect(fotoSeitePunkte(r.stand).size).toBe(0);
	});

	it('erneut wählen: neues Datum, kein Widerruf mehr', () => {
		const vorher = seite(['F1', 'F2']);
		vorher.punkte.F3 = { am: '2026-09-01', widerrufenAm: '2026-10-01' };
		const r = fotoSeiteSetzen(vorher, ['F1', 'F2', 'F3'], TAG, 'app');
		expect(r.widerrufen).toBe(false);
		expect(r.stand.punkte.F3).toEqual({ am: TAG });
	});

	it('gleiche Wahl: keine Änderung, Datum bleibt', () => {
		const vorher = seite(['F1', 'F2']);
		const r = fotoSeiteSetzen(vorher, ['F2', 'F1'], TAG, 'app');
		expect(r.geaendert).toBe(false);
		expect(r.stand.am).toBe('2026-09-01');
	});

	it('ein Punkt ohne Voraussetzung wird nicht gespeichert (keine Änderung)', () => {
		const r = fotoSeiteSetzen(seite(['F1', 'F2']), ['F1', 'F2', 'F6'], TAG, 'app');
		expect(r.geaendert).toBe(false);
		expect(r.stand.punkte.F6).toBeUndefined();
	});
});

describe('fotoSeiteUebernehmen (Übernahme alter Daten, Spez. D2 §2)', () => {
	it('„Fotos ja“ wird F1 + F2 mit demselben Datum', () => {
		expect(fotoSeiteUebernehmen({ am: '2026-09-10' })).toEqual({
			am: '2026-09-10',
			herkunft: 'app',
			punkte: { F1: { am: '2026-09-10' }, F2: { am: '2026-09-10' } }
		});
	});

	it('widerrufen bleibt widerrufen, mit demselben Datum', () => {
		const s = fotoSeiteUebernehmen({ am: '2026-09-01', widerrufenAm: '2026-09-15' })!;
		expect(s.punkte).toEqual({
			F1: { am: '2026-09-01', widerrufenAm: '2026-09-15' },
			F2: { am: '2026-09-01', widerrufenAm: '2026-09-15' }
		});
		expect(fotoSeitePunkte(s).size).toBe(0);
	});

	it('Erlaubnis „Fotos: nein“ heißt keine Punkte (inhaltlich gleich wie bisher)', () => {
		expect(fotoSeiteUebernehmen({ am: '2026-09-01' }, { erlaubnisNein: true })).toEqual({
			am: '2026-09-01',
			herkunft: 'app',
			punkte: {}
		});
	});

	it('nichts eingewilligt: keine Seite; Herkunft Papier bleibt erhalten', () => {
		expect(fotoSeiteUebernehmen(undefined)).toBeUndefined();
		expect(fotoSeiteUebernehmen({ am: '2026-09-01' }, { herkunft: 'papier' })?.herkunft).toBe(
			'papier'
		);
	});
});

describe('Startdaten nach der Übernahme', () => {
	it('Lena: Eltern-Seite F1 + F2 → „Galerie“', () => {
		expect(fotosZusammenfassung(fotosWirksam(kind('k-lena'), TAG))).toBe('Galerie');
	});

	it('Anna Kraml hat feste Erlaubnisse mit „Fotos: ja“: Galerie', () => {
		expect(sortiert(fotosWirksam(kind('k-anna-k'), TAG))).toEqual(['F1', 'F2']);
	});

	it('Ben und Max hatten „Fotos: nein“: keine Fotos', () => {
		expect(fotosWirksam(kind('k-ben'), TAG).size).toBe(0);
		expect(fotosWirksam(kind('k-max'), TAG).size).toBe(0);
	});

	it('Sophie: beide Seiten F1 + F2; Elias: eigene Seite F1 + F2', () => {
		expect(sortiert(fotosWirksam(kind('k-sophie'), TAG))).toEqual(['F1', 'F2']);
		expect(sortiert(fotosWirksam(kind('k-elias'), TAG))).toEqual(['F1', 'F2']);
	});

	it('Jonas, Noah, Paul, Hannah: noch nichts gewählt', () => {
		for (const id of ['k-jonas', 'k-noah', 'k-paul', 'k-hannah'])
			expect(kind(id).einwilligung.fotoSeiten).toBeUndefined();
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
