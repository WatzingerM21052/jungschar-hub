import { beforeEach, describe, expect, it } from 'vitest';
import {
	codeEinloesen,
	demo,
	demoZuruecksetzen,
	einladungErneuern,
	einwilligen,
	fotosSetzen,
	kindBearbeiten,
	widerrufen
} from './zustand.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import {
	ohneElternKontoSetzen,
	papierErsetzen,
	papierHochladen,
	papierLoeschen,
	papierWiderrufen
} from './papierAktionen.svelte';
import { gesundheitGueltig } from '../verwaltung/einwilligung';
import { fotosWirksam } from '../verwaltung/fotos';
import type { FotoPunkt } from '../verwaltung/modell';
import { papierZustimmung, stammblattDurchLeitung } from '../verwaltung/papier';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

const datei = { name: 'erklaerung.pdf', typ: 'application/pdf', groesse: 1000 };

/** Design-Runde D2: eine Papier-Erklärung „Fotos“ mit F1 + F2 (früher „Fotos ja“). */
const F12: FotoPunkt[] = ['F1', 'F2'];
const wirksam = (id: string, tag: string) => [...fotosWirksam(kind(id), tag)].sort();
/** Die gültigen Punkte einer Seite, unabhängig vom Alter. */
const seite = (id: string, s: 'eltern' | 'selbst') => {
	const st = kind(id).einwilligung.fotoSeiten?.[s];
	return st
		? (Object.keys(st.punkte) as FotoPunkt[]).filter((p) => !st.punkte[p]?.widerrufenAm).sort()
		: undefined;
};

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('ohneElternKontoSetzen', () => {
	it('nur der Admin darf, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(ohneElternKontoSetzen('k-anna', true, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(ohneElternKontoSetzen('k-anna', true, '2026-10-20')).toBe(false);
		expect(kind('k-anna').ohneElternKonto).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('nur wenn das Kind keine Eltern hat; ändert sich nichts → false ohne Protokoll', () => {
		demo.ichId = 'p-johanna';
		expect(ohneElternKontoSetzen('k-lena', true, '2026-10-20')).toBe(false); // hat Eltern
		expect(ohneElternKontoSetzen('k-noah', true, '2026-10-20')).toBe(false); // schon gesetzt
		expect(ohneElternKontoSetzen('k-anna', false, '2026-10-20')).toBe(false); // schon aus
		expect(demo.protokoll).toHaveLength(0);
	});

	it('schaltet ein und aus, Protokoll in beiden Fällen, Papier-Nachweise bleiben', () => {
		demo.ichId = 'p-johanna';
		expect(ohneElternKontoSetzen('k-anna', true, '2026-10-20')).toBe(true);
		expect(kind('k-anna').ohneElternKonto).toEqual({ am: '2026-10-20', vonName: 'Johanna' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'ohne-elternkonto-gesetzt',
			kindId: 'k-anna'
		});

		const id = papierHochladen('k-anna', 'gesundheit', '2026-09-20', datei, '2026-10-21');
		expect(id).not.toBeNull();

		expect(ohneElternKontoSetzen('k-anna', false, '2026-10-22')).toBe(true);
		expect(kind('k-anna').ohneElternKonto).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'ohne-elternkonto-entfernt',
			kindId: 'k-anna'
		});
		expect(kind('k-anna').papier).toHaveLength(1); // Papier-Nachweise bleiben
	});
});

