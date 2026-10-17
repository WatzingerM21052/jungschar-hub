/**
 * Konten der Testversion (Spez. §1.4, §2). Im Echtbetrieb ergibt sich das
 * Konto aus der Anmeldung. Alle Namen sind erfunden.
 */
import type { Stufe } from '../verwaltung/modell';

export type Rolle = 'eltern' | 'jugend' | 'leitung';

/** Was man im Schalter wählt: Rolle plus, bei der Leitung, die Stufe. */
export type Ansicht = Rolle | 'verantwortlich' | 'admin';

export type Konto = {
	rolle: Rolle;
	/** Nur Leitungsansichten. */
	stufe?: Stufe;
	/** Kontoart, wie sie im Schalter steht. */
	titel: string;
	/** Wer angemeldet ist. */
	name: string;
	zusatz?: string;
	/** Kreis mit Initialen in der Kopfleiste (Entwurf konten.html). */
	initialen: string;
	farbe: string;
	/** Startseite dieser Kontoart. */
	start: '/' | '/leitung';
};

export const konten: Record<Ansicht, Konto> = {
	eltern: {
		rolle: 'eltern',
		titel: 'Elternteil',
		name: 'Familie Berger',
		initialen: 'SB',
		farbe: 'var(--farbe-petrol-500)',
		start: '/'
	},
	jugend: {
		rolle: 'jugend',
		titel: 'Jugendliche*r',
		name: 'Sophie',
		zusatz: '15 Jahre',
		initialen: 'S',
		farbe: 'var(--farbe-wappen-gruen)',
		start: '/'
	},
	leitung: {
		rolle: 'leitung',
		stufe: 'gl',
		titel: 'Leiter*in',
		name: 'Katrin',
		zusatz: 'Leitung Füchse',
		initialen: 'K',
		farbe: 'var(--farbe-ocker)',
		start: '/leitung'
	},
	verantwortlich: {
		rolle: 'leitung',
		stufe: 'verantwortlich',
		titel: 'Jungschar-Verantwortliche*r',
		name: 'Theresa',
		zusatz: 'alle Gruppen',
		initialen: 'T',
		farbe: 'var(--farbe-petrol-700)',
		start: '/leitung'
	},
	admin: {
		rolle: 'leitung',
		stufe: 'admin',
		titel: 'Admin',
		name: 'Johanna',
		zusatz: 'alle Gruppen',
		initialen: 'J',
		farbe: 'var(--farbe-wappen-rot)',
		start: '/leitung'
	}
};

/**
 * Rollen der Testversion (für Navigation, die sich nur nach Rolle richtet,
 * nicht nach Leitungsstufe).
 */
export const rollen: Rolle[] = ['eltern', 'jugend', 'leitung'];

/** Reihenfolge im Schalter „Du siehst die App als“. */
export const ansichten: Ansicht[] = ['eltern', 'jugend', 'leitung', 'verantwortlich', 'admin'];

/** Welche Ansicht gerade gewählt ist. */
export function ansichtVon(rolle: Rolle, stufe: Stufe): Ansicht {
	if (rolle !== 'leitung') return rolle;
	return stufe === 'gl' ? 'leitung' : stufe;
}
