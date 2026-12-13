/*
 * Gruppenstunden und Bastelideen (Ausbau Spielesammlung, 13.12.2026): fertige
 * Stunden in Phasen mit Minuten, dazu Bastelideen. Phasen können Spiele aus
 * der Spielesammlung verlinken (`spiele` = Spiel-IDs). Alle Texte in eigenen
 * Worten; Material anderer Stellen (KJS, voll.bunt) wird nicht übernommen.
 */

export type GruppenstundeArt = 'gruppenstunde' | 'basteln';

/** Wann im Jungscharjahr die Idee besonders passt. */
export type Jahreszeit =
	| 'ganzjaehrig'
	| 'herbst'
	| 'advent'
	| 'weihnachten'
	| 'fasching'
	| 'fastenzeit'
	| 'ostern'
	| 'sommer';

export const ZEIT_TEXT: Record<Jahreszeit, string> = {
	ganzjaehrig: 'Das ganze Jahr',
	herbst: 'Herbst und Erntedank',
	advent: 'Advent',
	weihnachten: 'Weihnachten und Sternsingen',
	fasching: 'Fasching',
	fastenzeit: 'Fastenzeit',
	ostern: 'Ostern und Pfingsten',
	sommer: 'Sommer und Lager'
};

export const ART_TEXT: Record<GruppenstundeArt, string> = {
	gruppenstunde: 'Gruppenstunde',
	basteln: 'Basteln'
};

export type Phase = {
	titel: string;
	minuten: number;
	text: string;
	/** Spiele aus der Spielesammlung für diese Phase. */
	spiele?: string[];
};

export type Gruppenstunde = {
	id: string;
	titel: string;
	kurz: string;
	art: GruppenstundeArt;
	zeit: Jahreszeit;
	alterVon: number;
	alterBis: number;
	dauer: number; // Minuten
	/** Worum es geht, ein bis zwei Sätze. */
	ziel: string;
	material: string[];
	phasen: Phase[];
	achtung?: string[];
	varianten?: string[];
};

