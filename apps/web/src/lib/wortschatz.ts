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
	hilfe: { name: 'Hilfe & Schutz' },
	zusagen: { name: 'Zusagen' },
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

	// Minis (bisher Reiter „Was ist was?“, Texte aus `demo/minis.ts`)
	minis: {
		name: 'Minis',
		erklaerung:
			'Minis sind Ministrant*innen: Kinder und Jugendliche, die im Gottesdienst mithelfen. Hier steht, was ihre Dienste und die Dinge im Gottesdienst bedeuten.',
		pruefen: true
	},
	miniLeuchter: {
		name: 'Leuchter',
		erklaerung:
			'Die Kerzen, die beim Einzug und beim Evangelium neben dem Kreuz bzw. dem Buch getragen werden. Sie zeigen: Jesus ist das Licht.',
		pruefen: true
	},
	miniKreuz: {
		name: 'Kreuz',
		erklaerung:
			'Auch Vortragekreuz genannt. Das große Kreuz an einer Stange. Es geht beim Einzug vorne voraus, alle anderen folgen.',
		pruefen: true
	},
	miniWeihrauchfass: {
		name: 'Weihrauchfass',
		erklaerung:
			'Auch Thuribel genannt. Ein Gefäß an Ketten mit glühender Kohle, darauf kommt Weihrauch. Der duftende Rauch steigt wie ein Gebet nach oben.',
		pruefen: true
	},
	miniSchiffchen: {
		name: 'Schiffchen',
		erklaerung:
			'Auch Navikel genannt. Ein kleines Gefäß in Form eines Schiffs. Darin ist der Weihrauch mit einem Löffelchen.',
		pruefen: true
	},
	miniKredenz: {
		name: 'Kredenz',
		erklaerung:
			'Ein kleiner Tisch neben dem Altar. Dort stehen Kelch, Wasser, Wein und die Hostienschale bereit.',
		pruefen: true
	},
	miniAmbo: {
		name: 'Ambo',
		erklaerung: 'Das Lesepult. Von hier werden die Lesungen und das Evangelium vorgelesen.',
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
		erklaerung: 'Einloggen mit Fingerabdruck, Gesichtserkennung oder Handy-PIN statt Passwort.'
	},
	testdaten: {
		name: 'Testdaten',
		erklaerung:
			'Das ist eine Testversion: Alle Namen, Kinder und Termine sind erfunden. Was du änderst, gilt nur, bis du die Seite neu lädst. Es werden keine Mails verschickt und keine Dateien gespeichert.'
	},
	fundbuero: {
		name: 'Fundbüro',
		erklaerung:
			'Hier gibt es nur Fotos von Gegenständen, nie von Personen oder Namensschildern. Fundstücke bleiben hier, bis sie abgeholt sind.'
	},
	fotoSchutz: {
		name: 'So schützen wir die Fotos',
		erklaerung:
			'Die Leitung legt bei jedem Album fest, wer es sehen darf, und zwei Leiter*innen geben jedes Foto frei. Die Fotos bleiben im Album, ein Kind ist darauf aber nur zu sehen, solange seine Familie zustimmt. Ein Widerruf blendet es sofort aus.'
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
			'Führt den Minis-Plan: teilt Minis ein und bestätigt Tausche. Geht allein oder zusätzlich zu einer anderen Rolle und gibt keinen Zugang zu Jungschar-Gruppen oder Kinderdaten.'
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

/** Wortschatz-Einträge der Mini-Dienste und Dinge im Gottesdienst, in dieser Reihenfolge. */
export const miniBegriffe = [
	'miniLeuchter',
	'miniKreuz',
	'miniWeihrauchfass',
	'miniSchiffchen',
	'miniKredenz',
	'miniAmbo'
] as const satisfies readonly BegriffSchluessel[];

/** Der Eintrag zu einem Dienst (Chip), falls es einen gibt. */
export function miniBegriff(rolle: string): BegriffSchluessel | undefined {
	return miniBegriffe.find((s) => wortschatz[s].name === rolle);
}
