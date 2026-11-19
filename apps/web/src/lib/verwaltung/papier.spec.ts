import { describe, expect, it } from 'vitest';
import { tagPlus } from '../leitung';
import {
	PAPIER_KORREKTUR_TAGE,
	PAPIER_MAX_BYTES,
	PAPIER_TYPEN,
	papierDarfVerwalten,
	papierDateiFehler,
	papierErlaubt,
	papierFotoSeite,
	papierVorWiderruf,
	papierZustimmung,
	stammblattDurchLeitung,
	typAusDatei
} from './papier';
import type { Kind, PapierNachweis, Person } from './modell';

const basisKind = (teil: Partial<Kind> = {}): Kind => ({
	id: 'k-test',
	vorname: 'Test',
	nachname: 'Kind',
	gruppen: ['wichtel'],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [],
	einwilligung: {},
	...teil
});

const gl: Person = { id: 'p-katrin', name: 'Katrin', stufe: 'gl' };
const verantwortlich: Person = { id: 'p-theresa', name: 'Theresa', stufe: 'verantwortlich' };

const nachweis = (teil: Partial<PapierNachweis> = {}): PapierNachweis => ({
	id: 'pap-1',
	art: 'gesundheit',
	datum: '2026-09-20',
	hochgeladenAm: '2026-10-01',
	vonId: 'p-katrin',
	vonName: 'Katrin',
	dateiName: 'erklaerung.pdf',
	dateiTyp: 'application/pdf',
	groesse: 1000,
	...teil
});

