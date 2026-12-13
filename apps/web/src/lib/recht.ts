import type { IconName } from './icons';

/**
 * Rechtsseiten (Design-Runde 13.12.): Impressum, Datenschutz und
 * Nutzungsbedingungen bleiben drei getrennte Seiten mit eigener Farbe, eigenem
 * Zeichen und eigenem Inhalt. Gemeinsam ist nur die Form (Design `recht`).
 *
 * Inhalt (Wunsch der Projektleitung 13.12.): ein vollständiger MUSTERTEXT, so
 * wie die Seiten im Echtbetrieb aussehen würden, damit man sieht, was fehlt.
 * Grundlage sind `docs/datenschutz.md` (Dienstleister, Fristen, Prüfliste) und
 * die umgesetzten Funktionen. Was niemand im Projekt festgelegt hat, steht als
 * Markierung im Text:
 *
 * - `[[fehlt: …]]`  eine Angabe, die noch fehlt (Adresse, Kontakt, Namen)
 * - `[[prüfen: …]]` eine Stelle, die Pfarre oder Datenschutzreferat bestätigen
 *
 * Die Seiten zählen die Markierungen und zeigen sie oben als „Noch offen“. Vor
 * dem Go-live wird der Text juristisch geprüft (#39), dann fallen sie weg.
 */
export type RechtSeite = 'impressum' | 'datenschutz' | 'nutzungsbedingungen';

export type RechtAbschnitt = {
	id: string;
	titel: string;
	icon: IconName;
	/** Ein Satz: worum es in diesem Abschnitt geht (Karte in „Kurz & ausführlich“). */
	kurz: string;
	absaetze?: readonly string[];
	liste?: readonly string[];
	/** Einzelne Punkte mit Überschrift. */
	punkte?: readonly { titel: string; text: string }[];
	/** Absätze nach Liste oder Punkten. */
	danach?: readonly string[];
};

export type RechtEintrag = {
	titel: string;
	pfad: '/impressum' | '/datenschutz' | '/nutzungsbedingungen';
	icon: IconName;
	/** Kurz für den Umschalter. */
	kurz: string;
	/** Einleitung unter dem Titel. */
	zweck: string;
	abschnitte: readonly RechtAbschnitt[];
};

export const RECHT_SEITEN: readonly RechtSeite[] = [
	'impressum',
	'datenschutz',
	'nutzungsbedingungen'
];

const PFARRE = 'Röm.-kath. Pfarre Hofkirchen an der Trattnach';

