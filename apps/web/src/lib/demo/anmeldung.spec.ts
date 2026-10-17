import { describe, expect, it } from 'vitest';
import {
	ANMELDUNG_SCHLUESSEL,
	anmeldungLesen,
	anmeldungLoeschen,
	anmeldungSpeichern,
	type Speicher
} from './anmeldung';

function speicher(
	start: Record<string, string> = {}
): Speicher & { daten: Record<string, string> } {
	const daten = { ...start };
	return {
		daten,
		getItem: (k) => daten[k] ?? null,
		setItem: (k, v) => {
			daten[k] = v;
		},
		removeItem: (k) => {
			delete daten[k];
		}
	};
}

const kaputt: Speicher = {
	getItem: () => {
		throw new Error('gesperrt');
	},
	setItem: () => {
		throw new Error('gesperrt');
	},
	removeItem: () => {
		throw new Error('gesperrt');
	}
};

describe('Test-Anmeldung im Sitzungsspeicher', () => {
	it('speichert und liest eine Ansicht', () => {
		const s = speicher();
		anmeldungSpeichern(s, 'admin');
		expect(s.daten[ANMELDUNG_SCHLUESSEL]).toBe('"admin"');
		expect(anmeldungLesen(s)).toBe('admin');
	});

	it('liefert null ohne Eintrag, ohne Speicher und bei Unsinn', () => {
		expect(anmeldungLesen(speicher())).toBeNull();
		expect(anmeldungLesen(null)).toBeNull();
		expect(anmeldungLesen(speicher({ [ANMELDUNG_SCHLUESSEL]: '"hacker"' }))).toBeNull();
		expect(anmeldungLesen(speicher({ [ANMELDUNG_SCHLUESSEL]: '{kaputt' }))).toBeNull();
	});

	it('löscht die Anmeldung', () => {
		const s = speicher({ [ANMELDUNG_SCHLUESSEL]: '"eltern"' });
		anmeldungLoeschen(s);
		expect(anmeldungLesen(s)).toBeNull();
	});

	it('wirft nie, auch wenn der Speicher gesperrt ist', () => {
		expect(anmeldungLesen(kaputt)).toBeNull();
		expect(() => anmeldungSpeichern(kaputt, 'admin')).not.toThrow();
		expect(() => anmeldungLoeschen(kaputt)).not.toThrow();
	});
});
