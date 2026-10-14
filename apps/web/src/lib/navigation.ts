/**
 * Feste Navigation (Konzept v2.1, Design-Runde 2):
 * Termine und Aktionen bekommen nie einen eigenen Menüpunkt, sie erscheinen
 * nur als Einträge in diesen Bereichen.
 */
export type NavEintrag = {
	id: string;
	label: string;
	pfad: string;
	/** Nur auf genau diesem Pfad aktiv, nicht auf Unterseiten (z. B. Übersichten). */
	exakt?: boolean;
	icon:
		| 'start'
		| 'kalender'
		| 'aktionen'
		| 'minis'
		| 'mehr'
		| 'spiele'
		| 'fundbuero'
		| 'galerie'
		| 'hilfe'
		| 'einstellungen'
		| 'leitung'
		| 'dienstplan'
		| 'gruppen'
		| 'abzeichen'
		| 'info';
};

/** Untere Leiste am Handy: genau fünf Punkte. */
export const handyNavigation: NavEintrag[] = [
	{ id: 'start', label: 'Start', pfad: '/', icon: 'start' },
	{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
	{ id: 'aktionen', label: 'Aktionen', pfad: '/aktionen', icon: 'aktionen' },
	{ id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' },
	{ id: 'mehr', label: 'Mehr', pfad: '/mehr', icon: 'mehr' }
];

/** Seitenleiste am PC, in Gruppen. */
export const pcNavigation: { titel?: string; eintraege: NavEintrag[] }[] = [
	{
		eintraege: [
			{ id: 'start', label: 'Übersicht', pfad: '/', icon: 'start' },
			{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
			{ id: 'aktionen', label: 'Aktionen & Anmeldungen', pfad: '/aktionen', icon: 'aktionen' },
			{ id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' }
		]
	},
	{
		titel: 'Werkzeuge',
		eintraege: [
			{ id: 'spiele', label: 'Spielesammlung', pfad: '/spiele', icon: 'spiele' },
			{ id: 'fundbuero', label: 'Fundbüro', pfad: '/fundbuero', icon: 'fundbuero' },
			{ id: 'galerie', label: 'Galerie', pfad: '/galerie', icon: 'galerie' }
		]
	}
];

/**
 * Leitungsbereich: eigene Gruppe in der Seitenleiste, nur in der Ansicht „Leitung“.
 * Am Handy erreichbar über „Mehr“ und die Startseite, dort mit Unter-Tabs.
 */
export const leitungNavigation: NavEintrag[] = [
	{ id: 'leitung', label: 'Übersicht', pfad: '/leitung', icon: 'leitung', exakt: true },
	{ id: 'leitung-gruppen', label: 'Gruppen', pfad: '/leitung/gruppen', icon: 'gruppen' },
	{ id: 'leitung-termine', label: 'Termine planen', pfad: '/leitung/termine', icon: 'kalender' },
	{ id: 'leitung-minis', label: 'Dienstplan', pfad: '/leitung/minis', icon: 'dienstplan' },
	{ id: 'leitung-aktionen', label: 'Anmeldungen', pfad: '/leitung/aktionen', icon: 'aktionen' },
	{ id: 'leitung-abzeichen', label: 'Abzeichen', pfad: '/leitung/abzeichen', icon: 'abzeichen' },
	{ id: 'leitung-info', label: 'Info an die Gruppe', pfad: '/leitung/info', icon: 'info' }
];

/** Immer unten in der Seitenleiste bzw. unter „Mehr“. */
export const fussNavigation: NavEintrag[] = [
	{ id: 'hilfe', label: 'Hilfe & Kinderschutz', pfad: '/hilfe', icon: 'hilfe' },
	{ id: 'einstellungen', label: 'Einstellungen', pfad: '/einstellungen', icon: 'einstellungen' }
];

/** Ist ein Menüpunkt für den aktuellen Pfad aktiv? Start nur exakt, sonst auch Unterseiten. */
export function istAktiv(eintragPfad: string, aktuellerPfad: string, exakt = false): boolean {
	if (eintragPfad === '/') return aktuellerPfad === '/' || aktuellerPfad === '';
	if (exakt) return aktuellerPfad === eintragPfad || aktuellerPfad === eintragPfad + '/';
	return aktuellerPfad === eintragPfad || aktuellerPfad.startsWith(eintragPfad + '/');
}

/** Entfernt den Basispfad (z. B. „/jungschar-hub“ auf GitHub Pages) vom aktuellen Pfad. */
export function ohneBasis(pfad: string, basis: string): string {
	const b = basis.replace(/\/$/, '');
	if (b && pfad.startsWith(b)) pfad = pfad.slice(b.length);
	return pfad === '' ? '/' : pfad;
}