export const RECHT: Record<RechtSeite, RechtEintrag> = {
	impressum: {
		titel: 'Impressum',
		pfad: '/impressum',
		icon: 'church',
		kurz: 'Wer dahinter steht',
		zweck:
			'Angaben zum Betreiber nach dem E-Commerce-Gesetz (§ 5 ECG) und Offenlegung nach dem Mediengesetz (§ 25 MedienG).',
		abschnitte: [
			{
				id: 'medieninhaber',
				titel: 'Medieninhaber und Herausgeber',
				icon: 'church',
				kurz: 'Die Pfarre ist Medieninhaberin des Jungschar-Hub.',
				absaetze: [
					`${PFARRE} [[prüfen: genaue Bezeichnung der Pfarre nach der Pfarrstrukturreform der Diözese Linz]]`,
					'Anschrift: [[fehlt: Straße, Hausnummer, Postleitzahl und Ort der Pfarre]]',
					'Vertreten durch: [[fehlt: vertretungsbefugte Person, z. B. Pfarrer oder Pfarrvorstand]]'
				]
			},
			{
				id: 'kontakt',
				titel: 'Kontakt',
				icon: 'mail',
				kurz: 'So erreichst du das Team hinter dem Jungschar-Hub.',
				liste: [
					'E-Mail: [[fehlt: eigene Adresse für den Jungschar-Hub]]',
					'Telefon: [[fehlt: Pfarrkanzlei, optional]]',
					'Ansprechperson für den Jungschar-Hub: [[fehlt: Name der Projektleitung oder einer Funktion]]'
				],
				danach: ['Fragen und Rückmeldungen gehen auch direkt in der App über „Feedback & Kontakt“.']
			},
			{
				id: 'ecg',
				titel: 'Angaben nach dem E-Commerce-Gesetz',
				icon: 'file-text',
				kurz: 'Rechtsform, Aufsicht und Steuernummer.',
				liste: [
					'Rechtsform: Körperschaft öffentlichen Rechts [[prüfen: trifft das auf die Pfarre zu?]]',
					'Kirchliche Aufsicht: Diözese Linz [[prüfen: Angabe nötig?]]',
					'UID-Nummer: keine [[prüfen]]'
				]
			},
			{
				id: 'blattlinie',
				titel: 'Grundlegende Richtung (Offenlegung nach § 25 MedienG)',
				icon: 'megaphone',
				kurz: 'Wofür der Jungschar-Hub da ist.',
				absaetze: [
					'Der Jungschar-Hub informiert Kinder, Jugendliche, Familien und Leiter*innen der Jungschar und der Minis der Pfarre über Termine, Aktionen und das Gruppenleben und unterstützt die ehrenamtliche Organisation.',
					'Betrieben wird er ehrenamtlich von Mitgliedern der Jungschar der Pfarre.'
				]
			},
			{
				id: 'haftung',
				titel: 'Haftung für Inhalte und Links',
				icon: 'triangle-alert',
				kurz: 'Wir prüfen sorgfältig; für fremde Seiten sind deren Betreiber verantwortlich.',
				absaetze: [
					'Die Inhalte werden sorgfältig erstellt. Für Richtigkeit, Vollständigkeit und Aktualität können wir trotzdem keine Gewähr übernehmen, Termine können sich kurzfristig ändern.',
					'Der Jungschar-Hub verlinkt auf Seiten anderer Anbieter, zum Beispiel Beratungsstellen. Für deren Inhalte sind ausschließlich deren Betreiber verantwortlich. Fällt uns ein rechtswidriger Inhalt auf, entfernen wir den Link.'
				]
			},
			{
				id: 'urheber',
				titel: 'Urheberrecht und Quellcode',
				icon: 'book-open',
				kurz: 'Fotos, Zeichen und Programmcode.',
				absaetze: [
					'Fotos in der Galerie gehören den Personen, die sie aufgenommen haben, und werden nur mit Einwilligung gezeigt. Herunterladen und Weitergeben ist nur für den privaten Gebrauch der Familie erlaubt. [[prüfen]]',
					'Das Zeichen der Katholischen Jungschar wird mit Zustimmung der Katholischen Jungschar verwendet [[prüfen: Abstimmung mit der KJS (E8)]].',
					'Der Programmcode ist freie Software unter der GNU Affero General Public License (AGPL). Den Quellcode gibt es unter [[fehlt: Link zum Quellcode, die AGPL verlangt einen Hinweis]].'
				]
			}
		]
	},
	datenschutz: {
		titel: 'Datenschutz',
		pfad: '/datenschutz',
		icon: 'shield-check',
		kurz: 'Deine Daten',
		zweck:
			'Welche Daten der Jungschar-Hub verarbeitet, wozu er sie braucht, wer sie sieht und welche Rechte du hast (Art. 13 und 14 DSGVO).',
		abschnitte: [
			{
				id: 'verantwortlich',
				titel: 'Wer verantwortlich ist',
				icon: 'church',
				kurz: 'Die Pfarre ist verantwortlich, mit einer Ansprechperson für den Datenschutz.',
				absaetze: [
					`Verantwortlich ist die ${PFARRE}, [[fehlt: Anschrift der Pfarre]].`,
					'Ansprechperson für den Datenschutz: [[fehlt: Name oder Funktion und E-Mail-Adresse]]',
					'Datenschutzbeauftragte*r: [[prüfen: zuständige Stelle der Diözese Linz und Kontakt]]'
				]
			},
			{
				id: 'daten',
				titel: 'Welche Daten',
				icon: 'clipboard-list',
				kurz: 'Nur, was die Jungschar für Gruppen, Termine und Aktionen braucht.',
				punkte: [
					{
						titel: 'Konto',
						text: 'Name, E-Mail-Adresse, Kontoart und Rollen. Das Passwort nur als Prüfwert (Hash), nie im Klartext.'
					},
					{
						titel: 'Kinder und Jugendliche',
						text: 'Vor- und Nachname, Geburtsdatum, Gruppen, Abholung und Erlaubnisse aus dem Stammblatt.'
					},
					{
						titel: 'Notfall- und Gesundheitsdaten',
						text: 'Notfallkontakt, Allergien, Medikamente, Ernährung und Hinweise. Nur mit eigener Einwilligung, zusätzlich verschlüsselt gespeichert.'
					},
					{
						titel: 'Gruppenleben',
						text: 'Termine, Anmeldungen zu Aktionen, Anwesenheit in Gruppenstunden, Abzeichen und die Dienste bei den Minis.'
					},
					{
						titel: 'Fotos',
						text: 'Nur mit Einwilligung, je Punkt getrennt wählbar. Vor dem Zeigen gibt eine zweite Person jedes Foto frei, Ortsangaben im Foto werden entfernt.'
					},
					{
						titel: 'Protokoll',
						text: 'Wer wann was bei wem getan oder angesehen hat, zum Beispiel das Öffnen einer Notfallkarte. Nie der Inhalt selbst.'
					},
					{
						titel: 'Technische Zugriffsdaten',
						text: 'Beim Abruf der App die IP-Adresse und technische Angaben des Geräts, beim Anbieter, der die App ausliefert.'
					}
				]
			},
			{
				id: 'wer-sieht',
				titel: 'Wer was sieht',
				icon: 'users-round',
				kurz: 'Jede Rolle sieht nur, was sie für ihre Aufgabe braucht.',
				punkte: [
					{
						titel: 'Familien',
						text: 'Die eigenen Kinder, deren Gruppen, Termine und Aktionen. Jugendliche ab 14 mit eigenem Konto sehen ihre eigenen Daten.'
					},
					{
						titel: 'Gruppenleitung',
						text: 'Die Kinder der eigenen Gruppe, andere Kinder nur während einer Einteilung, etwa auf dem Lager.'
					},
					{
						titel: 'Verantwortliche und Admin',
						text: 'Alle Kinder. Jeder Blick in Notfalldaten wird protokolliert, auch beim Admin.'
					},
					{
						titel: 'Küche bei Aktionen',
						text: 'Ernährung und Allergene zuerst nur als Zahlen, Namen erst auf Klick.'
					},
					{
						titel: '„Gelesen“ bei Infos der Leitung',
						text: 'Tippt ihr bei einer Info der Leitung auf „Gelesen“, sieht die Leitung, dass eure Familie sie gelesen hat. Sie sieht auch, welche Familien der Gruppe noch nicht auf „Gelesen“ getippt haben. Das Öffnen allein zählt nicht. Neue Aktionen und Alben haben keinen Gelesen-Stand für die Leitung.'
					}
				]
			},
			{
				id: 'zwecke',
				titel: 'Wozu, und auf welcher Grundlage',
				icon: 'list-checks',
				kurz: 'Organisation der Jungschar, Sicherheit der Kinder, Fotos nur mit Einwilligung.',
				liste: [
					'Organisation von Gruppen, Terminen und Aktionen: Mitgliedschaft in der Jungschar (Art. 6 Abs. 1 lit. b DSGVO) [[prüfen: oder berechtigtes Interesse nach lit. f]]',
					'Zugehörigkeit zu einer kirchlichen Gruppe: Art. 9 Abs. 2 lit. d DSGVO [[prüfen: oder Einwilligung (G2)]]',
					'Notfall- und Gesundheitsdaten: ausdrückliche Einwilligung (Art. 9 Abs. 2 lit. a DSGVO)',
					'Fotos: Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), bei 14- bis 17-Jährigen von Jugendlichen und einem Elternteil',
					'Protokoll und Sicherheit: berechtigtes Interesse am Schutz der Kinder und der Daten (Art. 6 Abs. 1 lit. f DSGVO)'
				],
				danach: [
					'Ein eigenes Konto ist ab 14 Jahren möglich (§ 4 Abs. 4 DSG). Einwilligungen zu Gesundheitsdaten und Fotos geben bis 18 weiterhin die Eltern.'
				]
			},
			{
				id: 'browser',
				titel: 'Speicherung im Browser',
				icon: 'sliders-horizontal',
				kurz: 'Keine Cookies, nur deine eigenen Einstellungen.',
				absaetze: [
					'Die App setzt keine Cookies. Im Speicher des Browsers liegen nur Einstellungen, die du selbst wählst, zum Beispiel Theme, hell oder dunkel und die Designs der Seiten. Deshalb gibt es keinen Cookie-Hinweis.',
					'Die Anmeldung bleibt nur, solange der Tab offen ist. [[prüfen: mit dem Backend kommen Anmelde-Token und Offline-Speicher fürs Lager dazu]]'
				]
			},
			{
				id: 'empfaenger',
				titel: 'Dienstleister und Empfänger',
				icon: 'send',
				kurz: 'Wenige Dienstleister, jeder nur mit den Daten, die er braucht.',
				punkte: [
					{
						titel: 'GitHub Pages (GitHub, Inc., USA)',
						text: 'Liefert die App aus. Bekommt die IP-Adresse und technische Zugriffsdaten.'
					},
					{
						titel: 'Cloudflare Workers, D1 und R2 (Cloudflare, Inc., USA)',
						text: 'Server, Datenbank und Fotos. Gespeichert wird in der EU.'
					},
					{
						titel: 'Backblaze B2 (Backblaze, Inc., USA)',
						text: 'Nur als Ausweichlösung für große Dateien, Speicherort EU. [[prüfen: wird B2 wirklich genutzt?]]'
					},
					{
						titel: 'E-Mail-Versand',
						text: 'Einladungen und Passwort-Links. [[fehlt: Anbieter und Sitz]]'
					},
					{
						titel: 'Anmeldung mit Google oder GitHub',
						text: 'Nur wenn du es selbst verknüpfst. Vorher baut die App keine Verbindung auf.'
					}
				],
				danach: [
					'Für Anbieter in den USA gilt das EU-US Data Privacy Framework bzw. es gelten Standardvertragsklauseln. Mit jedem Anbieter besteht ein Vertrag zur Auftragsverarbeitung [[prüfen]].'
				]
			},
			{
				id: 'dauer',
				titel: 'Wie lange gespeichert wird',
				icon: 'clock',
				kurz: 'Jede Datenart hat ihre eigene Frist.',
				liste: [
					'Archiv der App (Vergangenes und Erledigtes): ein Jahr',
					'Minis-Plan: 12 Monate nach Ende einer Ausgabe',
					'Protokoll: ein Jahr, danach drei Jahre als Archiv-Datei für den Admin, dann gelöscht',
					'Papierkorb: 30 Tage, auch bei Löschanträgen, dann endgültig gelöscht',
					'Gruppen-Code und Einladungs-Link: 14 Tage',
					'Fotos: bis zum Widerruf oder bis das Album gelöscht wird',
					'Fundstücke: bis die Leitung sie austrägt',
					'Konto: nach dem Löschen 90 Tage stillgelegt und wiederherstellbar, dann endgültig gelöscht',
					'Stammblatt eines Kindes: bis zur Löschung [[prüfen: Frist nach dem Austritt aus der Jungschar]]'
				]
			},
			{
				id: 'rechte',
				titel: 'Deine Rechte',
				icon: 'hand-heart',
				kurz: 'Auskunft, Berichtigung, Löschung, Widerruf und Beschwerde.',
				absaetze: [
					'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen.',
					'Vieles geht direkt in der App: unter „Konto & Sicherheit“ die eigenen Daten herunterladen oder das Konto löschen, im Stammblatt Einwilligungen ändern oder eine Löschung beantragen. Sonst genügt eine Nachricht an [[fehlt: Kontakt für Datenschutzanfragen]].',
					'Wenn du meinst, dass wir deine Daten nicht richtig verarbeiten, kannst du dich bei der Österreichischen Datenschutzbehörde beschweren. [[prüfen: zusätzlich kirchliche Stelle nennen?]]'
				]
			},
			{
				id: 'sicherheit',
				titel: 'Datensicherheit',
				icon: 'lock',
				kurz: 'Verschlüsselt, mit klaren Rollen und Protokoll.',
				liste: [
					'Verbindung immer verschlüsselt (HTTPS)',
					'Passwörter nur als Prüfwert, Notfall- und Gesundheitsdaten zusätzlich verschlüsselt',
					'Rechte nur für ausdrücklich genannte Rollen, alle anderen sehen am wenigsten',
					'Zweiter Faktor beim Login für die Leitung Pflicht',
					'Jede heikle Ansicht und Änderung im Protokoll'
				]
			},
			{
				id: 'stand',
				titel: 'Änderungen',
				icon: 'history',
				kurz: 'Wie wir über Änderungen informieren.',
				absaetze: [
					'Ändert sich etwas Wesentliches, steht es vorher in der App. Es gilt die Fassung mit dem Stand unten. [[prüfen: wie und wie lange vorher informieren?]]'
				]
			}
		]
	},
	nutzungsbedingungen: {
		titel: 'Nutzungsbedingungen',
		pfad: '/nutzungsbedingungen',
		icon: 'list-checks',
		kurz: 'Die Regeln',
		zweck: 'Die Regeln, die für alle gelten, die den Jungschar-Hub nutzen.',
		abschnitte: [
			{
				id: 'geltung',
				titel: 'Worum es geht',
				icon: 'book-open',
				kurz: 'Der Jungschar-Hub ist ein Angebot der Pfarre für ihre Jungschar und Minis.',
				absaetze: [
					`Der Jungschar-Hub ist ein kostenloses Angebot der ${PFARRE} für Kinder, Jugendliche, Familien und Leiter*innen der Jungschar und der Minis. Mit dem Konto akzeptierst du diese Regeln.`
				]
			},
			{
				id: 'wer',
				titel: 'Wer den Hub nutzen kann',
				icon: 'users-round',
				kurz: 'Familien, Jugendliche ab 14 und die Leitung, nur mit Einladung.',
				liste: [
					'Familien mit Kindern in der Jungschar oder bei den Minis, über einen Gruppen-Code oder eine Einladung der Leitung',
					'Jugendliche ab 14 mit eigenem Konto, verbunden mit dem Konto der Eltern',
					'Mitglieder ab 18 und Leiter*innen, eingeladen von den Verantwortlichen'
				]
			},
			{
				id: 'konto',
				titel: 'Dein Konto',
				icon: 'lock',
				kurz: 'Zugangsdaten gehören nur dir.',
				liste: [
					'Gib deine Zugangsdaten nicht weiter und melde dich auf fremden Geräten wieder ab.',
					'Halte deine Angaben aktuell, besonders Notfallkontakt und Abholung.',
					'Leiter*innen melden sich mit einem zweiten Faktor an.'
				]
			},
			{
				id: 'miteinander',
				titel: 'Miteinander',
				icon: 'hand-heart',
				kurz: 'Freundlich, respektvoll und ohne fremde Daten in freien Texten.',
				liste: [
					'Wir gehen freundlich und respektvoll miteinander um.',
					'In freie Texte wie Grüße oder Hinweise kommen keine Gesundheits- oder Familiendaten.',
					'Inhalte, die verletzen, ausgrenzen oder Werbung machen, entfernt die Leitung. [[prüfen: gibt es dafür einen Weg in der App?]]'
				]
			},
			{
				id: 'fotos',
				titel: 'Fotos und Inhalte',
				icon: 'galerie',
				kurz: 'Fotos von Kindern bleiben in der Jungschar.',
				absaetze: [
					'Fotos werden nur mit Einwilligung gezeigt. Lade sie nur für dich und deine Familie herunter und teile keine Fotos anderer Kinder, auch nicht als Bildschirmfoto [[prüfen: Formulierung mit dem Kinderschutzkonzept abstimmen]].'
				]
			},
			{
				id: 'kinderschutz',
				titel: 'Kinderschutz',
				icon: 'hilfe',
				kurz: 'Wer sich Sorgen macht, findet Hilfe.',
				absaetze: [
					'Für alle in der Jungschar gilt das Kinderschutzkonzept [[fehlt: Verweis auf das Kinderschutzkonzept der Pfarre bzw. der Katholischen Jungschar]]. Unter „Hilfe & Schutz“ stehen Notrufe und Beratungsstellen.'
				]
			},
			{
				id: 'verfuegbarkeit',
				titel: 'Verfügbarkeit und Haftung',
				icon: 'triangle-alert',
				kurz: 'Ehrenamtlich betrieben, ohne Garantie.',
				absaetze: [
					'Der Jungschar-Hub wird ehrenamtlich betrieben. Wir bemühen uns, dass er immer erreichbar ist, können das aber nicht garantieren. Wichtige Informationen gibt die Leitung im Zweifel auch auf anderem Weg weiter.',
					'Wir haften nur für Vorsatz und grobe Fahrlässigkeit [[prüfen]].'
				]
			},
			{
				id: 'ende',
				titel: 'Konto beenden',
				icon: 'log-out',
				kurz: 'Du kannst dein Konto jederzeit löschen.',
				absaetze: [
					'Du kannst dein Konto jederzeit unter „Konto & Sicherheit“ löschen. Wer nicht mehr in der Jungschar ist, wird von der Leitung aus der Gruppe genommen. Verstößt jemand wiederholt gegen diese Regeln, können die Verantwortlichen das Konto sperren. [[prüfen: Sperren gibt es in der App noch nicht]]'
				]
			},
			{
				id: 'aenderungen',
				titel: 'Änderungen und Recht',
				icon: 'history',
				kurz: 'Wie Änderungen bekannt werden, welches Recht gilt.',
				absaetze: [
					'Ändern sich die Regeln, steht es vorher in der App [[prüfen: wie und wie lange vorher]]. Es gilt österreichisches Recht. [[prüfen]]'
				]
			}
		]
	}
};

