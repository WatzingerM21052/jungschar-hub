/**
 * Konten der Testversion (Spez. §1.4, §2). Im Echtbetrieb ergibt sich das
 * Konto aus der Anmeldung. Alle Namen sind erfunden.
 */
export type Rolle = 'eltern' | 'jugend' | 'leitung';

export type Konto = {
	rolle: Rolle;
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

export const konten: Record<Rolle, Konto> = {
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
		titel: 'Leiter*in',
		name: 'Katrin',
		zusatz: 'Leitung Füchse',
		initialen: 'K',
		farbe: 'var(--farbe-ocker)',
		start: '/leitung'
	}
};

/** Reihenfolge im Schalter „Du siehst die App als“. */
export const rollen: Rolle[] = ['eltern', 'jugend', 'leitung'];