describe('papierHochladen', () => {
	it('setzt gesundheit (gültig) und fotos (Eltern-Seite mit den angekreuzten Punkten)', () => {
		demo.ichId = 'p-sarah'; // GL Wichtel
		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')
		).not.toBeNull();
		expect(gesundheitGueltig(kind('k-noah').einwilligung, '2026-10-20')).toBe(true);

		expect(
			papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', F12)
		).not.toBeNull();
		expect(wirksam('k-noah', '2026-10-20')).toEqual(['F1', 'F2']);
		expect(kind('k-noah').einwilligung.fotoSeiten?.eltern?.herkunft).toBe('papier');
	});

	it('Fotos (D2): Punkte bereinigt und im Nachweis, ohne F1 ergibt null, Protokoll ohne Punkte', () => {
		demo.ichId = 'p-sarah';
		expect(papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20')).toBeNull();
		expect(
			papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', ['F2', 'F4'])
		).toBeNull();
		expect(kind('k-noah').papier).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);

		const id = papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', [
			'F1',
			'F7',
			'F4',
			'F6'
		])!;
		expect(kind('k-noah').papier?.find((n) => n.id === id)?.fotoPunkte).toEqual(['F1', 'F4', 'F6']);
		expect(wirksam('k-noah', '2026-10-20')).toEqual(['F1', 'F4', 'F6']);
		expect(JSON.stringify(demo.protokoll)).not.toMatch(/F[1-7]/);
	});

	it('Kette 6 (D2): Kind ohne Eltern-Konto, Papier mit F1, F2 → gilt F1, F2 (Eltern-Seite, Papier)', () => {
		demo.ichId = 'p-sarah';
		papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', F12);
		expect(kind('k-noah').einwilligung.fotoSeiten).toEqual({
			eltern: {
				am: '2026-09-20',
				herkunft: 'papier',
				punkte: { F1: { am: '2026-09-20' }, F2: { am: '2026-09-20' } }
			}
		});
	});

	it('bei einem Kind mit Eltern-Konto ergibt null', () => {
		demo.ichId = 'p-johanna';
		expect(papierHochladen('k-lena', 'gesundheit', '2026-09-20', datei, '2026-10-20')).toBeNull();
		expect(kind('k-lena').papier).toBeUndefined();
	});

	it('Sarah (GL Wichtel) darf bei Noah hochladen, Katrin (Füchse) nicht', () => {
		demo.ichId = 'p-katrin';
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')).toBeNull();
		demo.ichId = 'p-sarah';
		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')
		).not.toBeNull();
	});

	it('eine fremde GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin'; // GL Füchse, nicht Wichtel
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')).toBeNull();
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')).toBeNull();
		expect(kind('k-noah').papier).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ungültiges Datum (Form oder nach dem Stichtag) oder eine fehlerhafte Datei ergibt null', () => {
		demo.ichId = 'p-sarah';
		expect(papierHochladen('k-noah', 'gesundheit', '20.09.2026', datei, '2026-10-20')).toBeNull();
		expect(papierHochladen('k-noah', 'gesundheit', '2026-10-21', datei, '2026-10-20')).toBeNull();
		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', { ...datei, groesse: 0 }, '2026-10-20')
		).toBeNull();
		expect(kind('k-noah').papier).toBeUndefined();
	});

	it('ein zweiter Upload zur selben Art lässt den alten als Beleg stehen, Zustimmung zeigt auf den neuen', () => {
		demo.ichId = 'p-sarah';
		const ersteId = papierHochladen('k-noah', 'gesundheit', '2026-09-01', datei, '2026-09-10')!;
		const zweiteId = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		expect(kind('k-noah').papier).toHaveLength(2);
		expect(kind('k-noah').papier?.some((n) => n.id === ersteId)).toBe(true);
		expect(papierZustimmung(kind('k-noah'), 'gesundheit')?.id).toBe(zweiteId);
		expect(kind('k-noah').einwilligung.gesundheit).toEqual({ am: '2026-09-20' });
	});

	it('überschreibt einen früheren Widerruf zur selben Art (neue Erklärung)', () => {
		demo.ichId = 'p-johanna';
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		kind('k-anna').einwilligung.fotoSeiten = {
			eltern: {
				am: '2026-08-15',
				herkunft: 'app',
				punkte: { F1: { am: '2026-08-01', widerrufenAm: '2026-08-15' } }
			}
		};
		expect(
			papierHochladen('k-anna', 'fotos', '2026-09-20', datei, '2026-10-20', F12)
		).not.toBeNull();
		expect(seite('k-anna', 'eltern')).toEqual(['F1', 'F2']);
	});
});