export const startGruppenstunden: Gruppenstunde[] = [
	// Gruppenstunden
	{
		id: 'gs-wir-sind-neu',
		titel: 'Wir sind neu zusammen',
		kurz: 'Erste Stunde im Jungscharjahr: Namen, Regeln, Wünsche',
		art: 'gruppenstunde',
		zeit: 'herbst',
		alterVon: 7,
		alterBis: 12,
		dauer: 90,
		ziel: 'Die Kinder lernen sich und die Leitung kennen und bestimmen mit, was im Jahr passiert.',
		material: ['Wollknäuel', 'Weicher Ball', 'Plakat und Stifte', 'Klebepunkte'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 15,
				text: 'Namensschilder malen, wer schon da ist, spielt mit dem Ball.',
				spiele: ['namensball']
			},
			{
				titel: 'Kennenlernen',
				minuten: 25,
				text: 'Im Kreis erzählen alle etwas über sich, danach ein lustiges Bewegungsspiel.',
				spiele: ['wollknaeuel-netz', 'alle-die']
			},
			{
				titel: 'Unsere Regeln',
				minuten: 20,
				text: 'Gemeinsam sammeln, was es braucht, damit sich alle wohlfühlen. Die Regeln kommen auf ein Plakat, alle unterschreiben.'
			},
			{
				titel: 'Wunschliste',
				minuten: 20,
				text: 'Jedes Kind klebt Punkte zu Ideen für das Jahr: Ausflug, Basteln, Geländespiel, Kochen.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Kurze Runde: Was hat dir heute gefallen?',
				spiele: ['licht-im-kreis']
			}
		],
		varianten: ['Mit Fotos vom letzten Jahr als Einstieg.']
	},
	{
		id: 'gs-erntedank',
		titel: 'Danke für die Ernte',
		kurz: 'Erntedank mit Sinnen, Markt und einem Dankgebet',
		art: 'gruppenstunde',
		zeit: 'herbst',
		alterVon: 6,
		alterBis: 11,
		dauer: 75,
		ziel: 'Die Kinder entdecken, wie viel wir jeden Tag geschenkt bekommen, und sagen Danke.',
		material: ['Obst und Gemüse', 'Augenbinden', 'Körbchen', 'Papier für Dankzettel'],
		phasen: [
			{
				titel: 'Einstieg',
				minuten: 15,
				text: 'Obst und Gemüse mit geschlossenen Augen erraten.',
				spiele: ['erntedank-kim']
			},
			{
				titel: 'Marktspiel',
				minuten: 25,
				text: 'Ein kleiner Markt mit echter Ernte, danach liegt alles in der Mitte.',
				spiele: ['erntedank-marktstand']
			},
			{
				titel: 'Dankzettel',
				minuten: 20,
				text: 'Jedes Kind schreibt oder malt, wofür es danke sagt. Die Zettel kommen in das Körbchen.'
			},
			{
				titel: 'Abschluss',
				minuten: 15,
				text: 'Gemeinsam Obst essen und ein kurzes Dankgebet sprechen.'
			}
		],
		achtung: ['Vorher nach Allergien fragen, bevor gemeinsam gegessen wird.'],
		varianten: ['Das Körbchen zum Erntedank-Gottesdienst mitbringen.']
	},
	{
		id: 'gs-herbstwald',
		titel: 'Abenteuer Herbstwald',
		kurz: 'Draußen sammeln, suchen und ein Waldbild legen',
		art: 'gruppenstunde',
		zeit: 'herbst',
		alterVon: 6,
		alterBis: 12,
		dauer: 90,
		ziel: 'Die Kinder erleben den Herbst mit allen Sinnen und gestalten gemeinsam etwas aus der Natur.',
		material: ['Bingokarten', 'Stifte', 'Körbe', 'Großes Tuch als Unterlage'],
		phasen: [
			{
				titel: 'Ankommen im Wald',
				minuten: 10,
				text: 'Eine Minute still sein und hören, was der Wald erzählt.'
			},
			{
				titel: 'Sammeln',
				minuten: 30,
				text: 'In Kleingruppen Dinge aus der Natur suchen.',
				spiele: ['natur-bingo', 'herbstschatzsuche']
			},
			{
				titel: 'Waldbild',
				minuten: 30,
				text: 'Auf dem Tuch legen alle aus dem Gesammelten ein großes Bild, z. B. ein Gesicht oder ein Tier.'
			},
			{
				titel: 'Spiel und Abschluss',
				minuten: 20,
				text: 'Zum Schluss ein Wurfspiel, danach bleibt das Bild für den Wald liegen.',
				spiele: ['kastanien-zielwurf']
			}
		],
		achtung: ['Nur Dinge vom Boden sammeln, nichts essen, was gefunden wird.']
	},
	{
		id: 'gs-martin',
		titel: 'Teilen wie Martin',
		kurz: 'Die Mantelgeschichte erleben und Laternen tragen',
		art: 'gruppenstunde',
		zeit: 'herbst',
		alterVon: 5,
		alterBis: 10,
		dauer: 75,
		ziel: 'Die Kinder hören, wie Martin seinen Mantel geteilt hat, und überlegen, wo sie teilen können.',
		material: ['Ein rotes Tuch als Mantel', 'Schere', 'LED-Laternen', 'Kipferl zum Teilen'],
		phasen: [
			{
				titel: 'Geschichte',
				minuten: 15,
				text: 'Die Leitung erzählt die Geschichte, zwei Kinder spielen sie mit dem Tuch nach.'
			},
			{
				titel: 'Teilen',
				minuten: 20,
				text: 'Jedes Kind bekommt ein halbes Kipferl und schenkt die Hälfte weiter. Danach reden: Wann hast du schon geteilt?'
			},
			{
				titel: 'Laternenzeit',
				minuten: 30,
				text: 'Draußen mit den Laternen spielen.',
				spiele: ['laternen-staffel']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Ein Laternenlied singen.'
			}
		]
	},
	{
		id: 'gs-advent-warten',
		titel: 'Warten auf das Licht',
		kurz: 'Advent mit Kerzen, Rätseln und Wünschen',
		art: 'gruppenstunde',
		zeit: 'advent',
		alterVon: 6,
		alterBis: 12,
		dauer: 75,
		ziel: 'Die Kinder erfahren, warum wir im Advent warten und Kerzen anzünden.',
		material: ['Adventkranz', 'Rätselkalender', 'Sternpapier', 'Stifte'],
		phasen: [
			{
				titel: 'Kranz anzünden',
				minuten: 10,
				text: 'Gemeinsam die Kerzen zählen, die heute brennen, und kurz erzählen, worauf man sich freut.'
			},
			{
				titel: 'Rätsel',
				minuten: 25,
				text: 'Die Türchen des Rätselkalenders öffnen.',
				spiele: ['adventkalender-raetsel']
			},
			{
				titel: 'Wunschsterne',
				minuten: 25,
				text: 'Jedes Kind schreibt auf einen Stern einen Wunsch für andere Menschen. Die Sterne kommen ins Fenster.'
			},
			{
				titel: 'Abschluss',
				minuten: 15,
				text: 'Ein Licht wird im Kreis weitergereicht.',
				spiele: ['licht-weitergeben']
			}
		],
		achtung: ['Echte Kerzen nie unbeaufsichtigt lassen.']
	},
	{
		id: 'gs-nikolaus',
		titel: 'Wer war der Nikolaus?',
		kurz: 'Bischof, Helfer, Schutzpatron: der echte Nikolaus',
		art: 'gruppenstunde',
		zeit: 'advent',
		alterVon: 5,
		alterBis: 10,
		dauer: 60,
		ziel: 'Die Kinder lernen den heiligen Nikolaus als Helfer kennen, nicht nur als Geschenkebringer.',
		material: ['Jutesack mit Dingen', 'Nüsse und Mandarinen', 'Papier für Stiefel'],
		phasen: [
			{
				titel: 'Sackerl',
				minuten: 15,
				text: 'Was steckt im Sack? Fühlen, raten, erzählen.',
				spiele: ['nikolaus-sackerl']
			},
			{
				titel: 'Geschichte',
				minuten: 15,
				text: 'Die Geschichte von den drei Goldklumpen hören und als Standbild nachstellen.',
				spiele: ['standbild']
			},
			{
				titel: 'Heimlich helfen',
				minuten: 20,
				text: 'Jedes Kind zieht einen Namen und bastelt einen Papierstiefel mit einem netten Satz für diese Person.',
				spiele: ['engerl-bengerl']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Gemeinsam Nüsse knacken und Mandarinen teilen.'
			}
		],
		achtung: ['Bei Nüssen vorher nach Allergien fragen.']
	},
	{
		id: 'gs-krippe',
		titel: 'Rund um die Krippe',
		kurz: 'Die Weihnachtsgeschichte spielen und eine Krippe bauen',
		art: 'gruppenstunde',
		zeit: 'weihnachten',
		alterVon: 6,
		alterBis: 12,
		dauer: 90,
		ziel: 'Die Kinder erleben die Weihnachtsgeschichte aus der Sicht der Figuren.',
		material: ['Verkleidung', 'Schachtel, Stroh, Naturmaterial', 'Ton oder Knetmasse'],
		phasen: [
			{
				titel: 'Spielen',
				minuten: 25,
				text: 'Die Geschichte spontan nachspielen, danach noch einmal schneller.',
				spiele: ['krippenspiel-im-schnellgang']
			},
			{
				titel: 'Krippe bauen',
				minuten: 45,
				text: 'Aus einer Schachtel wird ein Stall, die Figuren entstehen aus Knetmasse.'
			},
			{
				titel: 'Abschluss',
				minuten: 20,
				text: 'Jede Figur sagt einen Satz: Was habe ich in dieser Nacht erlebt?'
			}
		]
	},
	{
		id: 'gs-sternsingen',
		titel: 'Wir gehen sternsingen',
		kurz: 'Vorbereitung: Sprüche, Kronen und wofür wir sammeln',
		art: 'gruppenstunde',
		zeit: 'weihnachten',
		alterVon: 7,
		alterBis: 14,
		dauer: 90,
		ziel: 'Die Kinder wissen, wofür sie sammeln, und können ihren Spruch sicher aufsagen.',
		material: [
			'Sprüche zum Üben',
			'Goldkarton für Kronen',
			'Infos zum Projekt der Dreikönigsaktion'
		],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Eine Staffel als Einstieg.',
				spiele: ['sternsinger-staffel']
			},
			{
				titel: 'Wofür wir sammeln',
				minuten: 20,
				text: 'Die Leitung zeigt Fotos vom diesjährigen Projekt, die Kinder stellen Fragen.'
			},
			{
				titel: 'Sprüche üben',
				minuten: 30,
				text: 'In Dreiergruppen die Sprüche üben und den anderen vorführen.'
			},
			{
				titel: 'Kronen basteln',
				minuten: 25,
				text: 'Kronen aus Goldkarton ausschneiden und verzieren.'
			}
		],
		achtung: ['Einteilung der Gruppen und Wege mit der Pfarre abstimmen.']
	},
	{
		id: 'gs-fasching',
		titel: 'Faschingsfest',
		kurz: 'Verkleiden, Tanzen und lustige Stationen',
		art: 'gruppenstunde',
		zeit: 'fasching',
		alterVon: 5,
		alterBis: 12,
		dauer: 90,
		ziel: 'Gemeinsam ausgelassen feiern, ohne dass jemand übrig bleibt.',
		material: ['Musik', 'Luftballons', 'Krapfen', 'Schminke (hautfreundlich)'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 15,
				text: 'Alle zeigen ihre Verkleidung auf dem Laufsteg.'
			},
			{
				titel: 'Tanzen',
				minuten: 25,
				text: 'Tanz- und Bewegungsspiele zur Musik.',
				spiele: ['faschingsexpress', 'stopptanz']
			},
			{
				titel: 'Stationen',
				minuten: 35,
				text: 'Kleine Stationen mit Ballons und Geschicklichkeit.',
				spiele: ['ballon-zu-zweit', 'ballon-volleyball']
			},
			{
				titel: 'Krapfenpause',
				minuten: 15,
				text: 'Zum Schluss gemeinsam Krapfen essen.'
			}
		],
		achtung: [
			'Schminke vorher auf Verträglichkeit testen; nicht alle wollen sich schminken lassen.'
		]
	},
	{
		id: 'gs-fastenzeit',
		titel: 'Weniger ist mehr',
		kurz: 'Fastenzeit: was wir wirklich brauchen',
		art: 'gruppenstunde',
		zeit: 'fastenzeit',
		alterVon: 9,
		alterBis: 14,
		dauer: 75,
		ziel: 'Die Kinder überlegen, worauf sie verzichten können und was ihnen wirklich wichtig ist.',
		material: [
			'Kärtchen mit Dingen (Handy, Freunde, Süßigkeiten, Familie)',
			'Koffer aus Karton',
			'Stifte'
		],
		phasen: [
			{
				titel: 'Einstieg',
				minuten: 15,
				text: 'Spiel mit Kofferpacken: Was nehme ich auf eine einsame Insel mit?',
				spiele: ['ich-packe-meinen-koffer']
			},
			{
				titel: 'Wichtig oder nicht?',
				minuten: 25,
				text: 'Die Kärtchen in eine Reihe legen: von „brauche ich unbedingt“ bis „brauche ich nicht“. In Kleingruppen reden.'
			},
			{
				titel: 'Mein Vorsatz',
				minuten: 20,
				text: 'Jedes Kind schreibt einen kleinen Vorsatz für die Fastenzeit auf und steckt ihn in den Koffer.'
			},
			{
				titel: 'Abschluss',
				minuten: 15,
				text: 'Ein ruhiges Spiel ohne Material.',
				spiele: ['stille-post']
			}
		]
	},
	{
		id: 'gs-ostern',
		titel: 'Vom Dunkel ins Licht',
		kurz: 'Karwoche und Ostern als Stationenweg',
		art: 'gruppenstunde',
		zeit: 'ostern',
		alterVon: 7,
		alterBis: 12,
		dauer: 90,
		ziel: 'Die Kinder gehen die Tage von Palmsonntag bis Ostern nach und erleben die Freude von Ostern.',
		material: ['Stationen mit Gegenständen', 'Ostereier', 'Kerze'],
		phasen: [
			{
				titel: 'Stationenweg',
				minuten: 40,
				text: 'Gemeinsam von Station zu Station gehen.',
				spiele: ['osterspaziergang-staffel']
			},
			{
				titel: 'Eiersuche',
				minuten: 30,
				text: 'Eier mit Rätseln suchen und danach pecken.',
				spiele: ['osterei-raetsel', 'eierpecken']
			},
			{
				titel: 'Abschluss',
				minuten: 20,
				text: 'Im dunklen Raum wird eine Kerze angezündet, das Licht geht von Hand zu Hand.',
				spiele: ['licht-weitergeben']
			}
		],
		achtung: ['Vorher nach Ei-Allergien fragen.']
	},
	{
		id: 'gs-pfingsten',
		titel: 'Wind und Feuer',
		kurz: 'Pfingsten: Mut bekommen und weitersagen',
		art: 'gruppenstunde',
		zeit: 'ostern',
		alterVon: 6,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder hören, wie die Jünger Mut bekommen haben, und machen anderen Mut.',
		material: ['Federn und Strohhalme', 'Rote und gelbe Papierstreifen', 'Stifte'],
		phasen: [
			{
				titel: 'Pusten',
				minuten: 15,
				text: 'Federn mit Wind ins Ziel bringen.',
				spiele: ['pfingst-wind']
			},
			{
				titel: 'Geschichte',
				minuten: 10,
				text: 'Die Pfingstgeschichte in eigenen Worten erzählen.'
			},
			{
				titel: 'Mutflammen',
				minuten: 20,
				text: 'Auf Papierflammen schreiben alle einen Satz, der anderen Mut macht.',
				spiele: ['komplimentedusche']
			},
			{
				titel: 'Abschluss',
				minuten: 15,
				text: 'Die Flammen werden zu einem großen Feuer geklebt.'
			}
		]
	},
	{
		id: 'gs-noah',
		titel: 'Alle in die Arche',
		kurz: 'Noah, die Tiere und der Regenbogen',
		art: 'gruppenstunde',
		zeit: 'ganzjaehrig',
		alterVon: 5,
		alterBis: 9,
		dauer: 60,
		ziel: 'Die Kinder hören die Geschichte von Noah und vom Regenbogen als Versprechen.',
		material: ['Tierkärtchen', 'Decke als Arche', 'Buntes Papier'],
		phasen: [
			{
				titel: 'Tierpaare',
				minuten: 15,
				text: 'Jedes Tier sucht sein Gegenstück.',
				spiele: ['arche-noah-paare']
			},
			{
				titel: 'Geschichte',
				minuten: 15,
				text: 'Die Geschichte erzählen, alle machen die Geräusche dazu.',
				spiele: ['geraeuschgeschichte']
			},
			{
				titel: 'Regenbogen',
				minuten: 20,
				text: 'Aus Papierschnipseln einen großen Regenbogen kleben.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Jedes Kind sagt, was ihm Hoffnung macht.'
			}
		]
	},
	{
		id: 'gs-zusammenhalt',
		titel: 'Gemeinsam schaffen wir das',
		kurz: 'Kooperationsspiele und was eine Gruppe stark macht',
		art: 'gruppenstunde',
		zeit: 'ganzjaehrig',
		alterVon: 9,
		alterBis: 14,
		dauer: 90,
		ziel: 'Die Gruppe merkt, dass sie gemeinsam mehr schafft, und redet darüber, was dabei geholfen hat.',
		material: ['Gummiring mit Schnüren', 'Becher', 'Spaghetti, Klebeband, Marshmallows', 'Plakat'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Ein schnelles Spiel zum Wachwerden.',
				spiele: ['zip-zap-boing']
			},
			{
				titel: 'Aufgaben',
				minuten: 45,
				text: 'Drei Aufgaben, die nur gemeinsam klappen.',
				spiele: ['becherturm-mit-schnueren', 'eisscholle', 'spaghetti-turm']
			},
			{
				titel: 'Nachdenken',
				minuten: 20,
				text: 'Was hat geholfen, was hat gestört? Die Antworten kommen aufs Plakat.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Alle stehen gemeinsam auf.',
				spiele: ['gemeinsam-aufstehen']
			}
		]
	},
	{
		id: 'gs-krimi',
		titel: 'Der Fall im Pfarrheim',
		kurz: 'Ein Krimi zum Mitraten mit Rätseln und Schloss',
		art: 'gruppenstunde',
		zeit: 'ganzjaehrig',
		alterVon: 9,
		alterBis: 14,
		dauer: 90,
		ziel: 'Die Gruppe löst gemeinsam einen Fall und übt dabei, genau hinzuschauen und zusammenzuarbeiten.',
		material: ['Kiste mit Zahlenschloss', 'Rätsel und Hinweise', 'Lupe', 'Notizblöcke'],
		phasen: [
			{
				titel: 'Der Fall',
				minuten: 10,
				text: 'Die Leitung erzählt aufgeregt: Die Kekse für das Pfarrfest sind verschwunden!'
			},
			{
				titel: 'Ermitteln',
				minuten: 50,
				text: 'Hinweise suchen, Rätsel lösen, Verdächtige befragen (die Leitung spielt mit).',
				spiele: ['schatztruhe-knacken']
			},
			{
				titel: 'Auflösung',
				minuten: 20,
				text: 'Die Gruppe stellt ihre Lösung vor, dann geht die Kiste auf.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Gemeinsam die Kekse essen.'
			}
		]
	},
	{
		id: 'gs-sommer-wasser',
		titel: 'Wasserspaß im Garten',
		kurz: 'Nasse Spiele für heiße Tage',
		art: 'gruppenstunde',
		zeit: 'sommer',
		alterVon: 6,
		alterBis: 13,
		dauer: 90,
		ziel: 'Abkühlen, lachen und zum Jahresende einfach Spaß haben.',
		material: ['Kübel, Schwämme', 'Seifenlauge mit Stäben', 'Wasserbomben', 'Handtücher'],
		phasen: [
			{
				titel: 'Staffeln',
				minuten: 30,
				text: 'Wasserstaffeln in Teams.',
				spiele: ['wasserstaffel-schwamm', 'wasserbomben-ueber-die-decke']
			},
			{
				titel: 'Seifenblasen',
				minuten: 30,
				text: 'Große Blasen, die im Garten schweben.',
				spiele: ['riesen-seifenblasen']
			},
			{
				titel: 'Trocknen und Rückblick',
				minuten: 30,
				text: 'In der Sonne trocknen und auf das Jungscharjahr zurückschauen.',
				spiele: ['segensbaender']
			}
		],
		achtung: [
			'Eltern vorher bitten, Wechselkleidung mitzugeben.',
			'Sonnenschutz und genug Trinkwasser bereitstellen.'
		]
	},

	// Basteln
	{
		id: 'ba-blaetterlichter',
		titel: 'Blätterlichter',
		kurz: 'Gläser mit Herbstblättern zum Leuchten bringen',
		art: 'basteln',
		zeit: 'herbst',
		alterVon: 5,
		alterBis: 12,
		dauer: 45,
		ziel: 'Aus gesammelten Blättern entsteht ein Windlicht für zu Hause.',
		material: [
			'Leere Gläser',
			'Gepresste Blätter',
			'Kleister und Pinsel',
			'LED-Teelichter',
			'Bast'
		],
		phasen: [
			{
				titel: 'Blätter wählen',
				minuten: 10,
				text: 'Jedes Kind sucht sich schöne, flache Blätter aus.',
				spiele: ['blaetter-memory']
			},
			{
				titel: 'Bekleben',
				minuten: 25,
				text: 'Das Glas mit Kleister bestreichen, die Blätter auflegen und noch einmal drüberstreichen.'
			},
			{
				titel: 'Fertig machen',
				minuten: 10,
				text: 'Bast um den Rand binden, Teelicht hinein.'
			}
		],
		achtung: ['Nur LED-Teelichter verwenden, die Blätter brennen leicht.']
	},
	{
		id: 'ba-laterne',
		titel: 'Laterne aus Käseschachtel',
		kurz: 'Eine einfache Laterne für den Martinsumzug',
		art: 'basteln',
		zeit: 'herbst',
		alterVon: 5,
		alterBis: 10,
		dauer: 60,
		ziel: 'Jedes Kind hat eine eigene Laterne für den Umzug.',
		material: [
			'Runde Käseschachteln',
			'Transparentpapier',
			'Kleber und Scheren',
			'Draht und Laternenstab',
			'LED-Licht'
		],
		phasen: [
			{
				titel: 'Vorbereiten',
				minuten: 10,
				text: 'Boden und Deckel der Schachtel werden oben und unten der Laterne.'
			},
			{
				titel: 'Gestalten',
				minuten: 35,
				text: 'Transparentpapier mit Formen bekleben und zwischen Boden und Deckel rund einkleben.'
			},
			{
				titel: 'Fertig machen',
				minuten: 15,
				text: 'Draht als Henkel anbringen, LED-Licht einsetzen.'
			}
		],
		achtung: ['Die Leitung sticht die Löcher für den Draht vor.']
	},
	{
		id: 'ba-sterne',
		titel: 'Fröbelsterne und Papiersterne',
		kurz: 'Sterne falten fürs Fenster oder den Christbaum',
		art: 'basteln',
		zeit: 'advent',
		alterVon: 8,
		alterBis: 16,
		dauer: 60,
		ziel: 'Schöne Sterne zum Verschenken, für Jüngere einfache Faltsterne.',
		material: ['Papierstreifen für Fröbelsterne', 'Quadratisches Faltpapier', 'Faden'],
		phasen: [
			{
				titel: 'Einfacher Stern',
				minuten: 20,
				text: 'Alle falten zuerst einen einfachen Stern aus acht Teilen.'
			},
			{
				titel: 'Fröbelstern',
				minuten: 35,
				text: 'Wer will, probiert den Fröbelstern. Ältere helfen Jüngeren.'
			},
			{
				titel: 'Aufhängen',
				minuten: 5,
				text: 'Faden durchziehen, fertig.'
			}
		],
		varianten: ['Die Sterne beim Adventmarkt der Pfarre verkaufen.']
	},
	{
		id: 'ba-kronen',
		titel: 'Sternsinger-Kronen',
		kurz: 'Kronen, die das Sternsingen überstehen',
		art: 'basteln',
		zeit: 'weihnachten',
		alterVon: 6,
		alterBis: 14,
		dauer: 45,
		ziel: 'Feste Kronen für die Sternsingerinnen und Sternsinger.',
		material: ['Goldkarton', 'Schablone', 'Glitzersteine', 'Tacker', 'Gummiband'],
		phasen: [
			{
				titel: 'Ausschneiden',
				minuten: 15,
				text: 'Mit der Schablone eine Krone auf den Karton zeichnen und ausschneiden.'
			},
			{
				titel: 'Verzieren',
				minuten: 20,
				text: 'Mit Steinen und Mustern bekleben.'
			},
			{
				titel: 'Anpassen',
				minuten: 10,
				text: 'Am Kopf anpassen und mit Gummiband hinten zusammentackern.'
			}
		]
	},
	{
		id: 'ba-masken',
		titel: 'Faschingsmasken',
		kurz: 'Masken aus Papptellern mit Federn und Farbe',
		art: 'basteln',
		zeit: 'fasching',
		alterVon: 5,
		alterBis: 11,
		dauer: 45,
		ziel: 'Jedes Kind gestaltet seine eigene Maske für das Faschingsfest.',
		material: ['Pappteller', 'Farben', 'Federn, Wolle, Glitzer', 'Gummiband'],
		phasen: [
			{
				titel: 'Augen ausschneiden',
				minuten: 10,
				text: 'Die Leitung schneidet die Augenlöcher vor, die Kinder zeichnen die Form.'
			},
			{
				titel: 'Gestalten',
				minuten: 30,
				text: 'Bemalen und bekleben: Tier, Monster oder Fantasiewesen.'
			},
			{
				titel: 'Fertig machen',
				minuten: 5,
				text: 'Gummiband anbringen.'
			}
		]
	},
	{
		id: 'ba-osterkerze',
		titel: 'Eigene Osterkerze',
		kurz: 'Eine Kerze mit Wachsplatten verzieren',
		art: 'basteln',
		zeit: 'ostern',
		alterVon: 6,
		alterBis: 14,
		dauer: 45,
		ziel: 'Eine eigene Osterkerze, die man zur Osternacht mitnehmen kann.',
		material: [
			'Weiße Kerzen',
			'Bunte Wachsplatten',
			'Messer zum Schneiden (Kinderhand)',
			'Unterlagen'
		],
		phasen: [
			{
				titel: 'Zeichen besprechen',
				minuten: 10,
				text: 'Welche Zeichen gehören auf eine Osterkerze? Kreuz, Alpha und Omega, Jahreszahl, Sonne.'
			},
			{
				titel: 'Gestalten',
				minuten: 30,
				text: 'Formen aus Wachs schneiden und mit warmen Fingern auf die Kerze drücken.'
			},
			{
				titel: 'Segen',
				minuten: 5,
				text: 'Die Kerzen stehen zusammen in der Mitte, ein kurzes Gebet.'
			}
		]
	},
	{
		id: 'ba-steine',
		titel: 'Mutmach-Steine',
		kurz: 'Steine bemalen und verschenken',
		art: 'basteln',
		zeit: 'ganzjaehrig',
		alterVon: 5,
		alterBis: 14,
		dauer: 40,
		ziel: 'Kleine Geschenke, die anderen Mut machen oder Danke sagen.',
		material: ['Glatte Steine', 'Acrylstifte', 'Klarlack (Leitung)'],
		phasen: [
			{
				titel: 'Idee',
				minuten: 10,
				text: 'Wem möchte ich Mut machen? Welches Bild oder Wort passt?'
			},
			{
				titel: 'Bemalen',
				minuten: 25,
				text: 'Den Stein bemalen und trocknen lassen.'
			},
			{
				titel: 'Verschenken',
				minuten: 5,
				text: 'Die Steine auf einem Tuch ausstellen, jedes Kind nimmt seinen mit.'
			}
		],
		achtung: ['Klarlack trägt die Leitung draußen oder bei offenem Fenster auf.'],
		varianten: ['Steine im Ort verstecken, damit andere sie finden.']
	},
	{
		id: 'ba-wimpel',
		titel: 'Gruppenwimpel',
		kurz: 'Ein Wimpel, der für die ganze Gruppe steht',
		art: 'basteln',
		zeit: 'sommer',
		alterVon: 7,
		alterBis: 14,
		dauer: 75,
		ziel: 'Die Gruppe gestaltet ein gemeinsames Zeichen fürs Lager oder für den Gruppenraum.',
		material: ['Stoff in Dreiecksform', 'Stoffmalfarben', 'Schablonen', 'Holzstab'],
		phasen: [
			{
				titel: 'Ideen sammeln',
				minuten: 20,
				text: 'Name, Tier, Farben: Wofür steht unsere Gruppe? Alle zeichnen Vorschläge.'
			},
			{
				titel: 'Entscheiden',
				minuten: 10,
				text: 'Aus den Vorschlägen wird ein gemeinsamer Entwurf.'
			},
			{
				titel: 'Malen',
				minuten: 40,
				text: 'In Kleingruppen bemalen alle einen Teil des Wimpels.'
			},
			{
				titel: 'Einweihen',
				minuten: 5,
				text: 'Der Wimpel wird am Stab befestigt und bekommt einen Ehrenplatz.'
			}
		]
	}
];

