/**
 * Fantasie-Termine Oktober–Dezember 2026 (Testversion). Gruppenstunden der
 * Füchse und Pfarrgottesdienste reichen bis nach dem 12.12., damit an jedem
 * Stichtag des Prüffensters (13.10.–12.12.) noch welche anstehen.
 */
export type Sondergruppe = 'minis' | 'pfarre' | 'aktion';
/** Jungschar-Gruppen-ID (aus demo.gruppen) oder eine Sondergruppe. */
export type Gruppe = string;
export const sondergruppen: Record<Sondergruppe, { name: string; marke: string }> = {
	minis: { name: 'Minis', marke: 'Minis' },
	pfarre: { name: 'Pfarre', marke: 'Pfarre' },
	aktion: { name: 'Aktionen', marke: 'Aktion' }
};

export type KalenderTermin = {
	id: string;
	start: string; // ISO, lokale Zeit
	ende?: string;
	titel: string;
	ort: string;
	gruppe: Gruppe;
	/** Nur bei Aktionen: angemeldete Kinder (IDs). Sonst über die Gruppe. */
	fuer?: string[];
	hinweis?: string;
	aktionId?: string;
};

export const termine: KalenderTermin[] = [
	{
		id: 'f-1009',
		start: '2026-10-09T16:00',
		ende: '2026-10-09T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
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
		gruppe: 'minis'
	},
	{
		id: 'm-1018',
		start: '2026-10-18T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		hinweis: '9:10 in der Sakristei'
	},
	{
		id: 'f-1023',
		start: '2026-10-23T16:00',
		ende: '2026-10-23T17:30',
		titel: 'Herbstwerkstatt',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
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
		gruppe: 'minis'
	},
	{
		id: 'a-1107',
		start: '2026-11-07T08:30',
		ende: '2026-11-07T17:00',
		titel: 'Herbstausflug Tierpark',
		ort: 'Treffpunkt Kirchenplatz',
		gruppe: 'aktion',
		fuer: ['k-lena'],
		aktionId: 'herbstausflug'
	},
	{
		id: 'm-1108',
		start: '2026-11-08T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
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
		gruppe: 'fuechse'
	},
	{
		id: 'm-1115',
		start: '2026-11-15T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'f-1120',
		start: '2026-11-20T16:00',
		ende: '2026-11-20T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'p-1122',
		start: '2026-11-22T09:30',
		titel: 'Christkönig: Aufnahme neuer Jungscharkinder und Minis',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre'
	},
	{
		id: 'f-1127',
		start: '2026-11-27T16:00',
		ende: '2026-11-27T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'p-1128',
		start: '2026-11-28T17:00',
		titel: 'Adventkranzsegnung',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre'
	},
	{
		id: 'm-1129',
		start: '2026-11-29T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'f-1204',
		start: '2026-12-04T16:00',
		ende: '2026-12-04T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'm-1206',
		start: '2026-12-06T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'f-1211',
		start: '2026-12-11T16:00',
		ende: '2026-12-11T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'a-1212',
		start: '2026-12-12T14:00',
		ende: '2026-12-12T16:00',
		titel: 'Sternsinger-Probe',
		ort: 'Pfarrsaal',
		gruppe: 'aktion',
		fuer: ['k-lena', 'k-jonas'],
		aktionId: 'sternsingen-2027'
	},
	{
		id: 'm-1213',
		start: '2026-12-13T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'f-1218',
		start: '2026-12-18T16:00',
		ende: '2026-12-18T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	}
];

/**
 * Stichtag für die Testversion: Liegt das echte Datum nach den Testdaten,
 * wird der 13. Oktober 2026 verwendet, damit die Demo nie leer ist.
 */
export function demoStichtag(echt: string): string {
	return echt > '2026-12-12' ? '2026-10-13' : echt;
}

/**
 * Zeitpunkt `tage` Tage vor dem Stichtag um `stunde`:`minute` (lokale Zeit) als
 * ISO-Text. Für Startdaten, die an jedem Stichtag gleich frisch sein sollen
 * (R6): Infos, ausgeschriebene Aktionen, veröffentlichte Alben.
 */
export function zeitVor(heute: string, tage: number, stunde = 9, minute = 0): string {
	const [j, m, t] = heute.split('-').map(Number);
	return new Date(j, m - 1, t - tage, stunde, minute).toISOString();
}