describe('papierErsetzen / papierLoeschen (Korrekturfrist)', () => {
	it('Katrin ersetzt/löscht den eigenen Upload in der Frist, ein fremder ergibt false', () => {
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		demo.ichId = 'p-katrin'; // GL Füchse
		const id = papierHochladen('k-anna', 'gesundheit', '2026-09-20', datei, '2026-10-01')!;
		demo.ichId = 'p-theresa'; // Verwaltung, lädt eine zweite Erklärung hoch
		const fremdeId = papierHochladen('k-anna', 'datenschutz', '2026-09-20', datei, '2026-10-01')!;

		demo.ichId = 'p-katrin';
		expect(papierLoeschen('k-anna', fremdeId, '2026-10-02')).toBe(false);
		expect(papierErsetzen('k-anna', id, '2026-09-21', datei, '2026-10-07')).toBe(true); // Tag 6
		expect(kind('k-anna').papier?.find((n) => n.id === id)?.datum).toBe('2026-09-21');
		expect(kind('k-anna').einwilligung.gesundheit).toEqual({ am: '2026-09-21' });
		expect(papierLoeschen('k-anna', id, '2026-10-07')).toBe(true);
	});

	it('nach Ablauf der Frist (Tag 7) darf die GL nicht mehr, die Verwaltung schon', () => {
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		demo.ichId = 'p-katrin';
		const id = papierHochladen('k-anna', 'gesundheit', '2026-09-20', datei, '2026-10-01')!;
		expect(papierErsetzen('k-anna', id, '2026-09-21', datei, '2026-10-08')).toBe(false); // Tag 7
		expect(papierLoeschen('k-anna', id, '2026-10-08')).toBe(false);
		demo.ichId = 'p-theresa';
		expect(papierLoeschen('k-anna', id, '2026-10-08')).toBe(true);
	});

	it('hochgeladenAm bleibt beim Ersetzen unverändert (die Frist läuft nicht neu)', () => {
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		demo.ichId = 'p-katrin';
		const id = papierHochladen('k-anna', 'gesundheit', '2026-09-20', datei, '2026-10-01')!;
		expect(papierErsetzen('k-anna', id, '2026-09-22', datei, '2026-10-06')).toBe(true);
		expect(kind('k-anna').papier?.find((n) => n.id === id)?.hochgeladenAm).toBe('2026-10-01');
	});

	it('papierErsetzen: eine fremde Person darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		demo.ichId = 'p-katrin'; // nicht die Hochladende, keine Verwaltung
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20')).toBe(false);
		expect(kind('k-noah').papier?.[0].datum).toBe('2026-09-20');
		expect(demo.protokoll).toHaveLength(1); // nur „papier-hochgeladen“
	});

	it('papierLoeschen: eine fremde Person darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		demo.ichId = 'p-katrin';
		expect(papierLoeschen('k-noah', id, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(papierLoeschen('k-noah', id, '2026-10-20')).toBe(false);
		expect(kind('k-noah').papier).toHaveLength(1);
		expect(demo.protokoll).toHaveLength(1);
	});

	it('Löschen entfernt die Zustimmung, Protokoll nennt keinen Dateinamen', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		demo.ichId = 'p-johanna';
		expect(papierLoeschen('k-noah', id, '2026-10-20')).toBe(true);
		expect(kind('k-noah').einwilligung.gesundheit).toBeUndefined();
		expect(kind('k-noah').einwilligung.papier?.gesundheit).toBeUndefined();
		expect(JSON.stringify(demo.protokoll)).not.toContain(datei.name);
	});

	it('ein älterer Nachweis derselben Art kommt nach dem Löschen nicht automatisch zurück', () => {
		demo.ichId = 'p-sarah';
		const ersteId = papierHochladen('k-noah', 'gesundheit', '2026-09-01', datei, '2026-09-10')!;
		const zweiteId = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		demo.ichId = 'p-johanna';
		expect(papierLoeschen('k-noah', zweiteId, '2026-10-20')).toBe(true);
		expect(kind('k-noah').einwilligung.gesundheit).toBeUndefined();
		expect(kind('k-noah').papier?.some((n) => n.id === ersteId)).toBe(true);
	});

	it('unbekannter Nachweis oder unbekanntes Kind ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(papierLoeschen('k-noah', 'gibt-es-nicht', '2026-10-20')).toBe(false);
		expect(papierLoeschen('gibt-es-nicht', 'pap-1', '2026-10-20')).toBe(false);
		expect(papierErsetzen('k-noah', 'gibt-es-nicht', '2026-09-20', datei, '2026-10-20')).toBe(
			false
		);
	});

	it('M6: löscht bei Elias (volljährig, eigenes Konto) die eigene Foto-Seite, nicht die der Eltern', () => {
		demo.ichId = 'p-theresa';
		const id = papierHochladen('k-elias', 'fotos', '2026-09-20', datei, '2026-10-20', F12)!;
		expect(papierLoeschen('k-elias', id, '2026-10-20')).toBe(true);
		expect(kind('k-elias').einwilligung.fotoSeiten?.selbst).toBeUndefined();
		expect(kind('k-elias').einwilligung.fotoSeiten?.eltern).toBeDefined();
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
	});

	it('Fotos (D2): papierErsetzen ersetzt auch die Punkte, ohne Punkte bleiben die alten', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', F12)!;
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20', ['F2'])).toBe(false);
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20', ['F1', 'F3'])).toBe(
			true
		);
		expect(wirksam('k-noah', '2026-10-20')).toEqual(['F1', 'F3']);
		expect(papierErsetzen('k-noah', id, '2026-09-22', datei, '2026-10-20')).toBe(true);
		expect(kind('k-noah').papier?.[0].fotoPunkte).toEqual(['F1', 'F3']);
		expect(kind('k-noah').einwilligung.fotoSeiten?.eltern?.am).toBe('2026-09-22');
	});
});

