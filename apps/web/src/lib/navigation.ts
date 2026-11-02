/**
 * Feste Navigation (Konzept v2.1, Design-Runde 2):
 * Termine und Aktionen bekommen nie einen eigenen Menüpunkt, sie erscheinen
 * nur als Einträge in diesen Bereichen.
 */
import type { Rolle } from './demo/konten';
import { wortschatz } from './wortschatz';

export type NavEintrag = {
	id: string;
	label: string;
	pfad: string;
	/** Nur auf genau diesem Pfad aktiv, nicht auf Unterseiten (z. B. Übersichten). */
	exakt?: boolean;
	/** Weitere Pfade, auf denen der Punkt als aktiv gilt (zugehörige Seiten). */
	auch?: string[];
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
		| 'info'
		| 'person';
};

/** Untere Leiste am Handy: genau fünf Punkte. */
export const handyNavigation: NavEintrag[] = [
	{ id: 'start', label: wortschatz.start.name, pfad: '/', icon: 'start' },
	{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
	{ id: 'aktionen', label: wortschatz.aktionen.name, pfad: '/aktionen', icon: 'aktionen' },
	{ id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' },
	{ id: 'mehr', label: 'Mehr', pfad: '/mehr', icon: 'mehr' }
];

/** Seitenleiste am PC, in Gruppen. */
export const pcNavigation: { titel?: string; eintraege: NavEintrag[] }[] = [
	{
		eintraege: [
			{ id: 'start', label: wortschatz.start.name, pfad: '/', icon: 'start' },
			{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
			{ id: 'aktionen', label: wortschatz.aktionen.name, pfad: '/aktionen', icon: 'aktionen' },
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

/** Immer unten in der Seitenleiste bzw. unter „Mehr“. */
export const fussNavigation: NavEintrag[] = [
	{ id: 'hilfe', label: wortschatz.hilfe.name, pfad: '/hilfe', icon: 'hilfe' },
	{ id: 'einstellungen', label: 'Einstellungen', pfad: '/einstellungen', icon: 'einstellungen' }
];

/**
 * Leitung: dieselbe Navigation wie alle, an erster Stelle EIN Punkt
 * „Leitungsraum“ statt „Start“ (Wunsch des Projektinitiators, 16.10.2026).
 * Er bleibt auf allen Seiten des Leitungsbereichs aktiv.
 */
const leitungsraum: NavEintrag = {
	id: 'leitung',
	label: 'Leitungsraum',
	pfad: '/leitung',
	icon: 'leitung'
};

/**
 * Für Eltern (und eine Leitung mit Eltern-Konto): das Stammblatt der eigenen Kinder (Paket 4), Infos der
 * Leitung und der Abenteuer-Pass der Kinder (Spez. §3).
 */
const familienEintraege: NavEintrag[] = [
	{ id: 'kinder', label: 'Meine Kinder', pfad: '/mehr/kinder', icon: 'gruppen' },
	{ id: 'infos', label: 'Infos', pfad: '/mehr/infos', icon: 'info' },
	{ id: 'pass', label: wortschatz.abenteuerPass.name, pfad: '/mehr/pass', icon: 'abzeichen' }
];

/**
 * Jugendliche und Mitglieder ab 18 (beide Rolle `jugend`): ihr eigenes
 * Stammblatt. Am PC als kleine Gruppe „Ich“, genau wie „Familie“ bei den
 * Eltern, statt eines persönlichen Punkts zwischen den Werkzeugen.
 */
const ichEintraege: NavEintrag[] = [
	{ id: 'daten', label: 'Meine Daten', pfad: '/mehr/kinder', icon: 'person' }
];

/** Untere Leiste am Handy je Kontoart: genau fünf Punkte. */
export function hauptNavigation(rolle: Rolle): NavEintrag[] {
	return rolle === 'leitung' ? [leitungsraum, ...handyNavigation.slice(1)] : handyNavigation;
}

/**
 * Seitenleiste am PC je Kontoart. `mitFamilie`: Leitung mit Eltern-Konto (GL
 * zugleich Elternteil) bekommt die Gruppe „Familie“ an derselben Stelle wie
 * Eltern, zwischen Hauptnavigation und Werkzeugen. Bei anderen Rollen ohne Wirkung.
 */
export function seitenNavigation(
	rolle: Rolle,
	mitFamilie = false
): { titel?: string; eintraege: NavEintrag[] }[] {
	// Am PC gibt es kein „Mehr“: Eltern bekommen ihre Familienpunkte, Jugendliche
	// und Mitglieder „Meine Daten“ als eigene kleine Gruppe.
	if (rolle === 'eltern')
		return [pcNavigation[0], { titel: 'Familie', eintraege: familienEintraege }, pcNavigation[1]];
	if (rolle === 'jugend')
		return [pcNavigation[0], { titel: 'Ich', eintraege: ichEintraege }, pcNavigation[1]];
	const [haupt, ...rest] = pcNavigation;
	return [
		{ eintraege: [leitungsraum, ...haupt.eintraege.slice(1)] },
		...(mitFamilie ? [{ titel: 'Familie', eintraege: familienEintraege }] : []),
		...rest
	];
}

/**
 * Kacheln unter „Mehr“: alles, was nicht schon in der unteren Leiste steht.
 * `mitFamilie` wie bei `seitenNavigation`.
 */
export function mehrNavigation(rolle: Rolle, mitFamilie = false): NavEintrag[] {
	return [
		...(rolle === 'eltern' || (rolle === 'leitung' && mitFamilie) ? familienEintraege : []),
		...(rolle === 'jugend' ? ichEintraege : []),
		...pcNavigation[1].eintraege,
		...fussNavigation
	];
}

/** Ist ein Menüpunkt aktiv, auf seinem Pfad oder einer zugehörigen Seite? */
export function eintragAktiv(e: NavEintrag, pfad: string): boolean {
	return istAktiv(e.pfad, pfad, e.exakt) || (e.auch ?? []).some((p) => istAktiv(p, pfad));
}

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
