import type { IconName } from '#lib/icons.ts';

/**
 * Wählbare Designs (User 6.12., „Designs selbst gestalten“): Für jede Seite
 * mit mehreren Entwürfen gibt es neben dem Standard die Entwürfe, die nicht
 * gewählt wurden. Gewählt wird in der Design-Werkstatt (Einstellungen →
 * Designs). Die Wahl gilt für dieses Gerät (`localStorage`); ohne Speicher nur
 * für die Sitzung. Weitere Seiten kommen als neuer Eintrag in `DESIGNS` dazu,
 * ihre Skizzen in `components/designs/DesignSkizze.svelte`.
 *
 * - `icon`, `pfad`: Kachel in der Werkstatt und „Auf der Seite ansehen“
 * - `fuer`: wer den Bereich sieht (die Werkstatt zeigt nur passende)
 * - `schluessel`: eigener Speicher-Schlüssel (Pass: schon vor der Werkstatt)
 */
export type DesignFuer = 'alle' | 'familie' | 'leitung';

type Eintrag = {
	titel: string;
	icon: IconName;
	pfad: string;
	fuer: DesignFuer;
	schluessel?: string;
	standard: string;
	varianten: readonly { id: string; name: string; text: string }[];
};

export const DESIGNS = {
	neuigkeiten: {
		titel: 'Neuigkeiten',
		icon: 'megaphone',
		pfad: '/mehr/infos',
		fuer: 'alle',
		standard: 'zeitleiste',
		varianten: [
			{ id: 'zeitleiste', name: 'Zeitleiste', text: 'Alles nach Datum, Neues als Brief obenauf.' },
			{
				id: 'neu-zuerst',
				name: 'Erst das Neue',
				text: 'Ungelesenes groß oben, darunter nach Wochen.'
			},
			{ id: 'brett', name: 'Anschlagbrett', text: 'Wie die Pinnwand: Zettel, Karten und Fotos.' }
		]
	},
	minisplan: {
		titel: 'Minis-Plan',
		icon: 'minisplan',
		pfad: '/minis',
		fuer: 'alle',
		standard: 'zeitleiste',
		varianten: [
			{
				id: 'zeitleiste',
				name: 'Zeitleiste mit Plätzen',
				text: 'Jede Woche ein Punkt, darunter jeder Gottesdienst mit seinen Plätzen.'
			},
			{
				id: 'wochenband',
				name: 'Wochenband',
				text: 'Jede Woche eine Zeile, links das Band in der Farbe des Kirchenjahrs.'
			},
			{
				id: 'messbuch',
				name: 'Messbuch',
				text: 'Wie ein aufgeschlagenes Heft, die Gottesdienste als Zeilen.'
			}
		]
	},
	plankopf: {
		titel: 'Plan-Kopf',
		icon: 'book-open',
		pfad: '/minis',
		fuer: 'alle',
		standard: 'band',
		varianten: [
			{
				id: 'band',
				name: 'Kopfband',
				text: 'Schmales Band in der Farbe der Zeit, darunter eine Werkzeugleiste.'
			},
			{
				id: 'titelblatt',
				name: 'Titelblatt mit Kennzahlen',
				text: 'Großes Titelblatt, daneben diese Woche und was noch offen ist.'
			},
			{
				id: 'kalenderblatt',
				name: 'Kalenderblatt',
				text: 'Hell und ruhig, die Pläne als Registerkarten, ein Lesebändchen.'
			},
			{
				id: 'heft',
				name: 'Bücherregal',
				text: 'Die Pläne als Hefte im Regal, darunter das Titelblatt.'
			}
		]
	},
	aktionen: {
		titel: 'Aktionen',
		icon: 'aktionen',
		pfad: '/aktionen',
		fuer: 'alle',
		standard: 'ticket',
		varianten: [
			{ id: 'ticket', name: 'Eintrittskarte', text: 'Bild, Inhalt und ein Abriss mit Datum.' },
			{ id: 'buehne', name: 'Bühne', text: 'Großes Bild mit Kalenderblatt, Titel groß.' },
			{ id: 'heft', name: 'Programmheft', text: 'Bild im Rundbogen, mittig wie eine Einladung.' }
		]
	},
	leitungsraum: {
		titel: 'Leitungsraum',
		icon: 'leitung',
		pfad: '/leitung',
		fuer: 'leitung',
		standard: 'uebersicht',
		varianten: [
			{
				id: 'uebersicht',
				name: 'Übersicht',
				text: 'Dringendes zuerst, daneben Kennzahlen, Werkzeuge und das Anschlagbrett.'
			},
			{
				id: 'stunde',
				name: 'Nächste Stunde',
				text: 'Die kommende Gruppenstunde groß, mit allem, was noch fehlt, und Ideen.'
			},
			{
				id: 'tafel',
				name: 'Stand-Tafel',
				text: 'Alle Gruppen in einer Tabelle: Programm, Anwesenheit, nächste Stunde.'
			},
			{
				id: 'woche',
				name: 'Wochen-Cockpit',
				text: 'Die nächsten sieben Tage oben, darunter Aufgaben und Zahlen.'
			},
			{
				id: 'klassisch',
				name: 'Klassisch',
				text: 'Der Leitungsraum wie bis Dezember 2026, mit den Bereichskarten.'
			}
		]
	},
	anmeldungen: {
		titel: 'Anmeldungen & Küche',
		icon: 'clipboard-list',
		pfad: '/leitung/aktionen',
		fuer: 'leitung',
		standard: 'leitstand',
		varianten: [
			{
				id: 'leitstand',
				name: 'Leitstand',
				text: 'Links alle Aktionen, rechts die gewählte mit Liste und Küche.'
			},
			{
				id: 'buehne',
				name: 'Aktionsbühne',
				text: 'Das Bild der Aktion als Band, Liste und Küchenzettel nebeneinander.'
			},
			{
				id: 'tagesblatt',
				name: 'Tagesblatt',
				text: 'Wie ein ausgedrucktes Blatt für den Ausflugstag, mit Drucken.'
			}
		]
	},
	kinder: {
		titel: 'Meine Kinder',
		icon: 'users',
		pfad: '/mehr/kinder',
		fuer: 'familie',
		standard: 'kombi',
		varianten: [
			{
				id: 'kombi',
				name: 'Jungschar-Ausweis',
				text: 'Je Kind ein Ausweis mit Szene, Pass, Terminen und Stempeln.'
			},
			{
				id: 'original',
				name: 'Ausweis klassisch',
				text: 'Der erste Ausweis: ruhiger, mit dem nächsten Termin als Band.'
			},
			{
				id: 'mappe',
				name: 'Familienmappe',
				text: 'Je Kind eine Mappe mit farbigem Kopf, nebeneinander.'
			},
			{
				id: 'wichtig',
				name: 'Erst das Wichtige',
				text: 'Oben, was zu tun ist, daneben die Kinder als Liste.'
			}
		]
	},
	galerie: {
		titel: 'Galerie',
		icon: 'galerie',
		pfad: '/galerie',
		fuer: 'alle',
		standard: 'album',
		varianten: [
			{ id: 'album', name: 'Fotoalbum', text: 'Je Album ein Fotostapel mit Titelbild.' },
			{
				id: 'pinnwand',
				name: 'Pinnwand',
				text: 'Die Alben eines Jahres als Polaroids auf einer Korkwand.'
			}
		]
	},
	spiele: {
		titel: 'Spielesammlung',
		icon: 'spiele',
		pfad: '/spiele',
		fuer: 'alle',
		standard: 'bilder',
		varianten: [
			{ id: 'bilder', name: 'Karten', text: 'Farbiges Band und Eckdaten, auf Wunsch mit Bild.' },
			{
				id: 'kartei',
				name: 'Karteikarten',
				text: 'Linierte Karten mit Reiter nach Ort, ruhig und dicht.'
			}
		]
	},
	anwesenheit: {
		titel: 'Anwesenheit',
		icon: 'check',
		pfad: '/leitung/gruppe',
		fuer: 'leitung',
		standard: 'kreis',
		varianten: [
			{ id: 'kreis', name: 'Sitzkreis', text: 'Jedes Kind ein Kissen auf dem Teppich.' },
			{
				id: 'garderobe',
				name: 'Garderobe',
				text: 'Namensschilder an Haken, farbig heißt da.'
			},
			{ id: 'feuer', name: 'Lagerfeuer', text: 'Wer da ist, sitzt im Feuerschein.' }
		]
	},
	gruppenkinder: {
		titel: 'Kinder der Gruppe',
		icon: 'users',
		pfad: '/leitung/gruppe',
		fuer: 'leitung',
		standard: 'zeilen',
		varianten: [
			{
				id: 'zeilen',
				name: 'Zeilen mit Steckbrief',
				text: 'Dichte Liste, daneben der Steckbrief des gewählten Kindes.'
			},
			{
				id: 'steckbriefe',
				name: 'Steckbriefe',
				text: 'Jedes Kind eine Karte, Antippen öffnet den Steckbrief.'
			},
			{
				id: 'jahrgang',
				name: 'Nach Jahrgang',
				text: 'Zeilen unter Jahrgängen, älteste zuerst.'
			}
		]
	},
	abzeichen: {
		titel: 'Abzeichen vergeben',
		icon: 'abzeichen',
		pfad: '/leitung/gruppe',
		fuer: 'leitung',
		standard: 'werkbank',
		varianten: [
			{
				id: 'werkbank',
				name: 'Werkbank',
				text: 'Erst das Abzeichen wählen, dann alle, die dabei waren.'
			},
			{
				id: 'tafel',
				name: 'Sammeltafel',
				text: 'Kinder × Abzeichen auf einen Blick, Tippen vergibt.'
			}
		]
	},
	startseite: {
		titel: 'Startseite',
		icon: 'start',
		pfad: '/',
		fuer: 'familie',
		standard: 'karte',
		varianten: [
			{
				id: 'karte',
				name: 'Karte',
				text: 'Das Nächste als große Karte, Dienstwoche und Aufgaben daneben.'
			},
			{
				id: 'wochenband',
				name: 'Wochenband',
				text: 'Die nächsten zwei Wochen als Band, darunter das Nächste und was danach kommt.'
			},
			{
				id: 'kalenderblatt',
				name: 'Kalenderblatt',
				text: 'Ein Abreißkalender mit dem Tag, daneben Dienst-Blatt und Aufgaben-Zettel.'
			},
			{
				id: 'fahrplan',
				name: 'Fahrplan',
				text: 'Alles Anstehende auf einer Linie, das Dringende zuerst.'
			}
		]
	},
	archiv: {
		titel: 'Archiv',
		icon: 'history',
		pfad: '/archiv',
		fuer: 'alle',
		standard: 'zeitstrahl',
		varianten: [
			{
				id: 'zeitstrahl',
				name: 'Zeitstrahl',
				text: 'Alles auf einer Linie nach Monaten, Bereiche ein- und ausblenden.'
			},
			{
				id: 'jahrbuch',
				name: 'Jahrbuch',
				text: 'Ein aufgeschlagenes Buch mit Registerlaschen, Alben als eingeklebte Fotos.'
			},
			{
				id: 'kartei',
				name: 'Karteikasten',
				text: 'Holzkasten mit Trennkarten, die Einträge auf liniertem Papier.'
			},
			{ id: 'reiter', name: 'Reiter', text: 'Oben ein Umschalter, darunter der Bereich.' },
			{
				id: 'schrank',
				name: 'Aktenschrank',
				text: 'Jeder Bereich eine Schublade, die offene zeigt ihren Inhalt.'
			},
			{
				id: 'kacheln',
				name: 'Kacheln',
				text: 'Je Bereich eine Kachel mit Symbol und kurzem Satz.'
			}
		]
	},
	fundbuero: {
		titel: 'Fundbüro',
		icon: 'fundbuero',
		pfad: '/fundbuero',
		fuer: 'alle',
		standard: 'zettel',
		varianten: [
			{
				id: 'zettel',
				name: 'Fundzettel',
				text: 'Korkwand mit „Wem gehört das?“-Zetteln und Abreißstreifen.'
			},
			{
				id: 'regal',
				name: 'Fundregal',
				text: 'Holzregal mit Fächern, vorne je ein Etikett.'
			},
			{
				id: 'schaufenster',
				name: 'Schaufenster',
				text: 'Ein kleiner Laden mit Markise, die Dinge auf Podesten.'
			},
			{
				id: 'leine',
				name: 'Wäscheleine',
				text: 'Holzwand mit Wäscheleine und Kofferanhängern.'
			}
		]
	},
	recht: {
		titel: 'Rechtsseiten',
		icon: 'file-text',
		pfad: '/datenschutz',
		fuer: 'alle',
		standard: 'dokument',
		varianten: [
			{
				id: 'dokument',
				name: 'Dokument',
				text: 'Sachlich wie gute Rechtstexte: mitlaufendes Inhaltsverzeichnis, Stand und Drucken.'
			},
			{
				id: 'aktenblatt',
				name: 'Aktenblatt',
				text: 'Ein Blatt mit Briefkopf, Vermerk und mitlaufendem Inhaltsverzeichnis.'
			},
			{
				id: 'schaukasten',
				name: 'Schaukasten',
				text: 'Die drei Aushänge hinter Glas, darunter der Text als Lesebogen.'
			},
			{
				id: 'kurz',
				name: 'Kurz & ausführlich',
				text: 'Eine Liste: je Abschnitt ein Satz, der volle Text zum Aufklappen.'
			},
			{ id: 'schlicht', name: 'Schlicht', text: 'Überschriften und Text, ohne Rahmen.' }
		]
	},
	profil: {
		titel: 'Profil',
		icon: 'id-card',
		pfad: '/profil',
		fuer: 'alle',
		standard: 'ausweis',
		varianten: [
			{
				id: 'ausweis',
				name: 'Ausweis',
				text: 'Das Konto als Karte mit Fotofeld, daneben das Beiblatt der Familie.'
			},
			{
				id: 'tuerschild',
				name: 'Türschild & Schlüsselbrett',
				text: 'Messingschild an der Tür, die Kinder als Anhänger am Schlüsselbrett.'
			},
			{
				id: 'steckbrief',
				name: 'Steckbrief',
				text: 'Eine karierte Heftseite mit Sofortbild, die Kinder als Sticker.'
			},
			{ id: 'karten', name: 'Karten', text: 'Zwei schlichte Karten nebeneinander.' }
		]
	},
	feedback: {
		titel: 'Feedback & Kontakt',
		icon: 'message-square',
		pfad: '/feedback',
		fuer: 'alle',
		standard: 'briefkasten',
		varianten: [
			{
				id: 'briefkasten',
				name: 'Briefkasten',
				text: 'Ein Briefkasten an der Wand, daneben Postkarte, Eilbrief und Brief.'
			},
			{
				id: 'schreibtisch',
				name: 'Schreibtisch',
				text: 'Drei Vordrucke auf dem Holztisch, mit Stift.'
			},
			{
				id: 'gespraech',
				name: 'Gespräch',
				text: 'Wie ein Messenger: das Team grüßt, du wählst eine Antwort.'
			},
			{ id: 'karten', name: 'Karten', text: 'Drei schlichte Karten nebeneinander.' }
		]
	},
	pass: {
		titel: 'Abenteuer-Pass',
		icon: 'footprints',
		pfad: '/mehr/pass',
		fuer: 'familie',
		schluessel: 'jh.pass.ansicht',
		// Pass-Rework 12.12.: das aufgeklappte Heft ist der Standard; die ID „heft“
		// bleibt, damit eine gewählte Heft-Ansicht die neue Fassung zeigt.
		standard: 'heft',
		varianten: [
			{
				id: 'heft',
				name: 'Pass-Heft',
				text: 'Ein aufgeklapptes Heft: Steckbrief links, Aufnäher mit Datumsstempel rechts.'
			},
			{
				id: 'karte',
				name: 'Wanderkarte',
				text: 'Je Jungscharjahr ein Weg durch die Jahreszeiten, jedes Abzeichen eine Station.'
			},
			{
				id: 'tuch',
				name: 'Aufnähertuch',
				text: 'Ein Filzbanner zwischen zwei Stangen, die Aufnäher mit Anhängern daran.'
			},
			{
				id: 'album',
				name: 'Erinnerungsalbum',
				text: 'Ein Fotoalbum: jedes Abzeichen ein Foto mit Fotoecken und Handschrift.'
			},
			{
				id: 'reisepass',
				name: 'Reisepass',
				text: 'Ein aufgeschlagener Pass: Personalseite links, Stempel in Tinte statt Aufnähern.'
			},
			{
				id: 'sternbild',
				name: 'Sternenhimmel',
				text: 'Eine Sternkarte über der nächtlichen Landschaft zum Verschieben und Zoomen: jedes Abzeichen ein Stern, acht ergeben ein Sternbild.'
			},
			{
				id: 'sternbild-schlicht',
				name: 'Sternenhimmel (schlicht)',
				text: 'Ein Sternbild nach dem anderen im Fenster, ohne bewegliche Karte. Läuft auch auf älteren Geräten flüssig.'
			},
			{
				id: 'rucksack',
				name: 'Lager-Rucksack',
				text: 'Ein Rucksack mit Stoffklappe, die Aufnäher vorne aufgenäht, mit Namensband.'
			}
		]
	}
} as const satisfies Record<string, Eintrag>;

