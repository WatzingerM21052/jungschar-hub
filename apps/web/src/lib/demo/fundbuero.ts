/** Fantasie-Fundstücke. Im Echtbetrieb nur Fotos von Gegenständen, Löschung nach 8 Wochen. */
export type Fundstueck = {
	id: string;
	was: string;
	beschreibung: string;
	wo: string;
	gefunden: string; // ISO-Datum
	farbe: string; // für das Platzhalter-Bild
};

export const fundstuecke: Fundstueck[] = [
	{
		id: 'fs-1',
		was: 'Trinkflasche',
		beschreibung: 'Blau, mit Dino-Aufkleber',
		wo: 'Gruppenstunde Füchse',
		gefunden: '2026-10-09',
		farbe: '#3d7fd1'
	},
	{
		id: 'fs-2',
		was: 'Kappe',
		beschreibung: 'Grün, Größe Kinder',
		wo: 'Jungschar-Start',
		gefunden: '2026-09-26',
		farbe: '#3b7a3f'
	},
	{
		id: 'fs-3',
		was: 'Hausschuh (links)',
		beschreibung: 'Grau, Größe 32',
		wo: 'Pfarrheim',
		gefunden: '2026-10-09',
		farbe: '#7b8a8c'
	},
	{
		id: 'fs-4',
		was: 'Regenjacke',
		beschreibung: 'Gelb, Größe 128',
		wo: 'Erntedank',
		gefunden: '2026-10-04',
		farbe: '#e0a800'
	},
	{
		id: 'fs-5',
		was: 'Federpennal',
		beschreibung: 'Rot mit Reißverschluss',
		wo: 'Mini-Probe',
		gefunden: '2026-10-10',
		farbe: '#b8312f'
	}
];

/** Löschdatum: 8 Wochen nach dem Fund (Konzept Kap. 8.7). */
export function loeschDatum(gefunden: string): Date {
	const d = new Date(gefunden + 'T12:00');
	d.setDate(d.getDate() + 56);
	return d;
}
