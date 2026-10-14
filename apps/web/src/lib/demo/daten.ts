/**
 * Fantasiedaten für die Testversion. Alle Namen und Angaben sind erfunden
 * (Konzept: bis zur Freigabe keine echten Daten).
 */
export type Termin = {
	id: string;
	datum: string; // ISO, lokale Zeit
	titel: string;
	ort: string;
	fuer: string;
	hinweis?: string;
};

export type MiniDienst = {
	id: string;
	gottesdienstId: string;
	datum: string;
	gottesdienst: string;
	dienst: 'Leuchter' | 'Kreuz' | 'Weihrauchfass' | 'Schiffchen';
	mini: string;
	treffpunkt: string;
};

export type Aktion = {
	id: string;
	titel: string;
	zeitraum: string;
	anmeldeschluss: string;
	plaetze: number;
	angemeldet: number;
};

export type Abzeichen = {
	id: string;
	titel: string;
	farbe: 'petrol' | 'gelb' | 'rot';
	erhalten: boolean;
};

export const familie = { name: 'Familie Berger', kinder: ['Lena', 'Jonas'] };

export const naechsterTermin: Termin = {
	id: 't-fuechse-16',
	datum: '2026-10-16T16:00:00',
	titel: 'Gruppenstunde Füchse',
	ort: 'Pfarrheim',
	fuer: 'Lena',
	hinweis: 'Hausschuhe mitnehmen'
};

export const miniDienst: MiniDienst = {
	id: 'm-18',
	gottesdienstId: 'g-1018',
	datum: '2026-10-18T09:30:00',
	gottesdienst: 'Pfarrgottesdienst',
	dienst: 'Leuchter',
	mini: 'Jonas',
	treffpunkt: '9:10 in der Sakristei'
};

export const lager: Aktion = {
	id: 'lager-2027',
	titel: 'Jungscharlager 2027',
	zeitraum: '12.–18. Juli',
	anmeldeschluss: '31. März',
	plaetze: 40,
	angemeldet: 23
};

export const abenteuerPass: { kind: string; abzeichen: Abzeichen[] } = {
	kind: 'Lena',
	abzeichen: [
		{ id: 'lager-1', titel: '1. Lager', farbe: 'petrol', erhalten: true },
		{
			id: 'sternsingen',
			titel: 'Stern­singen' /* weicher Trennstrich für den Sticker */,
			farbe: 'gelb',
			erhalten: true
		},
		{ id: 'rallye', titel: 'Rallye', farbe: 'rot', erhalten: true },
		{ id: 'frei', titel: 'noch frei', farbe: 'petrol', erhalten: false }
	]
};

/** Anteil belegter Plätze in Prozent (gerundet, 0–100). */
export function belegung(aktion: Pick<Aktion, 'plaetze' | 'angemeldet'>): number {
	if (aktion.plaetze <= 0) return 0;
	return Math.min(100, Math.round((aktion.angemeldet * 100) / aktion.plaetze));
}