describe('Paket 5b Task 2: Recht „stammblatt“ (Wächter)', () => {
	const sarah = () => demo.personen.find((p) => p.id === 'p-sarah')!;

	it('papierHochladen: eine eingeschränkte GL darf nicht, ohne Einschränkung schon', () => {
		sarah().eingeschraenkt = ['stammblatt'];
		demo.ichId = 'p-sarah'; // GL Wichtel (Noahs Gruppe)
		expect(papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')).toBeNull();
		expect(kind('k-noah').papier).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);

		sarah().eingeschraenkt = undefined;
		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')
		).not.toBeNull();
	});

	it('papierErsetzen/papierLoeschen: eine eingeschränkte GL darf die eigene Datei nicht mehr, ohne Einschränkung schon', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;

		sarah().eingeschraenkt = ['stammblatt'];
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20')).toBe(false);
		expect(kind('k-noah').papier?.[0].datum).toBe('2026-09-20');
		expect(papierLoeschen('k-noah', id, '2026-10-20')).toBe(false);
		expect(kind('k-noah').papier).toHaveLength(1);

		sarah().eingeschraenkt = undefined;
		expect(papierErsetzen('k-noah', id, '2026-09-21', datei, '2026-10-20')).toBe(true);
		expect(papierLoeschen('k-noah', id, '2026-10-20')).toBe(true);
	});
});

describe('papierWiderrufen', () => {
	it('nur die Verwaltung darf, eine GL nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-sarah';
		papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20');
		demo.ichId = 'p-katrin'; // GL
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-21')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-21')).toBe(false);
		expect(kind('k-noah').einwilligung.gesundheit?.widerrufenAm).toBeUndefined();
		expect(demo.protokoll).toHaveLength(1); // nur „papier-hochgeladen“
	});

	it('ohne Papier-Zustimmung zu dieser Art ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-21')).toBe(false);
	});

	it('Gesundheit: wirksamAb wie bei widerrufen, Fotos: sofort', () => {
		demo.ichId = 'p-sarah';
		papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20');
		papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', F12);
		demo.ichId = 'p-johanna';
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-21')).toBe(true);
		expect(kind('k-noah').einwilligung.gesundheit?.widerrufenAm).toBe('2026-10-21');
		expect(kind('k-noah').einwilligung.gesundheit?.wirksamAb).toBeDefined();
		expect(kind('k-noah').einwilligung.papier?.gesundheit).toBeUndefined();

		expect(papierWiderrufen('k-noah', 'fotos', '2026-10-21')).toBe(true);
		// D2: alle Punkte der Seite sind widerrufen, mit Datum.
		const punkte = kind('k-noah').einwilligung.fotoSeiten?.eltern?.punkte;
		expect(punkte?.F1?.widerrufenAm).toBe('2026-10-21');
		expect(punkte?.F2?.widerrufenAm).toBe('2026-10-21');
		expect(wirksam('k-noah', '2026-10-21')).toEqual([]);
		expect(kind('k-noah').einwilligung.letzterWiderruf?.fotos).toBe('2026-10-21');
		expect(kind('k-noah').einwilligung.papier?.fotos).toBeUndefined();
		expect(demo.protokoll.filter((p) => p.aktion === 'papier-widerrufen')).toHaveLength(2);
	});

	it('ein bereits widerrufener Nachweis lässt sich nicht zweimal widerrufen, auch nicht wenn der Zeiger erneut gesetzt wäre', () => {
		demo.ichId = 'p-sarah';
		papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20');
		demo.ichId = 'p-johanna';
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-21')).toBe(true);
		const wirksamAbVorher = kind('k-noah').einwilligung.gesundheit?.wirksamAb;

		// Die Guard-Prüfung steht für sich (nicht nur über das Fehlen von
		// `papier.gesundheit`): selbst wenn der Zeiger wieder gesetzt wäre, darf
		// ein zweiter Widerruf nichts mehr ändern.
		kind('k-noah').einwilligung.papier = { gesundheit: 'pap-irgendwas' };
		expect(papierWiderrufen('k-noah', 'gesundheit', '2026-10-25')).toBe(false);
		expect(kind('k-noah').einwilligung.gesundheit?.wirksamAb).toBe(wirksamAbVorher);
	});

	it('Paket 5d: markiert den Nachweis mit widerrufen = { am, von: "papier" }', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-20', F12)!;
		demo.ichId = 'p-johanna';
		expect(papierWiderrufen('k-noah', 'fotos', '2026-10-21')).toBe(true);
		expect(kind('k-noah').papier?.find((n) => n.id === id)?.widerrufen).toEqual({
			am: '2026-10-21',
			von: 'papier'
		});
	});

	it('M6: bei Elias (volljährig, eigenes Konto) widerruft die Verwaltung die eigene Seite, nicht die der Eltern', () => {
		demo.ichId = 'p-theresa';
		const id = papierHochladen('k-elias', 'fotos', '2026-09-20', datei, '2026-10-20', F12)!;
		expect(papierWiderrufen('k-elias', 'fotos', '2026-10-21')).toBe(true);
		expect(seite('k-elias', 'selbst')).toEqual([]);
		expect(seite('k-elias', 'eltern')).toEqual(['F1', 'F2']);
		expect(kind('k-elias').einwilligung.letzterWiderruf?.fotosSelbst).toBe('2026-10-21');
		expect(kind('k-elias').papier?.find((n) => n.id === id)?.widerrufen).toEqual({
			am: '2026-10-21',
			von: 'papier'
		});
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(wirksam('k-elias', '2026-10-22')).toEqual([]);
		// Der Zeiger `einwilligung.papier.fotos` ist jetzt weg: ein zweiter
		// Papier-Widerruf findet keinen Nachweis mehr und ändert nichts.
		expect(papierWiderrufen('k-elias', 'fotos', '2026-10-22')).toBe(false);
	});
});

