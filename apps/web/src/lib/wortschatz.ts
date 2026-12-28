/**
 * Wortschatz (Design-Runde B2, Spez. §1): jedes Ding hat genau einen Namen,
 * und jeder Name meint genau ein Ding. Hier stehen alle festen Bezeichnungen,
 * die an mehr als einer Stelle vorkommen oder ein ⓘ haben. Einmalige Texte
 * bleiben in ihrer Seite.
 *
 * Gelesen von der Navigation, den Seitentiteln, den Knöpfen aus der Wortliste
 * und allen ⓘ-Dialogen (`Erklaerung.svelte`).
 */

import type { ErlaubnisId } from './verwaltung/modell';

export type Begriff = {
	/** Die eine Bezeichnung, die überall gilt. */
	name: string;
	/** 1–3 Sätze Alltagssprache für das ⓘ. */
	erklaerung?: string;
	/** Entwurf, von der Jungschar fachlich zu prüfen. */
	pruefen?: boolean;
};

export const wortschatz = {
	einloggen: { name: 'Einloggen' },
	ausloggen: { name: 'Ausloggen' },
	kindHinzufuegen: {
		name: 'Kind hinzufügen',
		erklaerung:
			'Den Code bekommst du von der Gruppenleitung, als Einladungs-Link oder als Gruppen-Code. Damit erscheint dein Kind hier in deinem Konto.'
	},
	start: { name: 'Start' },
	aktionen: { name: 'Aktionen' },
	/** Leitungsseite zu den Aktionen (Struktur-Audit 30.11., Nr. 1): nie „Aktionen“ nennen. */
	anmeldungenKueche: { name: 'Anmeldungen & Küche' },
	neuigkeiten: { name: 'Neuigkeiten' },
	hilfe: { name: 'Hilfe & Kinderschutz' },
	minisDienstplan: { name: 'Minis-Dienstplan' },
	erlaubnisse: {
		name: 'Erlaubnisse',
		erklaerung:
			'Hier steht, was ein Kind bei der Jungschar darf, z. B. allein heimgehen oder im Privatauto mitfahren. Das entscheiden die Eltern, ab 18 man selbst. Die Leitung hält sich daran.',
		pruefen: true
	},
	einwilligungen: {
		name: 'Einwilligungen',
		erklaerung:
			'Zustimmungen zum Datenschutz: ob Fotos gemacht und gezeigt werden dürfen und ob Gesundheitsdaten für die Notfallkarte gespeichert werden. Du kannst sie jederzeit ändern oder widerrufen.'
	},
	notfallkarte: { name: 'Notfallkarte' },
	hinweisLeitung: {
		name: 'Hinweis für die Leitung',
		erklaerung:
			'Eine kurze Notiz der Gruppenleitung zu einem Kind, damit alle, die es betreuen, Bescheid wissen. Sehen können sie nur die Leitung und die Familie. Stimmt etwas nicht, kannst du widersprechen: Sprich die Leitung an, dann schaut sie sich die Notiz mit dir an.',
		pruefen: true
	},
	abenteuerPass: { name: 'Abenteuer-Pass' },

	// ── ⓘ-Erklärungen (Design-Runde B2, Spez. §2.2–2.3) ──────────────────────

	// Bestehende ⓘ, Texte unverändert übernommen (§2.2).
	ursprungsAdmin: {
		name: 'Ursprungs-Admin',
		erklaerung:
			'Ursprungs-Admins können andere Admins wieder zu Verantwortlichen machen und selbst nie herabgestuft werden. Die Rolle gibt jede*r nur selbst ab.',
		pruefen: true
	},
	elternInformiert: {
		name: 'Eltern informiert halten',
		erklaerung:
			'Deine Eltern können sehen, wann du bei Terminen und Aktionen dabei bist. Du entscheidest, was sie noch sehen.'
	},
	ohneElternKonto: {
		name: 'Ohne Eltern-Konto',
		erklaerung:
			'Die Erziehungsberechtigten haben kein Konto. Die Gruppenleitung pflegt das Stammblatt, Zustimmungen kommen als unterschriebene Erklärung.'
	},

	// Familie
	elternSicht: {
		name: 'Was sehen deine Eltern?',
		erklaerung:
			'„Alles“: Deine Eltern sehen dein Stammblatt und die Notfallkarte und können beides mit dir pflegen. „Nur Zustimmungen“: Sie sehen nur die Erlaubnisse und Einwilligungen, die sie für dich geben müssen. Du kannst das jederzeit umstellen.'
	},
	/*
	 * Erlaubnis-Sätze für die Kacheln: `{vorname}` wird durch den Vornamen
	 * ersetzt, `{nicht}` durch „ nicht“, wenn die Erlaubnis fehlt (siehe
	 * `erlaubnisSatz`).
	 */
	erlaubnisAlleinHeim: {
		name: 'Allein heimgehen',
		erklaerung:
			'{vorname} darf{nicht} nach der Gruppenstunde oder einer Aktion allein nach Hause gehen.',
		pruefen: true
	},
	erlaubnisPrivatauto: {
		name: 'Mitfahren im Privatauto',
		erklaerung:
			'{vorname} darf{nicht} bei einer Leiterin oder einem Leiter im Privatauto mitfahren, z. B. zu einem Ausflug.',
		pruefen: true
	},
	erlaubnisKleingruppe: {
		name: 'Kleingruppe ohne Leitung',
		erklaerung:
			'{vorname} darf{nicht} bei Aktionen in einer Kleingruppe ohne Leiter*in unterwegs sein (z. B. Rätselrallye).',
		pruefen: true
	},
	erlaubnisRad: {
		name: 'Mit dem Rad',
		erklaerung: '{vorname} darf{nicht} bei Aktionen mit dem Rad fahren, z. B. bei einer Radtour.',
		pruefen: true
	},
	erlaubnisSchwimmen: {
		name: 'Schwimmen',
		erklaerung:
			'{vorname} darf{nicht} bei Aktionen mit der Leitung schwimmen gehen, z. B. im Freibad oder am See.',
		pruefen: true
	},
	erlaubnisErsteHilfe: {
		name: 'Zecken, Pflaster, Sonnencreme',
		erklaerung:
			'Die Leitung darf{nicht} bei {vorname} Zecken entfernen, Pflaster aufkleben und Sonnencreme auftragen.',
		pruefen: true
	},

	// Minis nach Dienstwochen (Rework P9a): Glossar im ⓘ der Seite „Minis“.
	minis: {
		name: 'Minis',
		erklaerung:
			'Minis sind Ministrant*innen: Kinder und Jugendliche, die im Gottesdienst mithelfen. Hier steht, wann wer dran ist und wie eine Vertretung funktioniert.',
		pruefen: true
	},
	minisDienstwoche: {
		name: 'Dienstwoche',
		erklaerung:
			'Eine Woche von Sonntag bis Samstag. Wer eingeteilt ist, kommt zu allen Gottesdiensten dieser Woche, auch zu den Feiertagen.',
		pruefen: true
	},
	minisTeam: {
		name: 'Team',
		erklaerung:
			'Eine feste Gruppe von Minis, die gemeinsam eine Dienstwoche übernimmt. Die Teams wechseln sich Woche für Woche ab und werden mit jedem neuen Plan neu gebildet.',
		pruefen: true
	},
	minisObermini: {
		name: 'Obermini',
		erklaerung:
			'Ein erfahrener Mini, der in seiner Dienstwoche den Überblick behält und den Jüngeren hilft. In jedem Team ist mindestens einer dabei.',
		pruefen: true
	},
	minisInVorbereitung: {
		name: 'Minis in Vorbereitung',
		erklaerung:
			'Neue Minis, die schon mitlaufen, um den Dienst kennenzulernen. Sie kommen zusätzlich zum Team dazu.',
		pruefen: true
	},
	minisVertretung: {
		name: 'Vertretung',
		erklaerung:
			'Wer bei einem Gottesdienst nicht kann, meldet „Ich kann nicht“, und ein anderer Mini kann übernehmen. Erst wenn die Minis-Verantwortlichen bestätigen, gilt die Änderung.',
		pruefen: true
	},

	kalenderFarben: {
		name: 'Farben im Kalender',
		erklaerung:
			'Jede Gruppe hat im Kalender ihre eigene Farbe. Der farbige Streifen bzw. Punkt zeigt, zu wem ein Termin gehört.'
	},
	code: {
		name: 'Code der Gruppenleitung',
		erklaerung:
			'Die Gruppenleitung sagt dir den Gruppen-Code ihrer Gruppe oder schickt dir einen Einladungs-Link. Den gibst du hier ein, dann kommt dein Kind in dein Konto. Hast du keinen, frag die Leitung der Gruppe.'
	},
	passkey: {
		name: 'Passkey',
		erklaerung:
			'Einloggen mit Fingerabdruck, Gesicht, PIN oder Muster statt Passwort. Der Passkey liegt auf deinem Gerät oder im Passwortmanager. Fingerabdruck und Gesicht verlassen das Gerät nie.'
	},
	testdaten: {
		name: 'Testdaten',
		erklaerung:
			'Das ist eine Testversion: Alle Namen, Kinder und Termine sind erfunden. Was du änderst, gilt nur, bis du die Seite neu lädst. Es werden keine Mails verschickt und keine Dateien gespeichert.'
	},
	testdatenServer: {
		name: 'Testdaten',
		erklaerung:
			'Das ist eine Testversion mit erfundenen Daten, gib bitte keine echten Namen ein. Was du änderst, bleibt am Server gespeichert, und alle Geräte, auf denen du eingeloggt bist, sehen es. Fotos und Dateien werden nicht gespeichert, Mails nicht verschickt.'
	},
	serverWartet: {
		name: 'Noch nicht gespeichert',
		erklaerung:
			'Der Server ist gerade nicht erreichbar. Deine letzten Änderungen warten auf diesem Gerät und werden gespeichert, sobald die Verbindung wieder da ist. Lass die App bis dahin offen.'
	},
	serverNichtVerbunden: {
		name: 'Nicht verbunden',
		erklaerung:
			'Der Server war beim Öffnen nicht erreichbar oder deine Sitzung ist abgelaufen. Du siehst die Testdaten dieses Geräts, Änderungen werden nicht gespeichert. Lade die Seite neu oder logg dich in den Einstellungen neu ein.'
	},
	serverNichtAngenommen: {
		name: 'Nicht gespeichert',
		erklaerung:
			'Der Server hat deine letzte Änderung nicht angenommen, zum Beispiel weil ein Text zu lang ist. Sie gilt nur, bis du die Seite neu lädst.'
	},
	offline: {
		name: 'Offline',
		erklaerung:
			'Du hast gerade keine Internetverbindung. Du siehst den zuletzt geladenen Stand. Sobald du wieder verbunden bist, verschwindet der Hinweis.'
	},
	fundbuero: {
		name: 'Fundbüro',
		erklaerung:
			'Hier gibt es nur Fotos von Gegenständen, nie von Personen oder Namensschildern. Was nach einem Jahr noch niemand vermisst, findet die Leitung im Archiv.'
	},
	fotoSchutz: {
		name: 'So schützen wir die Fotos',
		erklaerung:
			'Die Leitung legt bei jedem Album fest, wer es sehen darf, und jedes Foto wird vor dem Zeigen freigegeben. Die Fotos bleiben im Album, ein Kind ist darauf aber nur zu sehen, solange seine Familie zustimmt. Ein Widerruf blendet es sofort aus.'
	},

	// Leitung
	leitungDatenschutz: {
		name: 'Datenschutz im Leitungsbereich',
		erklaerung:
			'Du siehst nur die Daten der Kinder deiner eigenen Gruppen. Im Echtbetrieb kommen Notfall- und Gesundheitsdaten erst nach der Freigabe durch das Datenschutzreferat dazu.'
	},
	leitungDatenschutzVerwaltung: {
		name: 'Datenschutz im Leitungsbereich',
		erklaerung:
			'Du siehst alle Gruppen, weil du die Jungschar verantwortest. Im Echtbetrieb kommen Notfall- und Gesundheitsdaten erst nach der Freigabe durch das Datenschutzreferat dazu.',
		pruefen: true
	},
	allergenCodes: {
		name: 'Allergen-Codes',
		erklaerung:
			'Die Buchstaben sind die offiziellen Kennzeichen für Allergene, wie auf Speisekarten in Österreich.'
	},
	rollen: {
		name: 'Rollen',
		erklaerung:
			'Was jemand im Jungschar-Hub darf, hängt von der Rolle ab. Fehlt bei einer Person das ⋯-Menü, darfst du sie nicht ändern: Verantwortliche ändert nur der Admin, Admins nur ein Ursprungs-Admin; Ursprungs-Admins ändert niemand, ihre Rolle geben sie nur selbst ab.',
		pruefen: true
	},
	rolleMinis: {
		name: 'Minis-Verantwortliche*r',
		erklaerung:
			'Führt den Minis-Plan: teilt die Dienstwochen ein und bestätigt Vertretungen. Geht allein oder zusätzlich zu einer anderen Rolle und gibt keinen Zugang zu Jungschar-Gruppen oder Kinderdaten.'
	},
	rolleGl: {
		name: 'GL (Gruppenleitung)',
		erklaerung:
			'Leitet eine Gruppe und sieht die Kinder der eigenen Gruppen, dazu die Kinder von Aktionen, für die sie eingeteilt ist. Trägt Anwesenheit und Abzeichen ein und plant Termine.',
		pruefen: true
	},
	rolleVerantwortlich: {
		name: 'Verantwortliche*r',
		erklaerung:
			'Sieht alle Gruppen und kümmert sich um Anfragen, Gruppen und die Leitung. Bestätigt Löschanfragen und teilt Leiter*innen für Aktionen ein.',
		pruefen: true
	},
	rolleAdmin: {
		name: 'Admin',
		erklaerung:
			'Darf alles, was Verantwortliche dürfen. Nur der Admin stellt Gelöschtes aus dem Papierkorb wieder her, ändert Verantwortliche und schränkt Rechte von GL ein.',
		pruefen: true
	},
	trennen: {
		name: 'Trennen',
		erklaerung:
			'Das Mitglied ist volljährig und bekommt einen Einladungs-Link für ein eigenes Konto. Erst wenn es den Link einlöst, sehen die Eltern seine Daten nicht mehr. Bis dahin bleibt alles, wie es ist.',
		pruefen: true
	},
	gruppeZuordnen: {
		name: 'Einer Gruppe zuordnen',
		erklaerung:
			'Das Kind ist gerade in keiner Gruppe, darum sieht es keine Gruppenleitung. Du wählst eine Gruppe aus, und ihre Leitung sieht das Kind wieder.'
	},
	papierkorb: {
		name: 'Papierkorb',
		erklaerung:
			'Wiederherstellen kann nur der Admin. Du siehst hier, was gelöscht wurde, kannst es aber nicht zurückholen.',
		pruefen: true
	},
	heikel: {
		name: 'Heikel',
		erklaerung:
			'Markiert Einträge, die besonders sensible Daten betreffen, z. B. Löschungen, Rollen und Rechte oder Freigaben. Das ist kein Fehlverhalten.'
	}
} satisfies Record<string, Begriff>;

