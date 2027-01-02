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

/*
 * Platzhalter: Die echten Angaben (Pfarre, Diözese, Datenschutzstellen) liegen
 * nur privat, außerhalb des Repositorys, und kommen erst zum Go-live hinein.
 */
const ANSCHRIFT = '[[fehlt: hier kommt die Anschrift der Pfarre]]';
const PFARR_MAIL = '[[fehlt: hier kommt die E-Mail-Adresse des Pfarrbüros]]';
const PFARR_TEL = '[[fehlt: hier kommt die Telefonnummer des Pfarrbüros]]';
const QUELLCODE = 'github.com/WatzingerM21052/jungschar-hub';

export const RECHT: Record<RechtSeite, RechtEintrag> = {
	impressum: {
		titel: 'Impressum',
		pfad: '/impressum',
		icon: 'church',
		kurz: 'Wer dahinter steht',
		zweck:
			'Angaben zum Betreiber nach § 5 E-Commerce-Gesetz (ECG) und Offenlegung nach § 25 Mediengesetz (MedienG).',
		abschnitte: [
			{
				id: 'medieninhaber',
				titel: 'Medieninhaber und Betreiber',
				icon: 'church',
				kurz: 'Die Pfarre ist Medieninhaberin und betreibt den Jungschar-Hub.',
				punkte: [
					{
						titel: 'Medieninhaber',
						text: `${PFARRE} [[prüfen: Bezeichnung nach der Pfarrstrukturreform der Diözese Linz]]`
					},
					{ titel: 'Anschrift', text: ANSCHRIFT },
					{
						titel: 'Vertreten durch',
						text: '[[fehlt: hier kommt die vertretungsbefugte Person, z. B. Pfarrer oder Pfarrprovisor]]'
					},
					{ titel: 'Unternehmensgegenstand', text: 'Römisch-katholische Pfarre' }
				]
			},
			{
				id: 'kontakt',
				titel: 'Kontakt',
				icon: 'mail',
				kurz: 'Pfarrbüro und Ansprechperson für den Jungschar-Hub.',
				punkte: [
					{ titel: 'Pfarrbüro', text: `Telefon ${PFARR_TEL}` },
					{ titel: 'E-Mail', text: PFARR_MAIL },
					{
						titel: 'Öffnungszeiten',
						text: '[[fehlt: hier kommen die Öffnungszeiten des Pfarrbüros]]'
					},
					{
						titel: 'Jungschar-Hub',
						text: '[[fehlt: eigene E-Mail-Adresse oder Ansprechperson der Jungschar, sonst gilt das Pfarrbüro]]'
					}
				],
				danach: ['Fragen und Rückmeldungen gehen auch direkt in der App über „Feedback & Kontakt“.']
			},
			{
				id: 'ecg',
				titel: 'Angaben nach §\u00a05 ECG',
				icon: 'file-text',
				kurz: 'Rechtsform, Aufsicht, Register und Steuernummer.',
				punkte: [
					{
						titel: 'Rechtsform',
						text: 'Pfarre der römisch-katholischen Kirche, Körperschaft öffentlichen Rechts (Konkordat, BGBl. II Nr. 2/1934) [[prüfen]]'
					},
					{
						titel: 'Kirchliche Aufsicht',
						text: 'Diözese Linz [[prüfen: Angabe nötig?]]'
					},
					{
						titel: 'Firmenbuch und UID-Nummer',
						text: 'keine, der Jungschar-Hub ist unentgeltlich und nicht gewerblich [[prüfen]]'
					},
					{ titel: 'Kammer und Berufsrecht', text: 'keine' }
				]
			},
			{
				id: 'blattlinie',
				titel: 'Offenlegung nach §\u00a025 MedienG',
				icon: 'megaphone',
				kurz: 'Wofür der Jungschar-Hub da ist und wem er gehört.',
				punkte: [
					{
						titel: 'Grundlegende Richtung',
						text: 'Der Jungschar-Hub informiert Kinder, Jugendliche, Familien und Leiter*innen der Jungschar und der Minis der Pfarre über Termine, Aktionen und das Gruppenleben und unterstützt die ehrenamtliche Organisation.'
					},
					{
						titel: 'Beteiligungen',
						text: 'Die Pfarre hält keine Beteiligungen an Medienunternehmen oder Mediendiensten [[prüfen]].'
					},
					{
						titel: 'Betrieb',
						text: 'ehrenamtlich durch Mitglieder der Jungschar der Pfarre'
					}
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
					'Fotos in der Galerie bleiben Eigentum der Personen, die sie aufgenommen haben, und werden nur mit Einwilligung der Abgebildeten gezeigt (Recht am eigenen Bild, § 78 Urheberrechtsgesetz).',
					'Das Zeichen der Katholischen Jungschar wird mit Zustimmung der Katholischen Jungschar verwendet [[prüfen: Abstimmung mit der KJS (E8)]].',
					`Der Programmcode ist freie Software unter der GNU Affero General Public License (AGPL), Version 3. Den vollständigen Quellcode gibt es unter ${QUELLCODE}.`
				]
			},
			{
				id: 'barrierefreiheit',
				titel: 'Barrierefreiheit',
				icon: 'circle-check',
				kurz: 'Für alle gut nutzbar, Barrieren bitte melden.',
				absaetze: [
					'Der Jungschar-Hub soll für alle gut nutzbar sein: große Tippflächen, ausreichende Kontraste in hell und dunkel, Bedienung mit Tastatur und Bildschirmleser. Ziel ist die Richtlinie WCAG 2.2 in Stufe AA [[prüfen: Prüfung durch Fachleute steht aus; gesetzliche Pflicht (Barrierefreiheitsgesetz, Web-Zugänglichkeits-Gesetz) besteht für die Pfarre voraussichtlich nicht]].',
					'Stößt du auf eine Barriere, melde sie bitte über „Feedback & Kontakt“.'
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
				kurz: 'Die Pfarre, unterstützt vom Datenschutz der Diözese Linz.',
				punkte: [
					{
						titel: 'Verantwortlich',
						text: `${PFARRE}, ${ANSCHRIFT}, ${PFARR_MAIL} [[prüfen: oder die Katholische Kirche in Österreich, wie in der Datenschutzerklärung der Diözese Linz]]`
					},
					{
						titel: 'Ansprechperson in der Pfarre',
						text: '[[fehlt: Name oder Funktion, z. B. Projektleitung des Jungschar-Hub]]'
					},
					{
						titel: 'Datenschutzstelle der Diözese Linz',
						text: '[[fehlt: hier kommen Name, Anschrift und E-Mail der Datenschutzstelle der Diözese Linz]] [[prüfen: auch für Anwendungen der Pfarre zuständig?]]'
					},
					{
						titel: 'Datenschutzbeauftragter',
						text: 'Datenschutzbeauftragter der Katholischen Kirche in Österreich [[fehlt: hier kommt die Anschrift]]'
					}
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
						text: 'Name, E-Mail-Adresse, Kontoart, Rollen und offene Anfragen an eine Gruppe. Das Passwort nur als Prüfwert (Hash), nie im Klartext. Bei einer Einladung kann die Leitung dazuschreiben, für wen sie ist. Mitglieder, die sich ab 14 selbst registrieren, geben ihr Geburtsdatum an. Hilft dir der Admin bei einem vergessenen Passwort mit einem Link, halten wir das fest. Nach einem Jahr löscht es der nächste solche Link.'
					},
					{
						titel: 'Eingeloggte Geräte',
						text: 'Seit wann und zuletzt wann ein Gerät eingeloggt ist, mit grober Bezeichnung wie „Firefox auf Windows“. So kannst du fremde Geräte erkennen und ausloggen.'
					},
					{
						titel: 'Kinder und Jugendliche',
						text: 'Vor-, Nach- und Rufname, Geburtsdatum, T-Shirt-Größe, Gruppen, Abholung und Erlaubnisse aus dem Stammblatt.'
					},
					{
						titel: 'Notfall- und Gesundheitsdaten',
						text: 'Notfallkontakt, Allergien, Medikamente, Ernährung und Hinweise. Nur mit eigener Einwilligung, zusätzlich verschlüsselt gespeichert.'
					},
					{
						titel: 'Gruppenleben',
						text: 'Termine, Anmeldungen zu Aktionen, Anwesenheit in Gruppenstunden und bei Aktionen, Abzeichen und die Dienste bei den Minis.'
					},
					{
						titel: 'Fotos und Videos',
						text: 'Nur mit Einwilligung, dazu eine freiwillige Anmerkung. Vor dem Zeigen gibt ein Admin oder eine zweite Person der Leitung jedes Foto frei, Ortsangaben werden entfernt. Alben der Stufe „Öffentlich“ sieht man auch ohne Einloggen.'
					},
					{
						titel: 'Foto zum Erkennen',
						text: 'Nur mit eigener Erlaubnis und wenn die Jungschar es eingeschaltet hat: ein verschlüsselt gespeichertes Foto deines Kindes, das nur deine Familie und die eigene Gruppenleitung sehen. Nimmst du die Erlaubnis zurück, ist es sofort gelöscht.'
					},
					{
						titel: 'Protokoll',
						text: 'Wer wann was bei wem getan oder angesehen hat, zum Beispiel das Öffnen einer Notfallkarte. Nie der Inhalt selbst.'
					},
					{
						titel: 'Feedback & Kontakt',
						text: 'Deine Nachricht mit Name und E-Mail-Adresse deines Kontos. Lesen können sie nur Verantwortliche und Admin, eine Antwort kommt per E-Mail. Bei Fehlern gehen auf Wunsch die Art der Seite und eine grobe Gerätebezeichnung mit, nie, um welches Kind es auf der Seite ging.'
					},
					{
						titel: 'Technische Zugriffsdaten',
						text: 'Beim Abruf der App die IP-Adresse und technische Angaben des Geräts, beim Anbieter, der die App ausliefert.'
					}
				]
			},
			{
				id: 'herkunft',
				titel: 'Woher die Daten kommen, was freiwillig ist',
				icon: 'inbox',
				kurz: 'Von dir, den Eltern oder der Leitung; vieles ist freiwillig.',
				liste: [
					'Die meisten Angaben trägst du selbst ein. Angaben zu Kindern tragen die Eltern ein, Gruppen, Anwesenheit und Abzeichen die Leitung.',
					'Verknüpfst du Google oder GitHub, speichert die App nur deine Kennnummer dort, weder Name noch E-Mail-Adresse.',
					'Abonnierst du den Kalender, holt dein Kalender-Programm (z. B. Google) Titel, Zeit, Ort und Hinweis deiner Termine ab, ohne Namen. Wir merken uns, wann zuletzt. Beenden geht jederzeit.',
					'Bei Umfragen zeigt die App nur, wie viele was gewählt haben, nie wer. 30 Tage nach dem Ende wird alles gelöscht.',
					'Fahrgemeinschaften sind freiwillig: Name, Telefon und Abfahrt sehen nur Familien, die bei derselben Aktion angemeldet sind. Gelöscht wird in der Nacht nach der Aktion.',
					'Name und E-Mail-Adresse braucht es für das Konto, ohne sie geht es nicht.',
					'Notfall- und Gesundheitsdaten, Fotos und Erlaubnisse sind freiwillig. Fehlen Notfalldaten, kann die Leitung bei Aktionen im Ernstfall schlechter helfen [[prüfen: Teilnahme an Lagern ohne Notfalldaten?]].'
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
						text: 'Ernährung und Allergene zuerst nur als Zahlen, Namen erst auf Klick und nur von Kindern der eigenen Gruppen. Das Ansehen der Namen wird protokolliert. Grundlage ist die Einwilligung auf der Notfallkarte.'
					},
					{
						titel: '„Gelesen“ bei Infos der Leitung',
						text: 'Tippst du bei einer Info der Leitung auf „Gelesen“, sieht die Leitung, dass deine Familie sie gelesen hat. Sie sieht auch, welche Familien der Gruppe noch nicht auf „Gelesen“ getippt haben. Das Öffnen allein zählt nicht. Neue Aktionen und Alben haben keinen Gelesen-Stand für die Leitung.'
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
					'Ein eigenes Konto ist ab 14 Jahren möglich (§ 4 Abs. 4 DSG). Einwilligungen zu Gesundheitsdaten und Fotos geben bis 18 weiterhin die Eltern.',
					'Neben der DSGVO und dem österreichischen Datenschutzgesetz gelten die kirchlichen Regeln: das Decretum Generale der Österreichischen Bischofskonferenz über den Datenschutz in der Katholischen Kirche und die Kirchliche Datenschutzverordnung [[prüfen: aktuelle Fassung]].',
					'Es gibt keine automatisierten Entscheidungen und kein Profiling (Art. 22 DSGVO), keine Werbung und keine Weitergabe zu Werbezwecken.'
				]
			},
			{
				id: 'browser',
				titel: 'Speicherung im Browser',
				icon: 'sliders-horizontal',
				kurz: 'Keine Analyse, nur deine Einstellungen und beim Einloggen ein Cookie.',
				absaetze: [
					'Ohne Konto setzt die App keine Cookies. Loggst du dich ein, kommt eines dazu: Es hält dich eingeloggt, höchstens 90 Tage, und verschwindet beim Ausloggen. Mit zweitem Faktor gibt es zwischen Passwort und Code kurz ein zweites, beim Weg über Google oder GitHub ebenso, jeweils höchstens 10 Minuten. Deine E-Mail-Adresse und die zuletzt gewählte Ansicht merkt sich der Browser bis dahin ebenfalls. Im Speicher des Browsers liegen sonst nur Einstellungen, die du selbst wählst, zum Beispiel Theme, hell oder dunkel, die Designs der Seiten und deine Schnellzugriffe, und bis wann du „Neu in der App“ schon gesehen hast. Legt die Leitung eine Aktion, ein Rezept oder eine Idee an und macht mittendrin zu, bleibt das Angefangene höchstens 14 Tage auf diesem Gerät und verschwindet beim Ausloggen. Weil das für die gewünschte Funktion nötig ist, braucht es dafür keine Einwilligung (§ 165 Abs. 3 Telekommunikationsgesetz 2021) und keinen Cookie-Hinweis.',
					'Es gibt keine Analyse- oder Werbewerkzeuge. Schriften und Bilder liefert die App selbst aus, ohne Verbindung zu Google Fonts oder anderen fremden Diensten.',
					'Ohne Konto bleibt die gewählte Ansicht nur, solange der Tab offen ist.',
					'Mit „Offline mitnehmen“ liegen Zeit, Ort, Ablauf und Packliste einer Aktion im Browser, für die Leitung auch das Lagerprogramm. Nie dabei sind Namen, Telefonnummern und Gesundheitsdaten. Beim Ausloggen und am Tag nach der Aktion wird das gelöscht.'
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
						text: 'Leitet nur noch von der alten Adresse der App weiter. Bekommt dabei die IP-Adresse und technische Zugriffsdaten.'
					},
					{
						titel: 'Cloudflare Workers, D1 und R2 (Cloudflare, Inc., USA)',
						text: 'Liefert die App aus, dazu Server, Datenbank und Fotos. Bekommt die IP-Adresse und technische Zugriffsdaten. Datenbank und Fotos liegen in der EU.'
					},
					{
						titel: 'Backblaze B2 (Backblaze, Inc., USA)',
						text: 'Nur als Ausweichlösung für große Dateien, Speicherort EU (Region eu-central). [[prüfen: wird B2 wirklich genutzt?]]'
					},
					{
						titel: 'E-Mail-Versand',
						text: 'Einladungen, Links für ein neues Passwort und wichtige Hinweise zum Konto, über ein Postfach bei Google (Google Ireland Limited). Google bekommt deine E-Mail-Adresse und den Text, nie Namen von Kindern.'
					},
					{
						titel: 'Anmeldung mit Google oder GitHub',
						text: 'Nur wenn du es selbst antippst. Google (Google Ireland Limited) oder GitHub (GitHub, Inc., USA) erfährt dann deine IP-Adresse und dass du den Jungschar-Hub nutzt. Wir speichern nur deine Kennnummer dort und wann du sie zuletzt verwendet hast, bis du die Verknüpfung löst.'
					},
					{
						titel: 'Nachrichten aufs Handy',
						text: 'Nur wenn du sie einschaltest. Der Dienst deines Browsers (Google, Apple, Mozilla oder Microsoft) weckt dein Gerät und erfährt dabei nur, dass es etwas gibt. Den Text holt die App danach bei uns. Ausschalten oder Ausloggen beendet es.'
					}
				],
				danach: [
					'Für Anbieter in den USA gilt das EU-US Data Privacy Framework bzw. es gelten Standardvertragsklauseln. Mit jedem Anbieter besteht ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO) [[prüfen]].',
					'An andere Stellen geben wir Daten nur weiter, wenn ein Gesetz uns dazu verpflichtet, etwa an Behörden.'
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
					'Protokoll: ein Jahr, danach drei Jahre im Archiv, dann gelöscht; Einträge zu Rollen und Passwort-Links ein Jahr',
					'Papierkorb: Löscht die Leitung ein Kind, üblicherweise 30 Tage und höchstens 90, dann endgültig gelöscht',
					'Löschantrag der Familie: nach der Bestätigung üblicherweise sofort endgültig, spätestens einen Monat nach dem Antrag',
					'Sicherung der Datenbank: jede Nacht verschlüsselt; endgültig Gelöschtes verschwindet dort nach höchstens 30 Tagen',
					'Gruppen-Code und Einladungs-Link: 14 Tage',
					'Fotos und Videos: bis zum Widerruf oder bis das Album gelöscht wird',
					'Foto zum Erkennen: bis zum Widerruf, oder bis das Kind nicht mehr dabei ist',
					'Fundstücke: bis die Leitung sie austrägt',
					'Feedback und Anfragen: ein Jahr, nachdem sie erledigt sind',
					'Konto: Löschst du es selbst, ist es 90 Tage stillgelegt und wiederherstellbar, dann endgültig gelöscht. Löscht es der Admin oder lehnt die Leitung eine Anfrage ab, ist es sofort weg',
					'Stammblatt eines Kindes: bis zur Löschung [[prüfen: Frist nach dem Austritt aus der Jungschar]]',
					'Technische Zugriffsdaten beim Anbieter: [[fehlt: Frist laut GitHub und Cloudflare]]'
				]
			},
			{
				id: 'rechte',
				titel: 'Deine Rechte',
				icon: 'hand-heart',
				kurz: 'Auskunft, Berichtigung, Löschung, Widerruf und Beschwerde.',
				absaetze: [
					'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO). Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen; was bis dahin geschehen ist, bleibt rechtmäßig.',
					`Vieles geht direkt in der App: unter „Konto & Sicherheit“ die eigenen Daten herunterladen oder das Konto löschen, im Stammblatt Einwilligungen ändern oder eine Löschung beantragen. Sonst genügt eine Nachricht an die Pfarre oder an die Datenschutzstelle der Diözese (siehe „Wer verantwortlich ist“). Wir antworten innerhalb eines Monats.`,
					`Wenn du meinst, dass wir deine Daten nicht richtig verarbeiten, kannst du dich bei der Österreichischen Datenschutzbehörde beschweren [[fehlt: hier kommen Anschrift und E-Mail der Datenschutzbehörde]].`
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
					'Zweiter Faktor oder Passkey beim Login für die Leitung Pflicht',
					'Jede heikle Ansicht und Änderung im Protokoll',
					'Bei einer Datenpanne informieren wir die Datenschutzbehörde und, wenn ein hohes Risiko besteht, die Betroffenen (Art. 33 und 34 DSGVO)'
				]
			},
			{
				id: 'stand',
				titel: 'Änderungen',
				icon: 'history',
				kurz: 'Wie wir über Änderungen informieren.',
				absaetze: [
					'Ändert sich etwas Wesentliches, steht es vorher in der App. Es gilt die Fassung mit dem angegebenen Stand. [[prüfen: wie und wie lange vorher informieren?]]'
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
				kurz: 'Ein kostenloses Angebot der Pfarre für ihre Jungschar und Minis.',
				absaetze: [
					`Der Jungschar-Hub ist ein kostenloses Angebot der ${PFARRE} für Kinder, Jugendliche, Familien und Leiter*innen der Jungschar und der Minis. Es gibt keine Werbung und nichts zu kaufen. Mit dem Konto akzeptierst du diese Regeln.`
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
				],
				danach: ['Kinder unter 14 haben kein eigenes Konto, für sie nutzen die Eltern den Hub.']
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
					'Inhalte, die verletzen, ausgrenzen oder Werbung machen, entfernt die Leitung. [[prüfen: gibt es dafür einen Weg in der App?]]',
					'Rechtswidrige Inhalte meldest du über „Feedback & Kontakt“. Die Verantwortlichen prüfen die Meldung, entfernen den Inhalt wenn nötig und sagen dir, was sie getan haben [[prüfen: Pflichten nach dem Digital Services Act für ein unentgeltliches Pfarr-Angebot]].'
				]
			},
			{
				id: 'fotos',
				titel: 'Fotos und Inhalte',
				icon: 'galerie',
				kurz: 'Fotos von Kindern bleiben in der Jungschar.',
				liste: [
					'Fotos werden nur mit Einwilligung gezeigt. Lade sie nur für dich und deine Familie herunter und teile keine Fotos anderer Kinder, auch nicht als Bildschirmfoto [[prüfen: Formulierung mit dem Kinderschutzkonzept abstimmen]].',
					'Lade nur Fotos hoch, die du selbst gemacht hast oder verwenden darfst. Das Recht am eigenen Bild (§ 78 Urheberrechtsgesetz) gilt auch in der Jungschar.',
					'Mit dem Hochladen erlaubst du der Pfarre, das Foto im Jungschar-Hub zu zeigen. Die Rechte daran bleiben bei dir [[prüfen]].'
				]
			},
			{
				id: 'kinderschutz',
				titel: 'Kinderschutz',
				icon: 'hilfe',
				kurz: 'Wer sich Sorgen macht, findet Hilfe.',
				absaetze: [
					'Für alle in der Jungschar gilt die Rahmenordnung der Österreichischen Bischofskonferenz gegen Missbrauch und Gewalt „Die Wahrheit wird euch frei machen“ [[prüfen: aktuelle Fassung]] und das Kinderschutzkonzept der Pfarre [[fehlt: gibt es ein eigenes, und wo steht es?]].',
					'Unter „Hilfe & Kinderschutz“ stehen Notrufe und Beratungsstellen, darunter die Stabsstelle für Gewaltprävention der Diözese Linz.'
				]
			},
			{
				id: 'verfuegbarkeit',
				titel: 'Verfügbarkeit und Haftung',
				icon: 'triangle-alert',
				kurz: 'Ehrenamtlich betrieben, ohne Garantie.',
				absaetze: [
					'Der Jungschar-Hub wird ehrenamtlich betrieben. Wir bemühen uns, dass er immer erreichbar ist, können das aber nicht garantieren. Wichtige Informationen gibt die Leitung im Zweifel auch auf anderem Weg weiter.',
					'Wir haften nur für Vorsatz und grobe Fahrlässigkeit. Für Personenschäden gilt diese Grenze nicht [[prüfen]].'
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
					'Ändern sich die Regeln, steht es vorher in der App [[prüfen: wie und wie lange vorher]].',
					'Es gilt österreichisches Recht. Zwingende Bestimmungen zum Schutz von Verbraucher*innen bleiben davon unberührt [[prüfen]].'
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
