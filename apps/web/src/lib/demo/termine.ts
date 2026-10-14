/** Fantasie-Termine Oktober–Dezember 2026 (Testversion). */
export type Gruppe = 'fuechse' | 'wichtel' | 'minis' | 'pfarre' | 'aktion';

export type KalenderTermin = {
	id: string;
	start: string; // ISO, lokale Zeit
	ende?: string;
	titel: string;
	ort: string;
	gruppe: Gruppe;
	fuer?: string;
	hinweis?: string;
	aktionId?: string;
};

export const gruppenNamen: Record<Gruppe, string> = {
	fuechse: 'Füchse',
	wichtel: 'Wichtel',
	minis: 'Minis',
	pfarre: 'Pfarre',
	aktion: 'Aktionen'
};

/** Eindeutige Beschriftung für Marken an Terminen: Was ist eine Gruppe, was nicht? */
export const gruppenMarke: Record<Gruppe, string> = {
	fuechse: 'Gruppe Füchse',
	wichtel: 'Gruppe Wichtel',
	minis: 'Minis',
	pfarre: 'Pfarre',
	aktion: 'Aktion'
};

export const termine: KalenderTermin[] = [
	{
		id: 'f-1009',
		start: '2026-10-09T16:00',
		ende: '2026-10-09T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		fuer: 'Lena'
	},
	{
		id: 'w-1009',
		start: '2026-10-09T17:30',
		ende: '2026-10-09T18:30',
		titel: 'Gruppenstunde Wichtel',
		ort: 'Pfarrheim',
		gruppe: 'wichtel'
	},
	{
		id: 'f-1016',
		start: '2026-10-16T16:00',
		ende: '2026-10-16T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		fuer: 'Lena',
		hinweis: 'Hausschuhe mitnehmen'
	},
	{
		id: 'w-1016',
		start: '2026-10-16T17:30',
		ende: '2026-10-16T18:30',
		titel: 'Gruppenstunde Wichtel',
		ort: 'Pfarrheim',
		gruppe: 'wichtel'
	},
	{
		id: 'm-1017',
		start: '2026-10-17T10:00',
		ende: '2026-10-17T11:00',
		titel: 'Mini-Probe',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		fuer: 'Jonas'
	},
	{
		id: 'm-1018',
		start: '2026-10-18T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		fuer: 'Jonas',
		hinweis: '9:10 in der Sakristei'
	},
	{
		id: 'f-1023',
		start: '2026-10-23T16:00',
		ende: '2026-10-23T17:30',
		titel: 'Herbstwerkstatt',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		fuer: 'Lena',
		hinweis: 'Alte Kleidung anziehen'
	},
	{
		id: 'm-1025',
		start: '2026-10-25T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'm-1101',
		start: '2026-11-01T14:00',
		titel: 'Allerheiligen mit Friedhofsgang',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		fuer: 'Jonas'
	},
	{
		id: 'a-1107',
		start: '2026-11-07T08:30',
		ende: '2026-11-07T17:00',
		titel: 'Herbstausflug Tierpark',
		ort: 'Treffpunkt Kirchenplatz',
		gruppe: 'aktion',
		fuer: 'Lena',
		aktionId: 'herbstausflug'
	},
	{
		id: 'p-1111',
		start: '2026-11-11T17:00',
		titel: 'Martinsfest mit Laternenumzug',
		ort: 'Kirchenplatz',
		gruppe: 'pfarre',
		hinweis: 'Laterne aus der Herbstwerkstatt'
	},
	{
		id: 'f-1113',
		start: '2026-11-13T16:00',
		ende: '2026-11-13T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		fuer: 'Lena'
	},
	{
		id: 'f-1120',
		start: '2026-11-20T16:00',
		ende: '2026-11-20T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		fuer: 'Lena'
	},
	{
		id: 'p-1122',
		start: '2026-11-22T09:30',
		titel: 'Christkönig: Aufnahme neuer Jungscharkinder und Minis',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre'
	},
	{
		id: 'p-1128',
		start: '2026-11-28T17:00',
		titel: 'Adventkranzsegnung',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre'
	},
	{
		id: 'a-1212',
		start: '2026-12-12T14:00',
		ende: '2026-12-12T16:00',
		titel: 'Sternsinger-Probe',
		ort: 'Pfarrsaal',
		gruppe: 'aktion',
		fuer: 'Lena, Jonas',
		aktionId: 'sternsingen-2027'
	}
];

/**
 * Stichtag für die Testversion: Liegt das echte Datum nach den Testdaten,
 * wird der 13. Oktober 2026 verwendet, damit die Demo nie leer ist.
 */
export function demoStichtag(echt: string): string {
	return echt > '2026-12-12' ? '2026-10-13' : echt;
}
