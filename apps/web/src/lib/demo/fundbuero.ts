/**
 * Fantasie-Fundstücke. Im Echtbetrieb nur Fotos von Gegenständen (keine Personen,
 * keine Namensschilder). Sie bleiben, bis die Leitung sie als abgeholt austrägt.
 */
import type { FundBild } from '../bilder';
import type { EigenesBild } from '../eigenesBild';

export type Fundstueck = {
	id: string;
	was: string;
	beschreibung: string;
	wo: string;
	gefunden: string; // ISO-Datum
	farbe?: string; // nur in alten Testdaten, kein Bild nutzt sie mehr
	/** Illustration aus der Bildwelt (`lib/bilder.ts`), ohne Angabe die Fundkiste. */
	bild?: FundBild | EigenesBild;
};

export const fundstuecke: Fundstueck[] = [
	{
		id: 'fs-1',
		was: 'Trinkflasche',
		beschreibung: 'Blau, mit Dino-Aufkleber',
		wo: 'Gruppenstunde Füchse',
		gefunden: '2026-10-09',
		farbe: '#3d7fd1',
		bild: 'flasche'
	},
	{
		id: 'fs-2',
		was: 'Kappe',
		beschreibung: 'Grün, Größe Kinder',
		wo: 'Jungschar-Start',
		gefunden: '2026-09-26',
		farbe: '#3b7a3f',
		bild: 'kappe'
	},
	{
		id: 'fs-3',
		was: 'Hausschuh (links)',
		beschreibung: 'Grau, Größe 32',
		wo: 'Pfarrheim',
		gefunden: '2026-10-09',
		farbe: '#7b8a8c',
		bild: 'schuh'
	},
	{
		id: 'fs-4',
		was: 'Regenjacke',
		beschreibung: 'Gelb, Größe 128',
		wo: 'Erntedank',
		gefunden: '2026-10-04',
		farbe: '#e0a800',
		bild: 'jacke'
	},
	{
		id: 'fs-5',
		was: 'Federpennal',
		beschreibung: 'Rot mit Reißverschluss',
		wo: 'Mini-Probe',
		gefunden: '2026-10-10',
		farbe: '#b8312f',
		bild: 'federpennal'
	}
];

/**
 * Wie lange ein Fundstück schon da ist (Paket 4, Designplan 29.11.), für den
 * Anhänger: „seit heute“, „seit gestern“, „seit 5 Tagen“, ab zwei Wochen in
 * Wochen, nach einem Jahr in Jahren. Beides sind ISO-Tage (JJJJ-MM-TT).
 */
export function liegtSeit(gefunden: string, heute: string): string {
	const tage = Math.round((Date.parse(heute) - Date.parse(gefunden)) / 86_400_000);
	if (tage <= 0) return 'seit heute';
	if (tage === 1) return 'seit gestern';
	if (tage < 14) return `seit ${tage} Tagen`;
	const jahre = Math.floor(tage / 365);
	if (jahre > 1) return `seit über ${jahre} Jahren`;
	return jahre ? 'seit über einem Jahr' : `seit ${Math.floor(tage / 7)} Wochen`;
}