describe('Paket 5d: Schutzregel nach einem Widerruf (für alle, auch Erwachsene)', () => {
	it('papierHochladen: eine Erklärung am oder vor dem Widerruf ergibt null, danach geht es wieder', () => {
		demo.ichId = 'p-johanna';
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		// I1: `letzterWiderruf` steht wie nach einem echten Widerruf, nicht nur `widerrufenAm`.
		kind('k-anna').einwilligung.fotoSeiten = {
			eltern: {
				am: '2026-10-01',
				herkunft: 'app',
				punkte: { F1: { am: '2026-09-01', widerrufenAm: '2026-10-01' } }
			}
		};
		kind('k-anna').einwilligung.letzterWiderruf = { fotos: '2026-10-01' };
		expect(papierHochladen('k-anna', 'fotos', '2026-09-30', datei, '2026-10-05', F12)).toBeNull();
		expect(kind('k-anna').papier).toBeUndefined();
		expect(
			papierHochladen('k-anna', 'fotos', '2026-10-02', datei, '2026-10-05', F12)
		).not.toBeNull();
		expect(seite('k-anna', 'eltern')).toEqual(['F1', 'F2']);
		expect(kind('k-anna').einwilligung.fotoSeiten?.eltern?.am).toBe('2026-10-02');
	});

	it('papierErsetzen: ein neues Datum am oder vor dem Widerruf der Zustimmung ergibt false', () => {
		demo.ichId = 'p-johanna';
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		const id = papierHochladen('k-anna', 'gesundheit', '2026-09-05', datei, '2026-09-10')!;
		kind('k-anna').einwilligung.gesundheit = { am: '2026-09-05', widerrufenAm: '2026-10-01' };
		kind('k-anna').einwilligung.letzterWiderruf = { gesundheit: '2026-10-01' };
		expect(papierErsetzen('k-anna', id, '2026-09-30', datei, '2026-10-05')).toBe(false);
		expect(kind('k-anna').papier?.find((n) => n.id === id)?.datum).toBe('2026-09-05');
	});

	it('I1: Widerruf → späteres Papier angenommen → papierErsetzen/papierHochladen auf ein früheres Datum bleiben abgelehnt', () => {
		demo.ichId = 'p-johanna';
		kind('k-anna').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		const ersteId = papierHochladen('k-anna', 'gesundheit', '2026-08-01', datei, '2026-08-05')!;
		// Widerruf am 01.10.
		kind('k-anna').einwilligung.gesundheit = { am: '2026-08-01', widerrufenAm: '2026-10-01' };
		kind('k-anna').einwilligung.letzterWiderruf = { gesundheit: '2026-10-01' };
		kind('k-anna').einwilligung.papier!.gesundheit = undefined;
		// Ein späteres Papier (05.10.) wird angenommen, `widerrufenAm` verschwindet damit.
		const zweiteId = papierHochladen('k-anna', 'gesundheit', '2026-10-05', datei, '2026-10-06')!;
		expect(kind('k-anna').einwilligung.gesundheit).toEqual({ am: '2026-10-05' });
		// Ein papierErsetzen des neuen Nachweises auf ein Datum vor dem Widerruf bleibt abgelehnt.
		expect(papierErsetzen('k-anna', zweiteId, '2026-09-25', datei, '2026-10-07')).toBe(false);
		// Ein weiteres papierHochladen mit einem früheren Datum bleibt ebenfalls abgelehnt.
		expect(papierHochladen('k-anna', 'gesundheit', '2026-09-20', datei, '2026-10-07')).toBeNull();
		expect(kind('k-anna').einwilligung.gesundheit).toEqual({ am: '2026-10-05' });
		expect(kind('k-anna').papier).toHaveLength(2);
		expect(kind('k-anna').papier?.some((n) => n.id === ersteId)).toBe(true);
	});

	it('I1: Zustimmung in der App → Widerruf in der App → ein früheres Papier bleibt abgelehnt', () => {
		// Elias hat ein eigenes Konto (volljährig, ohne Eltern): die Zustimmung
		// und der Widerruf laufen hier über die App, nicht über Papier.
		const elias = kind('k-elias');
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(einwilligen('k-elias', 'gesundheit', '2026-09-15')).toBe(true);
		expect(widerrufen('k-elias', 'gesundheit', '2026-10-01', [])).toEqual({
			wirksamAb: '2026-10-01'
		});
		expect(elias.einwilligung.letzterWiderruf?.gesundheit).toBe('2026-10-01');

		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa'; // Verwaltung: Minis ist keine Verwaltungsgruppe einer GL
		expect(papierHochladen('k-elias', 'gesundheit', '2026-09-20', datei, '2026-10-05')).toBeNull();
		expect(elias.papier).toBeUndefined();
	});

	it('M6: Elias (volljähriges Mitglied) wählt in der App alles ab, der Papier-Nachweis bleibt mit von === "selbst"', () => {
		// Ein volljähriges Mitglied ändert immer die eigene Seite (D2: `fotosSetzen`).
		demo.ichId = 'p-theresa'; // Verwaltung: Minis ist keine Verwaltungsgruppe einer GL
		const id = papierHochladen('k-elias', 'fotos', '2026-09-20', datei, '2026-10-20', F12)!;
		expect(seite('k-elias', 'selbst')).toEqual(['F1', 'F2']);
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(fotosSetzen('k-elias', 'selbst', [], '2026-10-21')).not.toBeNull();
		expect(kind('k-elias').papier?.find((n) => n.id === id)?.widerrufen).toEqual({
			am: '2026-10-21',
			von: 'selbst'
		});
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(wirksam('k-elias', '2026-10-22')).toEqual([]);
		// Kette 7: Nach dem Widerruf zählt ein älter datiertes Papier nicht mehr.
		demo.rolle = 'leitung';
		expect(papierHochladen('k-elias', 'fotos', '2026-10-20', datei, '2026-10-22', F12)).toBeNull();
		expect(
			papierHochladen('k-elias', 'fotos', '2026-10-22', datei, '2026-10-22', F12)
		).not.toBeNull();
	});

	it('M6-Nachtrag: eine neue Wahl in der App räumt den alten Papier-Zeiger ab, papierLoeschen rührt sie nicht mehr an', () => {
		demo.ichId = 'p-theresa';
		const alteId = papierHochladen('k-elias', 'fotos', '2026-09-20', datei, '2026-10-01', F12)!;
		expect(kind('k-elias').einwilligung.papier?.fotos).toBe(alteId);

		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(fotosSetzen('k-elias', 'selbst', ['F1', 'F2', 'F3'], '2026-10-15')).not.toBeNull();
		// Der Zeiger auf das alte Papier ist jetzt weg, sonst würde ein späteres
		// Löschen/Widerrufen des alten Papiers die neue App-Zustimmung mitreißen.
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(seite('k-elias', 'selbst')).toEqual(['F1', 'F2', 'F3']);

		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
		expect(papierLoeschen('k-elias', alteId, '2026-10-16')).toBe(true);
		expect(seite('k-elias', 'selbst')).toEqual(['F1', 'F2', 'F3']);
		expect(wirksam('k-elias', '2026-10-16')).toEqual(['F1', 'F2', 'F3']);
	});

	it('M6-Nachtrag: eine neue Wahl in der App räumt den Zeiger ab, ein späteres papierWiderrufen des alten Papiers findet keinen Nachweis mehr', () => {
		demo.ichId = 'p-theresa';
		papierHochladen('k-elias', 'fotos', '2026-09-20', datei, '2026-10-01', F12);

		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(fotosSetzen('k-elias', 'selbst', ['F1', 'F2', 'F4'], '2026-10-15')).not.toBeNull();

		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
		expect(papierWiderrufen('k-elias', 'fotos', '2026-10-16')).toBe(false);
		expect(wirksam('k-elias', '2026-10-16')).toEqual(['F1', 'F2', 'F4']);
	});

	it('zum Vergleich: bei einem minderjährigen Mitglied rührt die eigene Foto-Seite den Papier-Zeiger der Eltern-Seite nicht an', () => {
		demo.ichId = 'p-johanna';
		const anna = kind('k-anna');
		anna.ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		anna.selbst = 'k-anna-test';
		anna.geburtsdatum = '2012-01-01'; // 14 am Stichtag, nicht `mitgliedEntscheidetSelbst`
		demo.konten.push({ id: 'k-anna-test', name: 'Anna Test', art: 'mitglied' });
		const id = papierHochladen('k-anna', 'fotos', '2026-09-20', datei, '2026-10-01', F12)!;
		// M6 greift nicht (minderjährig): Papier setzt die Eltern-Seite, nicht die eigene.
		expect(seite('k-anna', 'eltern')).toEqual(['F1', 'F2']);
		expect(anna.einwilligung.fotoSeiten?.selbst).toBeUndefined();

		demo.rolle = 'jugend';
		demo.kontoId = 'k-anna-test';
		expect(fotosSetzen('k-anna', 'selbst', ['F1'], '2026-10-05')).not.toBeNull();
		// 14–17: es gilt, was beide gewählt haben.
		expect(wirksam('k-anna', '2026-10-05')).toEqual(['F1']);
		// Das eigene Veto ist unabhängig von der Eltern-/Papier-Zustimmung: der
		// Zeiger auf das Papier bleibt stehen.
		expect(anna.einwilligung.papier?.fotos).toBe(id);
	});

	it('Eltern wählen eine Papier-Zustimmung in der App ab: Nachweis bleibt mit von === "eltern"', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'fotos', '2026-09-20', datei, '2026-10-01', F12)!;
		const code = einladungErneuern('k-noah', '2026-10-01')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(codeEinloesen(code, '2026-10-01')).toEqual({ art: 'einladung', kindId: 'k-noah' });
		expect(fotosSetzen('k-noah', 'eltern', ['F1'], '2026-10-21')).not.toBeNull();
		expect(kind('k-noah').papier?.find((n) => n.id === id)?.widerrufen).toEqual({
			am: '2026-10-21',
			von: 'eltern'
		});
	});
});

