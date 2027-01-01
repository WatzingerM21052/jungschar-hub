import type { Gruppenstunde } from './gruppenstunden';

/*
 * Ausbau der Bastelideen (1.1.2027, eigener Reiter „Basteln“): quer durchs
 * Jahr, auch für draußen, für Ältere und für daheim. Alles in eigenen Worten
 * und mit Material, das es im Pfarrheim oder im Haushalt gibt.
 */
type Bastelidee = Omit<Gruppenstunde, 'art' | 'dauer'>;

const ideen: Bastelidee[] = [
	{
		id: 'ba-kastanien',
		titel: 'Kastanientiere',
		kurz: 'Aus Kastanien und Eicheln wird ein kleiner Zoo',
		anlass: 'herbst',
		ort: 'beides',
		daheim: true,
		alterVon: 5,
		alterBis: 11,
		ziel: 'Aus gesammelten Herbstfrüchten entsteht ein gemeinsamer Tierpark.',
		material: ['Kastanien und Eicheln', 'Zahnstocher', 'Handbohrer', 'Filzstifte'],
		phasen: [
			{ titel: 'Sammeln', minuten: 15, text: 'Draußen Kastanien, Eicheln und Blätter suchen.' },
			{
				titel: 'Bauen',
				minuten: 30,
				text: 'Kleine Löcher bohren, Zahnstocher als Beine und Hals einstecken. Gesichter aufmalen, Blätter werden Ohren oder Flügel.'
			},
			{ titel: 'Tierpark', minuten: 10, text: 'Alle Tiere aufstellen und ihnen Namen geben.' }
		],
		achtung: ['Nur die Leitung bohrt vor.', 'Frische Kastanien sind weicher als alte.']
	},
	{
		id: 'ba-erntekorb',
		titel: 'Gemüsestempel',
		kurz: 'Mit Erdäpfeln und Karotten Stoffsackerl bedrucken',
		anlass: 'erntedank',
		ort: 'drinnen',
		daheim: true,
		alterVon: 5,
		alterBis: 14,
		ziel: 'Jedes Kind bedruckt ein Sackerl, das man wirklich verwenden kann.',
		material: [
			'Stoffsackerl',
			'Stofffarbe',
			'Erdäpfel und Karotten',
			'Messer',
			'Pinsel',
			'Zeitungspapier'
		],
		phasen: [
			{
				titel: 'Stempel schneiden',
				minuten: 15,
				text: 'Erdäpfel halbieren und einfache Formen herausschneiden: Blatt, Herz, Stern. Karottenscheiben geben schöne Punkte.'
			},
			{
				titel: 'Probedruck',
				minuten: 10,
				text: 'Farbe dünn auftragen und zuerst auf Zeitungspapier üben.'
			},
			{
				titel: 'Bedrucken',
				minuten: 30,
				text: 'Zeitungspapier ins Sackerl legen, damit nichts durchfärbt. Muster stempeln und trocknen lassen.'
			}
		],
		achtung: ['Formen schneiden Ältere oder die Leitung.'],
		varianten: ['Statt Sackerl Karten oder Geschenkpapier bedrucken.']
	},
	{
		id: 'ba-gedenklicht',
		titel: 'Licht für jemanden',
		kurz: 'Ein Glas mit Namen und Farben für einen lieben Menschen',
		anlass: 'allerheiligen',
		ort: 'drinnen',
		daheim: true,
		alterVon: 6,
		alterBis: 16,
		ziel: 'Ein Licht für jemanden, an den man denkt, für daheim oder fürs Grab.',
		material: ['Leere Gläser', 'Transparentpapier', 'Kleister', 'Pinsel', 'LED-Teelichter'],
		phasen: [
			{
				titel: 'An jemanden denken',
				minuten: 10,
				text: 'Wer mag, erzählt kurz, für wen das Licht ist. Niemand muss etwas sagen.'
			},
			{
				titel: 'Gestalten',
				minuten: 30,
				text: 'Transparentpapier reißen und mit Kleister in Schichten auf das Glas kleben.'
			},
			{
				titel: 'Leuchten',
				minuten: 10,
				text: 'Den Raum abdunkeln, alle Lichter einschalten und einen Moment still sein.',
				ritual: 'ri-stille-minute'
			}
		],
		achtung: ['Manche Kinder haben gerade jemanden verloren. Zeit lassen und zuhören.']
	},
	{
		id: 'ba-kalender',
		titel: 'Adventkalender aus Sackerln',
		kurz: '24 kleine Sackerl an einer Schnur, für die Gruppe oder daheim',
		anlass: 'advent',
		ort: 'drinnen',
		daheim: true,
		alterVon: 7,
		alterBis: 14,
		ziel: 'Ein Kalender mit guten Ideen statt Süßem.',
		material: [
			'24 kleine Papiersackerl',
			'Schnur',
			'Wäscheklammern',
			'Stifte und Sterne',
			'Zettel'
		],
		phasen: [
			{
				titel: 'Ideen sammeln',
				minuten: 15,
				text: 'Gemeinsam 24 kleine Aufgaben finden, etwa „Ruf jemanden an, der sich freut“ oder „Erzähl einen Witz“.'
			},
			{
				titel: 'Sackerl gestalten',
				minuten: 30,
				text: 'Jedes Kind übernimmt ein paar Nummern, bemalt die Sackerl und steckt je einen Zettel hinein.'
			},
			{ titel: 'Aufhängen', minuten: 10, text: 'Mit Klammern der Reihe nach an die Schnur hängen.' }
		]
	},
	{
		id: 'ba-nikolaussack',
		titel: 'Nikolaussackerl',
		kurz: 'Ein Filzsackerl nähen, das jedes Jahr wieder passt',
		anlass: 'nikolaus',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 14,
		ziel: 'Einfaches Nähen üben und etwas Haltbares mitnehmen.',
		material: ['Filz', 'Dicke Nadeln', 'Festes Garn', 'Band', 'Scheren', 'Textilkleber'],
		phasen: [
			{
				titel: 'Zuschneiden',
				minuten: 10,
				text: 'Zwei gleich große Rechtecke aus Filz schneiden.'
			},
			{
				titel: 'Nähen',
				minuten: 35,
				text: 'Drei Seiten mit großen Stichen zusammennähen, oben offen lassen.'
			},
			{
				titel: 'Verzieren',
				minuten: 15,
				text: 'Stab, Stern oder Anfangsbuchstaben aufkleben und ein Band zum Zuziehen einfädeln.'
			}
		],
		achtung: ['Nadeln vorher und nachher zählen.'],
		varianten: ['Für Jüngere: Löcher vorstanzen und mit Wolle fädeln.']
	},
	{
		id: 'ba-krippenfiguren',
		titel: 'Krippe aus Korken',
		kurz: 'Maria, Josef und die Hirten aus Korken und Stoffresten',
		anlass: 'weihnachten',
		ort: 'drinnen',
		daheim: true,
		alterVon: 6,
		alterBis: 12,
		ziel: 'Eine kleine Krippe, mit der man die Geschichte nachspielen kann.',
		material: ['Korken', 'Holzkugeln', 'Stoffreste und Wolle', 'Kleber', 'Schuhschachteln'],
		phasen: [
			{
				titel: 'Figuren',
				minuten: 35,
				text: 'Holzkugel als Kopf auf den Korken kleben, Gewand aus Stoff, Haare und Bart aus Wolle.'
			},
			{
				titel: 'Stall',
				minuten: 15,
				text: 'Die Schuhschachtel wird zum Stall, Stroh oder Papierstreifen kommen hinein.'
			},
			{
				titel: 'Nachspielen',
				minuten: 10,
				text: 'Jemand liest die Weihnachtsgeschichte vor, die anderen bewegen die Figuren.'
			}
		]
	},
	{
		id: 'ba-futterglocke',
		titel: 'Futterglocken für Vögel',
		kurz: 'Ein Blumentopf voll Körner für den Winter',
		anlass: 'winter',
		ort: 'beides',
		daheim: true,
		alterVon: 6,
		alterBis: 13,
		ziel: 'Den Vögeln im Winter helfen und später zusehen, wer kommt.',
		material: [
			'Kleine Tontöpfe',
			'Pflanzenfett',
			'Sonnenblumenkerne und Körner',
			'Kleine Äste',
			'Schnur'
		],
		phasen: [
			{
				titel: 'Fett schmelzen',
				minuten: 10,
				text: 'Die Leitung erwärmt das Fett, bis es weich ist, und rührt die Körner ein.'
			},
			{
				titel: 'Füllen',
				minuten: 20,
				text: 'Schnur und Ast durch das Loch im Topf stecken und die Masse einfüllen.'
			},
			{
				titel: 'Aushärten und aufhängen',
				minuten: 30,
				text: 'Kalt stellen, in der Zeit etwas spielen. Dann verkehrt herum an einen Baum hängen.'
			}
		],
		achtung: ['Warmes Fett bleibt bei der Leitung.', 'Kein gesalzenes Futter verwenden.']
	},
	{
		id: 'ba-rasseln',
		titel: 'Rasseln für den Faschingszug',
		kurz: 'Laute Instrumente aus Dosen, Rollen und Reis',
		anlass: 'fasching',
		ort: 'drinnen',
		daheim: true,
		alterVon: 5,
		alterBis: 11,
		ziel: 'Jedes Kind hat ein eigenes Instrument für Umzug oder Fest.',
		material: [
			'Leere Dosen mit Deckel oder Kartonrollen',
			'Reis, Linsen, Knöpfe',
			'Klebeband',
			'Buntes Papier'
		],
		phasen: [
			{
				titel: 'Klang testen',
				minuten: 10,
				text: 'Verschiedene Füllungen ausprobieren: Was klingt leise, was klingt laut?'
			},
			{ titel: 'Bauen', minuten: 25, text: 'Füllen, gut zukleben und bunt bekleben.' },
			{
				titel: 'Orchester',
				minuten: 10,
				text: 'Ein Kind dirigiert: leise, laut, schnell, langsam.'
			}
		]
	},
	{
		id: 'ba-palmbuschen',
		titel: 'Palmbuschen binden',
		kurz: 'Zweige und bunte Bänder für den Palmsonntag',
		anlass: 'karwoche',
		ort: 'beides',
		alterVon: 6,
		alterBis: 16,
		ziel: 'Jedes Kind trägt am Palmsonntag einen eigenen Buschen.',
		material: ['Palmkätzchen', 'Buchs und Wacholder', 'Stecken', 'Bindedraht', 'Bunte Bänder'],
		phasen: [
			{
				titel: 'Zweige richten',
				minuten: 10,
				text: 'Zweige auf gleiche Länge schneiden und nach Sorten auflegen.'
			},
			{
				titel: 'Binden',
				minuten: 35,
				text: 'Zu zweit arbeiten: Ein Kind hält die Zweige am Stecken, das andere wickelt den Draht fest.'
			},
			{
				titel: 'Schmücken',
				minuten: 15,
				text: 'Bänder anknüpfen. Erzählen, was am Palmsonntag gefeiert wird.'
			}
		],
		achtung: [
			'Palmkätzchen sind die erste Nahrung der Bienen: nur wenige und nur mit Erlaubnis schneiden.',
			'Drahtenden nach innen biegen.'
		]
	},
	{
		id: 'ba-samenkugeln',
		titel: 'Samenkugeln',
		kurz: 'Erde, Ton und Samen zu kleinen Blumenkugeln rollen',
		anlass: 'fruehling',
		ort: 'draussen',
		daheim: true,
		alterVon: 5,
		alterBis: 12,
		ziel: 'Aus einer Handvoll Erde wird eine kleine Blumenwiese.',
		material: [
			'Blumenerde',
			'Tonerde',
			'Heimische Blumensamen',
			'Wasser',
			'Schüsseln',
			'Eierkartons'
		],
		phasen: [
			{
				titel: 'Mischen',
				minuten: 15,
				text: 'Gleich viel Erde und Ton mit den Samen mischen, Wasser löffelweise dazu, bis es hält.'
			},
			{
				titel: 'Rollen',
				minuten: 20,
				text: 'Kugeln so groß wie eine Walnuss formen und in den Eierkarton legen.'
			},
			{
				titel: 'Ausstreuen',
				minuten: 10,
				text: 'Einen Platz im Pfarrgarten bepflanzen, den Rest zum Verschenken mitnehmen.'
			}
		],
		achtung: ['Nur auf eigenem Grund oder mit Erlaubnis auslegen.']
	},
	{
		id: 'ba-blumenbild',
		titel: 'Blumenbild für Mama oder Papa',
		kurz: 'Gepresste Blüten werden ein Bild mit ein paar lieben Worten',
		anlass: 'muttertag',
		ort: 'drinnen',
		daheim: true,
		alterVon: 6,
		alterBis: 14,
		ziel: 'Ein Geschenk für einen Menschen, der für das Kind da ist.',
		material: ['Gepresste Blüten und Blätter', 'Festes Papier', 'Kleber', 'Bilderrahmen', 'Stifte'],
		phasen: [
			{
				titel: 'Auflegen',
				minuten: 15,
				text: 'Die Blüten zuerst nur auflegen und verschieben, bis das Bild gefällt.'
			},
			{ titel: 'Kleben', minuten: 20, text: 'Mit ganz wenig Kleber befestigen.' },
			{
				titel: 'Worte finden',
				minuten: 15,
				text: 'Einen Satz dazuschreiben, der mit „Ich mag an dir“ beginnt.'
			}
		],
		achtung: [
			'Die Blüten zwei Wochen vorher pressen.',
			'Jedes Kind entscheidet selbst, für wen das Bild ist.'
		]
	},
	{
		id: 'ba-windrad',
		titel: 'Windräder',
		kurz: 'Aus einem Blatt Papier wird etwas, das sich dreht',
		anlass: 'pfingsten',
		ort: 'beides',
		daheim: true,
		alterVon: 6,
		alterBis: 12,
		ziel: 'Den Wind sichtbar machen, passend zur Pfingstgeschichte.',
		material: [
			'Festes buntes Papier',
			'Holzstäbe',
			'Pinnnadeln und Korkscheiben',
			'Perlen',
			'Scheren'
		],
		phasen: [
			{
				titel: 'Schneiden',
				minuten: 10,
				text: 'Ein Quadrat von den Ecken zur Mitte einschneiden, aber nicht ganz durch.'
			},
			{
				titel: 'Zusammenbauen',
				minuten: 20,
				text: 'Jede zweite Spitze zur Mitte biegen. Nadel durch Papier und Perle stecken, hinten sichert eine Korkscheibe.'
			},
			{
				titel: 'Laufen lassen',
				minuten: 10,
				text: 'Draußen ausprobieren: Wer bringt das Rad am schnellsten zum Drehen?'
			}
		],
		achtung: ['Die Nadelspitze muss ganz im Korken stecken.']
	},
	{
		id: 'ba-freundschaftsband',
		titel: 'Freundschaftsbänder',
		kurz: 'Bänder knüpfen und gegenseitig verschenken',
		anlass: 'lager',
		ort: 'beides',
		daheim: true,
		alterVon: 9,
		alterBis: 16,
		ziel: 'Eine ruhige Stunde mit den Händen, am besten im Schatten.',
		material: ['Stickgarn in vielen Farben', 'Klebeband', 'Scheren'],
		phasen: [
			{
				titel: 'Farben wählen',
				minuten: 10,
				text: 'Drei bis sechs Fäden von etwa 80 cm zusammenknoten und mit Klebeband am Tisch befestigen.'
			},
			{
				titel: 'Knüpfen',
				minuten: 45,
				text: 'Den ersten Faden zweimal um den nächsten knoten, bis er am Rand ist. Dann kommt der nächste dran.'
			},
			{
				titel: 'Verschenken',
				minuten: 5,
				text: 'Wer mag, tauscht das Band mit jemandem aus einer anderen Gruppe.'
			}
		],
		varianten: ['Für Jüngere: flechten statt knüpfen.']
	},
	{
		id: 'ba-holzschild',
		titel: 'Schild fürs Gruppenzimmer',
		kurz: 'Ein Brett schleifen, beschriften und aufhängen',
		anlass: 'jungscharstart',
		ort: 'beides',
		alterVon: 10,
		alterBis: 16,
		ziel: 'Ältere arbeiten mit echtem Werkzeug und gestalten ihren Raum.',
		material: ['Holzbrett', 'Schleifpapier', 'Acrylfarben', 'Bleistift', 'Bohrer', 'Seil'],
		phasen: [
			{ titel: 'Entwerfen', minuten: 15, text: 'Name, Schrift und Zeichen auf Papier ausmachen.' },
			{
				titel: 'Schleifen',
				minuten: 15,
				text: 'Erst mit grobem, dann mit feinem Papier, immer in Richtung der Fasern.'
			},
			{
				titel: 'Malen',
				minuten: 35,
				text: 'Mit Bleistift vorzeichnen und ausmalen. Alle unterschreiben auf der Rückseite.'
			},
			{
				titel: 'Aufhängen',
				minuten: 10,
				text: 'Zwei Löcher bohren, Seil durchziehen und gemeinsam aufhängen.'
			}
		],
		achtung: ['Bohren nur mit der Leitung, lange Haare zusammenbinden.']
	}
];

export const bastelideen: Gruppenstunde[] = ideen.map((g) => ({
	...g,
	art: 'basteln',
	dauer: g.phasen.reduce((summe, p) => summe + p.minuten, 0)
}));
