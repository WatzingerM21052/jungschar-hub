/** Fantasie-Aktionen mit Anmeldung (Testversion). */
import { geraet } from '../testraum/art';
import { tagSchluessel } from '../kalender';
import { demoStichtag, zeitVor, type KalenderTermin } from './termine';

export type AktionDetail = {
	id: string;
	titel: string;
	kurz: string;
	zeitraum: string;
	ort: string;
	anmeldeschluss: string; // ISO-Datum
	anmeldeschlussText: string;
	plaetze: number;
	angemeldet: number;
	kosten: string;
	fuer: string;
	beschreibung: string;
	mitbringen: string[];
	ablauf: { wann: string; was: string }[];
	/** Seit wann die Aktion ausgeschrieben ist (ISO), für die Neuigkeiten der Startseite (Rework P6). */
	ausgeschrieben: string;
	/** Block E: Ein Lager bekommt ein Lagerprogramm (Tage × Blöcke) für die Leitung. */
	art?: 'lager';
	/** Alter der Kinder, für die Prüfung des Lagerprogramms. */
	alterVon?: number;
	alterBis?: number;
};

/** Die Aktionen ohne Zeitpunkt der Ausschreibung; den setzt `aktionenAm` relativ zum Stichtag. */
const grunddaten: Omit<AktionDetail, 'ausgeschrieben'>[] = [
	{
		id: 'herbstausflug',
		titel: 'Herbstausflug Tierpark',
		kurz: 'Ein Tag mit Tieren, Picknick und Rätselrallye',
		zeitraum: 'Sa, 7. November 2026',
		ort: 'Tierpark, Abfahrt Kirchenplatz',
		anmeldeschluss: '2026-10-30',
		anmeldeschlussText: '30. Oktober',
		plaetze: 25,
		angemeldet: 18,
		kosten: '12 € (Eintritt und Bus)',
		fuer: 'Füchse und Wichtel',
		beschreibung:
			'Wir fahren gemeinsam mit dem Bus in den Tierpark. Dort gibt es eine Rätselrallye in Kleingruppen und mittags ein Picknick.',
		mitbringen: ['Jause und Getränk', 'Regenjacke', 'Bequeme Schuhe'],
		ablauf: [
			{ wann: '8:30', was: 'Treffpunkt Kirchenplatz' },
			{ wann: '10:00', was: 'Rätselrallye im Tierpark' },
			{ wann: '12:30', was: 'Picknick' },
			{ wann: '17:00', was: 'Rückkehr Kirchenplatz' }
		]
	},
	{
		id: 'sternsingen-2027',
		titel: 'Sternsingen 2027',
		kurz: 'Als Königinnen und Könige Segen bringen und Spenden sammeln',
		zeitraum: '2.–5. Jänner 2027',
		ort: 'Pfarrgebiet, Start Pfarrsaal',
		anmeldeschluss: '2026-12-01',
		anmeldeschlussText: '1. Dezember',
		plaetze: 30,
		angemeldet: 14,
		kosten: 'kostenlos',
		fuer: 'alle Kinder ab 8 Jahren',
		beschreibung:
			'In kleinen Gruppen mit einer Begleitperson ziehen wir von Haus zu Haus. Die Spenden gehen an die Projekte der Dreikönigsaktion.',
		mitbringen: ['Warme Kleidung unter dem Gewand', 'Gute Laune'],
		ablauf: [
			{ wann: '12. Dez', was: 'Probe und Gewand-Anprobe' },
			{ wann: '2. Jän', was: 'Aussendung im Gottesdienst' },
			{ wann: '2.–5. Jän', was: 'Unterwegs in den Ortsteilen' },
			{ wann: '6. Jän', was: 'Dankfeier' }
		]
	},
	{
		id: 'lager-2027',
		art: 'lager',
		alterVon: 8,
		alterBis: 13,
		titel: 'Jungscharlager 2027',
		kurz: 'Eine Woche Abenteuer, Lagerfeuer und Gemeinschaft',
		zeitraum: '12.–18. Juli 2027',
		ort: 'Jungscharhaus im Mühlviertel',
		anmeldeschluss: '2027-03-31',
		anmeldeschlussText: '31. März',
		plaetze: 40,
		angemeldet: 23,
		kosten: '190 € (Ermäßigung möglich, bitte ansprechen)',
		fuer: 'Kinder von 8 bis 13 Jahren',
		beschreibung:
			'Eine Woche mit Spielgeschichte, Geländespiel, Wanderung, Badetag und Abschlussfest. Für Allergien und Ernährung sorgt unser Küchenteam.',
		mitbringen: ['Packliste folgt im Frühling'],
		ablauf: [
			{ wann: 'März', was: 'Anmeldeschluss' },
			{ wann: 'Juni', was: 'Elternabend mit Packliste' },
			{ wann: '12. Juli', was: 'Abfahrt' },
			{ wann: '18. Juli', was: 'Rückkehr und Abschlussfest' }
		]
	}
];