describe('kindBearbeiten: neuer Leitungsweg ohne Eltern-Konto', () => {
	it('Sarah (GL Wichtel) darf bei Noah die Abholung setzen, aber keine Einwilligung', () => {
		demo.ichId = 'p-sarah';
		expect(
			kindBearbeiten(
				'k-noah',
				{ abholung: [{ name: 'Johanna Steiner', beziehung: 'Mama', telefon: '0000 000 00 90' }] },
				'2026-10-20'
			)
		).toBe(true);
		expect(kind('k-noah').abholung).toHaveLength(1);
		expect(einwilligen('k-noah', 'gesundheit', '2026-10-20')).toBe(false);
	});

	it('Sarah bei Lena (Eltern-Konto): false', () => {
		demo.ichId = 'p-sarah';
		expect(kindBearbeiten('k-lena', { tshirt: '150' }, '2026-10-20')).toBe(false);
	});

	it('eine fremde GL (Katrin, Füchse) darf bei Noah nicht', () => {
		demo.ichId = 'p-katrin';
		expect(kindBearbeiten('k-noah', { tshirt: '110' }, '2026-10-20')).toBe(false);
	});

	it('die Verwaltung darf immer, auch ohne eigene Gruppe mit dem Kind', () => {
		demo.ichId = 'p-theresa';
		expect(kindBearbeiten('k-noah', { tshirt: '110' }, '2026-10-20')).toBe(true);
	});

	it('die Notfallkarte braucht weiter die gültige Gesundheits-Einwilligung, die über Papier kommt', () => {
		demo.ichId = 'p-sarah';
		const notfall = {
			kontakte: [{ name: 'Johanna Steiner', beziehung: 'Mama', telefon: '0000 000 00 90' }],
			allergene: []
		};
		// Noch keine Papier-Erklärung zur Gesundheit: keine gültige Einwilligung.
		expect(kindBearbeiten('k-noah', { notfall }, '2026-10-20')).toBe(false);

		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')
		).not.toBeNull();

		expect(kindBearbeiten('k-noah', { notfall }, '2026-10-20')).toBe(true);
		expect(kind('k-noah').notfall.kontakte).toHaveLength(1);
	});
});