export type GruppenstundenFilter = {
	suche?: string;
	art?: GruppenstundeArt | 'alle';
	zeit?: Jahreszeit | 'alle';
	alter?: number | null;
};

/** Suche in Titel, Kurzsatz und Ziel, dazu Art, Zeit im Jahr und Alter. */
export function filterGruppenstunden(
	liste: readonly Gruppenstunde[],
	f: GruppenstundenFilter
): Gruppenstunde[] {
	const q = (f.suche ?? '').trim().toLowerCase();
	return liste.filter(
		(g) =>
			(!q || `${g.titel} ${g.kurz} ${g.ziel}`.toLowerCase().includes(q)) &&
			(!f.art || f.art === 'alle' || g.art === f.art) &&
			(!f.zeit || f.zeit === 'alle' || g.zeit === f.zeit) &&
			(!f.alter || (g.alterVon <= f.alter && g.alterBis >= f.alter))
	);
}

/** Summe der Phasen in Minuten. */
export const phasenMinuten = (g: Pick<Gruppenstunde, 'phasen'>) =>
	g.phasen.reduce((summe, p) => summe + p.minuten, 0);

/** In welchen Gruppenstunden ein Spiel vorkommt (für „Kommt vor in“ auf der Spielseite). */
export function gruppenstundenMitSpiel(
	liste: readonly Gruppenstunde[],
	spielId: string
): Gruppenstunde[] {
	return liste.filter((g) => g.phasen.some((p) => p.spiele?.includes(spielId)));
}
