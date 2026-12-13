/*
 * Weitere Spielgeschichten und Geländespiele (Block B, 13.12.2026). Eigene
 * Geschichten und Schauplätze; aufgebaut nach den Kriterien der
 * Grundschulung (Rahmengeschichte, Rollen, Ritual, Pass), bei Nacht nach der
 * Checkliste der Nachtaktionen-Mappe.
 */
import type { Spielgeschichte } from './spielgeschichten';

const GRUNDSCHULUNG =
	'Eigene Geschichte, Aufbau nach den Kriterien für Spielgeschichten der Jungschar-Grundschulung';

export const mehrSpielgeschichten: Spielgeschichte[] = [
	/* ---------- Reisen ---------- */
	{
		id: 'sg-tauchfahrt',
		art: 'reise',
		titel: 'Tauchfahrt zum versunkenen Schiff',
		kurz: 'Mit dem U-Boot hinab zum Riff, vorbei an der Riesenkrake bis zur Schatzkammer',
		anlass: 'sommer',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 65,
		leitung: 2,
		kinderAb: 5,
		geschichte:
			'Auf dem Meeresgrund liegt ein altes Segelschiff, und in seiner Schatzkammer wartet eine Muschel, die singen kann. Kapitänin Marina braucht eine mutige Mannschaft für ihr gelbes U-Boot. Taucher Blubb kennt den Weg, verirrt sich aber ständig.',
		rollen: [
			{
				name: 'Kapitänin Marina',
				wer: 'leitung',
				aufgabe: 'Steuert das U-Boot, erzählt, was draußen zu sehen ist, und erklärt die Spiele.',
				verkleidung: 'Kapitänsmütze, Fernglas'
			},
			{
				name: 'Taucher Blubb',
				wer: 'leitung',
				aufgabe: 'Schwimmt voraus, verheddert sich gern und braucht die Kinder als Retter.',
				verkleidung: 'Taucherbrille, Schnorchel, Flossen'
			},
			{
				name: 'U-Boot-Mannschaft',
				wer: 'kinder',
				aufgabe: 'Fährt mit, hält zusammen und sammelt Muscheln im Taucherpass.'
			}
		],
		vorbereitung: [
			'Raum abdunkeln, blaue Tücher und Lichterkette als Meer.',
			'Taucherpässe drucken (einer je Kind).',
			'Eine schöne Muschel oder Spieluhr als „singende Muschel“ verstecken.'
		],
		material: [
			'Taucherpässe',
			'Muschelstempel oder Muschelsticker',
			'Blaue Tücher',
			'Spieluhr oder Muschel'
		],
		ritual:
			'Vor jedem Kapitel: Nase zuhalten, gemeinsam „Blubb, blubb, abgetaucht!“, dann eine Muschel in den Pass.',
		einstieg: {
			titel: 'Alle Mann an Bord',
			minuten: 10,
			text: 'Die Kapitänin begrüßt die Mannschaft, verteilt die Taucherpässe und erzählt von der singenden Muschel.',
			ueberleitung: [
				{
					rolle: 'Kapitänin Marina',
					stichworte: 'altes Schiff, singende Muschel, brauche Mannschaft'
				},
				{
					rolle: 'Taucher Blubb',
					stichworte: 'klopft ans Bullauge, will mit, hat Karte verkehrt herum'
				}
			]
		},
		kapitel: [
			{
				titel: 'Abtauchen',
				minuten: 10,
				text: 'Das U-Boot wird enger, je tiefer es geht. Alle müssen auf dem Deck Platz finden.',
				spiele: ['eisscholle']
			},
			{
				titel: 'Am Korallenriff',
				minuten: 10,
				text: 'Von Koralle zu Koralle hüpfen, ohne den Meeresboden zu berühren.',
				spiele: ['inselspringen'],
				ueberleitung: [
					{ rolle: 'Taucher Blubb', stichworte: 'Vorsicht, der Boden ist voller Seeigel!' }
				]
			},
			{
				titel: 'Die Riesenkrake',
				minuten: 10,
				text: 'Eine Krake hat die Mannschaft mit ihren Armen eingewickelt. Gemeinsam entknoten!',
				spiele: ['gordischer-knoten'],
				ueberleitung: [
					{ rolle: 'Kapitänin Marina', stichworte: 'Alarm! Acht Arme, alle festhalten' }
				]
			},
			{
				titel: 'In der Schatzkammer',
				minuten: 15,
				text: 'Im Wrack liegen lauter Kisten. Wer findet die Paare und damit den Weg zur Muschel?',
				spiele: ['piraten-memory']
			}
		],
		abschluss: {
			titel: 'Die singende Muschel',
			minuten: 10,
			text: 'Die Kinder finden die Muschel, ganz leise hört man sie singen. Auftauchen, Taucherpass voll, Lied zum Schluss.',
			ueberleitung: [{ rolle: 'Kapitänin Marina', stichworte: 'ganz leise sein, hört ihr sie?' }]
		},
		pass: { titel: 'Taucherpass', feld: 'Muschel' },
		varianten: ['Im Sommer draußen mit Planschbecken und Wasserspielen statt Kapitel 1.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-ritterburg',
		art: 'reise',
		titel: 'Die Ritterprüfung',
		kurz: 'Am Hof der Königin werden Knappen zu Rittern: Wappen, Burgtor, Lanze, Turnier',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 7,
		alterBis: 12,
		dauer: 75,
		leitung: 3,
		kinderAb: 8,
		geschichte:
			'Königin Adelheid sucht neue Ritterinnen und Ritter für die Burg. Wer die vier Prüfungen besteht, wird am Ende feierlich zum Ritter geschlagen. Hofnarr Fidibus hält das alles für Unsinn und stellt sich ständig in den Weg.',
		rollen: [
			{
				name: 'Königin Adelheid',
				wer: 'leitung',
				aufgabe: 'Verkündet die Prüfungen und schlägt am Ende alle zu Rittern.',
				verkleidung: 'Krone, Umhang'
			},
			{
				name: 'Hofnarr Fidibus',
				wer: 'leitung',
				aufgabe: 'Stört, macht Quatsch und wird am Ende selbst zum Freund der Ritter.',
				verkleidung: 'Narrenkappe mit Glöckchen'
			},
			{
				name: 'Burgvogt',
				wer: 'leitung',
				aufgabe: 'Führt die Ritterbücher, siegelt jede Prüfung und spielt mit.',
				verkleidung: 'Wams, Schlüsselbund'
			},
			{ name: 'Knappen', wer: 'kinder', aufgabe: 'Bestehen die Prüfungen in ihrer Rittergruppe.' }
		],
		vorbereitung: [
			'Ritterbücher drucken (eines je Kind).',
			'Einen Thron und Wappen aus Karton aufstellen.',
			'Ein Kochlöffel oder Holzschwert für den Ritterschlag.'
		],
		material: ['Ritterbücher', 'Siegel (Stempel oder Sticker)', 'Holzschwert', 'Krone'],
		ritual:
			'Nach jeder Prüfung: Fanfare („Tatatataa!“), Knappen knien, der Burgvogt drückt das Siegel ins Ritterbuch.',
		einstieg: {
			titel: 'Audienz bei der Königin',
			minuten: 10,
			text: 'Die Knappen verbeugen sich vor der Königin, bekommen ihr Ritterbuch und bilden Rittergruppen mit eigenem Wappenruf.',
			ueberleitung: [
				{
					rolle: 'Königin Adelheid',
					stichworte: 'Burg braucht Schutz, vier Prüfungen, Mut und Zusammenhalt'
				},
				{ rolle: 'Hofnarr Fidibus', stichworte: 'Ritter? Die da? Hahaha!' }
			]
		},
		kapitel: [
			{
				titel: 'Das Wappen erobern',
				minuten: 15,
				text: 'Zwei Rittergruppen versuchen, sich das Wappentuch zu schnappen.',
				spiele: ['tuchklau']
			},
			{
				titel: 'Durch das Burgtor',
				minuten: 15,
				text: 'Das Tor ist eng: Die ganze Gruppe muss als Kette hindurch, ohne loszulassen.',
				spiele: ['menschenkette-tunnel'],
				ueberleitung: [{ rolle: 'Hofnarr Fidibus', stichworte: 'Ich hab das Tor verhext!' }]
			},
			{
				titel: 'Die schwere Lanze',
				minuten: 15,
				text: 'Eine Ritterlanze tragen alle gemeinsam und legen sie sanft ab.',
				spiele: ['zauberstab-senken'],
				ueberleitung: [
					{ rolle: 'Burgvogt', stichworte: 'Ein Ritter allein ist nichts, nur alle zusammen' }
				]
			},
			{
				titel: 'Das Turnier',
				minuten: 10,
				text: 'Pferderennen um die Burg: Alle trommeln und reiten mit.',
				spiele: ['pferderennen']
			}
		],
		abschluss: {
			titel: 'Der Ritterschlag',
			minuten: 10,
			text: 'Jedes Kind kniet vor der Königin und wird zur Ritterin oder zum Ritter geschlagen. Fidibus entschuldigt sich und darf mitfeiern.',
			ueberleitung: [
				{ rolle: 'Königin Adelheid', stichworte: 'Ich schlage dich zur Ritterin, zum Ritter von …' }
			]
		},
		pass: { titel: 'Ritterbuch', feld: 'Siegel' },
		varianten: ['Mit Basteln der eigenen Wappen in der Woche davor.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-detektiv',
		art: 'reise',
		titel: 'Detektivbüro Spürnase',
		kurz: 'Die Keksdose ist weg! Spuren sichern, Zeugen befragen, Geheimbotschaft entschlüsseln',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 90,
		leitung: 3,
		kinderAb: 6,
		geschichte:
			'Aus dem Jungscharraum ist die große Keksdose verschwunden. Kommissarin Klug eröffnet ein Detektivbüro und braucht Spürnasen. Der feine Graf Krümel ist auffällig oft in der Nähe. Ist er es wirklich?',
		rollen: [
			{
				name: 'Kommissarin Klug',
				wer: 'leitung',
				aufgabe: 'Leitet die Ermittlung, erklärt die Spiele und sammelt die Hinweise an der Tafel.',
				verkleidung: 'Trenchcoat, Lupe'
			},
			{
				name: 'Assistent Lupe',
				wer: 'leitung',
				aufgabe: 'Notiert alles, verliert ständig Zettel und stempelt die Detektivausweise.',
				verkleidung: 'Schirmmütze, Notizblock'
			},
			{
				name: 'Graf Krümel',
				wer: 'leitung',
				aufgabe:
					'Verdächtiger mit Krümeln am Ärmel, der am Ende gesteht, dass er die Kekse nur teilen wollte.',
				verkleidung: 'Fliege, Zylinder, Krümel am Ärmel'
			},
			{
				name: 'Spürnasen',
				wer: 'kinder',
				aufgabe: 'Ermitteln in Detektivteams und lösen den Fall.'
			}
		],
		vorbereitung: [
			'Tatort mit Absperrband einrichten, leere Keksdose und Spuren (Krümel, Fußabdruck) verteilen.',
			'Detektivausweise drucken (einer je Kind).',
			'Hinweistafel oder Plakat für die Ermittlung aufhängen.',
			'Kekse für das Ende verstecken.'
		],
		material: ['Detektivausweise', 'Stempel', 'Absperrband', 'Leere Keksdose', 'Kekse für alle'],
		ritual:
			'Nach jedem Kapitel: Lupe hoch, alle flüstern „Fall gelöst? Noch nicht!“, Hinweis an die Tafel, Stempel in den Ausweis.',
		einstieg: {
			titel: 'Alarm im Jungscharraum',
			minuten: 10,
			text: 'Die Kommissarin zeigt den Tatort und verteilt die Detektivausweise. Graf Krümel schaut kurz zur Tür herein.',
			ueberleitung: [
				{
					rolle: 'Kommissarin Klug',
					stichworte: 'Keksdose weg, niemand rührt etwas an, wir brauchen Spürnasen'
				},
				{ rolle: 'Graf Krümel', stichworte: 'Kekse? Welche Kekse? Ich habe nichts gesehen …' }
			]
		},
		kapitel: [
			{
				titel: 'Spurensicherung',
				minuten: 15,
				text: 'Am Tatort liegen Gegenstände. Was hat sich verändert, als alle kurz weggeschaut haben?',
				spiele: ['erntedank-kim']
			},
			{
				titel: 'Zeugenbefragung',
				minuten: 15,
				text: 'Jeder Zeuge erzählt zwei wahre Dinge und eine Lüge. Wer durchschaut sie?',
				spiele: ['zwei-wahrheiten-eine-luege'],
				ueberleitung: [
					{ rolle: 'Assistent Lupe', stichworte: 'Zeugen lügen manchmal, genau zuhören!' }
				]
			},
			{
				titel: 'Die Geheimbotschaft',
				minuten: 15,
				text: 'Ein Hinweis muss lautlos durch die ganze Gruppe weitergegeben werden.',
				spiele: ['zeichen-post']
			},
			{
				titel: 'Verfolgungsjagd',
				minuten: 20,
				text: 'Der Verdächtige hat sich versteckt. Wer ihn findet, versteckt sich mit dazu.',
				spiele: ['sardinen'],
				ueberleitung: [
					{ rolle: 'Kommissarin Klug', stichworte: 'Graf Krümel ist verschwunden, ausschwärmen!' }
				]
			}
		],
		abschluss: {
			titel: 'Der Fall ist gelöst',
			minuten: 15,
			text: 'Alle Hinweise an der Tafel führen zu Graf Krümel. Er gesteht: Er wollte die Kekse für ein Fest mit allen verstecken. Gemeinsam Kekse essen.',
			ueberleitung: [
				{
					rolle: 'Graf Krümel',
					stichworte: 'Ich gebe es zu … aber es war eine Überraschung für euch!'
				}
			]
		},
		pass: { titel: 'Detektivausweis', feld: 'Stempel' },
		achtung: ['Den „Täter“ freundlich auflösen: Niemand wird beschuldigt, am Ende teilen alle.'],
		varianten: ['Für Ältere mit echtem Geheimcode (Zahlen statt Buchstaben).'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-mondbasis',
		art: 'reise',
		titel: 'Mission Mondbasis',
		kurz: 'Raumschiff bauen, abheben, schwerelos treiben und auf dem Mond Freunde finden',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 13,
		dauer: 95,
		leitung: 3,
		kinderAb: 8,
		geschichte:
			'Auf dem Mond soll eine Jungschar-Basis entstehen. Kommandantin Luna stellt eine Crew zusammen, Bordroboter Blinki hilft (wenn er nicht gerade abstürzt). Oben wartet eine Überraschung: Zorg vom Planeten Zipp, der einsam ist und Freunde sucht.',
		rollen: [
			{
				name: 'Kommandantin Luna',
				wer: 'leitung',
				aufgabe: 'Führt die Mission, zählt Countdowns und erklärt die Spiele.',
				verkleidung: 'Silberne Jacke, Helm aus Karton'
			},
			{
				name: 'Bordroboter Blinki',
				wer: 'leitung',
				aufgabe: 'Spricht wie ein Roboter, piepst beim Stempeln und gibt technische Tipps.',
				verkleidung: 'Alufolie, Antenne'
			},
			{
				name: 'Zorg',
				wer: 'leitung',
				aufgabe: 'Außerirdischer, der nur „Zip, Zap, Boing“ sagen kann und Freunde sucht.',
				verkleidung: 'Grüne Mütze mit Fühlern'
			},
			{ name: 'Crew', wer: 'kinder', aufgabe: 'Baut, startet und erforscht als Raumfahrtteam.' }
		],
		vorbereitung: [
			'Raumfahrerpässe drucken (einer je Kind).',
			'Raum mit Sternen und Lichterkette als Weltall gestalten.',
			'Ein Startfeld mit Klebeband auf den Boden kleben.'
		],
		material: ['Raumfahrerpässe', 'Sternsticker', 'Lichterkette'],
		ritual:
			'Nach jedem Abschnitt: Countdown „3, 2, 1, Start!“, Blinki piepst und klebt einen Stern in den Pass.',
		einstieg: {
			titel: 'Crew gesucht',
			minuten: 10,
			text: 'Die Kommandantin erzählt von der Mission und verteilt die Pässe. Blinki fährt piepend herein.',
			ueberleitung: [
				{
					rolle: 'Kommandantin Luna',
					stichworte: 'Mondbasis, brauchen Crew, zuerst ein Raumschiff'
				},
				{ rolle: 'Bordroboter Blinki', stichworte: 'Piep. Systeme bereit. Fast. Piep.' }
			]
		},
		kapitel: [
			{
				titel: 'Das Raumschiff',
				minuten: 35,
				text: 'Jedes Team baut aus Kartons und Klebeband sein eigenes Raumschiff.',
				spiele: ['raumschiff-bauen']
			},
			{
				titel: 'Durch das Sonnensystem',
				minuten: 15,
				text: 'Die Raumschiffe ziehen ihre Bahnen um die Sonne, ohne zusammenzustoßen.',
				spiele: ['planetenbahnen'],
				ueberleitung: [
					{ rolle: 'Bordroboter Blinki', stichworte: 'Kurs halten! Asteroiden voraus!' }
				]
			},
			{
				titel: 'Schwerelos',
				minuten: 15,
				text: 'Auf dem Mond ist alles leicht: im Zeitlupen-Gang treiben und dem Mond folgen.',
				spiele: ['mond-und-satellit', 'schattengehen']
			},
			{
				titel: 'Zorg vom Planeten Zipp',
				minuten: 10,
				text: 'Zorg spricht nur seine Sprache. Wer lernt sie am schnellsten?',
				spiele: ['zip-zap-boing'],
				ueberleitung: [{ rolle: 'Zorg', stichworte: 'Zip? … Zap! … BOING!' }]
			}
		],
		abschluss: {
			titel: 'Die Basis steht',
			minuten: 10,
			text: 'Alle Raumschiffe landen zusammen, die Mondbasis ist eröffnet. Zorg gehört jetzt zur Crew. Foto aller Raumschiffe.',
			ueberleitung: [{ rolle: 'Kommandantin Luna', stichworte: 'Willkommen in der Crew, Zorg!' }]
		},
		pass: { titel: 'Raumfahrerpass', feld: 'Stern' },
		varianten: ['Auf zwei Gruppenstunden aufteilen: erst bauen, dann die Reise.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-betlehem',
		art: 'reise',
		titel: 'Der Weg nach Betlehem',
		kurz: 'Mit Maria und Josef unterwegs: Koffer packen, Herbergssuche, Hirten, Stern',
		anlass: 'advent',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 75,
		leitung: 3,
		kinderAb: 5,
		geschichte:
			'Maria und Josef müssen von Nazaret nach Betlehem. Der Weg ist weit, und niemand hat Platz für sie. Die Kinder gehen mit, helfen tragen, suchen eine Herberge und treffen die Hirten auf dem Feld, bis ein Stern sie zum Stall führt.',
		rollen: [
			{
				name: 'Erzählerin',
				wer: 'leitung',
				aufgabe: 'Erzählt die Weihnachtsgeschichte Schritt für Schritt und erklärt die Spiele.'
			},
			{
				name: 'Hirte Jakob',
				wer: 'leitung',
				aufgabe: 'Trifft die Kinder auf dem Feld und hat als Erster vom Kind gehört.',
				verkleidung: 'Decke um die Schultern, Hirtenstab'
			},
			{
				name: 'Wirt',
				wer: 'leitung',
				aufgabe: 'Hat kein Zimmer frei, schickt aber freundlich zum Stall.',
				verkleidung: 'Schürze, Laterne'
			},
			{
				name: 'Reisende',
				wer: 'kinder',
				aufgabe: 'Begleiten Maria und Josef und sammeln Sterne im Pilgerpass.'
			}
		],
		vorbereitung: [
			'Eine Krippe oder ein Tuch mit Krippenfiguren in einer Ecke aufbauen und abdecken.',
			'Pilgerpässe drucken (einer je Kind).',
			'Für jedes Kind ein Teelicht (LED) für das Ende bereitlegen.'
		],
		material: ['Pilgerpässe', 'Sternsticker', 'Krippe oder Krippenfiguren', 'LED-Teelichter'],
		ritual:
			'Nach jeder Etappe: Alle singen eine Strophe von „Mache dich auf und werde licht“, ein Stern in den Pass.',
		einstieg: {
			titel: 'Aufbruch in Nazaret',
			minuten: 10,
			text: 'Die Erzählerin erzählt vom Befehl des Kaisers. Jedes Kind bekommt seinen Pilgerpass.',
			ueberleitung: [
				{
					rolle: 'Erzählerin',
					stichworte: 'Kaiser Augustus, alle müssen in ihre Stadt, weiter Weg'
				}
			]
		},
		kapitel: [
			{
				titel: 'Koffer packen',
				minuten: 10,
				text: 'Was nehmen Maria und Josef mit? Jedes Kind packt etwas dazu.',
				spiele: ['ich-packe-meinen-koffer']
			},
			{
				titel: 'Der lange Weg',
				minuten: 15,
				text: 'Schritt für Schritt Richtung Betlehem, mal Eselsschritte, mal Kamelschritte.',
				spiele: ['kaiser-wie-weit']
			},
			{
				titel: 'Kein Platz in der Herberge',
				minuten: 10,
				text: 'Überall ist es voll. Trotzdem soll niemand draußen bleiben: Alle finden gemeinsam Platz.',
				spiele: ['reise-nach-jerusalem-gemeinsam'],
				ueberleitung: [{ rolle: 'Wirt', stichworte: 'Alles voll! Aber hinten ist ein Stall …' }]
			},
			{
				titel: 'Bei den Hirten',
				minuten: 10,
				text: 'Auf dem Feld sind die Schafe durcheinandergeraten. Jedes findet seine Herde wieder.',
				spiele: ['finde-deine-herde'],
				ueberleitung: [
					{ rolle: 'Hirte Jakob', stichworte: 'Ein Engel war da! Kommt, wir gehen mit euch' }
				]
			},
			{
				titel: 'Dem Stern folgen',
				minuten: 10,
				text: 'Ein Licht wandert im Kreis von Hand zu Hand und zeigt den Weg.',
				spiele: ['licht-weitergeben']
			}
		],
		abschluss: {
			titel: 'Im Stall',
			minuten: 10,
			text: 'Die Krippe wird aufgedeckt. Jedes Kind stellt sein Licht dazu, gemeinsam ein Weihnachtslied und ein kurzes Gebet.',
			ueberleitung: [
				{ rolle: 'Erzählerin', stichworte: 'Gott kommt als kleines Kind, für alle Menschen' }
			]
		},
		pass: { titel: 'Pilgerpass', feld: 'Stern' },
		varianten: ['Als Adventweg auf vier Gruppenstunden verteilen, je Woche ein Stück.'],
		quelle: 'Nach der Weihnachtsgeschichte (Lk 2), eigene Umsetzung als Spielgeschichte'
	},
	{
		id: 'sg-zeitmaschine',
		art: 'reise',
		titel: 'Die Zeitmaschine',
		kurz: 'Professorin Zeitlos reist mit den Kindern von der Steinzeit bis in die Zukunft',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 65,
		leitung: 2,
		kinderAb: 6,
		geschichte:
			'Professorin Zeitlos hat eine Zeitmaschine gebaut, aber sie springt immer an den falschen Ort. Um wieder nach Hause zu kommen, braucht sie aus jeder Zeit ein Zahnrad. Der Steinzeitmensch Ugg ist aus Versehen mitgekommen.',
		rollen: [
			{
				name: 'Professorin Zeitlos',
				wer: 'leitung',
				aufgabe: 'Bedient die Zeitmaschine, erzählt, wo man gelandet ist, und erklärt die Spiele.',
				verkleidung: 'Laborkittel, wirre Haare, Schutzbrille'
			},
			{
				name: 'Ugg',
				wer: 'leitung',
				aufgabe: 'Spricht nur in Grunzlauten, staunt über alles und verteilt die Zahnräder.',
				verkleidung: 'Fell, Keule aus Schaumstoff'
			},
			{ name: 'Zeitreisende', wer: 'kinder', aufgabe: 'Sammeln in jeder Zeit ein Zahnrad.' }
		],
		vorbereitung: [
			'Eine Zeitmaschine aus Karton mit Drehrad und Lichterkette bauen.',
			'Zeitreisepässe drucken (einer je Kind).'
		],
		material: ['Zeitreisepässe', 'Zahnrad-Sticker oder Stempel', 'Karton-Zeitmaschine'],
		ritual:
			'Bei jeder Zeitreise: Alle drehen sich dreimal, rufen „Wusch!“, Ugg klebt ein Zahnrad in den Pass.',
		einstieg: {
			titel: 'Im Labor',
			minuten: 10,
			text: 'Die Professorin zeigt ihre Maschine. Plötzlich rumpelt es, und Ugg steht im Raum.',
			ueberleitung: [
				{ rolle: 'Professorin Zeitlos', stichworte: 'Zeitmaschine kaputt, brauche vier Zahnräder' },
				{ rolle: 'Ugg', stichworte: 'Ugg! Uuugg? (zeigt auf alles)' }
			]
		},
		kapitel: [
			{
				titel: 'Steinzeit',
				minuten: 10,
				text: 'Vom Ei zum Dino zum Menschen: Wer entwickelt sich am schnellsten?',
				spiele: ['evolution']
			},
			{
				titel: 'Bei den Pyramiden',
				minuten: 10,
				text: 'Der Pharao will Statuen. Gruppen bauen eine Sphinx oder Pyramide aus Menschen.',
				spiele: ['statue-bauen']
			},
			{
				titel: 'Am Hof des Königs',
				minuten: 15,
				text: 'Im Mittelalter gilt strenge Ordnung: Wer ist Chef, wer Patron?',
				spiele: ['chef-patron']
			},
			{
				titel: 'In der Zukunft',
				minuten: 10,
				text: 'Hier läuft alles über den Datenhighway. Eine Nachricht muss blitzschnell durch.',
				spiele: ['datenhighway'],
				ueberleitung: [
					{
						rolle: 'Professorin Zeitlos',
						stichworte: 'Fliegende Autos! Und hier ist das letzte Zahnrad'
					}
				]
			}
		],
		abschluss: {
			titel: 'Zurück nach Hause',
			minuten: 10,
			text: 'Alle Zahnräder sind da, die Maschine bringt alle heim. Ugg bleibt als Ehrengast und darf eine Jause mitessen.',
			ueberleitung: [{ rolle: 'Ugg', stichworte: 'Ugg … Freund! (umarmt alle)' }]
		},
		pass: { titel: 'Zeitreisepass', feld: 'Zahnrad' },
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-dschungel',
		art: 'reise',
		titel: 'Expedition in den Dschungel',
		kurz: 'Fluss überqueren, Schlangen entkommen, Tierrufe deuten und den Dschungelschatz finden',
		anlass: 'sommer',
		ort: 'draussen',
		alterVon: 7,
		alterBis: 11,
		dauer: 105,
		leitung: 2,
		kinderAb: 8,
		geschichte:
			'Forscherin Dr. Liane hat eine alte Karte gefunden: Mitten im Dschungel (dem Pfarrgarten) soll ein Schatz liegen. Ihr Papagei Koko plappert alles nach und verrät manchmal mehr, als er soll.',
		rollen: [
			{
				name: 'Dr. Liane',
				wer: 'leitung',
				aufgabe: 'Führt die Expedition, liest die Karte und erklärt die Spiele.',
				verkleidung: 'Tropenhut, Fernglas, Karte'
			},
			{
				name: 'Papagei Koko',
				wer: 'leitung',
				aufgabe: 'Plappert nach, gibt Hinweise und stempelt die Expeditionspässe.',
				verkleidung: 'Bunte Federn, Schnabel aus Karton'
			},
			{
				name: 'Expeditionsteam',
				wer: 'kinder',
				aufgabe: 'Bahnt sich gemeinsam den Weg durch den Dschungel.'
			}
		],
		vorbereitung: [
			'Den Garten bei Tageslicht abgehen, Grenzen festlegen.',
			'Expeditionspässe drucken (einer je Kind).',
			'Den Schatz verstecken (z. B. Kiste mit Obst oder Eis).'
		],
		material: ['Expeditionspässe', 'Stempel', 'Schatzkiste', 'Wasser zum Trinken'],
		ritual:
			'Nach jeder Etappe: Alle trommeln auf die Oberschenkel, Koko kräht „Weiter, weiter!“ und stempelt.',
		einstieg: {
			titel: 'Die alte Karte',
			minuten: 10,
			text: 'Dr. Liane zeigt die Karte und verteilt die Pässe. Koko plappert schon den ersten Hinweis aus.',
			ueberleitung: [
				{ rolle: 'Dr. Liane', stichworte: 'Schatz im Dschungel, gefährlich, nur gemeinsam' },
				{
					rolle: 'Papagei Koko',
					stichworte: 'Schatz! Schatz! Beim großen Baum! (hält sich den Schnabel zu)'
				}
			]
		},
		kapitel: [
			{
				titel: 'Der reißende Fluss',
				minuten: 15,
				text: 'Das Trinkwasser muss über den Fluss gebracht werden, ohne viel zu verschütten.',
				spiele: ['wassertransport']
			},
			{
				titel: 'Das Schlangennest',
				minuten: 15,
				text: 'Die Schlange wird mit jedem gefangenen Kind länger.',
				spiele: ['kettenfangen'],
				ueberleitung: [{ rolle: 'Papagei Koko', stichworte: 'Schlange! Schlange! Lauft!' }]
			},
			{
				titel: 'Tierrufe',
				minuten: 10,
				text: 'Mit geschlossenen Augen findet jedes Tier seine Herde am Ruf.',
				spiele: ['finde-deine-herde']
			},
			{
				titel: 'Der Dschungelschatz',
				minuten: 45,
				text: 'Mit Hinweisen auf der Karte geht es zum Schatz.',
				spiele: ['schatzsuche-pfarrgarten'],
				ueberleitung: [
					{ rolle: 'Dr. Liane', stichworte: 'Die Karte zeigt ein X … wo ist der große Baum?' }
				]
			}
		],
		abschluss: {
			titel: 'Schatz geteilt',
			minuten: 10,
			text: 'Die Schatzkiste wird geöffnet und gerecht geteilt. Koko bekommt auch etwas.',
			ueberleitung: [{ rolle: 'Papagei Koko', stichworte: 'Teilen! Teilen! Koko auch!' }]
		},
		pass: { titel: 'Expeditionspass', feld: 'Stempel' },
		achtung: ['Bei Hitze Trinkpausen und Schatten einplanen.'],
		quelle: GRUNDSCHULUNG
	},

	/* ---------- Geländespiele ---------- */
	{
		id: 'sg-piratenschatz',
		art: 'posten',
		titel: 'Die Schatzkarte der Piraten',
		kurz: 'Gruppen sammeln bei drei Piraten Kartenstücke, der Käpt’n zeigt dann den Schatz',
		anlass: 'sommer',
		ort: 'draussen',
		alterVon: 8,
		alterBis: 12,
		dauer: 85,
		leitung: 5,
		kinderAb: 8,
		geschichte:
			'Käpt’n Rotbart hat seine Schatzkarte zerrissen, damit niemand den Schatz allein findet. Drei Stücke haben seine Leute. Wer alle drei bringt und den Kompass dabeihat, dem zeigt er den Weg zum Schatz.',
		rollen: [
			{
				name: 'Hafenmeisterin',
				wer: 'leitung',
				aufgabe:
					'Sitzt im Hafen (Zentrale), gibt Kompasse aus, hat den Überblick und hilft bei Fragen.',
				verkleidung: 'Matrosenmütze, Klemmbrett'
			},
			{
				name: 'Smutje',
				wer: 'leitung',
				aufgabe: 'Kocht für die Mannschaft und braucht Wasser aus dem Meer.',
				verkleidung: 'Kochschürze, Kochlöffel'
			},
			{
				name: 'Steuerfrau',
				wer: 'leitung',
				aufgabe: 'Steuert das Schiff durch Klippen und braucht gute Lotsen.',
				verkleidung: 'Kopftuch, Steuerrad aus Karton'
			},
			{
				name: 'Ausguck',
				wer: 'leitung',
				aufgabe: 'Sitzt im Mastkorb, spielt gern Strategiespiele gegen Landratten.',
				verkleidung: 'Fernrohr, Augenklappe'
			},
			{
				name: 'Käpt’n Rotbart',
				wer: 'leitung',
				aufgabe: 'Prüft die Kartenstücke und den Kompass und schickt die Gruppe zum Schatz.',
				verkleidung: 'Dreispitz, roter Bart'
			},
			{ name: 'Piratencrews', wer: 'kinder', aufgabe: 'Sammeln in Gruppen die drei Kartenstücke.' }
		],
		vorbereitung: [
			'Gelände bei Tageslicht abgehen und abgrenzen.',
			'Je Gruppe eine Schatzkarte in drei Stücke schneiden; jeder Pirat bekommt seinen Stapel.',
			'Den Schatz verstecken (je Gruppe ein Beutel).',
			'Laufzettel drucken (einer je Gruppe).'
		],
		material: [
			'Schatzkarten in drei Stücken (je Gruppe)',
			'Kompasse (einer je Gruppe)',
			'Schatzbeutel',
			'Laufzettel'
		],
		gruppen: { groesse: '4–6 Kinder', wie: 'gemischt nach Alter' },
		spielzeit: 60,
		zentrale: {
			titel: 'Hafen',
			aufgabe: 'Gibt Kompasse aus und hilft Gruppen, die feststecken.',
			gibt: ['Kompass']
		},
		einstieg: {
			titel: 'Anheuern im Hafen',
			minuten: 10,
			text: 'Die Hafenmeisterin erzählt von der zerrissenen Karte, teilt die Crews ein und stellt die Piraten vor.',
			ueberleitung: [
				{
					rolle: 'Hafenmeisterin',
					stichworte: 'Rotbarts Karte, drei Stücke, Kompass nicht vergessen'
				}
			]
		},
		posten: [
			{
				id: 'kombuese',
				titel: 'Kombüse',
				rolle: 'Smutje',
				minuten: 15,
				aufgabe: 'Die Crew bringt Wasser vom „Meer“ in den Kochtopf, ohne viel zu verschütten.',
				belohnung: 'Kartenstück',
				spiele: ['wassertransport'],
				saetze: ['Ohne Wasser keine Suppe, ohne Suppe keine Karte!']
			},
			{
				id: 'steuer',
				titel: 'Am Steuer',
				rolle: 'Steuerfrau',
				minuten: 15,
				aufgabe:
					'Ein Kind mit verbundenen Augen ist das Schiff, die anderen lotsen es durch die Klippen.',
				belohnung: 'Kartenstück',
				spiele: ['lotsenspiel'],
				saetze: ['Backbord! Steuerbord! Klippe voraus!']
			},
			{
				id: 'ausguck',
				titel: 'Mastkorb',
				rolle: 'Ausguck',
				minuten: 15,
				aufgabe: 'Die Crew besiegt den Ausguck in einer Runde Menschen-Tic-Tac-Toe.',
				belohnung: 'Kartenstück',
				spiele: ['menschen-tic-tac-toe'],
				saetze: ['Arrr, gegen mich hat noch keine Landratte gewonnen!']
			},
			{
				id: 'kapitaen',
				titel: 'Kapitänskajüte',
				rolle: 'Käpt’n Rotbart',
				minuten: 5,
				bringen: { was: 'Kompass', von: 'zentrale' },
				aufgabe:
					'Die Crew legt die drei Kartenstücke zusammen; mit dem Kompass zeigt der Käpt’n die Richtung zum Schatz.',
				belohnung: 'Weg zum Schatz',
				hinweise: ['Ohne Kompass findet ihr die Richtung nie, holt ihn im Hafen.'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Crew hat die Karte zusammengesetzt und ihren Schatzbeutel gefunden.',
		abschluss: {
			titel: 'Schatz im Hafen',
			minuten: 15,
			text: 'Alle Crews bringen ihre Schätze in den Hafen. Rotbart erzählt, dass der größte Schatz eine gute Mannschaft ist; gemeinsam wird geteilt.',
			ueberleitung: [
				{ rolle: 'Käpt’n Rotbart', stichworte: 'Arrr, ihr seid die beste Crew aller Meere!' }
			]
		},
		pass: { titel: 'Laufzettel der Crew', feld: 'Kartenstück' },
		varianten: ['Für Jüngere ohne Kompass, der Käpt’n zeigt einfach die Richtung.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-leuchtfeuer',
		art: 'posten',
		titel: 'Leuchtfeuer in der Nacht',
		kurz: 'Nachtgeländespiel: Die Leuchttürme sind aus, die Gruppen bringen das Licht zurück',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 10,
		alterBis: 14,
		dauer: 100,
		leitung: 6,
		kinderAb: 10,
		geschichte:
			'Ein Sturm hat alle Leuchttürme an der Küste ausgelöscht. Draußen auf dem Meer warten Schiffe, die den Hafen nicht finden. Die Gruppen holen im Hafen Licht und bringen es zu jedem Leuchtturm, bis die ganze Küste wieder leuchtet.',
		rollen: [
			{
				name: 'Hafenmeister',
				wer: 'leitung',
				aufgabe:
					'Sitzt im hell beleuchteten Hafen (Zentrale), gibt Knicklichter aus, hat den Überblick.',
				verkleidung: 'Seemannspullover, Mütze'
			},
			{
				name: 'Wärterin Nord',
				wer: 'leitung',
				aufgabe: 'Hütet den Nordturm, der nur mit Licht und Geschick wieder angeht.',
				verkleidung: 'Regenjacke, Stirnlampe'
			},
			{
				name: 'Wärter Süd',
				wer: 'leitung',
				aufgabe: 'Hat im Sturm seine Glühwürmchen-Laternen verloren.',
				verkleidung: 'Regenjacke, Laterne'
			},
			{
				name: 'Fischerin',
				wer: 'leitung',
				aufgabe: 'Flickt am Strand ihr Netz und gibt dafür ein Seil weiter.',
				verkleidung: 'Gummistiefel, Netz'
			},
			{
				name: 'Wärter Ost',
				wer: 'leitung',
				aufgabe: 'Sein Turm steht auf Felsen; nur mit Seil und Zusammenhalt kommt man hinauf.',
				verkleidung: 'Regenjacke, Seil'
			},
			{
				name: 'Lichtbringer',
				wer: 'kinder',
				aufgabe: 'Tragen das Licht in Gruppen zu allen Türmen.'
			}
		],
		vorbereitung: [
			'Gelände bei Tageslicht abgehen und klar abgrenzen; Grenzen mit Lichtern markieren.',
			'Jeden Leuchtturm (Posten) mit einer ausgeschalteten Lampe vorbereiten.',
			'Laufzettel drucken (einer je Gruppe).',
			'Glühwürmchen-Lichter für den Südturm im Gelände verteilen.'
		],
		material: [
			'Taschenlampen (mindestens eine je Gruppe)',
			'Knicklichter (je Gruppe vier)',
			'Seile (je Gruppe eines)',
			'Laufzettel',
			'Lampen für die vier Leuchttürme'
		],
		gruppen: { groesse: '4–6 Kinder', wie: 'gemischt, jede Gruppe mit einem älteren Kind' },
		spielzeit: 75,
		zentrale: {
			titel: 'Hafen',
			aufgabe: 'Gibt Knicklichter aus, nimmt Gruppen in Empfang und bleibt Lichtstation.',
			gibt: ['Knicklicht']
		},
		einstieg: {
			titel: 'Sturm über der Küste',
			minuten: 10,
			text: 'Der Hafenmeister erzählt vom Sturm, stellt die Wärter vor, teilt die Gruppen ein und erklärt die Regeln.',
			ueberleitung: [
				{
					rolle: 'Hafenmeister',
					stichworte: 'Türme aus, Schiffe warten, Licht holen, Gruppe bleibt zusammen'
				}
			]
		},
		posten: [
			{
				id: 'nord',
				titel: 'Nordturm',
				rolle: 'Wärterin Nord',
				minuten: 20,
				bringen: { was: 'Knicklicht', von: 'zentrale' },
				aufgabe: 'Im Lichtkegel der Wärterin bis zum Turm schleichen, ohne erwischt zu werden.',
				belohnung: 'Leuchtturm-Stempel',
				spiele: ['lichtkegel-fangen'],
				saetze: ['Nur wer ungesehen ankommt, kann das Licht entzünden.']
			},
			{
				id: 'sued',
				titel: 'Südturm',
				rolle: 'Wärter Süd',
				minuten: 30,
				aufgabe: 'Die verlorenen Glühwürmchen-Lichter im Gelände einsammeln und zurückbringen.',
				belohnung: 'Leuchtturm-Stempel',
				spiele: ['gluehwuermchen']
			},
			{
				id: 'strand',
				titel: 'Am Strand',
				rolle: 'Fischerin',
				minuten: 10,
				aufgabe:
					'Gemeinsam das Netz entwirren: Die Gruppe hält ein Seil und knotet es auf, ohne loszulassen.',
				belohnung: 'Stempel',
				gibt: ['Seil'],
				material: ['Netz oder verknotetes Seil']
			},
			{
				id: 'ost',
				titel: 'Ostturm',
				rolle: 'Wärter Ost',
				minuten: 20,
				bringen: { was: 'Seil', von: 'strand' },
				aufgabe:
					'Mit verbundenen Augen legt die Gruppe das Seil zu einem Quadrat: der Grundriss des neuen Turms.',
				belohnung: 'Leuchtturm-Stempel',
				spiele: ['blindes-quadrat']
			}
		],
		ziel: 'Alle vier Türme haben wieder Licht und jede Gruppe ist zurück im Hafen.',
		abschluss: {
			titel: 'Die Küste leuchtet',
			minuten: 15,
			text: 'Alle Gruppen treffen sich im Hafen. Auf ein Zeichen gehen alle Turmlampen gleichzeitig an, die Schiffe kommen sicher heim. Tee und ein Abendlied.',
			ueberleitung: [
				{ rolle: 'Hafenmeister', stichworte: 'Schaut! Die Schiffe kommen heim, dank euch' }
			]
		},
		pass: { titel: 'Laufzettel', feld: 'Leuchtturm' },
		alternative: [
			'Im Hafen Laternen aus Gläsern gestalten, die beim Abschluss die Küste schmücken.',
			'Eine Seemannsgeschichte bei Kerzenlicht (LED) mit Kakao.'
		],
		lichtstation: 'Der Hafen (Zentrale) bleibt hell und ist von überall aus zu sehen.',
		happyEnd: 'Alle Türme leuchten, alle Schiffe kommen sicher in den Hafen.',
		quelle: 'Eigene Geschichte, Rahmen nach der Checkliste der Nachtaktionen-Mappe'
	},
	{
		id: 'sg-ostergarten',
		art: 'posten',
		titel: 'Ostergarten-Rallye',
		kurz: 'Vom Bauernhof über die Malerwerkstatt zum Osterhasen: ein Ei auf Reisen',
		anlass: 'ostern',
		ort: 'draussen',
		alterVon: 6,
		alterBis: 10,
		dauer: 80,
		leitung: 5,
		kinderAb: 6,
		geschichte:
			'Der Osterhase Hoppel hat verschlafen und kein einziges Ei bemalt. Die Gruppen holen am Bauernhof ein Ei, lassen es in der Malerwerkstatt verzieren, lösen beim Bäcker sein Rätsel und bringen das bunte Ei zu Hoppel, bevor Ostern beginnt.',
		rollen: [
			{
				name: 'Spielleitung',
				wer: 'leitung',
				aufgabe: 'Teilt Gruppen ein, gibt Laufzettel aus und hat den Überblick.',
				verkleidung: 'Hasenohren'
			},
			{
				name: 'Bäuerin',
				wer: 'leitung',
				aufgabe: 'Gibt ein Ei, wenn man es sicher transportieren kann.',
				verkleidung: 'Strohhut, Schürze'
			},
			{
				name: 'Malerin',
				wer: 'leitung',
				aufgabe: 'Bemalt mit den Kindern die Eier.',
				verkleidung: 'Malerkittel mit Farbklecksen'
			},
			{
				name: 'Bäcker',
				wer: 'leitung',
				aufgabe: 'Hat sein Osterrezept versteckt und braucht Rätselfüchse.',
				verkleidung: 'Bäckermütze'
			},
			{
				name: 'Osterhase Hoppel',
				wer: 'leitung',
				aufgabe: 'Gähnt viel, freut sich über jedes bunte Ei und spielt zum Dank mit.',
				verkleidung: 'Hasenohren, Puschelschwanz'
			},
			{ name: 'Osterhelfer', wer: 'kinder', aufgabe: 'Bringen in Gruppen ein Ei zum Osterhasen.' }
		],
		vorbereitung: [
			'Garten abgehen und Posten festlegen.',
			'Hartgekochte Eier (je Kind eines) und Farben bereitstellen.',
			'Laufzettel drucken (einer je Gruppe).'
		],
		material: [
			'Hartgekochte Eier',
			'Eierfarben oder Filzstifte',
			'Laufzettel',
			'Körbchen (je Gruppe eines)'
		],
		gruppen: { groesse: '4–5 Kinder', wie: 'gemischt, jede Gruppe mit einem älteren Kind' },
		spielzeit: 60,
		zentrale: {
			titel: 'Gartentor',
			aufgabe: 'Gibt Laufzettel und Körbchen aus und hilft, wenn eine Gruppe nicht weiterweiß.',
			gibt: ['Körbchen']
		},
		einstieg: {
			titel: 'Hoppel hat verschlafen',
			minuten: 10,
			text: 'Die Spielleitung erzählt von Hoppel, teilt die Gruppen ein und gibt die Körbchen aus.',
			ueberleitung: [
				{ rolle: 'Spielleitung', stichworte: 'Hoppel schläft noch, keine Eier, wir helfen' }
			]
		},
		posten: [
			{
				id: 'bauernhof',
				titel: 'Bauernhof',
				rolle: 'Bäuerin',
				minuten: 15,
				bringen: { was: 'Körbchen', von: 'zentrale' },
				aufgabe: 'Eierlauf: Wer das Ei auf dem Löffel sicher ins Ziel bringt, darf es mitnehmen.',
				belohnung: 'Stempel',
				gibt: ['Ei'],
				spiele: ['eierlauf']
			},
			{
				id: 'malerei',
				titel: 'Malerwerkstatt',
				rolle: 'Malerin',
				minuten: 15,
				bringen: { was: 'Ei', von: 'bauernhof' },
				aufgabe: 'Jedes Kind bemalt sein Ei.',
				belohnung: 'Stempel',
				gibt: ['Buntes Ei'],
				material: ['Malunterlagen']
			},
			{
				id: 'baeckerei',
				titel: 'Bäckerei',
				rolle: 'Bäcker',
				minuten: 25,
				aufgabe: 'Die Rätsel-Eier im Garten finden und das Osterrezept zusammensetzen.',
				belohnung: 'Stempel',
				spiele: ['osterei-raetsel']
			},
			{
				id: 'hasenbau',
				titel: 'Hasenbau',
				rolle: 'Osterhase Hoppel',
				minuten: 10,
				bringen: { was: 'Buntes Ei', von: 'malerei' },
				aufgabe: 'Hoppel bekommt die bunten Eier und spielt zum Dank Karotten ziehen.',
				belohnung: 'Osterstempel',
				spiele: ['karotten-ziehen'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Gruppe hat ihre bunten Eier zu Hoppel gebracht.',
		abschluss: {
			titel: 'Frohe Ostern',
			minuten: 10,
			text: 'Alle versammeln sich, Hoppel bedankt sich. Kurz erzählen, warum wir Ostern feiern: Jesus lebt, das Leben ist stärker. Jedes Kind nimmt sein Ei mit.',
			ueberleitung: [
				{ rolle: 'Osterhase Hoppel', stichworte: 'So viele bunte Eier! Frohe Ostern euch allen' }
			]
		},
		pass: { titel: 'Laufzettel', feld: 'Stempel' },
		achtung: ['Bei Ei-Allergien Holzeier zum Bemalen bereithalten.'],
		quelle: GRUNDSCHULUNG
	}
];