/** Vor wie vielen Tagen eine Aktion ausgeschrieben wurde (R6: an jedem Stichtag gleich frisch). */
const ausgeschriebenVor: Record<string, number> = {
	herbstausflug: 24,
	'sternsingen-2027': 11,
	'lager-2027': 5
};

/** Die Fantasie-Aktionen für einen Stichtag (ISO-Tag), `ausgeschrieben` relativ dazu. */
export function aktionenAm(heute: string): AktionDetail[] {
	return grunddaten.map((a) => ({
		...structuredClone(a),
		ausgeschrieben: zeitVor(heute, ausgeschriebenVor[a.id] ?? 40)
	}));
}

/** Echte Konten beginnen ohne Aktionen (Entscheidung 0014). */
export const aktionen: AktionDetail[] = geraet.echt
	? []
	: aktionenAm(demoStichtag(tagSchluessel(new Date())));

export type AnmeldeStatus = 'offen' | 'fast-voll' | 'warteliste' | 'geschlossen';

/** Status einer Aktion an einem Stichtag (ISO-Datum). */
export function anmeldeStatus(
	a: Pick<AktionDetail, 'plaetze' | 'angemeldet' | 'anmeldeschluss'>,
	heute: string
): AnmeldeStatus {
	if (heute > a.anmeldeschluss) return 'geschlossen';
	if (a.angemeldet >= a.plaetze) return 'warteliste';
	if (a.plaetze - a.angemeldet <= Math.max(3, Math.ceil(a.plaetze * 0.1))) return 'fast-voll';
	return 'offen';
}

/** Die erste Aktion der (zeitlich geordneten) Liste mit noch offener Anmeldung (Rework P2). */
export function naechsteAktion(
	liste: readonly AktionDetail[],
	heute: string
): AktionDetail | undefined {
	return liste.find((a) => anmeldeStatus(a, heute) !== 'geschlossen');
}

export const statusText: Record<AnmeldeStatus, string> = {
	offen: 'Anmeldung offen',
	'fast-voll': 'Nur noch wenige Plätze',
	warteliste: 'Warteliste',
	geschlossen: 'Anmeldung beendet'
};

/**
 * Welche der Kinder (`kindIds`) sind für diese Aktion angemeldet (Design-Runde
 * D1, Spez. §2)? Angemeldet ist ein Kind, wenn ein Termin mit
 * `aktionId === aktionId` es in `fuer` nennt. Reihenfolge wie `kindIds`.
 */
export function angemeldeteKinder(
	aktionId: string,
	kindIds: readonly string[],
	termine: readonly KalenderTermin[]
): string[] {
	const termineDerAktion = termine.filter((t) => t.aktionId === aktionId);
	return kindIds.filter((id) => termineDerAktion.some((t) => t.fuer?.includes(id)));
}
