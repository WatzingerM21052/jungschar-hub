/*
 * Fertige Geländespiele und Spielgeschichten von vollbunt (Katholische
 * Jungschar der Diözese Linz), auf Wunsch des Users vollständig übernommen
 * (14.12.2026, Nutzung vom User zugesagt). Der Text folgt dem Original; die
 * Quelle steht bei jedem Eintrag ganz unten. Ergänzungen fürs Datenmodell
 * (Taschenlampen, Lichtstation, Minuten je Haus, Alter) sind hier vermerkt:
 * - Alter steht im Original nicht, 8–12 J. ist eine Annahme.
 * - Taschenlampen je Gruppe und die beleuchtete Forschungsstation kommen aus
 *   der Nachtaktionen-Checkliste dazu.
 */
import type { Spielgeschichte } from './spielgeschichten';

const RETTUNG_QUELLE =
	'Nachtaktion „Mission für die Rettung der Zukunft“ von Julia Schörkhuber und Katharina Peherstorfer, vollbunt, Katholische Jungschar der Diözese Linz (27.10.2026): https://vollbunt.jungschar.at/beitrag/nachtaktion-mission-fuer-die-rettung-der-zukunft';

export const vollbuntSpielgeschichten: Spielgeschichte[] = [
	{
		id: 'sg-rettung-zukunft',
		art: 'posten',
		titel: 'Mission für die Rettung der Zukunft',
		kurz: 'Nachtaktion: Süßigkeiten in der Stadt Raschgnuj sammeln, um die Medizin herzustellen',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 8,
		alterBis: 12,
		dauer: 90,
		leitung: 13,
		kinderAb: 8,
		geschichte:
			'Es ist eine schlimme Krankheit ausgebrochen, die nur mit Süßigkeiten geheilt werden kann. Die Geschäfte sind schon ausverkauft, deshalb müssen sich die Kinder auf den Weg machen und bei Privathäusern versuchen, Süßigkeiten einzusammeln. In der Forschungsstation wird daraus dann die Medizin für die Immunität hergestellt. Die Bewohner*innen der Stadt Raschgnuj sind ein bisschen eigen und lassen sich nicht so leicht von etwas überzeugen. In jedem Haus funktioniert eine andere Strategie, um an die Süßigkeiten zu kommen. Da man sich mit dem richtigen Outfit oft kompetenter fühlt, dürfen sich die Kinder verkleiden, wenn sie möchten. Falls ihre Strategie bei einem Haus beim ersten Mal nicht klappt, dürfen sie sich immer auch „um-verkleiden“, um einen neuen Versuch zu starten. Die Zeit ist knapp: Die Süßigkeiten müssen innerhalb von einer Stunde gesammelt werden. Nur wenn jede Gruppe alle Süßigkeiten-Sorten gesammelt hat, kann die perfekte Medizin hergestellt werden.',
		rollen: [
			{
				name: 'Forscherin',
				wer: 'leitung',
				aufgabe:
					'Spielleitung in der Forschungsstation: erklärt die Mission, nimmt die Süßigkeiten entgegen und führt den Sammelpass.',
				verkleidung: 'Weißer Laborkittel, Schutzbrille'
			},
			{
				name: 'Forscher',
				wer: 'leitung',
				aufgabe:
					'Zweite Person der Spielleitung: hat den Überblick über das Gelände und hilft Gruppen, die feststecken.',
				verkleidung: 'Weißer Laborkittel, Schutzbrille'
			},
			{
				name: 'Sternsingerhaus',
				wer: 'leitung',
				aufgabe: 'Gibt nur Sternsinger*innen etwas, sagt das aber nicht.'
			},
			{
				name: 'Polizei',
				wer: 'leitung',
				aufgabe: 'Sucht Hilfe bei der Aufklärung eines Diebstahls.',
				verkleidung: 'Polizeihut'
			},
			{
				name: 'Ehrenhaftes Haus',
				wer: 'leitung',
				aufgabe: 'Testet, ob die Gruppe ehrenhafte Absichten hat.'
			},
			{
				name: 'Arbeitshaus',
				wer: 'leitung',
				aufgabe: 'Gibt nichts umsonst, nur gegen Mithilfe.',
				verkleidung: 'Kübel mit Kastanien oder Nüssen'
			},
			{
				name: 'Grantiges Haus',
				wer: 'leitung',
				aufgabe: 'Ist grantig und will aufgeheitert werden.'
			},
			{
				name: 'Schlaflied-Haus',
				wer: 'leitung',
				aufgabe: 'Gestresste Mama, deren Kinder von der Klingel aufgewacht sind.',
				verkleidung: 'Dutt, angespiebenes Leiberl, Babypuppe'
			},
			{
				name: 'Hörgeräte-Haus',
				wer: 'leitung',
				aufgabe: 'Hat das Hörgerät in der Wiese verloren, versteht nichts und schaut verwirrt.',
				verkleidung: 'Dicke Brille'
			},
			{
				name: 'Verkoste-Haus',
				wer: 'leitung',
				aufgabe: 'Braucht Tester*innen für die neueste Lebensmittelstudie.'
			},
			{
				name: 'Vergessliches Haus',
				wer: 'leitung',
				aufgabe:
					'Hat die Süßigkeiten eingesperrt und den Code vergessen, nur die Eselsbrücke nicht.'
			},
			{
				name: 'Unberechenbares Haus',
				wer: 'leitung',
				aufgabe: 'Reagiert ganz anders, je nachdem, wie die Gruppe auf sich aufmerksam macht.',
				verkleidung: 'Discokugel'
			},
			{
				name: 'Forschungsteams',
				wer: 'kinder',
				aufgabe: 'Sammeln in Gruppen bei allen Häusern Süßigkeiten für die Medizin.'
			}
		],
		vorbereitung: [
			'Spielgelände genau festlegen und absichern; wenn möglich mit den Kindern im Hellen begehen.',
			'Gelände ausreichend beleuchten.',
			'Häuser aufbauen; im Idealfall mindestens ein Haus mehr als Gruppen (Häuser beliebig auswählen, ergänzen oder ersetzen).',
			'Beschreibung für die Hausbesitzer*innen ausgeben und kurz durchgehen.',
			'Gruppen einteilen: nach Alter und Interessen/Fähigkeiten ausgewogen, je mehr Vielfalt in einer Gruppe, umso besser.'
		],
		material: [
			'„Häuser“/Türen (z. B. aus Pappe, Türen im Gelände)',
			'Türklingeln oder Instrumente als Türklingel',
			'Süßigkeiten (1 Sorte je Haus)',
			'Sammelpass für Süßigkeiten (mit Fotos oder Beschriftung der Sorten), 1 je Gruppe',
			'LED-Gartenlichter, LED-Fackeln, LED-Kerzen, Lichterketten (so viele wie möglich)',
			'Taschenlampen (mindestens eine je Gruppe)',
			'2 weiße Laborkittel und 2 Schutzbrillen (Spielleitung)',
			'Tisch für die Forschungsstation',
			'Kleine Gläser (je Haus eines) und eine große Vase o. Ä. zum Mischen',
			'Musikbox und Musik',
			'Verkleidungskiste inkl. Gewänder fürs Sternsingen',
			'Verkleidungen und Accessoires für die Hausbesitzer*innen'
		],
		gruppen: {
			groesse: '4–6 Kinder',
			wie: 'nach Alter und Interessen/Fähigkeiten ausgewogen, möglichst vielfältig'
		},
		spielzeit: 60,
		zentrale: {
			titel: 'Forschungsstation',
			aufgabe:
				'Nimmt die Süßigkeiten entgegen (so oft wie möglich zurückbringen, zur Sicherung des Forschungsfortschritts), sammelt sie je Sorte in den kleinen Gläsern und führt den Sammelpass. Hier steht auch die Verkleidungskiste.',
			gibt: ['Sammelpass']
		},
		einstieg: {
			titel: 'Die Mission',
			minuten: 15,
			text: 'Die Kinder bekommen eine kurze Erklärung und werden um Mithilfe für die Rettung aller Kinder gebeten. Gruppen zusammenstellen, Zeit zum Verkleiden, dann gemeinsamer Start in die „Stadt“.',
			ueberleitung: [
				{
					rolle: 'Forscherin',
					stichworte:
						'Krankheit, nur Süßigkeiten helfen, Geschäfte ausverkauft, Raschgnuj, eine Stunde Zeit'
				}
			]
		},
		posten: [
			{
				id: 'sternsinger',
				titel: 'Haus 1: Sternsingerhaus',
				rolle: 'Sternsingerhaus',
				minuten: 8,
				aufgabe:
					'Gibt nur Sternsinger*innen etwas (NICHT so sagen). Die Kinder müssen sich als Sternsinger*innen verkleiden und einen Spruch aufsagen oder ein Lied singen.',
				belohnung: 'Süßigkeit (Sorte von Haus 1)',
				saetze: [
					'Was wollt denn ihr hier?',
					'Wer seid ihr überhaupt?',
					'Nein, euch gebe ich nichts.'
				],
				hinweise: [
					'Einziger Hinweis: der Sternsinger*innen-Segen auf der Tür.',
					'Und: Das Gewand ist bei den Verkleidungen dabei.'
				],
				material: ['Sternsinger-Segen (C+M+B) an der Tür']
			},
			{
				id: 'polizei',
				titel: 'Haus 2: Polizeistation',
				rolle: 'Polizei',
				minuten: 10,
				aufgabe:
					'Auf der Rettungsstation wurde der Süßigkeiten-Vorrat gestohlen. Die Polizei hat bereits alle Verdächtigen vernommen und versucht nun, den oder die Täter*in zu identifizieren. Bitte um Mithilfe beim Rätsel.',
				belohnung: 'Süßigkeit (Sorte von Haus 2)',
				hinweise: ['Lösung des Rätsels: Clara war es (Rätsel im Anhang des Originals).'],
				material: ['Rätsel für die Polizeistation (Anhang im Original)']
			},
			{
				id: 'ehrenhaft',
				titel: 'Haus 3: Ehrenhafte Absichten',
				rolle: 'Ehrenhaftes Haus',
				minuten: 5,
				aufgabe:
					'Die Gruppe muss eine Süßigkeit für ein krankes Kind hergeben. Geben sie sie her, erklärt die Person, dass sie die ehrenhaften Absichten testen wollte; die Gruppe bekommt ihre Süßigkeit zurück und eine zusätzliche dazu.',
				belohnung: 'Süßigkeit zurück und eine zusätzliche (Sorte von Haus 3)',
				saetze: [
					'Ich habe leider keine Süßigkeiten.',
					'Ich brauche selbst was für mein Kind …',
					'Könnt ihr mir helfen?'
				]
			},
			{
				id: 'arbeit',
				titel: 'Haus 4: Arbeitshaus',
				rolle: 'Arbeitshaus',
				minuten: 8,
				aufgabe:
					'Als Gegenleistung für eine Süßigkeit müssen die Kinder einen Kübel Nüsse oder Kastanien einsammeln helfen.',
				belohnung: 'Süßigkeit (Sorte von Haus 4)',
				saetze: [
					'Es gibt nichts umsonst.',
					'Was bekomme ich dafür?',
					'Das müsst ihr euch schon verdienen.'
				],
				material: ['Kübel', 'Nüsse oder Kastanien zum Verstreuen']
			},
			{
				id: 'grantig',
				titel: 'Haus 5: Grantiges Haus',
				rolle: 'Grantiges Haus',
				minuten: 5,
				aufgabe:
					'Die Bewohnerin oder der Bewohner ist grantig, die Kinder müssen es schaffen, sie oder ihn aufzuheitern, z. B. mit einem Witz.',
				belohnung: 'Süßigkeit (Sorte von Haus 5)'
			},
			{
				id: 'schlaflied',
				titel: 'Haus 6: Schlaflied-Haus',
				rolle: 'Schlaflied-Haus',
				minuten: 5,
				aufgabe:
					'Die Kinder, die hier wohnen, sind von der Klingel aufgewacht und müssen mit einem Schlaflied wieder zur Ruhe gebracht werden (müde Mama, Babygeschrei, sehr gestresst).',
				belohnung: 'Süßigkeit (Sorte von Haus 6)',
				saetze: [
					'Mahh, was soll denn das?',
					'Hört ihr nicht, dass ich keine Zeit habe?',
					'Wegen euch sind jetzt meine Kinder aufgewacht!'
				],
				material: ['Babypuppe', 'Babygeschrei (Musikbox oder Handy)']
			},
			{
				id: 'hoergeraet',
				titel: 'Haus 7: Hörgeräte-Haus',
				rolle: 'Hörgeräte-Haus',
				minuten: 8,
				aufgabe:
					'Das Hörgerät ist in der Wiese verloren gegangen und muss von den Kindern gefunden werden. Die Bewohnerin oder der Bewohner versteht nichts und schaut verwirrt.',
				belohnung: 'Süßigkeit (Sorte von Haus 7)',
				saetze: ['Ich höre nichts.', 'Mah, wo ist denn das Glumpad?'],
				material: ['Fake-Hörgerät (in der Wiese verstecken)']
			},
			{
				id: 'verkosten',
				titel: 'Haus 8: Verkoste-Haus',
				rolle: 'Verkoste-Haus',
				minuten: 8,
				aufgabe:
					'Braucht Tester*innen für die neueste Lebensmittelstudie, z. B. saure Dinge (Essiggurkerl, Silberzwiebeln …). Die Gruppe verkostet und stimmt ab, was am besten schmeckt.',
				belohnung: 'Süßigkeit (Sorte von Haus 8)',
				material: [
					'Saure Gurken o. Ä. zur Verkostung',
					'Kleine Gabeln',
					'Beurteilungsbogen für die Essiggurken'
				]
			},
			{
				id: 'vergesslich',
				titel: 'Haus 9: Vergessliches Haus',
				rolle: 'Vergessliches Haus',
				minuten: 10,
				aufgabe:
					'Die Süßigkeiten-Vorratskammer ist mit einem Zahlenschloss verschlossen. Die Person weiß nur noch die Eselsbrücke für die Zahlen: Vor Ort gibt es drei Dinge, die man zählen muss, um auf den Code zu kommen und die Süßigkeitenkiste aufzuschließen.',
				belohnung: 'Süßigkeit (Sorte von Haus 9)',
				saetze: [
					'Ich habe sie eingesperrt und bring das Schloss nicht mehr auf.',
					'Habe vergessen, wie der Code geht.',
					'Was war noch mal meine Eselsbrücke?',
					'So viele Bäume …'
				],
				material: ['Zahlenschloss', 'Schachtel als Vorratskammer']
			},
			{
				id: 'unberechenbar',
				titel: 'Haus 10: Unberechenbares Haus',
				rolle: 'Unberechenbares Haus',
				minuten: 5,
				aufgabe:
					'Je nachdem, wie die Spieler*innen auf sich aufmerksam machen, reagiert die Person anders. Klingel 1: „Das ist mir zu laut.“ / „Lasst mich in Ruhe.“ Klingel 2 ist eine Musikklingel: Die Person kommt raus, singt und tanzt und will, dass alle mittanzen, reagiert aber nicht auf die Anfrage. Klopfen funktioniert: Die Gruppe bekommt Süßigkeiten, ohne lange zu fragen. Rufen erzeugt ein Echo („Hallo – Hallo“).',
				belohnung: 'Süßigkeit (Sorte von Haus 10)',
				material: ['Zwei Klingeln (eine davon Musikklingel)']
			}
		],
		ziel: 'Jede Gruppe hat alle Süßigkeiten-Sorten gesammelt.',
		abschluss: {
			titel: 'Die Medizin entsteht',
			minuten: 15,
			text: 'Wenn alle benötigten Süßigkeiten gesammelt wurden, ertönt ein Signal. Den Kindern wird herzlich gedankt, die Medizin kann nun gemeinsam hergestellt werden: Die Süßigkeiten werden aus den kleinen Gläsern in das große Glas geschüttet und vermengt. Theatralische Musik und eventuell Lichteffekte machen die Herstellung zu einem Erlebnis. Den Kindern wird für ihre Mithilfe gedankt und die Medizin überreicht, um selbst Immunität zu erlangen und sie auch an alle anderen Kinder zu verteilen.',
			ueberleitung: [
				{ rolle: 'Forscherin', stichworte: 'Signal, danke, jetzt mischen wir die Medizin' }
			]
		},
		pass: { titel: 'Sammelpass', feld: 'Süßigkeit' },
		alternative: [
			'Selbst Gummibärchen herstellen (wäre auch ein möglicher Beitrag zur Medizin).',
			'Malen mit fluoreszierenden Farben (auf Papier oder Körper).',
			'Für Gruppen, die früher fertig sind: Lagerfeuerlieder und Stockbrot grillen.',
			'Für Gruppen, die früher fertig sind: weitere Süßigkeiten suchen, die bei einem missglückten Versuch der Forschungsstation durch eine Explosion in alle Richtungen verteilt wurden.',
			'Für Gruppen, die früher fertig sind: den anderen Gruppen Hilfe anbieten.'
		],
		lichtstation:
			'Die Forschungsstation bleibt beleuchtet; das ganze Gelände ist ausreichend beleuchtet.',
		happyEnd:
			'Die Medizin wird gemeinsam hergestellt und an alle Kinder verteilt, alle sind gerettet.',
		achtung: [
			'Die Kinder sollen die Strategie selbst herausfinden. Hinweise mit fortschreitender Zeit und Frustration steigern, nicht am Anfang bereits alles verraten oder zu viele Hinweise geben.',
			'Es kann ein bisschen dauern, bis die Kinder den Dreh raushaben; beim zweiten Haus denken sie meist schon schneller kreativ.'
		],
		varianten: [
			'Häuser können beliebig ausgewählt, ergänzt oder ersetzt werden; im Idealfall mindestens ein Haus mehr als Gruppen.'
		],
		quelle: RETTUNG_QUELLE
	}
];