export type DesignSeite = keyof typeof DESIGNS;
export type DesignVon<S extends DesignSeite> = (typeof DESIGNS)[S]['varianten'][number]['id'];

const schluessel = (seite: DesignSeite) =>
	(DESIGNS[seite] as Eintrag).schluessel ?? `jh.design.${seite}`;

/** Alle Bereiche, in der Reihenfolge von `DESIGNS`. */
export const DESIGN_SEITEN = Object.keys(DESIGNS) as DesignSeite[];

/** Bereiche, die jemand mit dieser Sicht zu sehen bekommt. */
export function designSeitenFuer(leitung: boolean, familie = !leitung): DesignSeite[] {
	return DESIGN_SEITEN.filter((s) => {
		const fuer = (DESIGNS[s] as Eintrag).fuer;
		return fuer === 'alle' || (fuer === 'leitung' && leitung) || (fuer === 'familie' && familie);
	});
}

/**
 * Bereiche für die angemeldete Person, unabhängig vom gerade betretenen
 * Bereich (User 6.12.): Leitung, die zugleich Elternteil ist, sieht auch
 * „Meine Kinder“ und den Abenteuer-Pass; reine Familien keine Leitungsbereiche.
 */
export function designSeitenFuerMich(sicht: { leitung: boolean; familie: boolean }): DesignSeite[] {
	return designSeitenFuer(sicht.leitung, sicht.familie);
}