describe('Zustandsketten (Querschnitt)', () => {
	it('Z1: Papier-Einwilligung Gesundheit → Elternteil löst Einladung ein', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20');
		expect(id).not.toBeNull();
		expect(gesundheitGueltig(kind('k-noah').einwilligung, '2026-10-20')).toBe(true);
		expect(stammblattDurchLeitung(kind('k-noah'))).toBe(true);

		// Ein echter Einladungs-Link (wie bei jedem anderen Kind, Spez. §4.1),
		// kein simulierter Zwischenschritt: Sarah erzeugt ihn, die Eltern lösen ihn ein.
		const code = einladungErneuern('k-noah', '2026-10-20')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(codeEinloesen(code, '2026-10-20')).toEqual({ art: 'einladung', kindId: 'k-noah' });

		expect(stammblattDurchLeitung(kind('k-noah'))).toBe(false); // eltern.length > 0 jetzt

		// Die GL darf das Stammblatt tatsächlich nicht mehr bearbeiten.
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		expect(kindBearbeiten('k-noah', { tshirt: '116' }, '2026-10-20')).toBe(false);

		// Gesamt-Review F4: Mit dem Eltern-Beitritt verschwindet die Marke „Ohne
		// Eltern-Konto“, protokolliert vor dem Entfernen.
		expect(kind('k-noah').ohneElternKonto).toBeUndefined();
		const aktionen = demo.protokoll.map((e) => e.aktion);
		expect(aktionen.slice(-2)).toEqual(['ohne-elternkonto-entfernt', 'einladung-eingeloest']);

		expect(gesundheitGueltig(kind('k-noah').einwilligung, '2026-10-20')).toBe(true); // bleibt gültig
		expect(papierZustimmung(kind('k-noah'), 'gesundheit')).toMatchObject({
			id,
			datum: '2026-09-20'
		});

		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const ergebnis = widerrufen('k-noah', 'gesundheit', '2026-10-20', demo.termine);
		expect(ergebnis).not.toBe(false); // die Eltern können widerrufen
		expect(kind('k-noah').einwilligung.papier?.gesundheit).toBeUndefined();
	});

	it('Z2: Papier-Nachweis löschen nach Eltern-Einwilligung zum selben Punkt', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		const code = einladungErneuern('k-noah', '2026-10-20')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(codeEinloesen(code, '2026-10-20')).toEqual({ art: 'einladung', kindId: 'k-noah' });

		expect(einwilligen('k-noah', 'gesundheit', '2026-10-21')).toBe(true);
		expect(kind('k-noah').einwilligung.papier?.gesundheit).toBeUndefined();

		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna'; // Verwaltung, darf immer
		expect(papierLoeschen('k-noah', id, '2026-10-22')).toBe(true);

		// Die Einwilligung der Eltern bleibt: papier[art] wurde schon vorher entfernt.
		expect(gesundheitGueltig(kind('k-noah').einwilligung, '2026-10-22')).toBe(true);
		expect(kind('k-noah').einwilligung.gesundheit?.am).toBe('2026-10-21');
	});

	it('Z3: Kind mit Papier-Nachweisen löschen → wiederherstellen', () => {
		demo.ichId = 'p-sarah';
		const id = papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-20')!;
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-noah', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);

		const noah = kind('k-noah');
		expect(noah.papier).toHaveLength(1);
		expect(noah.papier?.[0].id).toBe(id);
		expect(noah.einwilligung.papier).toEqual({ gesundheit: id });
	});
});
