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
	/** Startseite dieser Kontoart. */
	start: '/' | '/leitung';
};

export const konten: Record<Rolle, Konto> = {
	eltern: { rolle: 'eltern', titel: 'Elternteil', name: 'Familie Berger', start: '/' },
	jugend: {
		rolle: 'jugend',
		titel: 'Jugendliche*r',
		name: 'Sophie',
		zusatz: '15 Jahre',
		start: '/'
	},
	leitung: {
		rolle: 'leitung',
		titel: 'Leiter*in',
		name: 'Katrin',
		zusatz: 'Leitung Füchse',
		start: '/leitung'
	}
};

/** Reihenfolge im Schalter „Du siehst die App als“. */
export const rollen: Rolle[] = ['eltern', 'jugend', 'leitung'];
