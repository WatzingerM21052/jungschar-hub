/**
 * „Neu in der App“ (0033): feste Liste, neueste zuerst. Ein Eintrag reicht, um
 * alle Betroffenen einmal darauf hinzuweisen; ohne neuen Eintrag bleibt es
 * still. Älter als ein Jahr verschwindet von selbst.
 *
 * Nicht mit „Neuigkeiten“ verwechseln, das sind Infos und Briefe der Leitung.
 */
import type { IconName } from './icons';

export type AppNeuheit = {
	/** Tag, ab dem es das gibt (ISO). */
	seit: string;
	titel: string;
	text: string;
	icon: IconName;
	fuer: 'alle' | 'familie' | 'leitung';
	/** Wo man es findet. */
	pfad?: string;
	/** Gibt es im Testbereich nicht. */
	nurEcht?: true;
};

export const APP_NEUHEITEN: readonly AppNeuheit[] = [
	{
		seit: '2027-01-05',
		titel: 'Passwort vergessen?',
		text: 'Bestätige deine E-Mail-Adresse, dann bekommst du jederzeit selbst einen Link.',
		icon: 'mail',
		fuer: 'alle',
		pfad: '/konto',
		nurEcht: true
	},
	{
		seit: '2027-01-04',
		titel: 'Nachrichten aufs Handy',
		text: 'Wenn etwas abgesagt oder verschoben wird. Schalte sie auf deinem Gerät ein.',
		icon: 'bell',
		fuer: 'alle',
		pfad: '/einstellungen#benachrichtigungen',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Euer Jahr im Rückblick',
		text: 'Stunden, Aktionen, Dienste und Abzeichen auf einen Blick.',
		icon: 'sparkles',
		fuer: 'familie',
		pfad: '/mehr/pass'
	},
	{
		seit: '2027-01-03',
		titel: 'Umfragen',
		text: 'Kurze Fragen der Leitung, mit einem Tipp beantwortet.',
		icon: 'list-checks',
		fuer: 'alle',
		pfad: '/neuigkeiten'
	},
	{
		seit: '2027-01-03',
		titel: 'Offline mitnehmen',
		text: 'Ablauf und Packliste einer Aktion auch ohne Internet.',
		icon: 'download',
		fuer: 'alle',
		pfad: '/aktionen'
	},
	{
		seit: '2027-01-03',
		titel: 'Fahrgemeinschaft',
		text: 'Bei Aktionen Plätze im Auto anbieten oder suchen.',
		icon: 'car',
		fuer: 'familie',
		pfad: '/aktionen'
	},
	{
		seit: '2027-01-03',
		titel: 'Wer bringt was?',
		text: 'Kuchen, Getränke, Werkzeug: Bei Aktionen sagst du mit einem Tipp zu.',
		icon: 'check',
		fuer: 'alle',
		pfad: '/aktionen'
	},
	{
		seit: '2027-01-03',
		titel: 'Kalender abonnieren',
		text: 'Termine und Minis-Dienste kommen von selbst in den Kalender am Handy.',
		icon: 'calendar-plus',
		fuer: 'alle',
		pfad: '/kalender',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Mini-Führerschein',
		text: 'Neue Minis sammeln Haken bis zur Aufnahme, am Ende wartet die Urkunde.',
		icon: 'sparkles',
		fuer: 'alle',
		pfad: '/minis'
	},
	{
		seit: '2027-01-03',
		titel: 'Sternsingen und Ratschen in Gruppen',
		text: 'Teile die Angemeldeten auf. Familien sehen Gebiet, Zeit und Begleitung.',
		icon: 'users',
		fuer: 'leitung',
		pfad: '/aktionen'
	},
	{
		seit: '2027-01-03',
		titel: 'Bastelideen und mehr Spiele',
		text: 'Basteln hat einen eigenen Reiter, dazu kommen Spiele ab 11 und kurze für draußen.',
		icon: 'palette',
		fuer: 'alle',
		pfad: '/basteln'
	},
	{
		seit: '2027-01-03',
		titel: 'Videos in Alben',
		text: 'Bis 2 Minuten lang. Die App verkleinert sie vor dem Hochladen.',
		icon: 'play',
		fuer: 'leitung',
		pfad: '/galerie',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Rezepte von Webseiten und Fotos',
		text: 'Link einfügen oder Rezept fotografieren, die App liest die Zutaten heraus.',
		icon: 'camera',
		fuer: 'leitung',
		pfad: '/leitung/rezepte'
	},
	{
		seit: '2027-01-03',
		titel: 'Gottesdienste aus der Wochenordnung',
		text: 'Im Minis-Plan übernimmst du sie mit ein paar Tipps, auch neue Uhrzeiten.',
		icon: 'church',
		fuer: 'leitung',
		pfad: '/leitung/minis'
	},
	{
		seit: '2027-01-03',
		titel: 'Mit Google oder GitHub einloggen',
		text: 'Einmal unter „Konto & Sicherheit“ verknüpfen, dann brauchst du kein Passwort mehr.',
		icon: 'link',
		fuer: 'alle',
		pfad: '/konto',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Stammblatt',
		text: 'Tipp in der Gruppe auf einen Namen, und du siehst alles Wichtige auf einer Seite.',
		icon: 'id-card',
		fuer: 'leitung',
		pfad: '/leitung/gruppe',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Erlaubnisse und Abholung',
		text: 'Trag ein, was dein Kind darf und wer es abholen kann.',
		icon: 'user-round-check',
		fuer: 'familie',
		pfad: '/konto/kinder',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Jahreswechsel',
		text: 'Wer zu alt für die Gruppe ist, zieht mit einem Tipp in die nächste weiter.',
		icon: 'arrow-left-right',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Wer war dabei?',
		text: 'Am Tag der Aktion in der Anmeldeliste abhaken und allen ein Abzeichen geben.',
		icon: 'circle-check',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Kalender für Familien',
		text: 'Gruppenstunden, Aktionen und Termine der Pfarre auf einen Blick.',
		icon: 'calendar',
		fuer: 'familie',
		pfad: '/kalender',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Mehr für Gruppenleitungen',
		text: 'Leitungsraum, Kalender, Rezepte und Lagerplanung sind jetzt auch für euch da.',
		icon: 'users',
		fuer: 'leitung',
		pfad: '/leitung',
		nurEcht: true
	},
	{
		seit: '2027-01-03',
		titel: 'Bilder für Gruppen und Abzeichen',
		text: 'Zehn neue Aufnäher oder ein eigenes Bild.',
		icon: 'galerie',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2027-01-02',
		titel: 'Rechte einschränken',
		text: 'Der Admin kann einer Gruppenleitung einzelne Rechte wegnehmen und zurückgeben.',
		icon: 'lock',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2027-01-01',
		titel: 'Löschung beantragen',
		text: 'Bei „Meine Kinder“ kannst du alle Daten eines Kindes löschen lassen.',
		icon: 'trash',
		fuer: 'familie',
		pfad: '/konto/kinder',
		nurEcht: true
	},
	{
		seit: '2027-01-01',
		titel: 'Papierkorb für Kinder',
		text: 'Verantwortliche können Kinder löschen, der Admin holt sie bei Bedarf zurück.',
		icon: 'trash',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2026-12-31',
		titel: 'Karte für den Tag der Aktion',
		text: 'Am Tag selbst steht ganz oben, was gerade dran ist.',
		icon: 'clock',
		fuer: 'alle',
		pfad: '/aktionen'
	},
	{
		seit: '2026-12-31',
		titel: 'Eigene Schnellzugriffe',
		text: 'Such dir vier Wege aus, die du oft brauchst.',
		icon: 'zap',
		fuer: 'alle',
		pfad: '/einstellungen#listen'
	},
	{
		seit: '2026-12-31',
		titel: 'Geschwister gemeinsam anmelden',
		text: 'Bei einer Aktion gleich mehrere Kinder ankreuzen.',
		icon: 'users',
		fuer: 'familie',
		pfad: '/aktionen'
	},
	{
		seit: '2026-12-31',
		titel: 'Aktionen und Termine teilen',
		text: 'Am Handy über das Teilen-Menü, am PC als Text zum Kopieren.',
		icon: 'share',
		fuer: 'alle',
		pfad: '/aktionen'
	},
	{
		seit: '2026-12-30',
		titel: 'Lange Formulare in Teilen',
		text: 'Angefangenes bleibt 14 Tage auf deinem Gerät.',
		icon: 'list-checks',
		fuer: 'leitung'
	},
	{
		seit: '2026-12-30',
		titel: 'Als Elternteil ansehen',
		text: 'Im Profilmenü siehst du die App so, wie Eltern sie sehen.',
		icon: 'eye',
		fuer: 'leitung',
		nurEcht: true
	},
	{
		seit: '2026-12-28',
		titel: 'Suche auf jeder Seite',
		text: 'Oben auf die Lupe tippen.',
		icon: 'search',
		fuer: 'alle'
	}
];

export type Sicht = { leitung: boolean; familie: boolean; echt: boolean };

/** Was die Person betrifft, höchstens ein Jahr alt. */
export function neuheitenFuer(
	sicht: Sicht,
	heute: string,
	liste: readonly AppNeuheit[] = APP_NEUHEITEN
): AppNeuheit[] {
	const grenze = `${Number(heute.slice(0, 4)) - 1}${heute.slice(4)}`;
	return liste
		.filter((n) => n.seit > grenze && (sicht.echt || !n.nurEcht))
		.filter((n) => n.fuer === 'alle' || sicht[n.fuer])
		.sort((a, b) => b.seit.localeCompare(a.seit));
}
