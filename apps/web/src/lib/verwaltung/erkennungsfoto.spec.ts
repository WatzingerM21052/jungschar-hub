import { describe, expect, it } from 'vitest';
import { startKinder, startPersonen, startVerwaltungsgruppen } from '../demo/verwaltung';
import {
	ERKENNUNG_MAX_ZEICHEN,
	erkennungSeiten,
	erkennungsFoto,
	erkennungWirksam,
	istErkennungsBild,
	zuschnitt,
	type FotoBetrachter
} from './erkennungsfoto';
import type { FotoSeite, Kind } from './modell';

/*
 * D5 (Spez. 2026-11-17 §1, §4): Einwilligung „Foto zum Erkennen“. Wer
 * entscheidet (Alter), was wirksam ist (bei 14–17 beide Seiten), wer das Foto
 * sieht (Familie, Gruppenleitung der Gruppe des Kindes) und die reine
 * Rechnung zum Verkleinern.
 */
const TAG = '2026-10-20';
const BILD = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

/** Kind mit Einwilligung auf den genannten Seiten und einem Foto. */
function mitFoto(id: string, seiten: FotoSeite[], foto = BILD): Kind {
	const kind = structuredClone(startKinder.find((k) => k.id === id)!);
	kind.einwilligung.erkennung = Object.fromEntries(seiten.map((s) => [s, { am: '2026-10-01' }]));
	kind.erkennungsFoto = { bild: foto, am: '2026-10-01' };
	return kind;
}

const person = (id: string) => startPersonen.find((p) => p.id === id)!;
const leitung = (id: string): FotoBetrachter => ({
	art: 'leitung',
	person: person(id),
	gruppen: startVerwaltungsgruppen
});
const familie = (kontoId: string): FotoBetrachter => ({ art: 'familie', kontoId });

describe('erkennungSeiten und erkennungWirksam (wer entscheidet)', () => {
	it('unter 14 (Lena): nur die Eltern', () => {
		expect(erkennungSeiten(mitFoto('k-lena', []), TAG)).toEqual(['eltern']);
		expect(erkennungWirksam(mitFoto('k-lena', ['eltern']), TAG)).toBe(true);
		expect(erkennungWirksam(mitFoto('k-lena', []), TAG)).toBe(false);
		// Eine eigene Seite zählt unter 14 nicht.
		expect(erkennungWirksam(mitFoto('k-lena', ['selbst']), TAG)).toBe(false);
	});

	it('14–17 mit eigenem Konto (Sophie): nur mit beiden Seiten', () => {
		expect(erkennungSeiten(mitFoto('k-sophie', []), TAG)).toEqual(['eltern', 'selbst']);
		expect(erkennungWirksam(mitFoto('k-sophie', ['eltern']), TAG)).toBe(false);
		expect(erkennungWirksam(mitFoto('k-sophie', ['selbst']), TAG)).toBe(false);
		expect(erkennungWirksam(mitFoto('k-sophie', ['eltern', 'selbst']), TAG)).toBe(true);
	});

	it('ab 18 mit eigenem Konto (Elias): nur das Mitglied selbst', () => {
		expect(erkennungSeiten(mitFoto('k-elias', []), TAG)).toEqual(['selbst']);
		expect(erkennungWirksam(mitFoto('k-elias', ['selbst']), TAG)).toBe(true);
		expect(erkennungWirksam(mitFoto('k-elias', ['eltern']), TAG)).toBe(false);
	});

	it('volljährig ohne eigenes Konto (Hannah): die Eltern', () => {
		expect(erkennungSeiten(mitFoto('k-hannah', []), TAG)).toEqual(['eltern']);
	});

	it('Widerruf einer Seite (Eintrag fehlt): bei 14–17 gilt nichts mehr', () => {
		const sophie = mitFoto('k-sophie', ['eltern', 'selbst']);
		delete sophie.einwilligung.erkennung!.selbst;
		expect(erkennungWirksam(sophie, TAG)).toBe(false);
		expect(erkennungsFoto(sophie, familie('k-sophie'), TAG)).toBeUndefined();
	});
});