export type BegriffSchluessel = keyof typeof wortschatz;

/** Alle Einträge mit `pruefen: true`, als Prüfliste für die Jungschar (nur im Test). */
export function zuPruefen(): { schluessel: BegriffSchluessel; begriff: Begriff }[] {
	return (Object.entries(wortschatz) as [BegriffSchluessel, Begriff][])
		.filter(([, begriff]) => begriff.pruefen === true)
		.map(([schluessel, begriff]) => ({ schluessel, begriff }));
}

/** Erlaubnis-Kennung → Wortschatz-Eintrag mit dem Satz für die Kachel. */
const erlaubnisBegriff = {
	alleinHeim: 'erlaubnisAlleinHeim',
	privatauto: 'erlaubnisPrivatauto',
	kleingruppe: 'erlaubnisKleingruppe',
	rad: 'erlaubnisRad',
	schwimmen: 'erlaubnisSchwimmen',
	ersteHilfe: 'erlaubnisErsteHilfe'
} as const satisfies Record<ErlaubnisId, BegriffSchluessel>;

/**
 * Ganzer Satz für eine Erlaubnis-Kachel (Spez. §2.3 Punkt 1), mit Vornamen:
 * erlaubt, nicht erlaubt oder noch nicht entschieden.
 */
export function erlaubnisSatz(
	id: ErlaubnisId,
	vorname: string,
	stand: 'ja' | 'nein' | 'offen'
): { titel: string; text: string } {
	const begriff: Begriff = wortschatz[erlaubnisBegriff[id]];
	const satz = (nicht: string) =>
		(begriff.erklaerung ?? '').replaceAll('{vorname}', vorname).replaceAll('{nicht}', nicht);
	const text =
		stand === 'ja'
			? satz('')
			: stand === 'nein'
				? satz(' nicht')
				: `Noch nicht entschieden. Gemeint ist: ${satz('')}`;
	return { titel: begriff.name, text };
}

/** Glossar der Seite „Minis“ (Rework P9a), in dieser Reihenfolge. */
export const minisGlossar = [
	'minisDienstwoche',
	'minisTeam',
	'minisObermini',
	'minisInVorbereitung',
	'minisVertretung'
] as const satisfies readonly BegriffSchluessel[];
