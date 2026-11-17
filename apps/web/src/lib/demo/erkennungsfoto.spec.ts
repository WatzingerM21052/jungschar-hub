import { beforeEach, describe, expect, it } from 'vitest';
import {
	demo,
	demoZuruecksetzen,
	erkennungSetzen,
	erkennungsFotoLoeschen,
	erkennungsFotoSetzen
} from './zustand.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import { erkennungWirksam } from '../verwaltung/erkennungsfoto';

/*
 * D5 (Spez. 2026-11-17 §1): Aktionen zur Einwilligung „Foto zum Erkennen“.
 * Rollen über `demo.rolle`/`demo.kontoId`/`demo.ichId` wie in
 * `fotosSetzen.spec.ts`. Das Foto kommt nur von der Familie; der Widerruf
 * löscht es sofort.
 */
const TAG = '2026-10-20';
const BILD = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

function als(rolle: 'eltern' | 'jugend' | 'leitung', kontoOderPerson: string) {
	demo.rolle = rolle;
	if (rolle === 'leitung') demo.ichId = kontoOderPerson;
	else demo.kontoId = kontoOderPerson;
}

beforeEach(() => {
	demoZuruecksetzen();
	als('eltern', 'k-familie-berger');
});

describe('Eltern unter 14 (Lena)', () => {
	it('erst einschalten, dann Foto; Protokoll ohne Inhalt', () => {
		const vorher = demo.protokoll.length;
		expect(erkennungsFotoSetzen('k-lena', BILD, TAG)).toBe(false);
		expect(erkennungSetzen('k-lena', 'eltern', true, TAG)).toBe(true);
		expect(erkennungsFotoSetzen('k-lena', BILD, TAG)).toBe(true);
		expect(kind('k-lena').erkennungsFoto).toEqual({ bild: BILD, am: TAG });
		expect(demo.protokoll.slice(vorher).map((e) => e.aktion)).toEqual([
			'foto-zustimmung-geaendert',
			'kind-bearbeitet'
		]);
		expect(JSON.stringify(demo.protokoll)).not.toContain('base64');
	});

	it('Widerruf löscht das Foto sofort', () => {
		erkennungSetzen('k-lena', 'eltern', true, TAG);
		erkennungsFotoSetzen('k-lena', BILD, TAG);
		expect(erkennungSetzen('k-lena', 'eltern', false, TAG)).toBe(true);
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
		expect(kind('k-lena').einwilligung.erkennung).toBeUndefined();
		expect(erkennungWirksam(kind('k-lena'), TAG)).toBe(false);
	});

	it('Foto löschen lässt die Einwilligung stehen', () => {
		erkennungSetzen('k-lena', 'eltern', true, TAG);
		erkennungsFotoSetzen('k-lena', BILD, TAG);
		expect(erkennungsFotoLoeschen('k-lena', TAG)).toBe(true);
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
		expect(erkennungWirksam(kind('k-lena'), TAG)).toBe(true);
		expect(erkennungsFotoLoeschen('k-lena', TAG)).toBe(false);
	});

	it('nur verkleinerte JPEG-Daten werden gespeichert', () => {
		erkennungSetzen('k-lena', 'eltern', true, TAG);
		expect(erkennungsFotoSetzen('k-lena', 'https://example.org/a.jpg', TAG)).toBe(false);
		expect(erkennungsFotoSetzen('k-lena', 'data:image/png;base64,iVBORw0KGgo=', TAG)).toBe(false);
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
	});

	it('ohne Änderung: false und kein Protokoll', () => {
		const vorher = demo.protokoll.length;
		expect(erkennungSetzen('k-lena', 'eltern', false, TAG)).toBe(false);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('wer nicht darf', () => {
	it('die Leitung schaltet nicht ein und lädt kein Foto hoch (auch nicht die eigene GL)', () => {
		als('eltern', 'k-familie-berger');
		erkennungSetzen('k-lena', 'eltern', true, TAG);
		als('leitung', 'p-katrin');
		const vorher = JSON.stringify(kind('k-lena'));
		expect(erkennungsFotoSetzen('k-lena', BILD, TAG)).toBe(false);
		expect(erkennungSetzen('k-lena', 'eltern', false, TAG)).toBe(false);
		expect(erkennungsFotoLoeschen('k-lena', TAG)).toBe(false);
		expect(JSON.stringify(kind('k-lena'))).toBe(vorher);
	});

	it('eine andere Familie nicht', () => {
		als('eltern', 'k-familie-mayr');
		expect(erkennungSetzen('k-lena', 'eltern', true, TAG)).toBe(false);
	});

	it('ab 18 mit eigenem Konto entscheiden die Eltern nicht mehr (Elias)', () => {
		als('eltern', 'k-familie-pichler');
		expect(erkennungSetzen('k-elias', 'eltern', true, TAG)).toBe(false);
		als('jugend', 'k-elias');
		expect(erkennungSetzen('k-elias', 'selbst', true, TAG)).toBe(true);
		expect(erkennungsFotoSetzen('k-elias', BILD, TAG)).toBe(true);
	});
});

describe('14–17 (Sophie): beide Seiten', () => {
	it('Foto erst, wenn beide eingeschaltet haben; jede Seite widerruft allein', () => {
		als('eltern', 'k-familie-mayr');
		expect(erkennungSetzen('k-sophie', 'eltern', true, TAG)).toBe(true);
		// Die Eltern dürfen die Seite der Jugendlichen nicht setzen.
		expect(erkennungSetzen('k-sophie', 'selbst', true, TAG)).toBe(false);
		expect(erkennungsFotoSetzen('k-sophie', BILD, TAG)).toBe(false);

		als('jugend', 'k-sophie');
		expect(erkennungSetzen('k-sophie', 'selbst', true, TAG)).toBe(true);
		expect(erkennungsFotoSetzen('k-sophie', BILD, TAG)).toBe(true);

		// Die Eltern widerrufen allein: Foto weg, die Seite der Jugendlichen bleibt.
		als('eltern', 'k-familie-mayr');
		expect(erkennungSetzen('k-sophie', 'eltern', false, TAG)).toBe(true);
		expect(kind('k-sophie').erkennungsFoto).toBeUndefined();
		expect(kind('k-sophie').einwilligung.erkennung).toEqual({ selbst: { am: TAG } });
	});
});

describe('Austritt', () => {
	it('beim Löschen kommt das Foto nicht in den Papierkorb', () => {
		erkennungSetzen('k-lena', 'eltern', true, TAG);
		erkennungsFotoSetzen('k-lena', BILD, TAG);
		als('leitung', 'p-johanna');
		expect(kindLoeschen('k-lena', TAG)).toBe(true);
		expect(JSON.stringify(demo.papierkorb)).not.toContain('base64');
		const eintrag = demo.papierkorb.at(-1)!;
		expect(wiederherstellen(eintrag.id, TAG)).toBe(true);
		expect(kind('k-lena').erkennungsFoto).toBeUndefined();
	});
});