describe('erkennungsFoto: wer das Foto sieht', () => {
	it('eigene Gruppenleitung (Katrin, Füchse) sieht Lenas Foto', () => {
		expect(erkennungsFoto(mitFoto('k-lena', ['eltern']), leitung('p-katrin'), TAG)).toBe(BILD);
	});

	it('ohne wirksame Einwilligung oder ohne Foto: niemand', () => {
		const ohneEinwilligung = mitFoto('k-lena', []);
		expect(erkennungsFoto(ohneEinwilligung, leitung('p-katrin'), TAG)).toBeUndefined();
		expect(erkennungsFoto(ohneEinwilligung, familie('k-familie-berger'), TAG)).toBeUndefined();
		const ohneFoto = mitFoto('k-lena', ['eltern']);
		delete ohneFoto.erkennungsFoto;
		expect(erkennungsFoto(ohneFoto, leitung('p-katrin'), TAG)).toBeUndefined();
	});

	it('fremde Gruppenleitung (Sarah, Wichtel), Verantwortliche und Admin: nein', () => {
		const lena = mitFoto('k-lena', ['eltern']);
		expect(erkennungsFoto(lena, leitung('p-sarah'), TAG)).toBeUndefined();
		expect(erkennungsFoto(lena, leitung('p-theresa'), TAG)).toBeUndefined();
		expect(erkennungsFoto(lena, leitung('p-johanna'), TAG)).toBeUndefined();
	});

	it('Minis-Verantwortliche (Markus) sehen kein Foto, auch nicht bei Minis', () => {
		expect(erkennungsFoto(mitFoto('k-lena', ['eltern']), leitung('p-markus'), TAG)).toBeUndefined();
		expect(
			erkennungsFoto(mitFoto('k-jonas', ['eltern']), leitung('p-markus'), TAG)
		).toBeUndefined();
	});

	it('Familie: die eigenen Eltern ja, eine andere Familie nein', () => {
		const lena = mitFoto('k-lena', ['eltern']);
		expect(erkennungsFoto(lena, familie('k-familie-berger'), TAG)).toBe(BILD);
		expect(erkennungsFoto(lena, familie('k-familie-mayr'), TAG)).toBeUndefined();
	});

	it('14–17: Jugendliche und Eltern sehen es, sobald beide eingeschaltet haben', () => {
		const sophie = mitFoto('k-sophie', ['eltern', 'selbst']);
		expect(erkennungsFoto(sophie, familie('k-sophie'), TAG)).toBe(BILD);
		expect(erkennungsFoto(sophie, familie('k-familie-mayr'), TAG)).toBe(BILD);
	});

	it('ab 18 mit eigenem Konto: nur das Mitglied, nicht die (gekoppelten) Eltern', () => {
		const elias = mitFoto('k-elias', ['selbst']);
		expect(erkennungsFoto(elias, familie('k-elias'), TAG)).toBe(BILD);
		expect(erkennungsFoto(elias, familie('k-familie-pichler'), TAG)).toBeUndefined();
	});

	it('„nicht mehr dabei“ (gesperrt): auch die eigene Gruppenleitung nicht', () => {
		const lena = mitFoto('k-lena', ['eltern']);
		lena.status = 'gesperrt';
		expect(erkennungsFoto(lena, leitung('p-katrin'), TAG)).toBeUndefined();
	});

	it('alle anderen Orte (`sonst`): nie', () => {
		expect(erkennungsFoto(mitFoto('k-lena', ['eltern']), { art: 'sonst' }, TAG)).toBeUndefined();
	});

	it('nur ein verkleinertes JPEG wird gezeigt, nie ein Link oder anderes Format', () => {
		for (const fremd of [
			'https://example.org/bild.jpg',
			'data:image/svg+xml;base64,PHN2Zz4=',
			'data:image/png;base64,iVBORw0KGgo='
		])
			expect(
				erkennungsFoto(mitFoto('k-lena', ['eltern'], fremd), leitung('p-katrin'), TAG)
			).toBeUndefined();
	});
});

describe('istErkennungsBild', () => {
	it('JPEG-Daten-URL ja, zu lang oder mit fremden Zeichen nein', () => {
		expect(istErkennungsBild(BILD)).toBe(true);
		expect(istErkennungsBild(`data:image/jpeg;base64,${'A'.repeat(ERKENNUNG_MAX_ZEICHEN)}`)).toBe(
			false
		);
		expect(istErkennungsBild('data:image/jpeg;base64,AAAA"onerror=x')).toBe(false);
	});
});

describe('zuschnitt: mittig quadratisch, höchstens 256', () => {
	it('Querformat 4000 × 3000: Ausschnitt 3000 in der Mitte, Ziel 256', () => {
		expect(zuschnitt(4000, 3000)).toEqual({ sx: 500, sy: 0, seite: 3000, ziel: 256 });
	});

	it('Hochformat 600 × 900: Ausschnitt 600, oben und unten je 150 weg', () => {
		expect(zuschnitt(600, 900)).toEqual({ sx: 0, sy: 150, seite: 600, ziel: 256 });
	});

	it('kleine Bilder werden nicht vergrößert', () => {
		expect(zuschnitt(100, 80)).toEqual({ sx: 10, sy: 0, seite: 80, ziel: 80 });
	});

	it('ohne gültige Maße: null', () => {
		expect(zuschnitt(0, 100)).toBeNull();
		expect(zuschnitt(Number.NaN, 100)).toBeNull();
		expect(zuschnitt(100, Number.POSITIVE_INFINITY)).toBeNull();
	});
});
