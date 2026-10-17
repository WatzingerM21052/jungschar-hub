/**
 * Konten der Testversion (Spez. §1.4, §2). Im Echtbetrieb ergibt sich das
 * Konto aus der Anmeldung. Alle Namen sind erfunden.
 */
export type Rolle = 'eltern' | 'jugend' | 'leitung';

/** Was man im Schalter wählt: Rolle plus, bei der Leitung, die Stufe. */
export type Ansicht = Rolle | 'leitungWichtel' | 'verantwortlich' | 'admin';

export type Konto = {
	rolle: Rolle;
	/** Nur Leitungsansichten: die Person, als die man dann sieht. */
	person?: string;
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
		person: 'p-katrin',
		titel: 'Leiter*in',
		name: 'Katrin',
		zusatz: 'Leitung Füchse',
		initialen: 'K',
		farbe: 'var(--farbe-ocker)',
		start: '/leitung'
	},
	leitungWichtel: {
		rolle: 'leitung',
		person: 'p-sarah',
		titel: 'Leiter*in',
		name: 'Sarah',
		zusatz: 'Leitung Wichtel',
		initialen: 'SA',
		farbe: 'var(--farbe-ocker)',
		start: '/leitung'
	},
	verantwortlich: {
		rolle: 'leitung',
		person: 'p-theresa',
		titel: 'Jungschar-Verantwortliche*r',
		name: 'Theresa',
		zusatz: 'alle Gruppen',
		initialen: 'T',
		farbe: 'var(--farbe-petrol-700)',
		start: '/leitung'
	},
	admin: {
		rolle: 'leitung',
		person: 'p-johanna',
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
export const ansichten: Ansicht[] = [
	'eltern',
	'jugend',
	'leitung',
	'leitungWichtel',
	'verantwortlich',
	'admin'
];

/** Welche Ansicht gerade gewählt ist: die Leitungsansicht dieser Person, sonst „leitung“. */
export function ansichtVon(rolle: Rolle, ichId: string): Ansicht {
	if (rolle !== 'leitung') return rolle;
	const gefunden = ansichten.find((a) => konten[a].person === ichId);
	return gefunden ?? 'leitung';
}