describe('stammblattDurchLeitung', () => {
	it('ohne Eltern-Konto, ohne Eltern, ohne eigenes Konto: die Leitung pflegt das Stammblatt', () => {
		const kind = basisKind({ ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' } });
		expect(stammblattDurchLeitung(kind)).toBe(true);
	});

	it('ohne das Feld „ohne Eltern-Konto“: nicht die Leitung', () => {
		expect(stammblattDurchLeitung(basisKind())).toBe(false);
	});

	it('sobald ein Elternteil dazukommt, übernehmen diese', () => {
		const kind = basisKind({
			ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' },
			eltern: ['k-familie-berger']
		});
		expect(stammblattDurchLeitung(kind)).toBe(false);
	});

	it('mit eigenem Konto übernimmt das Kind selbst', () => {
		const kind = basisKind({
			ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' },
			selbst: 'k-test'
		});
		expect(stammblattDurchLeitung(kind)).toBe(false);
	});
});

describe('papierErlaubt', () => {
	it('ohne Eltern-Konto: Papier ersetzt die Eltern-Zustimmung', () => {
		const kind = basisKind({ ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' } });
		expect(papierErlaubt(kind)).toBe(true);
	});

	it('Jugendliche mit eigenem Konto ohne Eltern-Konto: auch erlaubt (Spez. §4.3)', () => {
		const kind = basisKind({ selbst: 'k-test' });
		expect(papierErlaubt(kind)).toBe(true);
	});

	it('mit Eltern-Konto: nicht erlaubt', () => {
		const kind = basisKind({
			ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' },
			eltern: ['k-familie-berger']
		});
		expect(papierErlaubt(kind)).toBe(false);
	});

	it('weder ohne Eltern-Konto noch mit eigenem Konto: nicht erlaubt', () => {
		expect(papierErlaubt(basisKind())).toBe(false);
	});

	it('Paket 5d (hebt Fix L3 auf): auch ein volljähriges Mitglied mit eigenem Konto darf wieder Papier, solange keine Eltern verbunden sind', () => {
		const kind = basisKind({ selbst: 'k-test', geburtsdatum: '2000-01-01' });
		expect(papierErlaubt(kind)).toBe(true);
	});

	it('ein minderjähriges Mitglied mit eigenem Konto bleibt erlaubt', () => {
		const kind = basisKind({ selbst: 'k-test', geburtsdatum: '2012-01-01' });
		expect(papierErlaubt(kind)).toBe(true);
	});
});

describe('papierVorWiderruf', () => {
	it('datenschutz hat keinen Widerruf: immer undefined', () => {
		const kind = basisKind({ einwilligung: { datenschutz: '2026-09-01' } });
		expect(papierVorWiderruf(kind, 'datenschutz', '2026-09-01', '2026-10-18')).toBeUndefined();
	});

	it('ohne Widerruf: undefined', () => {
		const kind = basisKind({ einwilligung: { gesundheit: { am: '2026-09-01' } } });
		expect(papierVorWiderruf(kind, 'gesundheit', '2026-09-30', '2026-10-18')).toBeUndefined();
	});

	it('Erklärung am oder vor dem letzten Widerruf: liefert das Widerrufsdatum', () => {
		const kind = basisKind({
			einwilligung: {
				gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-01' },
				letzterWiderruf: { gesundheit: '2026-10-01' }
			}
		});
		expect(papierVorWiderruf(kind, 'gesundheit', '2026-09-30', '2026-10-18')).toBe('2026-10-01');
		expect(papierVorWiderruf(kind, 'gesundheit', '2026-10-01', '2026-10-18')).toBe('2026-10-01');
	});

	it('Erklärung nach dem letzten Widerruf: undefined', () => {
		const kind = basisKind({
			einwilligung: {
				fotoSeiten: {
					eltern: {
						am: '2026-10-01',
						herkunft: 'app',
						punkte: { F1: { am: '2026-09-01', widerrufenAm: '2026-10-01' } }
					}
				},
				letzterWiderruf: { fotos: '2026-10-01' }
			}
		});
		expect(papierVorWiderruf(kind, 'fotos', '2026-10-02', '2026-10-18')).toBeUndefined();
	});

	it('I1: bleibt maßgeblich, auch wenn eine erneute Zustimmung `widerrufenAm` schon entfernt hat', () => {
		const kind = basisKind({
			einwilligung: {
				// erneut eingewilligt, kein widerrufenAm mehr
				fotoSeiten: {
					eltern: { am: '2026-10-05', herkunft: 'app', punkte: { F1: { am: '2026-10-05' } } }
				},
				letzterWiderruf: { fotos: '2026-10-01' }
			}
		});
		expect(papierVorWiderruf(kind, 'fotos', '2026-09-25', '2026-10-18')).toBe('2026-10-01');
		expect(papierVorWiderruf(kind, 'fotos', '2026-10-02', '2026-10-18')).toBeUndefined();
	});

	it('M6: bei einem volljährigen Mitglied mit eigenem Konto prüft „Fotos“ gegen die eigene Seite (fotosSelbst)', () => {
		const kind = basisKind({
			selbst: 'k-test',
			geburtsdatum: '2000-01-01',
			einwilligung: { letzterWiderruf: { fotosSelbst: '2026-10-01' } }
		});
		expect(papierVorWiderruf(kind, 'fotos', '2026-09-30', '2026-10-18')).toBe('2026-10-01');
	});

	it('M6: ein minderjähriges Mitglied bleibt bei der Eltern-Seite (fotos), auch wenn die eigene einen Widerruf hätte', () => {
		const kind = basisKind({
			selbst: 'k-test',
			geburtsdatum: '2012-01-01',
			einwilligung: { letzterWiderruf: { fotosSelbst: '2026-10-01' } }
		});
		expect(papierVorWiderruf(kind, 'fotos', '2026-09-30', '2026-10-18')).toBeUndefined();
	});
});

describe('papierFotoSeite (Design-Runde D2)', () => {
	it('volljährig mit eigenem Konto: die eigene Seite, sonst die der Eltern', () => {
		expect(
			papierFotoSeite(basisKind({ selbst: 'k-test', geburtsdatum: '2000-01-01' }), '2026-10-18')
		).toBe('selbst');
		expect(
			papierFotoSeite(basisKind({ selbst: 'k-test', geburtsdatum: '2012-01-01' }), '2026-10-18')
		).toBe('eltern');
		expect(papierFotoSeite(basisKind({ geburtsdatum: '2000-01-01' }), '2026-10-18')).toBe('eltern');
	});
});

describe('papierDarfVerwalten', () => {
	it('die Verwaltung darf immer, egal wie lange der Upload zurückliegt', () => {
		const n = nachweis({ vonId: 'p-katrin', hochgeladenAm: '2026-01-01' });
		expect(papierDarfVerwalten(n, verantwortlich, '2026-10-20')).toBe(true);
	});

	it('wer hochgeladen hat, darf 7 Tage lang: Tag 6 ja, Tag 7 nein', () => {
		const n = nachweis({ vonId: gl.id, hochgeladenAm: '2026-10-01' });
		const tag6 = tagPlus(n.hochgeladenAm, PAPIER_KORREKTUR_TAGE - 1);
		const tag7 = tagPlus(n.hochgeladenAm, PAPIER_KORREKTUR_TAGE);
		expect(papierDarfVerwalten(n, gl, tag6)).toBe(true);
		expect(papierDarfVerwalten(n, gl, tag7)).toBe(false);
	});

	it('eine andere GL darf nie, auch nicht innerhalb der Frist', () => {
		const n = nachweis({ vonId: 'p-katrin', hochgeladenAm: '2026-10-01' });
		const andere: Person = { id: 'p-sarah', name: 'Sarah', stufe: 'gl' };
		expect(papierDarfVerwalten(n, andere, '2026-10-02')).toBe(false);
	});
});

describe('papierDateiFehler', () => {
	it('leerer Name', () => {
		expect(papierDateiFehler({ name: '', typ: 'application/pdf', groesse: 100 })).toBe(
			'Bitte eine Datei wählen.'
		);
	});

	it('nicht erlaubter Dateityp', () => {
		expect(papierDateiFehler({ name: 'a.txt', typ: 'text/plain', groesse: 100 })).toBe(
			'Bitte ein PDF oder Foto (JPG, PNG, HEIC) wählen.'
		);
	});

	it('jeder erlaubte Dateityp ist ok (ohne weitere Fehler)', () => {
		for (const typ of PAPIER_TYPEN) {
			expect(papierDateiFehler({ name: 'a', typ, groesse: 100 })).toBeUndefined();
		}
	});

	it('größer als 10 MB', () => {
		expect(
			papierDateiFehler({ name: 'a.pdf', typ: 'application/pdf', groesse: PAPIER_MAX_BYTES + 1 })
		).toBe('Die Datei ist größer als 10 MB.');
	});

	it('genau 10 MB ist noch ok', () => {
		expect(
			papierDateiFehler({ name: 'a.pdf', typ: 'application/pdf', groesse: PAPIER_MAX_BYTES })
		).toBeUndefined();
	});

	it('leere Datei (0 Byte)', () => {
		expect(papierDateiFehler({ name: 'a.pdf', typ: 'application/pdf', groesse: 0 })).toBe(
			'Die Datei ist leer.'
		);
	});
});

describe('papierZustimmung', () => {
	it('zeigt den Nachweis, aus dem die Zustimmung gerade kommt', () => {
		const n = nachweis({ id: 'pap-1', art: 'gesundheit' });
		const kind = basisKind({
			papier: [n],
			einwilligung: { papier: { gesundheit: 'pap-1' } }
		});
		expect(papierZustimmung(kind, 'gesundheit')).toEqual(n);
	});

	it('ohne Eintrag in einwilligung.papier: undefined', () => {
		expect(papierZustimmung(basisKind(), 'gesundheit')).toBeUndefined();
	});

	it('zeigt auf einen inzwischen entfernten Nachweis: undefined', () => {
		const kind = basisKind({ papier: [], einwilligung: { papier: { gesundheit: 'pap-weg' } } });
		expect(papierZustimmung(kind, 'gesundheit')).toBeUndefined();
	});
});

describe('typAusDatei (P9f2a: gemeinsam mit dem Extra-Dienst-Anhang)', () => {
	it('nimmt den Typ der Datei, sonst die Endung (HEIC ohne Typ)', () => {
		expect(typAusDatei(new File(['x'], 'parte.pdf', { type: 'application/pdf' }))).toBe(
			'application/pdf'
		);
		expect(typAusDatei(new File(['x'], 'Foto.HEIC'))).toBe('image/heic');
		expect(typAusDatei(new File(['x'], 'bild.jpeg'))).toBe('image/jpeg');
		expect(typAusDatei(new File(['x'], 'liste.txt'))).toBe('');
	});
});
