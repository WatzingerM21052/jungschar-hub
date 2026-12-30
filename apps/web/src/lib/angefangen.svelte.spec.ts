import { beforeEach, describe, expect, it } from 'vitest';
import {
	ANGEFANGEN,
	angefangenMerken,
	angefangenVergessen,
	angefangenes,
	angefangenesAufraeumen,
	auffuellen
} from './angefangen';

const leer = { titel: '', plaetze: 30 as number | null, ablauf: [] as string[] };
const TAG = 86_400_000;
const zahl = () => Object.keys(localStorage).filter((k) => k.startsWith(ANGEFANGEN)).length;

describe('Angefangenes', () => {
	beforeEach(() => angefangenesAufraeumen(true));

	it('merkt sich Werte und Teil, getrennt je Person', () => {
		expect(angefangenMerken('aktion', 'moni', 'wann', { ...leer, titel: 'Badetag' })).toBe(true);
		expect(angefangenes('aktion', 'moni', leer)).toMatchObject({
			schritt: 'wann',
			werte: { titel: 'Badetag' }
		});
		expect(angefangenes('aktion', 'paul', leer)).toBeNull();
		angefangenVergessen('aktion', 'moni');
		expect(angefangenes('aktion', 'moni', leer)).toBeNull();
	});

	it('gilt 14 Tage, danach räumt der nächste Start es weg', () => {
		angefangenMerken('aktion', 'moni', 'was', leer, 0);
		expect(angefangenes('aktion', 'moni', leer, 14 * TAG)).not.toBeNull();
		expect(angefangenes('aktion', 'moni', leer, 14 * TAG + 1)).toBeNull();
		angefangenMerken('aktion', 'paul', 'was', leer, 14 * TAG);
		angefangenesAufraeumen(false, 14 * TAG + 1);
		expect(zahl()).toBe(1);
	});

	it('beim Ausloggen ist alles weg, anderes bleibt', () => {
		localStorage.setItem('jh.probe', '1');
		angefangenMerken('aktion', 'moni', 'was', leer);
		angefangenesAufraeumen(true);
		expect(zahl()).toBe(0);
		expect(localStorage.getItem('jh.probe')).toBe('1');
		localStorage.removeItem('jh.probe');
	});

	it('füllt Fehlendes und Unpassendes aus dem leeren Formular auf', () => {
		expect(auffuellen(leer, { titel: 5, plaetze: 12, ablauf: 'x', fremd: 1 })).toEqual({
			titel: '',
			plaetze: 12,
			ablauf: []
		});
		expect(auffuellen(leer, null)).toEqual(leer);
		// Leere Zahl im leeren Formular (Dauer eines Rezepts): Die Eingabe bleibt.
		expect(auffuellen({ dauer: null as number | null }, { dauer: 45 })).toEqual({ dauer: 45 });
		expect(auffuellen({ dauer: null as number | null }, { dauer: 'x' })).toEqual({ dauer: null });
	});
});