/** Hinweis auf allen drei Seiten, solange der Text nicht geprüft ist. */
export const RECHT_HINWEIS =
	'Mustertext: So sieht die Seite im Echtbetrieb aus. Vor dem Go-live prüfen Pfarre und Datenschutzreferat den Text.';
export const RECHT_STAND = 'Mustertext vom 13. Dezember 2026, nicht juristisch geprüft';

export type RechtMarke = { art: 'fehlt' | 'pruefen'; text: string };
export type RechtStueck = { text: string } | RechtMarke;

const MARKE = /\[\[(fehlt|prüfen)(?::\s*([^\]]*))?\]\]/g;

/** Text in Stücke zerlegen: normaler Text und Markierungen. */
export function rechtStuecke(text: string): RechtStueck[] {
	const teile: RechtStueck[] = [];
	let rest = 0;
	for (const m of text.matchAll(MARKE)) {
		if (m.index > rest) teile.push({ text: text.slice(rest, m.index) });
		teile.push({ art: m[1] === 'fehlt' ? 'fehlt' : 'pruefen', text: (m[2] ?? '').trim() });
		rest = m.index + m[0].length;
	}
	if (rest < text.length) teile.push({ text: text.slice(rest) });
	return teile;
}

function texteVon(a: RechtAbschnitt): string[] {
	return [
		...(a.absaetze ?? []),
		...(a.liste ?? []),
		...(a.punkte ?? []).flatMap((p) => [p.titel, p.text]),
		...(a.danach ?? [])
	];
}

/** Alle Markierungen einer Seite, mit Abschnitt, für „Noch offen“. */
export function rechtOffen(seite: RechtSeite): (RechtMarke & { abschnitt: RechtAbschnitt })[] {
	return RECHT[seite].abschnitte.flatMap((abschnitt) =>
		texteVon(abschnitt).flatMap((t) =>
			rechtStuecke(t)
				.filter((s): s is RechtMarke => 'art' in s)
				.map((s) => ({ ...s, abschnitt }))
		)
	);
}
