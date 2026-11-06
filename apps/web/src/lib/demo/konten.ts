/**
 * Konten der Testversion (Spez. §1.4, §2). Im Echtbetrieb ergibt sich das
 * Konto aus der Anmeldung. Alle Namen sind erfunden.
 */
export type Rolle = 'eltern' | 'jugend' | 'leitung';

/** Was man im Schalter wählt: Rolle plus, bei der Leitung, die Stufe. */
export type Ansicht =
	Rolle | 'mitglied' | 'leitungWichtel' | 'minis' | 'verantwortlich' | 'verantwortlich2' | 'admin';

export type Konto = {
	rolle: Rolle;
	/** Nur Leitungsansichten: die Person, als die man dann sieht. */
	person?: string;
	/** Nur Familien- und Jugendansichten: das Konto (demo.konten), als das man dann sieht. */
	konto?: string;
	/** Kontoart, wie sie im Schalter steht. */
	titel: string;
	/** Wer angemeldet ist. */
	name: string;
	zusatz?: string;
	/** Kreis mit Initialen in der Kopfleiste (Entwurf konten.html). */
	initialen: string;
	/**
	 * Avatarfarbe (B1 §1): Rollen- bzw. Kinderfarbe, weiße Initiale ≥ 4,5:1,
	 * nie Rot. Jugendliche und Mitglieder haben ihre eigene Kinderfarbe
	 * (als 1. „Kind“ ihres Kontos), damit niemand zwei Farben hat.
	 */
	farbe: string;
	/** Startseite dieser Kontoart. */
	start: '/' | '/leitung';
};

export const konten: Record<Ansicht, Konto> = {
	eltern: {
		rolle: 'eltern',
		konto: 'k-familie-berger',
		titel: 'Elternteil',
		name: 'Familie Berger',
		initialen: 'SB',
		farbe: 'var(--akzent)',
		start: '/'
	},
	jugend: {
		rolle: 'jugend',
		konto: 'k-sophie',
		titel: 'Jugendliche*r',
		name: 'Sophie',
		zusatz: '15 Jahre',
		initialen: 'S',
		farbe: 'var(--farbe-kind-1)',
		start: '/'
	},
	mitglied: {
		rolle: 'jugend',
		konto: 'k-elias',
		titel: 'Mitglied ab 18',
		name: 'Elias',
		zusatz: '19 Jahre',
		initialen: 'E',
		farbe: 'var(--farbe-kind-1)',
		start: '/'
	},
	leitung: {
		rolle: 'leitung',
		person: 'p-katrin',
		titel: 'Leiter*in',
		name: 'Katrin',
		zusatz: 'Leitung Füchse',
		initialen: 'K',
		farbe: 'var(--farbe-ocker-dunkel)',
		start: '/leitung'
	},
	leitungWichtel: {
		rolle: 'leitung',
		person: 'p-sarah',
		titel: 'Leiter*in',
		name: 'Sarah',
		zusatz: 'Leitung Wichtel · Minis',
		initialen: 'SA',
		farbe: 'var(--farbe-ocker-dunkel)',
		start: '/leitung'
	},
	// P0b: nur Minis-Verantwortlicher, leitet keine Jungschar-Gruppe.
	minis: {
		rolle: 'leitung',
		person: 'p-markus',
		titel: 'Minis-Verantwortliche*r',
		name: 'Markus',
		zusatz: 'nur Minis',
		initialen: 'M',
		farbe: 'var(--farbe-ocker-dunkel)',
		start: '/leitung'
	},
	verantwortlich: {
		rolle: 'leitung',
		person: 'p-theresa',
		titel: 'Jungschar-Verantwortliche*r',
		name: 'Theresa',
		zusatz: 'alle Gruppen',
		initialen: 'T',
		farbe: 'var(--farbe-petrol-900)',
		start: '/leitung'
	},
	// Paket 7: zweite Verantwortliche, ohne sie ließe sich die Admin-Übergabe
	// (zu zweit beantragen) in der Testversion nicht ausprobieren.
	verantwortlich2: {
		rolle: 'leitung',
		person: 'p-veronika',
		titel: 'Jungschar-Verantwortliche*r',
		name: 'Veronika',
		zusatz: 'alle Gruppen',
		initialen: 'V',
		farbe: 'var(--farbe-petrol-900)',
		start: '/leitung'
	},
	admin: {
		rolle: 'leitung',
		person: 'p-johanna',
		titel: 'Admin',
		name: 'Johanna',
		zusatz: 'alle Gruppen',
		initialen: 'J',
		farbe: 'var(--farbe-kind-3)',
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
	'mitglied',
	'leitung',
	'leitungWichtel',
	'minis',
	'verantwortlich',
	'verantwortlich2',
	'admin'
];

/**
 * Welche Ansicht gerade gewählt ist: die Leitungsansicht dieser Person, sonst
 * „leitung“. Ohne Leitungsrolle entscheidet das Konto (Sophie oder Elias sind
 * beide „jugend“), sonst die Rolle.
 */
export function ansichtVon(rolle: Rolle, ichId: string, kontoId: string | null = null): Ansicht {
	if (rolle !== 'leitung')
		return ansichten.find((a) => konten[a].rolle === rolle && konten[a].konto === kontoId) ?? rolle;
	const gefunden = ansichten.find((a) => konten[a].person === ichId);
	return gefunden ?? 'leitung';
}
