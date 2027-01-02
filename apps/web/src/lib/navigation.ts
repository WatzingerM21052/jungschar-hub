/**
 * Feste Navigation (Konzept v2.1, Design-Runde 2):
 * Termine und Aktionen bekommen nie einen eigenen Menüpunkt, sie erscheinen
 * nur als Einträge in diesen Bereichen.
 */
import type { Rolle } from './demo/konten';
import { mitOffenemWeg } from './echt/offen.svelte';
import type { IconName } from './icons';
import type { LeitungsWerkzeug } from './verwaltung/rechte';
import { wortschatz } from './wortschatz';

export type NavEintrag = {
	id: string;
	label: string;
	pfad: string;
	/** Nur auf genau diesem Pfad aktiv, nicht auf Unterseiten (z. B. Übersichten). */
	exakt?: boolean;
	/** Weitere Pfade, auf denen der Punkt als aktiv gilt (zugehörige Seiten). */
	auch?: string[];
	/** Name aus dem Icon-Satz (`lib/icons.ts`). */
	icon: IconName;
};

/** Untere Leiste am Handy: genau vier Punkte (Brief §5.1). */
export const handyNavigation: NavEintrag[] = [
	// Auch auf „Alle Neuigkeiten“ aktiv, der Seite hinter der Startseite (Rework P6).
	{ id: 'start', label: wortschatz.start.name, pfad: '/', icon: 'start', auch: ['/neuigkeiten'] },
	{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
	{
		id: 'aktivitaeten',
		label: 'Aktivitäten',
		pfad: '/aktivitaeten',
		icon: 'aktivitaeten',
		auch: ['/aktionen', '/minis']
	},
	{
		id: 'menue',
		label: 'Menü',
		pfad: '/mehr',
		icon: 'mehr',
		auch: [
			'/spiele',
			'/gruppenstunden',
			'/basteln',
			'/spielgeschichten',
			'/rituale',
			'/fundbuero',
			'/galerie',
			'/archiv',
			'/hilfe',
			'/einstellungen',
			// Kategorieübersichten (Rework P3), am Handy über die Menütitel erreichbar
			'/mein-bereich',
			'/entdecken',
			'/organisation'
		]
	}
];

/** Punkt im Profilmenü (Rework P4, Spez. §3.1). */
export type ProfilEintrag = {
	id: 'profil' | 'einstellungen' | 'anleitung' | 'hilfe' | 'feedback' | 'konto';
	label: string;
	pfad: string;
	icon: IconName;
};

const profilEintraege: ProfilEintrag[] = [
	{ id: 'profil', label: 'Profil', pfad: '/profil', icon: 'user' },
	{ id: 'einstellungen', label: 'Einstellungen', pfad: '/einstellungen', icon: 'einstellungen' },
	{ id: 'anleitung', label: 'Anleitung', pfad: '/anleitung', icon: 'book-open' },
	{ id: 'hilfe', label: 'Hilfe & Kinderschutz', pfad: '/hilfe', icon: 'hilfe' },
	{ id: 'feedback', label: 'Feedback & Kontakt', pfad: '/feedback', icon: 'message-square' },
	{ id: 'konto', label: 'Konto & Sicherheit', pfad: '/konto', icon: 'lock' }
];

/**
 * Punkte des Profilmenüs in dieser Reihenfolge (Brief §5.3). „Ansicht wechseln“
 * (nur Testversion) und „Ausloggen“ sind Aktionen ohne Pfad, ihre Icons stehen
 * in `profilAktionIcons`.
 */
export function profilMenue(): ProfilEintrag[] {
	return mitOffenemWeg(profilEintraege);
}

/** Icons der zwei Aktionen im Profilmenü, verschieden von allen Punkten. */
export const profilAktionIcons = {
	wechseln: 'arrow-left-right',
	eltern: 'eye',
	ausloggen: 'log-out'
} as const satisfies Record<string, IconName>;

/** Footer unter jeder Seite, genau diese Links, kein Kontakt (Brief §5.4). */
export const footerLinks: { id: string; label: string; pfad: string }[] = [
	{ id: 'anleitung', label: 'Anleitung', pfad: '/anleitung' },
	{ id: 'hilfe', label: 'Hilfe', pfad: '/hilfe' },
	{ id: 'impressum', label: 'Impressum', pfad: '/impressum' },
	{ id: 'datenschutz', label: 'Datenschutz', pfad: '/datenschutz' },
	{ id: 'nutzungsbedingungen', label: 'Nutzungsbedingungen', pfad: '/nutzungsbedingungen' }
];

/**
 * Leitung: dieselbe Navigation wie alle, an erster Stelle EIN Punkt
 * „Leitungsraum“ statt „Start“ (Wunsch des Projektinitiators, 16.10.2026).
 * Am Handy bleibt er auf allen Seiten des Leitungsbereichs aktiv, am PC nur auf
 * `/leitung` selbst (`pcKategorien`).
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
	{ id: 'kinder', label: 'Meine Kinder', pfad: '/mehr/kinder', icon: 'smile' },
	{ id: 'infos', label: wortschatz.neuigkeiten.name, pfad: '/mehr/infos', icon: 'info' },
	{ id: 'pass', label: wortschatz.abenteuerPass.name, pfad: '/mehr/pass', icon: 'abzeichen' }
];

/**
 * Jugendliche und Mitglieder ab 18 (beide Rolle `jugend`): ihr eigenes
 * Stammblatt, in „Mein Bereich“ an derselben Stelle wie die Familienpunkte.
 */
const ichEintraege: NavEintrag[] = [
	{ id: 'daten', label: 'Meine Daten', pfad: '/mehr/kinder', icon: 'id-card' }
];

/** Untere Leiste am Handy je Kontoart: genau vier Punkte. */
export function hauptNavigation(rolle: Rolle): NavEintrag[] {
	return mitOffenemWeg(
		rolle === 'leitung' ? [leitungsraum, ...handyNavigation.slice(1)] : handyNavigation
	);
}

export type MenueEintrag = NavEintrag & { hinweis: string };
export type MenueKategorie = {
	id: 'bereich' | 'entdecken' | 'organisation';
	titel: string;
	eintraege: MenueEintrag[];
};

const hinweise: Record<string, string> = {
	aktionen: 'Ausflüge, Lager, Feste',
	minis: 'Dienstwochen und wo Minis gebraucht werden',
	kinder: 'Stammblatt, Notfallkarte, Einwilligungen',
	daten: 'Stammblatt und was deine Eltern sehen',
	infos: 'Infos der Leitung, neue Aktionen und Alben',
	archiv: 'Vergangenes und Erledigtes, mit Suche',
	pass: 'Abzeichen eurer Kinder',
	galerie: 'Fotos von Aktionen',
	ideen: 'Spiele, Gruppenstunden und Spielgeschichten',
	fundbuero: 'Liegen gebliebene Sachen'
};

/** Leitungswerkzeuge im Menü, Reihenfolge wie `leitungsWerkzeuge` (Rework P2). */
/**
 * `null`: kein eigener Menüpunkt. „Planen“ (Termine und Infos) ist seit 30.11.
 * im Kalender aufgegangen; seit Block F1 gehören die Elternbriefe dazu.
 */
const werkzeugEintraege: Record<LeitungsWerkzeug, MenueEintrag | null> = {
	gruppe: {
		id: 'gruppe',
		label: 'Gruppe',
		pfad: '/leitung/gruppe',
		icon: 'gruppen',
		hinweis: 'Kinder, Anwesenheit, Abzeichen'
	},
	planen: {
		id: 'elternbriefe',
		label: 'Elternbriefe',
		pfad: '/leitung/elternbriefe',
		icon: 'mail',
		hinweis: 'Briefe an die Eltern, Elternabende, Vorlagen und Druck',
		auch: ['/leitung/elternabend']
	},
	minis: {
		id: 'minisplan',
		label: wortschatz.minisDienstplan.name,
		pfad: '/leitung/minis',
		icon: 'minisplan',
		hinweis: 'Dienstwochen, Vertretungen und Extra-Dienste bestätigen'
	},
	aktionen: {
		id: 'leitung-aktionen',
		label: wortschatz.anmeldungenKueche.name,
		pfad: '/leitung/aktionen',
		// Block E2b: die Rezeptsammlung ist ein Reiter dieses Punkts.
		auch: ['/leitung/rezepte'],
		icon: 'chef-hat',
		hinweis: 'Wer kommt mit, was wird gekocht'
	},
	verwaltung: {
		id: 'verwaltung',
		label: 'Verwaltung',
		pfad: '/leitung/verwaltung',
		icon: 'folder-cog',
		hinweis: 'Personen, Anfragen, Papierkorb'
	}
};
const reihenfolge: LeitungsWerkzeug[] = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'];

/** Entdecken in Menü und PC-Seitenleiste in dieser Reihenfolge (Brief §5.2). */
const entdeckenEintraege: NavEintrag[] = [
	{ id: 'galerie', label: 'Galerie', pfad: '/galerie', icon: 'galerie' },
	// User 13.12.: Spiele, Gruppenstunden und Spielgeschichten (seit Block D auch Rituale) unter EINEM Punkt;
	// auf den drei Seiten wechseln Reiter (`IdeenReiter`) zwischen ihnen.
	{
		id: 'ideen',
		label: 'Ideenkiste',
		pfad: '/spiele',
		icon: 'spiele',
		auch: ['/gruppenstunden', '/basteln', '/spielgeschichten', '/rituale']
	},
	{ id: 'fundbuero', label: 'Fundbüro', pfad: '/fundbuero', icon: 'fundbuero' },
	// Struktur-Audit 30.11. (Nr. 6): fester Platz statt nur kleiner Links auf einzelnen Seiten.
	{ id: 'archiv', label: 'Archiv', pfad: '/archiv', icon: 'history' }
];

/** Die zwei Zugänge der Übersicht `/aktivitaeten` (Rework P2). */
const aktivitaetenEintraege: NavEintrag[] = [
	{ id: 'aktionen', label: wortschatz.aktionen.name, pfad: '/aktionen', icon: 'aktionen' },
	{ id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' }
];

const mitHinweis = (e: NavEintrag): MenueEintrag => ({ ...e, hinweis: hinweise[e.id] ?? '' });

/**
 * Kategorien der Menüseite `/mehr` (Brief §5.2, Rework P2). Die Sichtbarkeit
 * der Leitungswerkzeuge kommt von außen (`leitungsWerkzeuge`). Ohne Leitungsrolle
 * gibt es nie eine Organisation. Leere Kategorien fallen weg. Konto, Hilfe und
 * Einstellungen stehen seit Rework P4 im Profilmenü (`profilMenue`).
 */
export function menueNavigation(
	rolle: Rolle,
	mitFamilie: boolean,
	werkzeuge: readonly LeitungsWerkzeug[]
): MenueKategorie[] {
	const bereich =
		rolle === 'eltern' || (rolle === 'leitung' && mitFamilie)
			? familienEintraege
			: rolle === 'jugend'
				? ichEintraege
				: [];
	const organisation =
		rolle === 'leitung'
			? reihenfolge
					.filter((w) => werkzeuge.includes(w))
					.map((w) => werkzeugEintraege[w])
					.filter((e): e is MenueEintrag => e !== null)
			: [];
	const kategorien: MenueKategorie[] = [
		{ id: 'bereich', titel: 'Mein Bereich', eintraege: bereich.map(mitHinweis) },
		{ id: 'entdecken', titel: 'Entdecken', eintraege: entdeckenEintraege.map(mitHinweis) },
		{ id: 'organisation', titel: 'Organisation', eintraege: organisation }
	];
	return kategorien
		.map((k) => ({ ...k, eintraege: mitOffenemWeg(k.eintraege) }))
		.filter((k) => k.eintraege.length > 0);
}

/** Übersichtsseite je Kategorie (Rework P3, Spez. §5). */
export const uebersichtPfade = {
	aktivitaeten: '/aktivitaeten',
	bereich: '/mein-bereich',
	entdecken: '/entdecken',
	organisation: '/organisation'
} as const;

export type PcKategorie = {
	art: 'kategorie';
	id: keyof typeof uebersichtPfade;
	titel: string;
	/** Übersicht; bei genau einem Eintrag dessen Pfad (keine Übersicht mit nur einer Karte). */
	pfad: string;
	icon: IconName;
	eintraege: MenueEintrag[];
};
export type PcBlock = { art: 'punkt'; eintrag: NavEintrag } | PcKategorie;

/**
 * Seitenleiste am PC (Rework P3, Spez. §2): Start bzw. Leitungsraum und Kalender
 * als Einzelpunkte, danach die Kategorien. Baut auf `menueNavigation` auf, damit
 * PC und Handy nicht auseinanderlaufen. Rolle und Werkzeuge kommen wie dort von
 * außen (`navRolle()`, `kontoSicht()`, nie die wirkende Rolle, #79). Leere
 * Kategorien fallen weg.
 *
 * Der Leitungsraum ist hier nur auf `/leitung` selbst aktiv, die Werkzeuge
 * markieren ihre eigenen Seiten. So leuchten nie zwei Punkte gleichzeitig.
 */
export function pcKategorien(
	rolle: Rolle,
	mitFamilie: boolean,
	werkzeuge: readonly LeitungsWerkzeug[]
): PcBlock[] {
	const start: NavEintrag =
		rolle === 'leitung' ? { ...leitungsraum, exakt: true } : handyNavigation[0];
	const menue = menueNavigation(rolle, mitFamilie, werkzeuge);
	const aus = (id: MenueKategorie['id']) => menue.find((k) => k.id === id)?.eintraege ?? [];
	const kategorie = (
		id: PcKategorie['id'],
		titel: string,
		icon: IconName,
		eintraege: MenueEintrag[]
	): PcKategorie[] =>
		eintraege.length === 0
			? []
			: [
					{
						art: 'kategorie',
						id,
						titel,
						icon,
						eintraege,
						pfad: eintraege.length === 1 ? eintraege[0].pfad : uebersichtPfade[id]
					}
				];
	return [
		{ art: 'punkt', eintrag: start },
		...mitOffenemWeg([handyNavigation[1]]).map((eintrag): PcBlock => ({ art: 'punkt', eintrag })),
		...kategorie(
			'aktivitaeten',
			'Aktivitäten',
			'aktivitaeten',
			mitOffenemWeg(aktivitaetenEintraege.map(mitHinweis))
		),
		...kategorie('bereich', 'Mein Bereich', 'person', aus('bereich')),
		...kategorie('entdecken', 'Entdecken', 'entdecken', aus('entdecken')),
		...kategorie('organisation', 'Organisation', 'organisation', aus('organisation'))
	];
}

/** Ist eine Kategorie aktiv, auf ihrer Übersicht oder einem ihrer Einträge? */
export function kategorieAktiv(k: PcKategorie, pfad: string): boolean {
	return (
		istAktiv(k.pfad, pfad) ||
		istAktiv(uebersichtPfade[k.id], pfad) ||
		k.eintraege.some((e) => eintragAktiv(e, pfad))
	);
}

/** Ist ein Menüpunkt aktiv, auf seinem Pfad oder einer zugehörigen Seite? */
export function eintragAktiv(e: NavEintrag, pfad: string): boolean {
	return istAktiv(e.pfad, pfad, e.exakt) || (e.auch ?? []).some((p) => istAktiv(p, pfad));
}

/**
 * Seiten des Leitungsbereichs, die reine Minis-Verantwortliche sehen (P0b,
 * Review Block 4 W2): eine feste Liste der Routen statt eines Pfad-Präfixes,
 * damit eine neue Unterseite unter /leitung/minis nicht unbemerkt aufgeht.
 */
const NUR_MINIS_ROUTEN: readonly string[] = [
	'/leitung',
	'/leitung/minis',
	'/leitung/minis/verlauf/[kind]',
	// H9: zeigen nur, was die Person darf (`leitungsEinzelAufgaben`, `werkzeuge`).
	'/leitung/aufgaben',
	'/leitung/werkzeuge'
];

export const nurMinisErlaubt = (routeId: string | null): boolean =>
	!!routeId && NUR_MINIS_ROUTEN.includes(routeId);

/** Ist ein Menüpunkt für den aktuellen Pfad aktiv? Start nur exakt, sonst auch Unterseiten. */
export function istAktiv(eintragPfad: string, aktuellerPfad: string, exakt = false): boolean {
	if (eintragPfad === '/') return aktuellerPfad === '/' || aktuellerPfad === '';
	if (exakt) return aktuellerPfad === eintragPfad || aktuellerPfad === eintragPfad + '/';
	return aktuellerPfad === eintragPfad || aktuellerPfad.startsWith(eintragPfad + '/');
}

/**
 * Pfad, nach dem die Navigation markiert (P9f2b Block 3, K5): Das Dankesblatt
 * liegt unter `/minis/danke/…`, gehört für die Leitung (`leitungsSicht` =
 * `darfPlanFuehren()`, wie der Zurück-Link der Seite) aber zum Minis-Dienstplan.
 * Sonst bleibt der Pfad, wie er ist.
 */
export function navPfad(pfad: string, leitungsSicht: boolean): string {
	return leitungsSicht && (istAktiv('/minis/danke', pfad) || istAktiv('/minis/urkunde', pfad))
		? '/leitung/minis'
		: pfad;
}

/** Entfernt den Basispfad (z. B. „/jungschar-hub“ auf GitHub Pages) vom aktuellen Pfad. */
export function ohneBasis(pfad: string, basis: string): string {
	const b = basis.replace(/\/$/, '');
	if (b && pfad.startsWith(b)) pfad = pfad.slice(b.length);
	return pfad === '' ? '/' : pfad;
}
