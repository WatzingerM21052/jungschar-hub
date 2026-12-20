/*
 * Weitere Spielgeschichten und Geländespiele, Block G (20.12.2026). Eigene
 * Geschichten für Anlässe, die bisher fehlten (Erntedank, Sternsingen,
 * Pfingsten, Fasching, Ferienbeginn, Herbst, ganzjährig im Pfarrhof) und
 * zwei Nachtspiele fürs Lager. Aufbau nach den Kriterien der Grundschulung,
 * bei Nacht nach der Checkliste der Nachtaktionen-Mappe.
 */
import type { Spielgeschichte } from './spielgeschichten';

const GRUNDSCHULUNG =
	'Eigene Geschichte, Aufbau nach den Kriterien für Spielgeschichten der Jungschar-Grundschulung';

export const neueSpielgeschichten: Spielgeschichte[] = [
	/* ---------- Reisen ---------- */
	{
		id: 'sg-erntefest',
		art: 'reise',
		titel: 'Das verschlafene Erntefest',
		kurz: 'Vogelscheuche Karl hat das Erntefest verschlafen, jetzt hilft die ganze Gruppe mit',
		anlass: 'erntedank',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 80,
		leitung: 2,
		kinderAb: 6,
		geschichte:
			'Morgen ist Erntedank, aber auf Bäuerin Rosis Hof ist noch nichts geerntet. Vogelscheuche Karl sollte aufpassen und ist dabei eingeschlafen. Jetzt braucht Rosi flinke Erntehelfer, damit das Fest doch noch stattfinden kann.',
		rollen: [
			{
				name: 'Bäuerin Rosi',
				wer: 'leitung',
				aufgabe: 'Führt durch den Hof, erklärt die Aufgaben und stempelt die Erntepässe.',
				verkleidung: 'Kopftuch, Gummistiefel, Korb'
			},
			{
				name: 'Vogelscheuche Karl',
				wer: 'leitung',
				aufgabe: 'Gähnt, verwechselt alles und lässt sich von den Kindern wach halten.',
				verkleidung: 'Strohhut, kariertes Hemd, Stroh aus den Ärmeln'
			},
			{
				name: 'Erntehelfer',
				wer: 'kinder',
				aufgabe: 'Bringen die Ernte ein und sammeln Ähren im Erntepass.'
			}
		],
		vorbereitung: [
			'Raum mit Strohballen oder Decken als Hof gestalten.',
			'Erntepässe drucken (einer je Kind).',
			'Einen Laib Brot für den Abschluss besorgen.'
		],
		material: ['Erntepässe', 'Ähren-Stempel', 'Ein Laib Brot zum Teilen'],
		ritual: 'Vor jedem Kapitel ruft Karl „Kikeriki, ich bin wach!“, alle krähen mit.',
		einstieg: {
			titel: 'Auf Rosis Hof',
			minuten: 10,
			text: 'Rosi begrüßt die Erntehelfer, zündet die Kerze an und weckt Karl. Jedes Kind bekommt seinen Erntepass.',
			ritual: 'ri-kerze-an',
			ueberleitung: [
				{ rolle: 'Bäuerin Rosi', stichworte: 'morgen Fest, nichts geerntet, wo ist Karl?' },
				{
					rolle: 'Vogelscheuche Karl',
					stichworte: 'schnarcht, wacht auf, „Ich hab nur kurz geblinzelt“'
				}
			]
		},
		kapitel: [
			{
				titel: 'Auf dem Acker',
				minuten: 15,
				text: 'Kartoffeln, Äpfel und Kürbisse müssen in die Körbe, bevor es dunkel wird.',
				spiele: ['erntekorb-staffel']
			},
			{
				titel: 'In der Scheune',
				minuten: 15,
				text: 'In der Scheune liegt alles durcheinander. Was fehlt, seit Karl aufgeräumt hat?',
				spiele: ['erntedank-kim'],
				ueberleitung: [
					{ rolle: 'Vogelscheuche Karl', stichworte: 'Ich hab aufgeräumt! Glaub ich.' }
				]
			},
			{
				titel: 'Am Markt',
				minuten: 30,
				text: 'Die Ernte kommt auf den Markt. Die Kinder verkaufen und kaufen ein, was fürs Fest fehlt.',
				spiele: ['erntedank-marktstand']
			}
		],
		abschluss: {
			titel: 'Danke für die Ernte',
			minuten: 10,
			text: 'Rosi bricht das Brot, alle teilen. Jedes Kind sagt, wofür es danke sagen möchte, dann wird die Kerze ausgeblasen.',
			ritual: 'ri-kerze-aus',
			ueberleitung: [{ rolle: 'Bäuerin Rosi', stichworte: 'ohne euch kein Fest, Brot teilen' }]
		},
		pass: { titel: 'Erntepass', feld: 'Ähre' },
		achtung: ['Beim Brot an Kinder mit Gluten-Unverträglichkeit denken.'],
		varianten: ['Draußen im Pfarrgarten mit echter Ernte aus dem Gemüsebeet.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-kamel-fridolin',
		art: 'reise',
		titel: 'Kamel Fridolin sucht den Stern',
		kurz: 'Sterndeuter Kaspar und sein Kamel haben den Stern verloren, die Kinder führen sie',
		anlass: 'sternsingen',
		ort: 'drinnen',
		alterVon: 7,
		alterBis: 11,
		dauer: 80,
		leitung: 2,
		kinderAb: 5,
		geschichte:
			'Sterndeuter Kaspar ist mit seinem Kamel Fridolin unterwegs nach Betlehem. Leider hat Fridolin beim Fressen nicht auf den Stern geachtet, und jetzt ist er weg. Nur wer gut sucht und zusammenhält, findet den Weg zur Krippe.',
		rollen: [
			{
				name: 'Sterndeuter Kaspar',
				wer: 'leitung',
				aufgabe: 'Liest aus alten Sternkarten, führt die Karawane und segnet am Schluss.',
				verkleidung: 'Umhang, Krone aus Goldpapier'
			},
			{
				name: 'Kamel Fridolin',
				wer: 'leitung',
				aufgabe: 'Ist hungrig, langsam und lustig, findet aber immer wieder einen Hinweis.',
				verkleidung: 'Braune Decke als Höcker, Kamelohren'
			},
			{
				name: 'Sternsingergruppe',
				wer: 'kinder',
				aufgabe: 'Sucht mit Kaspar den Stern und sammelt Sterne im Pilgerpass.'
			}
		],
		vorbereitung: [
			'Raum mit Tüchern als Wüste gestalten, eine kleine Krippe verstecken.',
			'Pilgerpässe drucken (einer je Kind).',
			'Kreide für den Segen an der Tür bereitlegen.'
		],
		material: ['Pilgerpässe', 'Sternsticker', 'Segenskreide'],
		ritual:
			'Vor jedem Kapitel schaut die Gruppe durch die Hände wie durch ein Fernrohr: „Siehst du ihn?“',
		einstieg: {
			titel: 'Ankunft der Karawane',
			minuten: 10,
			text: 'Kaspar und Fridolin kommen in den Raum, die Gruppe singt das Anfangslied. Kaspar erzählt vom verlorenen Stern.',
			ritual: 'ri-begruessungslied',
			ueberleitung: [
				{
					rolle: 'Sterndeuter Kaspar',
					stichworte: 'Stern weg, Fridolin hat gefressen statt geschaut'
				},
				{ rolle: 'Kamel Fridolin', stichworte: 'kaut, „Ich hab nur ein bisschen Heu gesucht“' }
			]
		},
		kapitel: [
			{
				titel: 'Der Stern geht auf',
				minuten: 25,
				text: 'Überall im Raum hängen goldene Sterne mit Hinweisen. Wer folgt ihnen bis zum richtigen Ort?',
				spiele: ['dem-stern-folgen']
			},
			{
				titel: 'Durch die Wüste',
				minuten: 15,
				text: 'Die Karawane zieht durch die Wüste. Fridolin ist müde, die Kinder ziehen ihn auf der Decke.',
				spiele: ['kutschenfahrt'],
				ueberleitung: [
					{ rolle: 'Kamel Fridolin', stichworte: 'Meine Hufe tun weh, wer zieht mich?' }
				]
			},
			{
				titel: 'Von Tür zu Tür',
				minuten: 20,
				text: 'Wie die Sternsinger bringen die Kinder den Segen zu jeder Tür, so schnell sie können.',
				spiele: ['sternsinger-staffel']
			}
		],
		abschluss: {
			titel: 'Segen für alle',
			minuten: 10,
			text: 'Kaspar schreibt mit Kreide den Segen über die Tür. Im Segenskreis wünschen alle einander Gutes für das neue Jahr.',
			ritual: 'ri-segenskreis',
			ueberleitung: [
				{ rolle: 'Sterndeuter Kaspar', stichworte: 'Segen schreiben, jeder Buchstabe ein Wunsch' }
			]
		},
		pass: { titel: 'Pilgerpass', feld: 'Stern' },
		varianten: ['Als Vorbereitung auf die Sternsingeraktion mit Liedern und Texten.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-windmuehle',
		art: 'reise',
		titel: 'Die stille Windmühle',
		kurz: 'Der Wind ist eingeschlafen, die Mühle steht still. Gemeinsam wecken die Kinder ihn auf',
		anlass: 'pfingsten',
		ort: 'draussen',
		alterVon: 8,
		alterBis: 12,
		dauer: 80,
		leitung: 2,
		kinderAb: 6,
		geschichte:
			'Müllerin Wilma kann kein Mehl mahlen, denn der Wind hat sich schlafen gelegt. Ohne Wind dreht sich die Mühle nicht, und das Dorf hat bald kein Brot. Wilma weiß: Der Wind wacht auf, wenn Menschen voller Begeisterung zusammenkommen.',
		rollen: [
			{
				name: 'Müllerin Wilma',
				wer: 'leitung',
				aufgabe: 'Erzählt von der Mühle, führt die Gruppe und gibt die Windmarken aus.',
				verkleidung: 'Mehlschürze, Mütze'
			},
			{
				name: 'Windgeist Säusel',
				wer: 'leitung',
				aufgabe: 'Schläft, wird Kapitel für Kapitel wacher und hilft am Schluss beim Drehen.',
				verkleidung: 'Weiße Tücher, Bänder an den Armen'
			},
			{
				name: 'Dorfkinder',
				wer: 'kinder',
				aufgabe: 'Wecken den Wind und sammeln Windmarken im Windpass.'
			}
		],
		vorbereitung: [
			'Ein großes Windrad aus Karton als Mühle aufstellen.',
			'Windpässe drucken (einer je Kind).',
			'Bänder für den Schluss bereitlegen.'
		],
		material: ['Windpässe', 'Windrad aus Karton', 'Bunte Bänder'],
		ritual: 'Vor jedem Kapitel pusten alle gemeinsam ins Windrad: Dreht es sich schon?',
		einstieg: {
			titel: 'Bei der Mühle',
			minuten: 10,
			text: 'Wilma erzählt vom eingeschlafenen Wind. Mit dem Gruppenruf zeigen die Kinder, dass sie bereit sind.',
			ritual: 'ri-gruppenruf',
			ueberleitung: [
				{ rolle: 'Müllerin Wilma', stichworte: 'kein Wind, kein Mehl, kein Brot' },
				{ rolle: 'Windgeist Säusel', stichworte: 'schnarcht leise, dreht sich um' }
			]
		},
		kapitel: [
			{
				titel: 'Wo ist der Wind?',
				minuten: 15,
				text: 'Ganz still sein und horchen: Wo raschelt es, wo pfeift es? Jedes Geräusch kommt auf die Karte.',
				spiele: ['klang-landkarte']
			},
			{
				titel: 'Menschen aus aller Welt',
				minuten: 15,
				text: 'Zu Pfingsten kamen Menschen aus vielen Ländern zusammen. Woher kommen wir, wo waren wir schon?',
				spiele: ['lebende-landkarte'],
				ueberleitung: [{ rolle: 'Windgeist Säusel', stichworte: 'blinzelt, „So viele Stimmen …“' }]
			},
			{
				titel: 'Feuer und Flamme',
				minuten: 15,
				text: 'Wer Feuer und Flamme ist, steckt andere an. Die Funken springen von Kind zu Kind.',
				spiele: ['rettungsreifen-fangen']
			},
			{
				titel: 'Alle zusammen',
				minuten: 15,
				text: 'Nur gemeinsam kommt der Wind ganz in Schwung. Rücken an Rücken stehen alle zusammen auf.',
				spiele: ['gemeinsam-aufstehen'],
				ueberleitung: [{ rolle: 'Müllerin Wilma', stichworte: 'fast geschafft, nur noch zusammen' }]
			}
		],
		abschluss: {
			titel: 'Die Mühle dreht sich',
			minuten: 10,
			text: 'Säusel ist wach, alle laufen mit Bändern im Wind, und die Mühle dreht sich. Im Kreis wünschen sich alle gute Gedanken mit dem Ball.',
			ritual: 'ri-gute-wuensche-ball',
			ueberleitung: [
				{ rolle: 'Windgeist Säusel', stichworte: 'Ich bin wach! Danke für eure Begeisterung' }
			]
		},
		pass: { titel: 'Windpass', feld: 'Windmarke' },
		varianten: ['Drinnen mit Federn und Strohhalmen statt Laufspielen.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-faschingszirkus',
		art: 'reise',
		titel: 'Zirkus Konfetti',
		kurz: 'Direktorin Konfetti braucht neue Artisten, Clown Pepe hat das Programm verschlampt',
		anlass: 'fasching',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 9,
		dauer: 70,
		leitung: 2,
		kinderAb: 5,
		geschichte:
			'Heute Abend ist die große Faschingsvorstellung im Zirkus Konfetti. Aber Clown Pepe hat das Programm verloren und die Artisten sind auf Urlaub. Direktorin Konfetti sucht dringend neue Talente, und die sitzen genau hier.',
		rollen: [
			{
				name: 'Direktorin Konfetti',
				wer: 'leitung',
				aufgabe: 'Sagt jede Nummer an, lobt die Artisten und klebt Sterne in die Eintrittskarte.',
				verkleidung: 'Zylinder, rote Jacke'
			},
			{
				name: 'Clown Pepe',
				wer: 'leitung',
				aufgabe: 'Stolpert, verwechselt die Nummern und macht alles ein bisschen falsch.',
				verkleidung: 'Rote Nase, zu große Schuhe'
			},
			{
				name: 'Zirkusartisten',
				wer: 'kinder',
				aufgabe: 'Treten in jeder Nummer auf und sammeln Sterne auf ihrer Eintrittskarte.'
			}
		],
		vorbereitung: [
			'Eine Manege aus Seilen oder Decken legen.',
			'Eintrittskarten drucken (eine je Kind).',
			'Zirkusmusik bereitstellen.'
		],
		material: ['Eintrittskarten', 'Sternsticker', 'Zirkusmusik', 'Seil für die Manege'],
		ritual: 'Vor jeder Nummer trommeln alle auf die Knie, Konfetti ruft „Manege frei!“',
		einstieg: {
			titel: 'Vor dem Zirkuszelt',
			minuten: 10,
			text: 'Konfetti begrüßt das Publikum mit dem Klatschkreis. Pepe sucht das Programm in allen Taschen.',
			ritual: 'ri-klatschkreis',
			ueberleitung: [
				{ rolle: 'Direktorin Konfetti', stichworte: 'Vorstellung heute, keine Artisten, ihr?' },
				{ rolle: 'Clown Pepe', stichworte: 'Programm? Welches Programm? Ach, das …' }
			]
		},
		kapitel: [
			{
				titel: 'In die Kostüme',
				minuten: 15,
				text: 'Jede Artistin braucht ein Kostüm, und zwar schnell. Hut, Brille, Schal: alles an!',
				spiele: ['verkleidungs-staffel']
			},
			{
				titel: 'Tierdressur',
				minuten: 15,
				text: 'Heute treten die Tiere auf: Wer hüpft wie ein Känguru, wer stampft wie ein Elefant?',
				spiele: ['tierstaffel'],
				ueberleitung: [{ rolle: 'Clown Pepe', stichworte: 'Ich bin der Löwe! Oder doch die Maus?' }]
			},
			{
				titel: 'Große Zauberei',
				minuten: 10,
				text: 'Die Zauberin hat etwas verändert. Wer merkt, was anders ist?',
				spiele: ['was-ist-anders']
			},
			{
				titel: 'Clown-Parade',
				minuten: 10,
				text: 'Zum Schluss tanzen alle Clowns durch die Manege. Wenn die Musik stoppt: einfrieren!',
				spiele: ['stopptanz']
			}
		],
		abschluss: {
			titel: 'Großer Applaus',
			minuten: 10,
			text: 'Alle Artisten verbeugen sich, Konfetti klebt den letzten Stern. Mit dem Schlusslied endet die Vorstellung.',
			ritual: 'ri-schlusslied',
			ueberleitung: [
				{ rolle: 'Direktorin Konfetti', stichworte: 'beste Vorstellung aller Zeiten, Verbeugung' }
			]
		},
		pass: { titel: 'Eintrittskarte', feld: 'Stern' },
		varianten: ['Mit Eltern als Publikum am Faschingsdienstag.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-sternwarte',
		art: 'reise',
		titel: 'Die Nacht der Sternwarte',
		kurz: 'Professorin Polaris hat die Sterne aus ihrem Fernrohr verloren, nachts finden wir sie',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 9,
		alterBis: 13,
		dauer: 100,
		leitung: 3,
		kinderAb: 8,
		geschichte:
			'Professorin Polaris betreibt eine kleine Sternwarte am Lagerplatz. Beim Putzen sind die Sterne aus ihrem Fernrohr gefallen und über die Wiese gekullert. Mit Komet Kuno als Helfer sucht sie heute Nacht ein Forscherteam, das sie wieder einsammelt.',
		rollen: [
			{
				name: 'Professorin Polaris',
				wer: 'leitung',
				aufgabe: 'Erklärt die Sterne, führt die Gruppe und hält das Ganze ruhig und freundlich.',
				verkleidung: 'Weißer Mantel, Sternenbrille'
			},
			{
				name: 'Komet Kuno',
				wer: 'leitung',
				aufgabe:
					'Geht als Letzter, achtet darauf, dass niemand zurückbleibt, und erzählt lustige Kometenwitze.',
				verkleidung: 'Leuchtbänder als Kometenschweif'
			},
			{
				name: 'Sternforscherteams',
				wer: 'kinder',
				aufgabe: 'Suchen in Gruppen die verlorenen Sterne und tragen sie in die Sternkarte ein.'
			}
		],
		vorbereitung: [
			'Den Weg und die Wiese bei Tag mit den Kindern abgehen.',
			'Reflektoren für den Pfad aufhängen.',
			'Sternkarten drucken (eine je Kind).',
			'Lichtstation im Gemeinschaftszelt einrichten.'
		],
		material: [
			'Sternkarten',
			'Leuchtsticker',
			'Eine Taschenlampe je Gruppe',
			'Kakao für den Schluss'
		],
		ritual: 'Vor jedem Kapitel: alle Lampen aus, zehn Sekunden in den Himmel schauen, dann weiter.',
		einstieg: {
			titel: 'In der Sternwarte',
			minuten: 10,
			text: 'Polaris erzählt, was passiert ist, und was heute Nacht vorkommt. Alle wissen: Die Geschichte ist erfunden, und jede darf jederzeit zur Alternative.',
			ritual: 'ri-stille-minute',
			ueberleitung: [
				{ rolle: 'Professorin Polaris', stichworte: 'Fernrohr geputzt, Sterne weg, wer hilft?' },
				{ rolle: 'Komet Kuno', stichworte: 'saust herein, „Ich hab da drüben was glitzern sehen!“' }
			]
		},
		kapitel: [
			{
				titel: 'Der glitzernde Pfad',
				minuten: 30,
				text: 'Entlang des Weges glitzert es. Die Teams folgen den Reflektoren bis zur großen Wiese.',
				spiele: ['reflektor-pfad']
			},
			{
				titel: 'Auf der Sternenwiese',
				minuten: 30,
				text: 'Auf Decken liegend suchen alle die Sternbilder am Himmel. Jedes gefundene Bild kommt in die Karte.',
				spiele: ['sternbilder-raten'],
				ueberleitung: [
					{ rolle: 'Komet Kuno', stichworte: 'Da! Der Große Wagen! Oder ist das ein Löffel?' }
				]
			},
			{
				titel: 'Am Lagerfeuer',
				minuten: 20,
				text: 'Am Feuer erzählt Polaris, was die Forscher heute alles entdeckt haben, und fragt nach.',
				spiele: ['feuerkreis-quiz']
			}
		],
		abschluss: {
			titel: 'Alle Sterne zurück',
			minuten: 10,
			text: 'Die Sterne sind wieder im Fernrohr, Polaris bedankt sich. Mit Kakao und einer Minute Stille unter dem Himmel endet die Nacht ruhig.',
			ueberleitung: [
				{ rolle: 'Professorin Polaris', stichworte: 'Danke, Forscherteam, der Himmel ist komplett' }
			]
		},
		pass: { titel: 'Sternkarte', feld: 'Stern' },
		alternative: [
			'Sternen-Ecke im Gemeinschaftszelt: Sterne aus Goldpapier falten und eine Sternkarte ausmalen.',
			'Wer möchte, kommt später zum Lagerfeuer dazu.'
		],
		lichtstation:
			'Beleuchtetes Gemeinschaftszelt beim Lagerplatz; dort ist immer eine Leitungsperson.',
		happyEnd:
			'Alle Sterne sind wieder im Fernrohr, und die Professorin schenkt jedem Team einen Leuchtstern.',
		achtung: ['Bei klarer Nacht wird es kühl: warme Jacken und Decken mitnehmen.'],
		varianten: ['Ohne Lagerfeuer: Abschluss mit Kakao im Zelt.'],
		quelle: GRUNDSCHULUNG
	},

	/* ---------- Geländespiele ---------- */
	{
		id: 'sg-gildenmarkt',
		art: 'posten',
		titel: 'Der Markt der Gilden',
		kurz: 'Vom Stoff zum Mehl zum Brot: Wer handelt klug und bekommt den Zunftbrief?',
		anlass: 'lager',
		ort: 'draussen',
		alterVon: 10,
		alterBis: 14,
		dauer: 85,
		leitung: 5,
		kinderAb: 10,
		geschichte:
			'In der alten Handelsstadt dürfen nur Gruppen mit Zunftbrief einen eigenen Stand eröffnen. Den bekommt nur, wer zeigt, dass er klug tauschen kann. Vom Warenkorb über Stoff und Mehl bis zum Brot führt der Weg durch alle Werkstätten.',
		rollen: [
			{
				name: 'Gildenmeister',
				wer: 'leitung',
				aufgabe: 'Sitzt im Gildenhaus (Zentrale), gibt Warenkörbe aus und behält den Überblick.',
				verkleidung: 'Mantel, Amtskette aus Karton'
			},
			{
				name: 'Weberin',
				wer: 'leitung',
				aufgabe: 'Webt Stoff, wenn die Gruppe ihr hilft, den Teppich umzudrehen.',
				verkleidung: 'Schürze, Wollknäuel'
			},
			{
				name: 'Müller',
				wer: 'leitung',
				aufgabe: 'Mahlt Mehl, braucht aber Stoff für die Säcke.',
				verkleidung: 'Mehlmütze'
			},
			{
				name: 'Bäckerin',
				wer: 'leitung',
				aufgabe: 'Bäckt Brot aus dem Mehl der Gruppen.',
				verkleidung: 'Bäckerschürze, Kochmütze'
			},
			{
				name: 'Zunftmeisterin',
				wer: 'leitung',
				aufgabe: 'Prüft das Brot und überreicht feierlich den Zunftbrief.',
				verkleidung: 'Hut, Siegel'
			},
			{
				name: 'Händlergruppen',
				wer: 'kinder',
				aufgabe: 'Ziehen von Werkstatt zu Werkstatt und tauschen.'
			}
		],
		vorbereitung: [
			'Gelände bei Tag abgehen und abgrenzen.',
			'Warenkörbe, Stoff-, Mehl- und Brotkärtchen je Gruppe vorbereiten.',
			'Zunftbriefe gestalten (einer je Gruppe).',
			'Laufzettel drucken.'
		],
		material: [
			'Warenkörbe (einer je Gruppe)',
			'Stoff-, Mehl- und Brotkärtchen',
			'Zunftbriefe',
			'Laufzettel'
		],
		gruppen: { groesse: '4–6 Kinder', wie: 'gemischt nach Alter' },
		spielzeit: 60,
		zentrale: {
			titel: 'Gildenhaus',
			aufgabe: 'Gibt Warenkörbe aus und hilft Gruppen, die feststecken.',
			gibt: ['Warenkorb']
		},
		einstieg: {
			titel: 'Auf dem Marktplatz',
			minuten: 10,
			text: 'Der Gildenmeister erklärt die Regeln der Stadt und teilt die Händlergruppen ein.',
			ueberleitung: [
				{
					rolle: 'Gildenmeister',
					stichworte: 'nur mit Zunftbrief, vier Werkstätten, klug tauschen'
				}
			]
		},
		posten: [
			{
				id: 'weberei',
				titel: 'Weberei',
				rolle: 'Weberin',
				minuten: 15,
				bringen: { was: 'Warenkorb', von: 'zentrale' },
				aufgabe: 'Die Gruppe steht auf dem Teppich und dreht ihn um, ohne den Boden zu berühren.',
				belohnung: 'Stoff',
				spiele: ['fliegender-teppich'],
				saetze: ['Ohne Korb kein Garn, ohne Garn kein Stoff!']
			},
			{
				id: 'muehle',
				titel: 'Mühle',
				rolle: 'Müller',
				minuten: 15,
				bringen: { was: 'Stoff', von: 'weberei' },
				aufgabe: 'Alle legen den Mühlstein auf ihre Finger und senken ihn gemeinsam ab.',
				belohnung: 'Mehl',
				spiele: ['zauberstab-senken'],
				saetze: ['Ein Mühlstein ist schwer, wenn nicht alle mithelfen.']
			},
			{
				id: 'baeckerei',
				titel: 'Bäckerei',
				rolle: 'Bäckerin',
				minuten: 15,
				bringen: { was: 'Mehl', von: 'muehle' },
				aufgabe: 'Die Brötchen fliegen von Hand zu Hand: Die Gruppe jongliert mit mehreren Bällen.',
				belohnung: 'Brot',
				spiele: ['gruppenjonglage'],
				saetze: ['Frisch aus dem Ofen, nicht fallen lassen!']
			},
			{
				id: 'zunft',
				titel: 'Zunfthaus',
				rolle: 'Zunftmeisterin',
				minuten: 5,
				bringen: { was: 'Brot', von: 'baeckerei' },
				aufgabe: 'Die Gruppe zeigt ihr Brot und erzählt, wie sie dazu gekommen ist.',
				belohnung: 'Zunftbrief',
				hinweise: [
					'Erst das Brot, dann der Brief. Wer kein Brot hat, war noch nicht in der Bäckerei.'
				],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Händlergruppe hat ihren Zunftbrief.',
		abschluss: {
			titel: 'Marktfest',
			minuten: 15,
			text: 'Alle Gruppen eröffnen ihren Stand. Der Gildenmeister erzählt, dass ein Markt nur lebt, wenn alle fair handeln.',
			ritual: 'ri-haendedruck',
			ueberleitung: [{ rolle: 'Gildenmeister', stichworte: 'alle Briefe vergeben, Markt eröffnet' }]
		},
		pass: { titel: 'Laufzettel der Händler', feld: 'Siegel' },
		varianten: ['Mit Gerüchten: Eine Werkstatt schließt kurz, die Gruppen müssen umplanen.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-ferieninsel',
		art: 'posten',
		titel: 'Ab auf die Ferieninsel',
		kurz: 'Kapitän Sonnenschein braucht Planke, Seil und Segel, dann geht es in die Ferien',
		anlass: 'ferienbeginn',
		ort: 'draussen',
		alterVon: 8,
		alterBis: 12,
		dauer: 85,
		leitung: 4,
		kinderAb: 8,
		geschichte:
			'Die Schule ist aus, und weit draußen liegt die Ferieninsel. Kapitän Sonnenschein hat ein Floß, aber es fehlt noch fast alles. Wer Planke, Seil und Segel zusammenbekommt, darf mit auf die große Fahrt.',
		rollen: [
			{
				name: 'Strandwärterin',
				wer: 'leitung',
				aufgabe: 'Passt am Strand auf und gibt Planken, wenn die Gruppe gut zielt.',
				verkleidung: 'Sonnenhut, Trillerpfeife'
			},
			{
				name: 'Leuchtturmwärter',
				wer: 'leitung',
				aufgabe: 'Lotst Schiffe durch die Klippen und hat noch ein Seil übrig.',
				verkleidung: 'Fischerpullover, Fernglas'
			},
			{
				name: 'Bootsbauerin',
				wer: 'leitung',
				aufgabe: 'Näht Segel, aber nur für Gruppen, die sicher übers Wasser kommen.',
				verkleidung: 'Werkzeuggürtel'
			},
			{
				name: 'Kapitän Sonnenschein',
				wer: 'leitung',
				aufgabe: 'Baut mit jeder Gruppe das Floß zusammen und verteilt die Tickets.',
				verkleidung: 'Kapitänsmütze, Sonnenbrille'
			},
			{ name: 'Ferienmannschaften', wer: 'kinder', aufgabe: 'Sammeln die Teile fürs Floß.' }
		],
		vorbereitung: [
			'Gelände bei Tag abgehen und abgrenzen.',
			'Planken-, Seil- und Segelkärtchen je Gruppe vorbereiten.',
			'Ferientickets basteln (eines je Kind).',
			'Laufzettel drucken.'
		],
		material: ['Planken-, Seil- und Segelkärtchen', 'Ferientickets', 'Laufzettel'],
		gruppen: { groesse: '4–6 Kinder', wie: 'gemischt nach Alter' },
		spielzeit: 60,
		zentrale: {
			titel: 'Badehütte',
			aufgabe:
				'Treffpunkt der Spielleitung, hilft Gruppen, die feststecken, und hat Wasser zum Trinken.'
		},
		einstieg: {
			titel: 'Schulschluss',
			minuten: 10,
			text: 'Kapitän Sonnenschein ruft alle zusammen, erzählt von der Insel und teilt die Mannschaften ein.',
			ritual: 'ri-gruppenruf',
			ueberleitung: [{ rolle: 'Kapitän Sonnenschein', stichworte: 'Ferien! Floß da, aber leer' }]
		},
		posten: [
			{
				id: 'strand',
				titel: 'Am Strand',
				rolle: 'Strandwärterin',
				minuten: 20,
				aufgabe: 'Die Mannschaft spritzt mit Wasserpistolen die Becher von den Flaschen.',
				belohnung: 'Planke',
				spiele: ['spritzpistolen-zielschiessen']
			},
			{
				id: 'leuchtturm',
				titel: 'Leuchtturm',
				rolle: 'Leuchtturmwärter',
				minuten: 15,
				aufgabe:
					'Ein Kind mit verbundenen Augen ist das Schiff, die anderen lotsen es durch die Klippen.',
				belohnung: 'Seil',
				spiele: ['lotsenspiel']
			},
			{
				id: 'werft',
				titel: 'Werft',
				rolle: 'Bootsbauerin',
				minuten: 15,
				aufgabe: 'Die Mannschaft überquert den Fluss auf Papiersteinen, ohne ins Wasser zu treten.',
				belohnung: 'Segel',
				spiele: ['fluss-ueberqueren']
			},
			{
				id: 'hafen',
				titel: 'Hafen',
				rolle: 'Kapitän Sonnenschein',
				minuten: 5,
				bringen: { was: 'Segel', von: 'werft' },
				aufgabe: 'Planke, Seil und Segel kommen zusammen: Das Floß ist fertig.',
				belohnung: 'Ferientickets',
				hinweise: ['Ohne Segel kommt das Floß nicht vom Fleck.'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Mannschaft hat ihr Floß gebaut und Tickets für die Ferieninsel.',
		abschluss: {
			titel: 'Leinen los',
			minuten: 15,
			text: 'Alle Mannschaften stehen am Hafen. Jedes Kind sagt, worauf es sich in den Ferien freut, dann wünschen sich alle mit dem Ball schöne Ferien.',
			ritual: 'ri-gute-wuensche-ball',
			ueberleitung: [
				{ rolle: 'Kapitän Sonnenschein', stichworte: 'Leinen los, schöne Ferien, bis im Herbst' }
			]
		},
		pass: { titel: 'Laufzettel der Mannschaft', feld: 'Floßteil' },
		achtung: ['An heißen Tagen Sonnenschutz und genug Wasser einplanen.'],
		varianten: ['Mit Wasserbomben am Schluss, wenn es warm genug ist.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-waldspuren',
		art: 'posten',
		titel: 'Wer war im Wald?',
		kurz: 'Försterin Fichte findet seltsame Spuren, die Tiere des Waldes helfen beim Lösen',
		anlass: 'herbst',
		ort: 'draussen',
		alterVon: 9,
		alterBis: 13,
		dauer: 80,
		leitung: 4,
		kinderAb: 8,
		geschichte:
			'Über Nacht sind im Wald alle Vorräte durcheinandergeraten. Försterin Fichte hat Spuren gefunden, aber nicht verstanden. Die Tiere des Waldes geben Hinweise, und irgendwo liegt ein Beweisstück versteckt.',
		rollen: [
			{
				name: 'Försterin Fichte',
				wer: 'leitung',
				aufgabe:
					'Sitzt im Forsthaus, nimmt die Beweise entgegen und löst mit den Gruppen den Fall.',
				verkleidung: 'Grüner Hut, Fernglas'
			},
			{
				name: 'Eichhörnchen Flinki',
				wer: 'leitung',
				aufgabe: 'Ist aufgeregt, weil sein Vorrat weg ist, und gibt eine Nussschale.',
				verkleidung: 'Buschiger Schwanz aus Wolle'
			},
			{
				name: 'Eule Weisheit',
				wer: 'leitung',
				aufgabe: 'Hört alles und gibt eine Feder, wenn die Gruppe gut zuhört.',
				verkleidung: 'Brille, Federumhang'
			},
			{
				name: 'Hase Hoppel',
				wer: 'leitung',
				aufgabe: 'Ist schnell und schreckhaft und gibt einen Pfotenabdruck.',
				verkleidung: 'Hasenohren'
			},
			{ name: 'Spurensuchtrupps', wer: 'kinder', aufgabe: 'Sammeln Hinweise und das Beweisstück.' }
		],
		vorbereitung: [
			'Gelände bei Tag abgehen und abgrenzen.',
			'Je Gruppe ein Fuchshaar (ein Stück rotbraune Wolle) im Gelände verstecken.',
			'Hinweiskärtchen der Tiere vorbereiten.',
			'Laufzettel drucken.'
		],
		material: [
			'Hinweiskärtchen der Tiere',
			'Rotbraune Wolle als Fuchshaare',
			'Laufzettel',
			'Lupe für jede Gruppe'
		],
		gruppen: { groesse: '4–5 Kinder', wie: 'gemischt nach Alter' },
		spielzeit: 60,
		zentrale: {
			titel: 'Forsthaus',
			aufgabe: 'Treffpunkt der Spielleitung, hilft Gruppen, die feststecken.'
		},
		versteckt: ['Fuchshaar'],
		einstieg: {
			titel: 'Aufregung im Forsthaus',
			minuten: 10,
			text: 'Fichte zeigt die Spuren, die sie gefunden hat, und schickt die Trupps zu den Tieren.',
			ritual: 'ri-erzaehlstein',
			ueberleitung: [
				{ rolle: 'Försterin Fichte', stichworte: 'Vorräte durcheinander, Spuren, wer war das?' }
			]
		},
		posten: [
			{
				id: 'eichhoernchen',
				titel: 'Beim Eichhörnchen',
				rolle: 'Eichhörnchen Flinki',
				minuten: 15,
				aufgabe: 'Die Gruppe spielt mit Flinki Vorrat verstecken und findet seine Kastanie.',
				belohnung: 'Nussschale',
				spiele: ['eichhoernchen-vorrat']
			},
			{
				id: 'eule',
				titel: 'Bei der Eule',
				rolle: 'Eule Weisheit',
				minuten: 15,
				aufgabe: 'Ganz still horchen und jedes Geräusch auf die Karte zeichnen, wie die Eule.',
				belohnung: 'Feder',
				spiele: ['klang-landkarte']
			},
			{
				id: 'hase',
				titel: 'Beim Hasen',
				rolle: 'Hase Hoppel',
				minuten: 20,
				aufgabe: 'Eine Runde Hase und Jäger, Hoppel spielt selbst mit.',
				belohnung: 'Pfotenabdruck',
				spiele: ['hase-und-jaeger']
			},
			{
				id: 'forsthaus',
				titel: 'Im Forsthaus',
				rolle: 'Försterin Fichte',
				minuten: 5,
				bringen: { was: 'Fuchshaar', von: 'gelaende' },
				aufgabe:
					'Mit allen Hinweisen und dem Fuchshaar wird klar: Der junge Fuchs hat nur spielen wollen.',
				belohnung: 'Lösung des Falls',
				hinweise: ['Ein Beweisstück fehlt noch. Schaut gut im Wald, es ist rotbraun.'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jeder Trupp hat drei Hinweise und das Fuchshaar und kennt die Lösung.',
		abschluss: {
			titel: 'Der kleine Fuchs',
			minuten: 10,
			text: 'Der Fuchs entschuldigt sich (als Handpuppe), und alle Tiere bekommen ihre Vorräte zurück. Zum Schluss ruft die Gruppe ihren Gruppenruf.',
			ritual: 'ri-gruppenruf',
			ueberleitung: [{ rolle: 'Försterin Fichte', stichworte: 'Fall gelöst, niemand war böse' }]
		},
		pass: { titel: 'Spurenheft', feld: 'Hinweis' },
		achtung: ['Im Herbst auf rutschiges Laub und Wurzeln achten.'],
		varianten: ['Im Winter mit Spuren im Schnee statt Hinweiskärtchen.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-pfarrhof-post',
		art: 'posten',
		titel: 'Die verlorene Pfarrpost',
		kurz: 'Postbotin Paula hat die Briefe verloren, rund um Kirche und Pfarrhof wird gesucht',
		anlass: 'ganzjaehrig',
		ort: 'beides',
		alterVon: 7,
		alterBis: 11,
		dauer: 65,
		leitung: 4,
		kinderAb: 6,
		geschichte:
			'Postbotin Paula ist mit dem Rad über den Kirchplatz gefahren, und der Wind hat ihre Tasche geleert. Jetzt fehlen Briefmarke, Adresse und Umschlag für den wichtigsten Brief der Woche. Wer hilft, die Post noch rechtzeitig zuzustellen?',
		rollen: [
			{
				name: 'Postbotin Paula',
				wer: 'leitung',
				aufgabe: 'Wartet am Postamt, nimmt die gefundenen Teile an und stellt den Brief zu.',
				verkleidung: 'Mütze, Umhängetasche'
			},
			{
				name: 'Mesnerin',
				wer: 'leitung',
				aufgabe: 'Kennt jede Ecke der Kirche und gibt die Briefmarke.',
				verkleidung: 'Schlüsselbund'
			},
			{
				name: 'Pfarrsekretärin',
				wer: 'leitung',
				aufgabe: 'Hat das Adressbuch und gibt die Adresse, wenn die Zeichen stimmen.',
				verkleidung: 'Brille, Stempel'
			},
			{
				name: 'Turmwächter',
				wer: 'leitung',
				aufgabe: 'Wohnt im Glockenturm und hat einen Umschlag gefunden.',
				verkleidung: 'Laterne aus Karton, Umhang'
			},
			{ name: 'Postkinder', wer: 'kinder', aufgabe: 'Suchen in Gruppen die Teile des Briefs.' }
		],
		vorbereitung: [
			'Mit der Pfarre absprechen, welche Räume und Plätze genutzt werden dürfen.',
			'Briefmarken, Adresskärtchen und Umschläge je Gruppe vorbereiten.',
			'Einen Brief für die Gruppe schreiben, der am Schluss geöffnet wird.'
		],
		material: ['Briefmarken (je Gruppe)', 'Adresskärtchen', 'Umschläge', 'Ein Brief an die Gruppe'],
		gruppen: { groesse: '3–5 Kinder', wie: 'gemischt nach Alter' },
		spielzeit: 45,
		zentrale: {
			titel: 'Pfarrsaal',
			aufgabe: 'Treffpunkt der Spielleitung, hilft Gruppen, die feststecken.'
		},
		einstieg: {
			titel: 'Post weg!',
			minuten: 10,
			text: 'Paula kommt außer Atem herein und erzählt vom Wind. Sie teilt die Postkinder in Gruppen ein.',
			ritual: 'ri-namenswelle',
			ueberleitung: [
				{ rolle: 'Postbotin Paula', stichworte: 'Tasche leer, wichtiger Brief, drei Teile fehlen' }
			]
		},
		posten: [
			{
				id: 'kirche',
				titel: 'In der Kirche',
				rolle: 'Mesnerin',
				minuten: 10,
				aufgabe: 'Ein Wort wird ganz leise von Ohr zu Ohr geflüstert. Kommt es richtig an?',
				belohnung: 'Briefmarke',
				spiele: ['stille-post']
			},
			{
				id: 'pfarrbuero',
				titel: 'Im Pfarrbüro',
				rolle: 'Pfarrsekretärin',
				minuten: 15,
				aufgabe: 'Die Gruppe gibt eine Zeichnung Strich für Strich weiter wie eine Post.',
				belohnung: 'Adresse',
				spiele: ['zeichen-post']
			},
			{
				id: 'turm',
				titel: 'Am Glockenturm',
				rolle: 'Turmwächter',
				minuten: 15,
				aufgabe: 'Ein Bild wandert mit dem Finger von Rücken zu Rücken bis nach vorne.',
				belohnung: 'Umschlag',
				spiele: ['ruecken-post']
			},
			{
				id: 'postamt',
				titel: 'Postamt',
				rolle: 'Postbotin Paula',
				minuten: 5,
				bringen: { was: 'Briefmarke', von: 'kirche' },
				aufgabe: 'Briefmarke, Adresse und Umschlag kommen zusammen, Paula stempelt den Brief.',
				belohnung: 'Poststempel',
				hinweise: ['Ohne Briefmarke geht kein Brief auf die Reise.'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Gruppe hat den Brief vollständig, und Paula kann ihn zustellen.',
		abschluss: {
			titel: 'Ein Brief für euch',
			minuten: 10,
			text: 'Der wichtige Brief ist an die Gruppe selbst adressiert. Paula liest ihn vor: ein Dank für alle, die heute geholfen haben. Dann wird die Kerze ausgeblasen.',
			ritual: 'ri-kerze-aus',
			ueberleitung: [{ rolle: 'Postbotin Paula', stichworte: 'Moment, der Brief ist ja an euch!' }]
		},
		pass: { titel: 'Postausweis', feld: 'Stempel' },
		achtung: ['In der Kirche leise und langsam, nicht laufen.'],
		varianten: ['Bei Regen nur im Pfarrheim mit Posten in verschiedenen Räumen.'],
		quelle: GRUNDSCHULUNG
	},
	{
		id: 'sg-gluehwuermchenfest',
		art: 'posten',
		titel: 'Das Fest der Glühwürmchen',
		kurz: 'Die Glühwürmchen-Königin hat ihr Licht verloren, in der Nacht sammeln wir es ein',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 11,
		alterBis: 14,
		dauer: 100,
		leitung: 5,
		kinderAb: 10,
		geschichte:
			'Einmal im Sommer feiern die Glühwürmchen ihr großes Lichterfest. Doch die Königin hat ihr Licht auf drei Teile verteilt, damit sie es nicht verliert, und dabei vergessen, wohin. Die Wesen der Nacht haben je einen Teil und geben ihn nur Gruppen, die zusammenhalten.',
		rollen: [
			{
				name: 'Glühwürmchen-Königin',
				wer: 'leitung',
				aufgabe: 'Wartet beim Festplatz, fügt die drei Lichter zusammen und eröffnet das Fest.',
				verkleidung: 'Lichterkette als Krone'
			},
			{
				name: 'Mondfrau',
				wer: 'leitung',
				aufgabe: 'Sitzt am Mondsee und gibt das Silberlicht für ein gutes Gedächtnis.',
				verkleidung: 'Silberner Umhang'
			},
			{
				name: 'Leuchtturmwärterin',
				wer: 'leitung',
				aufgabe: 'Bewacht das Goldlicht und lässt nur leise Schleicher heran.',
				verkleidung: 'Regenjacke, Stirnlampe'
			},
			{
				name: 'Feuerhüter',
				wer: 'leitung',
				aufgabe: 'Hütet das Lagerfeuer und das Rotlicht und stellt Fragen zum Tag.',
				verkleidung: 'Lederhandschuhe, Schürze'
			},
			{
				name: 'Lichtsammlergruppen',
				wer: 'kinder',
				aufgabe: 'Sammeln die drei Lichter der Königin.'
			}
		],
		vorbereitung: [
			'Gelände bei Tag mit den Kindern abgehen, Gefahrenstellen absperren.',
			'Je Gruppe drei Knicklichter (silber, gold, rot) vorbereiten.',
			'Lichtstation im Gemeinschaftszelt einrichten.',
			'Lagerfeuer anmelden und den Platz sichern.'
		],
		material: [
			'Knicklichter in drei Farben (je Gruppe)',
			'Eine Taschenlampe je Gruppe',
			'Laufzettel',
			'Kakao für den Schluss'
		],
		gruppen: { groesse: '4–6 Kinder', wie: 'gemischt nach Alter, je Gruppe ein Älteres' },
		spielzeit: 75,
		zentrale: {
			titel: 'Festplatz',
			aufgabe: 'Treffpunkt der Spielleitung, beleuchtet, hilft Gruppen, die feststecken.'
		},
		einstieg: {
			titel: 'Die Königin ohne Licht',
			minuten: 10,
			text: 'Die Königin erzählt, was passiert ist und welche Wesen heute vorkommen. Alle wissen: Die Geschichte ist erfunden, und jede darf jederzeit zur Alternative.',
			ritual: 'ri-stille-minute',
			ueberleitung: [
				{
					rolle: 'Glühwürmchen-Königin',
					stichworte: 'Fest heute, Licht weg, drei Teile, drei Wesen'
				}
			]
		},
		posten: [
			{
				id: 'mondsee',
				titel: 'Am Mondsee',
				rolle: 'Mondfrau',
				minuten: 20,
				aufgabe: 'Memory mit Leuchtkarten: Wer findet alle Paare im kurzen Glimmen?',
				belohnung: 'Silberlicht',
				spiele: ['leuchtkarten-memory']
			},
			{
				id: 'leuchtturm',
				titel: 'Beim Leuchtturm',
				rolle: 'Leuchtturmwärterin',
				minuten: 25,
				aufgabe:
					'Die Gruppe schleicht sich an die Leuchtturmwärterin heran und holt das Goldlicht.',
				belohnung: 'Goldlicht',
				spiele: ['schleichen-zum-leuchtturm']
			},
			{
				id: 'feuer',
				titel: 'Am Feuerplatz',
				rolle: 'Feuerhüter',
				minuten: 20,
				aufgabe: 'Am Feuer beantwortet die Gruppe Fragen über den Lagertag.',
				belohnung: 'Rotlicht',
				spiele: ['feuerkreis-quiz']
			},
			{
				id: 'festplatz',
				titel: 'Zur Königin',
				rolle: 'Glühwürmchen-Königin',
				minuten: 5,
				bringen: { was: 'Goldlicht', von: 'leuchtturm' },
				aufgabe: 'Die drei Lichter kommen zusammen, und die Krone der Königin leuchtet wieder.',
				belohnung: 'Einladung zum Lichterfest',
				hinweise: ['Das Goldlicht ist das wichtigste, ohne es bleibt die Krone dunkel.'],
				erstNach: 'alle'
			}
		],
		ziel: 'Jede Gruppe hat alle drei Lichter zur Königin gebracht.',
		abschluss: {
			titel: 'Das Lichterfest',
			minuten: 15,
			text: 'Alle Gruppen stellen ihre Lichter in einen großen Kreis. Mit Kakao, ruhiger Musik und einem Lied klingt die Nacht aus, bevor es ins Zelt geht.',
			ritual: 'ri-schlusslied',
			ueberleitung: [{ rolle: 'Glühwürmchen-Königin', stichworte: 'Danke, das Fest kann beginnen' }]
		},
		pass: { titel: 'Lichterkarte', feld: 'Licht' },
		alternative: [
			'Ruhige Bastelecke im Gemeinschaftszelt: Glühwürmchen aus Knicklichtern und Papier basteln.',
			'Später zum Lichterkreis am Festplatz dazukommen.'
		],
		lichtstation: 'Beleuchtetes Gemeinschaftszelt; dort ist immer eine Leitungsperson erreichbar.',
		happyEnd:
			'Die Krone leuchtet wieder, und jedes Kind bekommt ein kleines Glühwürmchen-Licht für die Nacht.',
		achtung: ['Feuer nur mit Erwachsenen, Löschwasser und Abstand; Feuerstelle vorher anmelden.'],
		varianten: ['Für Jüngere mit vier Posten zu je zehn Minuten und mehr Licht.'],
		quelle: GRUNDSCHULUNG
	}
];
