/*
 * Weitere Gruppenstunden, Block G (20.12.2026): für die Anlässe mit den
 * wenigsten fertigen Stunden (Kinderrechte, Nikolaus, Fastenzeit, Karwoche,
 * Pfingsten, Muttertag, Ferienbeginn, dritter Advent). Eigene Texte im
 * Aufbau der Grundschulung: Ankommen mit Ritual, Thema, Spiel oder
 * Gestalten, Abschluss mit Ritual oder Impuls. Für jede Verknüpfung gilt
 * `spielePruefen`; Material und Hinweise der Spiele kommen automatisch dazu.
 */
import type { Gruppenstunde } from './gruppenstunden';

export const neueGruppenstunden: Gruppenstunde[] = [
	{
		id: 'gs-kinderrechte-welt',
		titel: 'Rechte für jedes Kind',
		kurz: 'Was jedes Kind braucht, hier und auf der ganzen Welt',
		art: 'gruppenstunde',
		anlass: 'kinderrechte',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder entdecken, dass alle Kinder Rechte haben, und überlegen, was sie selbst dazu beitragen können.',
		material: ['Kärtchen mit Kinderrechten in einfachen Worten', 'Ein Plakat und Stifte'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Ein Kind zieht die Frage des Tages: „Was brauchst du, damit es dir gut geht?“',
				ritual: 'ri-frage-des-tages'
			},
			{
				titel: 'Was haben wir gemeinsam?',
				minuten: 20,
				text: 'Alle Kinder sind verschieden und brauchen doch Ähnliches. Gemeinsamkeiten suchen, dann gemeinsam sammeln: Was braucht jedes Kind?',
				spiele: ['gemeinsamkeiten-finden']
			},
			{
				titel: 'Rechte spielen',
				minuten: 20,
				text: 'Jede Gruppe zieht ein Kinderrecht und spielt es ohne Worte vor, die anderen raten. Danach kommt jedes Recht aufs Plakat.',
				spiele: ['gefuehle-pantomime']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Das Plakat hängt an der Wand. Die Leitung liest den Gedanken zu den Kinderrechten vor.',
				ritual: 'im-kinderrechte'
			}
		],
		achtung: ['Manche Kinder erleben selbst Ungerechtigkeit: aufmerksam zuhören, nichts ausfragen.']
	},
	{
		id: 'gs-nikolaus-heimlich',
		titel: 'Nikolaus hilft heimlich',
		kurz: 'Wie Nikolaus Gutes tun, ohne dass es jemand merkt',
		art: 'gruppenstunde',
		anlass: 'nikolaus',
		ort: 'drinnen',
		alterVon: 5,
		alterBis: 9,
		dauer: 60,
		ziel: 'Die Kinder hören, wie Nikolaus heimlich geholfen hat, und tun selbst jemandem in der Gruppe etwas Gutes.',
		material: ['Eine Bischofsmütze aus Papier für die Erzählung'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis wird die Kerze angezündet. Wer war schon einmal überrascht, weil jemand etwas Liebes getan hat?',
				ritual: 'ri-kerze-an'
			},
			{
				titel: 'Die Geschichte',
				minuten: 15,
				text: 'Die Leitung erzählt, wie Nikolaus nachts heimlich Goldsäckchen durchs Fenster einer armen Familie warf.'
			},
			{
				titel: 'Was ist im Sackerl?',
				minuten: 15,
				text: 'Im Nikolaus-Sackerl stecken Dinge, die man nur ertasten darf.',
				spiele: ['nikolaus-sackerl']
			},
			{
				titel: 'Heimlich Gutes tun',
				minuten: 10,
				text: 'Jedes Kind zieht einen Namen und wird für eine Woche heimlich Engerl für dieses Kind.',
				spiele: ['engerl-bengerl']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Jedes Kind darf leise die Kerze ausblasen helfen. Wer mag, sagt, was er oder sie als Engerl vorhat.',
				ritual: 'ri-kerze-aus'
			}
		]
	},
	{
		id: 'gs-fastenzeit-weniger',
		titel: 'Mit weniger auskommen',
		kurz: 'In der Fastenzeit ausprobieren, was man wirklich braucht',
		art: 'gruppenstunde',
		anlass: 'fastenzeit',
		ort: 'drinnen',
		alterVon: 9,
		alterBis: 13,
		dauer: 60,
		ziel: 'Die Kinder erleben, dass weniger manchmal mehr ist, und suchen sich einen kleinen Vorsatz für die Fastenzeit.',
		material: ['Kärtchen für die Vorsätze', 'Eine Schachtel für die Kärtchen'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Mit drei langsamen Atemzügen ankommen und den Tag kurz hinter sich lassen.',
				ritual: 'ri-atemzuege'
			},
			{
				titel: 'Ist weniger mehr?',
				minuten: 15,
				text: 'Spielerisch ausprobieren, wann weniger besser ist.',
				spiele: ['ist-weniger-mehr']
			},
			{
				titel: 'Die kleine Scholle',
				minuten: 15,
				text: 'Die Eisscholle wird immer kleiner, und trotzdem haben alle Platz, wenn sie zusammenhalten.',
				spiele: ['eisscholle']
			},
			{
				titel: 'Mein Vorsatz',
				minuten: 10,
				text: 'Jedes Kind schreibt auf ein Kärtchen, was es in der Fastenzeit weglässt oder anders macht. Die Kärtchen kommen in die Schachtel und werden zu Ostern wieder geöffnet.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Mit dem Daumen zeigt jedes Kind, wie ihm die Stunde gefallen hat.',
				ritual: 'ri-blitzlicht'
			}
		],
		varianten: [
			'Mit Älteren: gemeinsam einen Gruppenvorsatz finden, etwa Handys in der Stunde in die Kiste.'
		]
	},
	{
		id: 'gs-karwoche-weg',
		titel: 'Der Weg nach Ostern',
		kurz: 'Palmsonntag, Abendmahl und Karfreitag kindgerecht erleben',
		art: 'gruppenstunde',
		anlass: 'karwoche',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder lernen die Tage der Karwoche kennen und erleben, wie wichtig Freundschaft gerade in schweren Zeiten ist.',
		material: ['Ein Laib Brot', 'Palmzweige oder grüne Zweige'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis wird die Kerze angezündet; in der Mitte liegen Zweige und ein Brot.',
				ritual: 'ri-kerze-an'
			},
			{
				titel: 'Palmsonntag',
				minuten: 20,
				text: 'Szenen vom Einzug in Jerusalem und vom letzten Abendmahl werden ohne Worte vorgespielt und erraten.',
				spiele: ['bibel-pantomime']
			},
			{
				titel: 'Gründonnerstag',
				minuten: 15,
				text: 'Die Leitung bricht das Brot, alle teilen. Gespräch: Wann teile ich etwas mit anderen?'
			},
			{
				titel: 'Füreinander da',
				minuten: 10,
				text: 'Wie ein Spiegel ganz genau auf den anderen achten, so wie Freunde aufeinander achten.',
				spiele: ['spiegel']
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Die Leitung liest den Gedanken zur Karwoche vor.',
				ritual: 'im-karwoche'
			}
		],
		achtung: ['Beim Brot an Kinder mit Gluten-Unverträglichkeit denken.']
	},
	{
		id: 'gs-pfingsten-sprachen',
		titel: 'Alle verstehen sich',
		kurz: 'Pfingsten: Gottes Geist verbindet Menschen aller Sprachen',
		art: 'gruppenstunde',
		anlass: 'pfingsten',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder erleben, wie schwer Verständigung ohne gemeinsame Sprache ist, und hören, wie zu Pfingsten alle einander verstanden.',
		material: ['Rotes und gelbes Papier für Feuerzungen', 'Scheren und Kleber'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Mit dem Gruppenruf zeigen alle, dass sie heute Feuer und Flamme sind.',
				ritual: 'ri-gruppenruf'
			},
			{
				titel: 'Sprachenwirrwarr',
				minuten: 20,
				text: 'Eine Botschaft weitergeben, ganz ohne Wörter. Was kommt an?',
				spiele: ['sprachenwirrwarr']
			},
			{
				titel: 'Den Wind spüren',
				minuten: 15,
				text: 'Den Geist sieht man nicht, aber man spürt ihn wie den Wind. Federn über den Tisch pusten.',
				spiele: ['pfingst-wind']
			},
			{
				titel: 'Feuerzungen',
				minuten: 10,
				text: 'Jedes Kind bastelt eine Feuerzunge und schreibt darauf, wofür es Feuer und Flamme ist.'
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Die Feuerzungen kommen in die Mitte, die Leitung liest den Pfingstgedanken vor.',
				ritual: 'im-pfingsten'
			}
		]
	},
	{
		id: 'gs-muttertag-danke',
		titel: 'Danke, dass du für mich sorgst',
		kurz: 'Zum Muttertag an alle denken, die für uns da sind',
		art: 'basteln',
		anlass: 'muttertag',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 60,
		ziel: 'Die Kinder überlegen, wer für sie sorgt, und gestalten eine Dankeskarte für diese Person.',
		material: ['Karton für Karten', 'Buntstifte und Sticker', 'Getrocknete Blumen oder Blätter'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Wie geht es mir heute? Jedes Kind zeigt sein Wetter.',
				ritual: 'ri-wetterbericht'
			},
			{
				titel: 'Wer sorgt für mich?',
				minuten: 15,
				text: 'Im Kreis erzählen die Kinder, wer für sie kocht, tröstet und abholt. Das kann die Mama sein, aber auch Papa, Oma oder jemand anderer.'
			},
			{
				titel: 'Pizza zum Verschenken',
				minuten: 10,
				text: 'Eine Rückenmassage zum Üben, die man zu Hause verschenken kann.',
				spiele: ['pizza-ruecken']
			},
			{
				titel: 'Dankeskarte',
				minuten: 15,
				text: 'Jedes Kind gestaltet eine Karte für die Person, an die es gedacht hat.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Die Karten liegen in der Mitte, die Leitung liest den Dank vor.',
				ritual: 'im-muttertag'
			}
		],
		achtung: [
			'Nicht jedes Kind lebt mit seiner Mutter: offen von „jemand, der für dich sorgt“ sprechen.'
		]
	},
	{
		id: 'gs-endlich-ferien',
		titel: 'Endlich Ferien!',
		kurz: 'Eine bewegte Spielestunde im Freien zum Ferienbeginn',
		art: 'spielestunde',
		anlass: 'ferienbeginn',
		ort: 'draussen',
		alterVon: 7,
		alterBis: 12,
		dauer: 90,
		ziel: 'Das Jungscharjahr endet mit viel Bewegung, Wasser und einem ruhigen Moment für die Ferienwünsche.',
		material: ['Ein Handtuch je Kind', 'Wasser zum Trinken'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Jedes Kind legt einen Stock in die Mitte: Wir sind eine Gruppe, auch in den Ferien.',
				ritual: 'ri-stockkreis'
			},
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Fangen mit Rettungsreifen, damit alle in Schwung kommen.',
				spiele: ['rettungsreifen-fangen']
			},
			{
				titel: 'Wasser marsch',
				minuten: 20,
				text: 'Becher mit dem Wasserstrahl von der Flasche schießen.',
				spiele: ['spritzpistolen-zielschiessen']
			},
			{
				titel: 'Glucke und Habicht',
				minuten: 15,
				text: 'Noch einmal richtig laufen, dann wird es ruhiger.',
				spiele: ['glucke-und-habicht']
			},
			{
				titel: 'Ruhig werden',
				minuten: 15,
				text: 'Still sitzen und horchen, wie der Sommer klingt.',
				spiele: ['klang-landkarte']
			},
			{
				titel: 'Ferienwünsche',
				minuten: 15,
				text: 'Jedes Kind erzählt, worauf es sich in den Ferien freut. Zum Schluss steigen die guten Wünsche wie Funken auf.',
				ritual: 'ri-funken-zum-himmel'
			}
		],
		achtung: ['An heißen Tagen Schattenplatz, Sonnenschutz und Trinkpausen einplanen.']
	},
	{
		id: 'gs-advent-freude',
		titel: 'Freude, die ansteckt',
		kurz: 'Dritter Advent: Die rosa Kerze erinnert an die Freude',
		art: 'gruppenstunde',
		anlass: 'advent-3',
		ort: 'drinnen',
		alterVon: 7,
		alterBis: 11,
		dauer: 60,
		ziel: 'Die Kinder hören, warum am dritten Advent eine rosa Kerze brennt, und machen jemandem eine Freude.',
		material: ['Adventkranz mit rosa Kerze', 'Kleine Schachteln zum Verschenken'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Die rosa Kerze am Adventkranz wird angezündet. Was macht dir gerade Freude?',
				ritual: 'ri-kerze-an'
			},
			{
				titel: 'Luftballon-Freude',
				minuten: 10,
				text: 'Freude ist ansteckend, so wie gute Laune beim Tanzen.',
				spiele: ['luftballontanz']
			},
			{
				titel: 'Freude verpacken',
				minuten: 25,
				text: 'In der Staffel wird ein Geschenk verpackt. Danach packt jedes Kind eine kleine Freude für jemanden ein.',
				spiele: ['packerl-staffel']
			},
			{
				titel: 'Gaudete',
				minuten: 5,
				text: 'Die Leitung erzählt: „Gaudete“ heißt „Freut euch“. Bald ist Weihnachten.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Alle singen gemeinsam das Schlusslied.',
				ritual: 'ri-schlusslied'
			}
		]
	}
];