// Gesetzte Werte (reaktiv); bis dahin gilt der gespeicherte, einmal gelesen.
const gesetzt = $state<Partial<Record<DesignSeite, string>>>({});
const gespeichert: Partial<Record<DesignSeite, string>> = {};

function erlaubt<S extends DesignSeite>(
	seite: S,
	id: string | null | undefined
): id is DesignVon<S> {
	return DESIGNS[seite].varianten.some((v) => v.id === id);
}

function laden<S extends DesignSeite>(seite: S): DesignVon<S> {
	if (!(seite in gespeichert)) {
		let roh: string | null = null;
		try {
			roh = localStorage.getItem(schluessel(seite));
		} catch {
			/* kein Speicher */
		}
		gespeichert[seite] = erlaubt(seite, roh) ? roh : DESIGNS[seite].standard;
	}
	return gespeichert[seite] as DesignVon<S>;
}

export function design<S extends DesignSeite>(seite: S): DesignVon<S> {
	const wert = gesetzt[seite];
	return erlaubt(seite, wert) ? wert : laden(seite);
}

export function designSetzen<S extends DesignSeite>(seite: S, neu: DesignVon<S>): void {
	gesetzt[seite] = neu;
	try {
		localStorage.setItem(schluessel(seite), neu);
	} catch {
		/* nur für diese Sitzung */
	}
}

/** Ist für diese Seite etwas anderes als der Standard gewählt? */
export function designAngepasst(seite: DesignSeite): boolean {
	return design(seite) !== DESIGNS[seite].standard;
}

/** Alle (oder die genannten) Seiten zurück auf den Standard. */
export function designsAufStandard(seiten: DesignSeite[] = DESIGN_SEITEN): void {
	for (const seite of seiten) designSetzen(seite, DESIGNS[seite].standard as never);
}

/** Nur für Tests. */
export function designsZuruecksetzen(): void {
	for (const seite of Object.keys(DESIGNS) as DesignSeite[]) {
		delete gesetzt[seite];
		delete gespeichert[seite];
		try {
			localStorage.removeItem(schluessel(seite));
		} catch {
			/* egal */
		}
	}
}
