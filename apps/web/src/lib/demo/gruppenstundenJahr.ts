/*
 * Gruppenstunden fürs ganze Jungscharjahr (Ausbau 13.12.2026, User: „mehr
 * passende Gruppenstunden für alle Jahreszeiten und Anlässe, dazu Spiele,
 * die wirklich zusammenpassen“).
 *
 * Eigene Texte. Themen und Aufbau angeregt durch die Jahreskreis-Seiten der
 * Katholischen Jungschar (jungschar.at, Diözesen Linz, Salzburg, Graz-Seckau)
 * und die Gruppenstunden-Vorlagen der Grundschulung: Ankommen, Einstieg ins
 * Thema, Spiel oder Gestalten, Abschluss mit Ritual. Die Adventwochen folgen
 * den Sonntagen im Lesejahr: wachsam sein, Weg bereiten (Johannes), Freude
 * (Gaudete, rosa Kerze), Maria und Josef unterwegs.
 *
 * Für jede Verknüpfung gilt `spielePruefen` (Alter ±1 Jahr, Ort, Dunkelheit,
 * Minuten der Phase). Material und Hinweise der Spiele kommen automatisch
 * dazu und stehen hier nicht noch einmal.
 */
import type { Gruppenstunde } from './gruppenstunden';

export const jahrGruppenstunden: Gruppenstunde[] = [
	/* ---------- Herbst ---------- */
	{
		id: 'sp-kennenlernen-drinnen',
		titel: 'Kennenlernen im Gruppenraum',
		kurz: 'Spielestunde für neue Gruppen: Namen, Gemeinsamkeiten, Lachen',
		art: 'spielestunde',
		anlass: 'jungscharstart',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 65,
		ziel: 'Alle kennen nach der Stunde die Namen und haben etwas entdeckt, das sie mit anderen verbindet.',
		material: ['Namensschilder und Stifte'],
		phasen: [
			{
				titel: 'Aufwärmen mit Namen',
				minuten: 10,
				text: 'Im Kreis Namen lernen, erst langsam, dann schneller.',
				spiele: ['namensball']
			},
			{
				titel: 'Was uns verbindet',
				minuten: 30,
				text: 'Herumgehen, fragen, Gemeinsamkeiten entdecken. Danach kurz erzählen, was überrascht hat.',
				spiele: ['freundschafts-bingo', 'gemeinsamkeiten-finden']
			},
			{
				titel: 'Bewegung',
				minuten: 10,
				text: 'Ein schnelles Spiel, bei dem die neuen Namen gleich gebraucht werden.',
				spiele: ['der-leere-platz']
			},
			{
				titel: 'Zum Schluss',
				minuten: 15,
				text: 'Jede und jeder erzählt drei Dinge über sich, eins davon stimmt nicht. Wer schon mag, fängt an.',
				spiele: ['zwei-wahrheiten-eine-luege']
			}
		],
		varianten: [
			'Bei sehr schüchternen Gruppen „Zwei Wahrheiten“ durch eine Runde „Ich mag …“ ersetzen.'
		]
	},
	{
		id: 'sp-kennenlernen-draussen',
		titel: 'Kennenlernen auf der Wiese',
		kurz: 'Erste Stunde im Freien mit Namen, Laufen und Kreisspiel',
		art: 'spielestunde',
		anlass: 'jungscharstart',
		ort: 'draussen',
		alterVon: 6,
		alterBis: 10,
		dauer: 60,
		ziel: 'Die Kinder lernen sich spielerisch kennen und erleben gleich: In der Jungschar ist Platz für alle.',
		material: ['Trinkwasser'],
		phasen: [
			{
				titel: 'Namen',
				minuten: 10,
				text: 'Eine Schlange bildet sich Name für Name.',
				spiele: ['namensschlange']
			},
			{
				titel: 'Gruppen finden',
				minuten: 10,
				text: 'Mit geschlossenen Augen die eigene Herde finden.',
				spiele: ['finde-deine-herde']
			},
			{
				titel: 'Laufen',
				minuten: 15,
				text: 'Fangen, bei dem die Kette immer länger wird: Am Ende sind alle zusammen.',
				spiele: ['kettenfangen']
			},
			{
				titel: 'Kreisspiel',
				minuten: 15,
				text: 'Ein bekanntes Spiel zum Mitmachen, auch für die Kleinsten.',
				spiele: ['plumpsack']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Im Kreis sitzen: Was war heute lustig? Worauf freust du dich in der Jungschar?'
			}
		]
	},
	{
		id: 'sp-herbst-draussen',
		titel: 'Herbstspiele im Freien',
		kurz: 'Laufen, sammeln, gestalten und werfen mit Herbstschätzen',
		art: 'spielestunde',
		anlass: 'herbst',
		ort: 'draussen',
		alterVon: 6,
		alterBis: 10,
		dauer: 60,
		ziel: 'Den Herbst mit allen Sinnen erleben: bunte Blätter, Kastanien, frische Luft.',
		material: ['Stoffsackerl zum Sammeln'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Jedes Kind hat einen Baum, auf Zuruf wird getauscht.',
				spiele: ['baeumchen-wechsel-dich']
			},
			{
				titel: 'Sammeln und legen',
				minuten: 25,
				text: 'Blätter, Beeren, Rinde nach Farben suchen und auf dem Boden ein Farbenbild legen.',
				spiele: ['natur-farbpalette']
			},
			{
				titel: 'Werfen',
				minuten: 15,
				text: 'Mit den gesammelten Kastanien Punkte sammeln.',
				spiele: ['kastanien-zielwurf']
			},
			{
				titel: 'Ausklang',
				minuten: 5,
				text: 'Jedes Kind nimmt einen Herbstschatz mit nach Hause.'
			}
		]
	},
	{
		id: 'gs-allerheiligen',
		titel: 'Menschen, die leuchten',
		kurz: 'Allerheiligen und Allerseelen: Vorbilder und Erinnerung',
		art: 'gruppenstunde',
		anlass: 'allerheiligen',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder entdecken Heilige als Menschen, die anderen Gutes getan haben, und denken an Menschen, die sie vermissen.',
		material: ['Bilder von Heiligen (z. B. Martin, Elisabeth, Franziskus)', 'Papier und Stifte'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis: Wer ist für dich ein Vorbild und warum?',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Wer war das?',
				minuten: 20,
				text: 'Heilige und ihre Geschichten als Paare finden, kurz erzählen, was sie Gutes getan haben.',
				spiele: ['namenspatron-memory']
			},
			{
				titel: 'Mein Licht',
				minuten: 20,
				text: 'Jedes Kind malt eine Kerze und schreibt hinein, womit es selbst für andere leuchten kann.'
			},
			{
				titel: 'Erinnern',
				minuten: 10,
				text: 'Wer mag, nennt einen Menschen, an den er oder sie in diesen Tagen denkt. Kurzes Gebet.'
			}
		],
		achtung: [
			'Beim Erinnern an Verstorbene nichts erzwingen; Trauer ernst nehmen und bei Bedarf mit den Eltern reden.'
		]
	},
	{
		id: 'gs-kinderrechte',
		titel: 'Kinder haben Rechte',
		kurz: 'Zum 20. November: Was jedes Kind braucht',
		art: 'gruppenstunde',
		anlass: 'kinderrechte',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 75,
		ziel: 'Die Kinder kennen einige Kinderrechte und erleben, dass ihre Meinung zählt.',
		material: [
			'Wunschkärtchen (z. B. Spielen, Schule, Handy, Essen, eigenes Zimmer)',
			'Plakat und dicke Stifte'
		],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Alle, auf die etwas zutrifft, wechseln den Platz.',
				spiele: ['alle-die']
			},
			{
				titel: 'Wünsche oder Rechte?',
				minuten: 15,
				text: 'Kärtchen in zwei Haufen sortieren: Was ist schön zu haben, was braucht jedes Kind auf der Welt?'
			},
			{
				titel: 'Niemand bleibt draußen',
				minuten: 20,
				text: 'Zwei Spiele, bei denen alle dabei bleiben. Danach kurz reden: Wie fühlt es sich an, ausgeschlossen zu sein?',
				spiele: ['reise-nach-jerusalem-gemeinsam', 'der-leere-platz']
			},
			{
				titel: 'Unser Plakat',
				minuten: 20,
				text: 'Die Gruppe gestaltet ein Plakat mit ihren wichtigsten Kinderrechten.'
			},
			{
				titel: 'Blitzlicht',
				minuten: 10,
				text: 'Jedes Kind sagt ein Recht, das ihm heute besonders wichtig geworden ist.'
			}
		],
		varianten: ['Das Plakat im Pfarrheim oder in der Kirche aufhängen.']
	},

	/* ---------- Advent und Weihnachten ---------- */
	{
		id: 'gs-advent-1',
		titel: 'Wach bleiben',
		kurz: '1. Adventwoche: das Warten beginnt, die erste Kerze brennt',
		art: 'gruppenstunde',
		anlass: 'advent-1',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 12,
		dauer: 70,
		ziel: 'Die Kinder erfahren, warum wir im Advent warten, und gestalten eine Wartekette bis Weihnachten.',
		material: ['Adventkranz', 'Bunte Papierstreifen', 'Kleber und Scheren'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Die erste Kerze am Adventkranz anzünden, jedes Kind sagt, worauf es sich freut.',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Gut aufpassen',
				minuten: 20,
				text: 'Wer wach ist, merkt mehr: zwei Spiele, bei denen genaues Hinschauen und Hinhören zählt.',
				spiele: ['spiegel', 'stille-post']
			},
			{
				titel: 'Wartekette',
				minuten: 30,
				text: 'Für jeden Tag bis Weihnachten ein Kettenglied kleben, auf manche eine kleine gute Tat schreiben. Jeden Tag wird eins abgerissen.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Ein Adventlied singen, kurzer Ausblick auf die nächste Woche.'
			}
		]
	},
	{
		id: 'gs-advent-2',
		titel: 'Den Weg bereiten',
		kurz: '2. Adventwoche: Johannes, Hindernisse und Barbarazweige',
		art: 'gruppenstunde',
		anlass: 'advent-2',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder überlegen, was ihnen im Weg steht, helfen einander durch einen Parcours und stellen Barbarazweige ein.',
		material: ['Adventkranz', 'Kirschzweige', 'Vase mit Wasser', 'Gartenschere (nur Leitung)'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Zwei Kerzen anzünden und das Licht im Kreis weitergeben.',
				spiele: ['licht-weitergeben']
			},
			{
				titel: 'Johannes ruft',
				minuten: 10,
				text: 'Kurz erzählen: Johannes sagt, macht den Weg frei. Was steht bei mir im Weg (Streit, Ärger, Faulheit)?'
			},
			{
				titel: 'Sicher durch den Weg',
				minuten: 20,
				text: 'Zu zweit: Eine Person führt die andere mit geschlossenen Augen durch den Parcours.',
				spiele: ['vertrauens-parcours']
			},
			{
				titel: 'Barbarazweige',
				minuten: 15,
				text: 'Am 4. Dezember ist Barbara: Zweige anschneiden und ins Wasser stellen. Wenn sie zu Weihnachten blühen, bringt das Glück.'
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Jedes Kind nimmt sich etwas vor, das es diese Woche „aus dem Weg räumt“.'
			}
		]
	},
	{
		id: 'gs-advent-3',
		titel: 'Freut euch!',
		kurz: '3. Adventwoche: die rosa Kerze, Spiele und Freude schenken',
		art: 'gruppenstunde',
		anlass: 'advent-3',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 12,
		dauer: 75,
		ziel: 'Der dritte Adventsonntag heißt „Gaudete“, freut euch. Die Kinder spielen fröhlich und verzieren Kekse, die sie verschenken.',
		material: [
			'Adventkranz mit rosa Kerze',
			'Kekse zum Verzieren',
			'Zuckerguss und Streusel',
			'Sackerl und Bänder'
		],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Die rosa Kerze anzünden: Bald ist Weihnachten!',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Freude in Bewegung',
				minuten: 25,
				text: 'Zwei lustige Spiele, bei denen alle mitmachen.',
				spiele: ['schwungtuch-popcorn', 'pferderennen']
			},
			{
				titel: 'Freude schenken',
				minuten: 30,
				text: 'Kekse verzieren und verpacken. Jedes Kind überlegt, wem es damit eine Freude macht.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Lied oder kurzes Gebet: Wofür bin ich heute dankbar?'
			}
		],
		achtung: ['Vorher nach Allergien und Unverträglichkeiten fragen (Gluten, Nüsse).']
	},
	{
		id: 'gs-advent-4',
		titel: 'Maria und Josef unterwegs',
		kurz: '4. Adventwoche: Herbergssuche und ein Platz für alle',
		art: 'gruppenstunde',
		anlass: 'advent-4',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 12,
		dauer: 60,
		ziel: 'Die Kinder erleben die Herbergssuche nach und überlegen, wie sie anderen einen Platz geben können.',
		material: ['Adventkranz', 'Tücher zum Verkleiden'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Alle vier Kerzen anzünden, das Licht geht von Hand zu Hand.',
				spiele: ['licht-weitergeben']
			},
			{
				titel: 'Kein Platz?',
				minuten: 15,
				text: 'Maria und Josef klopfen an drei Türen. Kinder spielen Wirtsleute, die erst abweisen und zuletzt den Stall anbieten.'
			},
			{
				titel: 'Ein Platz für alle',
				minuten: 15,
				text: 'Ein Spiel, bei dem ein freier Platz immer schnell besetzt werden muss.',
				spiele: ['der-leere-platz']
			},
			{
				titel: 'Stall bauen',
				minuten: 15,
				text: 'Aus Decken und Sesseln gemeinsam einen Stall bauen, in dem alle Platz haben.',
				spiele: ['hoehle-bauen']
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Im Stall sitzen und ein Weihnachtslied singen.'
			}
		]
	},
	{
		id: 'gs-weihnachtsfeier',
		titel: 'Weihnachtsfeier der Gruppe',
		kurz: 'Letzte Stunde vor Weihnachten mit Spielen, Krippenspiel und Punsch',
		art: 'gruppenstunde',
		anlass: 'weihnachten',
		ort: 'drinnen',
		alterVon: 7,
		alterBis: 12,
		dauer: 90,
		ziel: 'Gemeinsam feiern, die Weihnachtsgeschichte spielen und das Jungscharjahr bis hierher genießen.',
		material: ['Kinderpunsch und Becher', 'Kekse', 'Tischdecke und Kerzen'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Raum ist geschmückt, Licht wird weitergegeben.',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Spiele',
				minuten: 25,
				text: 'Zwei Spiele mit viel Lachen.',
				spiele: ['reise-nach-jerusalem-gemeinsam', 'schuhsalat']
			},
			{
				titel: 'Krippenspiel',
				minuten: 30,
				text: 'Rollen verteilen, kurz proben und dann vorspielen.',
				spiele: ['krippenspiel-im-schnellgang']
			},
			{
				titel: 'Feiern',
				minuten: 20,
				text: 'Punsch und Kekse am Tisch, jedes Kind erzählt, was es zu Weihnachten vorhat.'
			},
			{
				titel: 'Segen',
				minuten: 5,
				text: 'Kurzer Weihnachtssegen, schöne Feiertage wünschen.'
			}
		],
		achtung: ['Bei Keksen und Punsch nach Allergien fragen.']
	},
	{
		id: 'ba-adventkranz',
		titel: 'Kleiner Adventkranz',
		kurz: 'Ein Adventkranz für zu Hause aus Zweigen und Naturmaterial',
		art: 'basteln',
		anlass: 'advent-1',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 14,
		dauer: 60,
		ziel: 'Jedes Kind bindet einen kleinen Kranz und weiß, wofür die vier Kerzen stehen.',
		material: [
			'Strohrömer oder Kranzrohlinge (klein)',
			'Tannenzweige',
			'Bindedraht',
			'Vier Teelichter oder LED-Kerzen je Kind',
			'Zapfen, Zimtstangen, Bänder'
		],
		phasen: [
			{
				titel: 'Einstimmen',
				minuten: 10,
				text: 'Erzählen, warum es vier Kerzen sind: vier Wochen Warten auf Weihnachten.'
			},
			{
				titel: 'Binden',
				minuten: 40,
				text: 'Zweige in Büscheln mit Draht um den Rohling binden, dann schmücken und Kerzen aufsetzen.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Alle Kränze in die Mitte stellen, eine Kerze gemeinsam anzünden.'
			}
		],
		achtung: ['Echte Kerzen nur mit Aufsicht; für Jüngere LED-Kerzen nehmen.']
	},

	/* ---------- Winter ---------- */
	{
		id: 'sp-schnee',
		titel: 'Spaß im Schnee',
		kurz: 'Wenn Schnee liegt: Fangen, Spuren lesen und Figuren bauen',
		art: 'spielestunde',
		anlass: 'winter',
		ort: 'draussen',
		alterVon: 7,
		alterBis: 12,
		dauer: 80,
		ziel: 'Den Winter draußen genießen und dabei warm bleiben.',
		material: ['Warmer Tee in Thermoskannen', 'Ersatzhandschuhe'],
		phasen: [
			{
				titel: 'Warm werden',
				minuten: 15,
				text: 'Fangen mit wachsender Kette bringt alle schnell in Bewegung.',
				spiele: ['kettenfangen']
			},
			{
				titel: 'Spuren lesen',
				minuten: 30,
				text: 'Spuren im Schnee legen und verfolgen.',
				spiele: ['spuren-im-schnee']
			},
			{
				titel: 'Bauen',
				minuten: 30,
				text: 'In Gruppen Schneefiguren bauen, zum Schluss gibt es eine kleine Ausstellung.',
				spiele: ['schneefiguren']
			},
			{
				titel: 'Aufwärmen',
				minuten: 5,
				text: 'Drinnen oder unter dem Vordach Tee trinken.'
			}
		],
		achtung: ['Vorher Eltern bitten, warme Kleidung und Wechselsachen mitzugeben.']
	},
	{
		id: 'sp-sturm-drinnen',
		titel: 'Wenn es draußen stürmt',
		kurz: 'Winter-Spielestunde drinnen: Schneeballschlacht, Eisschollen, Regen',
		art: 'spielestunde',
		anlass: 'winter',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 11,
		dauer: 60,
		ziel: 'Auch bei Sturm und Kälte drinnen toben und zur Ruhe kommen.',
		material: ['Kakao zum Ausklang'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 10,
				text: 'Papierschneebälle fliegen durch den Raum.',
				spiele: ['frau-holles-schneeballschlacht']
			},
			{
				titel: 'Bewegung',
				minuten: 25,
				text: 'Zwei Spiele, bei denen alle zusammenhalten müssen.',
				spiele: ['eisscholle', 'inselspringen']
			},
			{
				titel: 'Leise werden',
				minuten: 15,
				text: 'Erst gemeinsam ein Gewitter machen, dann ein ruhiges Spiel.',
				spiele: ['regen-machen', 'stille-post']
			},
			{
				titel: 'Ausklang',
				minuten: 10,
				text: 'Kakao trinken und vom schönsten Schneetag erzählen.'
			}
		]
	},
	{
		id: 'sp-kaelte',
		titel: 'Warm werden bei Kälte',
		kurz: 'Kurze, bewegte Spiele für kalte Tage draußen',
		art: 'spielestunde',
		anlass: 'winter',
		ort: 'draussen',
		alterVon: 7,
		alterBis: 12,
		dauer: 65,
		ziel: 'Viel Bewegung, kurze Wartezeiten, damit niemandem kalt wird.',
		material: ['Warmer Tee'],
		phasen: [
			{
				titel: 'Fangen',
				minuten: 15,
				text: 'Der Drache jagt seinen eigenen Schwanz.',
				spiele: ['drachenschwanz']
			},
			{
				titel: 'Laufen',
				minuten: 20,
				text: 'Hase und Jäger quer über den Platz.',
				spiele: ['hase-und-jaeger']
			},
			{
				titel: 'Kraft',
				minuten: 15,
				text: 'Zwei Teams ziehen am Seil, danach wird gewechselt.',
				spiele: ['tauziehen']
			},
			{
				titel: 'Noch einmal laufen',
				minuten: 10,
				text: 'Auf Zuruf schnell reagieren: Wer zuletzt in Sicherheit ist, sagt das nächste Kommando.',
				spiele: ['feuer-wasser-blitz']
			},
			{
				titel: 'Tee',
				minuten: 5,
				text: 'Gemeinsam Tee trinken.'
			}
		]
	},
	{
		id: 'gs-waerme-teilen',
		titel: 'Wärme teilen',
		kurz: 'Winter: Wem ist kalt, und wie können wir wärmen?',
		art: 'gruppenstunde',
		anlass: 'winter',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 70,
		ziel: 'Die Kinder denken an Menschen, denen im Winter kalt ist, und erleben, wie gut Zusammenhalt wärmt.',
		material: ['Tonpapier in warmen Farben', 'Scheren und Stifte'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis: Was wärmt dich, wenn dir kalt ist?',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Schneegestöber',
				minuten: 10,
				text: 'Papierschneebälle fliegen, danach ist allen warm.',
				spiele: ['frau-holles-schneeballschlacht']
			},
			{
				titel: 'Wem ist kalt?',
				minuten: 15,
				text: 'Gespräch: Menschen ohne Wohnung, alte Menschen allein, Kinder in armen Ländern. Was brauchen sie?'
			},
			{
				titel: 'Wärmende Handschuhe',
				minuten: 20,
				text: 'Handschuhe aus Papier ausschneiden und gute Wünsche hineinschreiben, z. B. für ein Seniorenheim oder die Caritas.'
			},
			{
				titel: 'Netz der Wärme',
				minuten: 15,
				text: 'Ein Wollknäuel wandert im Kreis, jedes Kind sagt, wem es diesen Winter etwas Gutes tun will.',
				spiele: ['wollknaeuel-netz']
			}
		]
	},
	{
		id: 'ba-schneeflocken',
		titel: 'Schneeflocken fürs Fenster',
		kurz: 'Sechseckige Schneeflocken aus Papier falten und schneiden',
		art: 'basteln',
		anlass: 'winter',
		ort: 'drinnen',
		alterVon: 7,
		alterBis: 14,
		dauer: 45,
		ziel: 'Die Kinder entdecken, dass jede Schneeflocke anders ist, und schmücken die Fenster.',
		material: ['Weißes Papier (rund oder quadratisch)', 'Scheren', 'Klebestreifen'],
		phasen: [
			{
				titel: 'Staunen',
				minuten: 5,
				text: 'Bilder echter Schneeflocken zeigen: Jede hat sechs Arme, keine ist gleich.'
			},
			{
				titel: 'Falten und schneiden',
				minuten: 30,
				text: 'Papier zum Dreieck falten, dann in Drittel, Muster einschneiden und vorsichtig aufklappen.'
			},
			{
				titel: 'Fenster schmücken',
				minuten: 10,
				text: 'Alle Flocken zusammen ans Fenster kleben.'
			}
		]
	},

	/* ---------- Fastenzeit und Ostern ---------- */
	{
		id: 'gs-palmsonntag',
		titel: 'Palmbuschen und Brot teilen',
		kurz: 'Palmsonntag und Karwoche: binden, erzählen, teilen',
		art: 'gruppenstunde',
		anlass: 'karwoche',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 80,
		ziel: 'Die Kinder binden einen Palmbuschen für die Palmweihe und erleben das Teilen beim letzten Abendmahl nach.',
		material: [
			'Buchsbaum oder andere Zweige',
			'Palmkätzchen',
			'Bunte Bänder und Bindedraht',
			'Ein großes Brot'
		],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis: Was passiert in der Woche vor Ostern?',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Palmbuschen binden',
				minuten: 30,
				text: 'Zweige zu einem Strauß binden, mit Bändern schmücken. Am Sonntag zur Palmweihe mitnehmen.'
			},
			{
				titel: 'Geschichten spielen',
				minuten: 20,
				text: 'Szenen vom Einzug in Jerusalem bis zum Abendmahl pantomimisch darstellen.',
				spiele: ['bibel-pantomime']
			},
			{
				titel: 'Brot teilen',
				minuten: 15,
				text: 'Ein Brot wird gebrochen und weitergereicht, jede und jeder gibt dem Nachbarn ein Stück.'
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Einladung zur Palmweihe am Sonntag.'
			}
		],
		achtung: ['Vorher nach Unverträglichkeiten beim Brot fragen.']
	},

	/* ---------- Frühling und Pfingsten ---------- */
	{
		id: 'gs-fruehling',
		titel: 'Alles wird grün',
		kurz: 'Frühling draußen entdecken und Kresse säen',
		art: 'gruppenstunde',
		anlass: 'fruehling',
		ort: 'beides',
		alterVon: 6,
		alterBis: 10,
		dauer: 75,
		ziel: 'Die Kinder entdecken den Frühling mit allen Sinnen und säen etwas, das sie wachsen sehen.',
		material: ['Eierkartons', 'Erde', 'Kressesamen', 'Sprühflasche mit Wasser'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Ein Spiel mit Farben: Grün heißt laufen, Rot heißt stehen.',
				spiele: ['ampelspiel']
			},
			{
				titel: 'Frühling suchen',
				minuten: 30,
				text: 'Draußen Zeichen des Frühlings suchen und abhaken.',
				spiele: ['natur-bingo']
			},
			{
				titel: 'Säen',
				minuten: 25,
				text: 'Erde in die Eierkartons füllen, Kresse säen und befeuchten. In einer Woche kann man sie essen.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Was hast du heute Neues entdeckt?'
			}
		]
	},
	{
		id: 'gs-schoepfung',
		titel: 'Gottes bunte Schöpfung',
		kurz: 'Draußen staunen, Farben sammeln und Danke sagen',
		art: 'gruppenstunde',
		anlass: 'fruehling',
		ort: 'draussen',
		alterVon: 8,
		alterBis: 12,
		dauer: 75,
		ziel: 'Die Kinder nehmen die Natur bewusst wahr und überlegen, wie sie auf sie achten können.',
		material: ['Sitzunterlagen'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Eine Minute ganz still sein: Was höre ich alles?'
			},
			{
				titel: 'Mein Baum',
				minuten: 20,
				text: 'Mit verbundenen Augen einen Baum ertasten und später wiederfinden.',
				spiele: ['meinen-baum-finden']
			},
			{
				titel: 'Farben der Schöpfung',
				minuten: 20,
				text: 'Naturfarben sammeln und gemeinsam ein Bild legen.',
				spiele: ['natur-farbpalette']
			},
			{
				titel: 'Danke-Kreis',
				minuten: 15,
				text: 'Jedes Kind sagt, wofür in der Natur es Danke sagen möchte, und eine Sache, die es für die Umwelt tun kann.'
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Den Platz so verlassen, wie wir ihn gefunden haben.'
			}
		]
	},
	{
		id: 'gs-muttertag',
		titel: 'Danke sagen',
		kurz: 'Zum Mutter- oder Vatertag: spüren, raten, ein Geschenk basteln',
		art: 'gruppenstunde',
		anlass: 'muttertag',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 60,
		ziel: 'Die Kinder überlegen, wer für sie sorgt, und gestalten ein kleines Danke-Geschenk.',
		material: ['Kleine Tontöpfe', 'Acrylfarben und Pinsel', 'Samen oder kleine Pflanzen', 'Erde'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Alle, die heute schon jemandem geholfen haben, wechseln den Platz …',
				spiele: ['alle-die']
			},
			{
				titel: 'Fühlen und erkennen',
				minuten: 15,
				text: 'Wer uns gut kennt, erkennt uns auch ohne hinzuschauen: ein Spiel mit den Händen.',
				spiele: ['tast-memory']
			},
			{
				titel: 'Geschenk gestalten',
				minuten: 30,
				text: 'Topf bemalen, bepflanzen und ein Danke-Kärtchen dazustecken.'
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Wer mag, sagt, wem er das Geschenk gibt.'
			}
		],
		achtung: [
			'Nicht jedes Kind lebt mit Mutter und Vater: offen von „Menschen, die für dich sorgen“ sprechen.'
		]
	},

	/* ---------- Sommer und Jahresabschluss ---------- */
	{
		id: 'gs-ferienbeginn',
		titel: 'Tschüss, Jungscharjahr!',
		kurz: 'Letzte Stunde vor den Ferien: zurückschauen, spielen, Segen',
		art: 'gruppenstunde',
		anlass: 'ferienbeginn',
		ort: 'beides',
		alterVon: 7,
		alterBis: 12,
		dauer: 90,
		ziel: 'Das Jahr gemeinsam abschließen, Erinnerungen teilen und gesegnet in den Sommer gehen.',
		material: ['Fotos vom Jungscharjahr', 'Saft und Knabbereien', 'Handtücher'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Fotos vom Jahr liegen in der Mitte, alle schauen und erzählen.'
			},
			{
				titel: 'Weißt du noch?',
				minuten: 15,
				text: 'Gemeinsam eine Geschichte vom Jungscharjahr erzählen, jeder Satz von jemand anderem.',
				spiele: ['rundumgeschichte']
			},
			{
				titel: 'Wasserspaß',
				minuten: 30,
				text: 'Draußen zwei Wasserspiele, bei Regen drinnen das Schwungtuch.',
				spiele: ['wasserstaffel-schwamm', 'schwungtuch-popcorn']
			},
			{
				titel: 'Segen für den Sommer',
				minuten: 20,
				text: 'Bänder mit guten Wünschen beschriften und einander umbinden.',
				spiele: ['segensbaender']
			},
			{
				titel: 'Fest',
				minuten: 15,
				text: 'Saft und Knabbereien, Verabschiedung bis zum Herbst.'
			}
		]
	},
	{
		id: 'gs-lagerfeuer',
		titel: 'Lagerfeuerabend',
		kurz: 'Im Lager: Dämmerung, Feuer, Geschichten und Sterne',
		art: 'gruppenstunde',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 9,
		alterBis: 14,
		dauer: 100,
		ziel: 'Ein Abend, an den sich alle erinnern: gemeinsam ins Dunkel spielen und am Feuer zur Ruhe kommen.',
		material: [
			'Feuerholz und Anzünder',
			'Kübel mit Wasser zum Löschen',
			'Decken zum Sitzen',
			'Liederbücher'
		],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Am Feuerplatz treffen, Regeln rund ums Feuer besprechen.'
			},
			{
				titel: 'In der Dämmerung',
				minuten: 30,
				text: 'Ein Suchspiel, solange es langsam dunkel wird.',
				spiele: ['gluehwuermchen']
			},
			{
				titel: 'Am Feuer',
				minuten: 20,
				text: 'Feuer anzünden, Lieder singen, eine Geschichte hören.',
				spiele: ['lagerfeuer-geschichte']
			},
			{
				titel: 'Sterne',
				minuten: 30,
				text: 'Auf den Decken liegen und Sternbilder suchen.',
				spiele: ['sternbilder-raten']
			},
			{
				titel: 'Abendlied',
				minuten: 10,
				text: 'Gemeinsames Abendlied, Feuer löschen, leise zurück zu den Zelten.'
			}
		],
		achtung: ['Feuer nur an erlaubten Plätzen und nie unbeaufsichtigt lassen.']
	},
	{
		id: 'sp-gelaende',
		titel: 'Geländespiel-Nachmittag',
		kurz: 'Aufwärmen, Anschleichen und Fahnenraub für Größere',
		art: 'spielestunde',
		anlass: 'sommer',
		ort: 'draussen',
		alterVon: 9,
		alterBis: 14,
		dauer: 90,
		ziel: 'Ein großes Spiel im Gelände, bei dem Taktik und Zusammenhalt zählen.',
		material: ['Erste-Hilfe-Tasche', 'Trinkwasser'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 10,
				text: 'Ein schnelles Fangspiel zu zweit.',
				spiele: ['eisbaer-und-robbe']
			},
			{
				titel: 'Üben',
				minuten: 25,
				text: 'Leise anschleichen üben, so wie später im großen Spiel.',
				spiele: ['anschleichen']
			},
			{
				titel: 'Das große Spiel',
				minuten: 45,
				text: 'Zwei Teams, zwei Fahnen. Vorher Grenzen des Spielfelds abgehen.',
				spiele: ['fahnenraub']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Wie war die Taktik? Was hat das Team stark gemacht?'
			}
		],
		achtung: ['Spielfeldgrenzen klar zeigen und ein Signal zum Abbrechen ausmachen.']
	},
	{
		id: 'ba-sonnenfaenger',
		titel: 'Sonnenfänger',
		kurz: 'Bunte Fensterbilder, die in der Sonne leuchten',
		art: 'basteln',
		anlass: 'sommer',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 12,
		dauer: 45,
		ziel: 'Jedes Kind gestaltet ein leuchtendes Bild für sein Fenster.',
		material: [
			'Klebefolie (durchsichtig)',
			'Seidenpapier in vielen Farben',
			'Tonpapier für den Rahmen',
			'Scheren'
		],
		phasen: [
			{
				titel: 'Rahmen',
				minuten: 10,
				text: 'Aus Tonpapier eine Form schneiden (Sonne, Fisch, Blume).'
			},
			{
				titel: 'Bekleben',
				minuten: 30,
				text: 'Folie in den Rahmen kleben und mit Seidenpapierstücken füllen, zweite Folie drüber.'
			},
			{
				titel: 'Aufhängen',
				minuten: 5,
				text: 'Gemeinsam ans Fenster halten und schauen, wie die Farben leuchten.'
			}
		]
	},

	/* ---------- Jederzeit ---------- */
	{
		id: 'sp-regentag',
		titel: 'Regentag-Spielestunde',
		kurz: 'Drinnen toben, bauen und raten, wenn draußen nichts geht',
		art: 'spielestunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 70,
		ziel: 'Eine abwechslungsreiche Stunde ohne Vorbereitung im Freien: Bewegung, Kooperation, Ruhe.',
		material: [],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 10,
				text: 'Ein Spiel, bei dem sich alles schnell verändert.',
				spiele: ['change-it']
			},
			{
				titel: 'Bewegung',
				minuten: 20,
				text: 'Wer seinen Namen hört, muss schnell sein.',
				spiele: ['zeitungsklatschen']
			},
			{
				titel: 'Gemeinsam bauen',
				minuten: 20,
				text: 'Becher nur mit Schnüren stapeln: klappt nur, wenn alle zusammenarbeiten.',
				spiele: ['becherturm-mit-schnueren']
			},
			{
				titel: 'Raten',
				minuten: 15,
				text: 'Welches Tier bin ich? Nur mit Ja-Nein-Fragen.',
				spiele: ['tiere-wer-bin-ich']
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Welches Spiel spielen wir nächstes Mal wieder?'
			}
		]
	},
	{
		id: 'sp-kooperation',
		titel: 'Nur gemeinsam',
		kurz: 'Kooperationsaufgaben für Ältere mit Auswertung',
		art: 'spielestunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 10,
		alterBis: 14,
		dauer: 80,
		ziel: 'Die Gruppe erlebt, dass sie Aufgaben nur gemeinsam schafft, und redet darüber, was geholfen hat.',
		material: ['Plakat für die Auswertung'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 10,
				text: 'Ein Knoten aus Händen, der sich lösen muss.',
				spiele: ['gordischer-knoten']
			},
			{
				titel: 'Aufgabe 1',
				minuten: 20,
				text: 'Alle müssen durch das Netz, ohne es zu berühren.',
				spiele: ['spinnennetz']
			},
			{
				titel: 'Aufgabe 2',
				minuten: 25,
				text: 'Der höchste Turm aus wenig Material.',
				spiele: ['spaghetti-turm']
			},
			{
				titel: 'Aufgabe 3',
				minuten: 15,
				text: 'Die Eisscholle wird immer kleiner.',
				spiele: ['eisscholle']
			},
			{
				titel: 'Auswertung',
				minuten: 10,
				text: 'Was hat gut geklappt? Wer hatte gute Ideen? Was machen wir nächstes Mal anders?'
			}
		]
	},
	{
		id: 'sp-ruhig',
		titel: 'Eine ruhige Stunde',
		kurz: 'Zum Durchatmen: hören, schmecken, malen',
		art: 'spielestunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 12,
		dauer: 70,
		ziel: 'Nach einer wilden Zeit zur Ruhe kommen und die Sinne schärfen.',
		material: ['Kissen oder Decken'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Im Kreis: Wie geht es mir gerade?',
				spiele: ['licht-im-kreis']
			},
			{
				titel: 'Lauschen',
				minuten: 10,
				text: 'Gemeinsam einen Regenschauer mit den Händen machen.',
				spiele: ['regen-machen']
			},
			{
				titel: 'Schmecken',
				minuten: 20,
				text: 'Mit geschlossenen Augen kosten und raten.',
				spiele: ['schmeck-kim']
			},
			{
				titel: 'Malen zur Musik',
				minuten: 20,
				text: 'Ruhige Musik hören und malen, was sie erzählt.',
				spiele: ['musikmalerei']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Bilder anschauen, ohne zu bewerten.'
			}
		]
	},
	{
		id: 'gs-maerchenland',
		titel: 'Im Märchenland',
		kurz: 'Märchen verdreht: zusammen erfinden, spielen, lachen',
		art: 'gruppenstunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 8,
		alterBis: 12,
		dauer: 65,
		ziel: 'Gemeinschaft erleben, indem die Gruppe ein Märchen ganz neu erfindet.',
		material: ['Einige Verkleidungsstücke (Krone, Umhang, Hut)'],
		phasen: [
			{
				titel: 'Eintauchen',
				minuten: 10,
				text: 'Die Leitung erzählt: Ein Zauber hat uns ins Märchenland gebracht. Erstes Spiel am Hexenhaus.',
				spiele: ['knusper-knusper-knaeuschen']
			},
			{
				titel: 'Märchen verdreht',
				minuten: 30,
				text: 'Kleingruppen ziehen Figuren und Orte und erfinden ein neues Märchen, dann wird vorgespielt.',
				spiele: ['maerchen-verdreht']
			},
			{
				titel: 'Bei Frau Holle',
				minuten: 15,
				text: 'Die Betten werden geschüttelt, es schneit Papierbälle.',
				spiele: ['frau-holles-schneeballschlacht']
			},
			{
				titel: 'Zurück',
				minuten: 10,
				text: 'Der Zauber endet. Welches Märchen hat euch am besten gefallen?'
			}
		]
	},
	{
		id: 'gs-safari',
		titel: 'Auf Safari',
		kurz: 'Tiere entdecken, nachahmen und erraten',
		art: 'gruppenstunde',
		anlass: 'ganzjaehrig',
		ort: 'beides',
		alterVon: 6,
		alterBis: 10,
		dauer: 55,
		ziel: 'Die Kinder gehen auf Expedition und lernen Tiere spielerisch kennen.',
		material: ['Ferngläser aus Klopapierrollen', 'Tierbilder'],
		phasen: [
			{
				titel: 'Aufbruch',
				minuten: 10,
				text: 'Wir gehen auf Löwenjagd! Alle machen die Bewegungen mit.',
				spiele: ['loewenjagd']
			},
			{
				titel: 'Tierstaffel',
				minuten: 20,
				text: 'Wie bewegt sich ein Frosch, ein Krebs, ein Elefant?',
				spiele: ['tierstaffel']
			},
			{
				titel: 'Im Tierstall',
				minuten: 15,
				text: 'Tiere am Geräusch erkennen.',
				spiele: ['im-tierstall']
			},
			{
				titel: 'Heimkehr',
				minuten: 10,
				text: 'Jedes Kind sagt, welches Tier es am liebsten wäre und warum.'
			}
		]
	},
	{
		id: 'gs-forscher',
		titel: 'Forschertag',
		kurz: 'Schätzen, tüfteln, Eier sicher landen lassen',
		art: 'gruppenstunde',
		anlass: 'ganzjaehrig',
		ort: 'beides',
		alterVon: 9,
		alterBis: 13,
		dauer: 80,
		ziel: 'Die Kinder probieren aus, scheitern, verbessern und präsentieren ihre Erfindung.',
		material: ['Laborkittel oder alte Hemden (zum Verkleiden)'],
		phasen: [
			{
				titel: 'Forscherblick',
				minuten: 15,
				text: 'Wie viele Bohnen sind im Glas? Wer schätzt am besten?',
				spiele: ['schaetz-mal']
			},
			{
				titel: 'Das Experiment',
				minuten: 45,
				text: 'In Teams eine Hülle bauen, damit ein rohes Ei einen Sturz übersteht.',
				spiele: ['eierfall']
			},
			{
				titel: 'Pressekonferenz',
				minuten: 15,
				text: 'Jedes Team stellt seine Erfindung als Expertinnen und Experten vor.',
				spiele: ['experten-interview']
			},
			{
				titel: 'Abschluss',
				minuten: 5,
				text: 'Was haben wir aus den Fehlversuchen gelernt?'
			}
		]
	},
	{
		id: 'gs-freundschaft',
		titel: 'Echte Freunde',
		kurz: 'Was Freundschaft ausmacht: Vertrauen, Gemeinsamkeiten, Komplimente',
		art: 'gruppenstunde',
		anlass: 'ganzjaehrig',
		ort: 'drinnen',
		alterVon: 9,
		alterBis: 12,
		dauer: 85,
		ziel: 'Die Kinder überlegen, was eine gute Freundin, einen guten Freund ausmacht, und stärken die Gruppe.',
		material: ['Knüpfgarn in vielen Farben', 'Klebeband zum Befestigen'],
		phasen: [
			{
				titel: 'Ankommen',
				minuten: 10,
				text: 'Alle, die … wechseln den Platz: diesmal mit Fragen zu Freundschaft.',
				spiele: ['alle-die']
			},
			{
				titel: 'Gemeinsamkeiten',
				minuten: 15,
				text: 'Wer hat das gleiche Lieblingsessen, Haustier, Hobby?',
				spiele: ['freundschafts-bingo']
			},
			{
				titel: 'Vertrauen',
				minuten: 20,
				text: 'Zu zweit durch den Parcours: Der Freund oder die Freundin führt.',
				spiele: ['vertrauens-parcours']
			},
			{
				titel: 'Freundschaftsbänder',
				minuten: 25,
				text: 'Einfache Bänder knüpfen und einem anderen Kind aus der Gruppe schenken.'
			},
			{
				titel: 'Komplimente',
				minuten: 15,
				text: 'Jedes Kind bekommt nette Sätze auf den Rücken geschrieben.',
				spiele: ['komplimentedusche']
			}
		]
	},
	/* ---------- Spielestunden zu Festen ---------- */
	{
		id: 'sp-erntedank',
		titel: 'Erntedank-Spielestunde',
		kurz: 'Riechen, schmecken, handeln: Spiele rund um Obst und Gemüse',
		art: 'spielestunde',
		anlass: 'erntedank',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 70,
		ziel: 'Die Kinder erleben spielerisch, wie viel Gutes auf unseren Tisch kommt.',
		material: [],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Jedes Kind ist eine Obstsorte, auf Zuruf wird getauscht.',
				spiele: ['obstsalat']
			},
			{
				titel: 'Gut hinschauen',
				minuten: 15,
				text: 'Früchte und Gemüse liegen unter einem Tuch: Was fehlt?',
				spiele: ['erntedank-kim']
			},
			{
				titel: 'Auf dem Markt',
				minuten: 30,
				text: 'Ein Marktstand wird aufgebaut, es wird verkauft, getauscht und verschenkt.',
				spiele: ['erntedank-marktstand']
			},
			{
				titel: 'Danke',
				minuten: 10,
				text: 'Im Kreis sagt jedes Kind, wofür es heute Danke sagt.'
			}
		]
	},
	{
		id: 'sp-fasching',
		titel: 'Faschingsparty',
		kurz: 'Verkleidet tanzen, Ballon spielen und Krapfen essen',
		art: 'spielestunde',
		anlass: 'fasching',
		ort: 'drinnen',
		alterVon: 6,
		alterBis: 10,
		dauer: 60,
		ziel: 'Ausgelassen feiern, bei dem alle Kostüme gesehen werden und niemand ausscheidet.',
		material: ['Musik zum Tanzen', 'Krapfen oder anderes Faschingsgebäck'],
		phasen: [
			{
				titel: 'Kostümparade',
				minuten: 5,
				text: 'Jedes Kind zeigt kurz sein Kostüm, alle klatschen.'
			},
			{
				titel: 'Zug fahren',
				minuten: 15,
				text: 'Der Faschingsexpress fährt durch den Raum und sammelt alle ein.',
				spiele: ['faschingsexpress']
			},
			{
				titel: 'Tanzen',
				minuten: 10,
				text: 'Wenn die Musik stoppt, erstarren alle in ihrer Kostümfigur.',
				spiele: ['stopptanz']
			},
			{
				titel: 'Ballon',
				minuten: 20,
				text: 'Luftballons dürfen nicht den Boden berühren.',
				spiele: ['ballon-volleyball']
			},
			{
				titel: 'Krapfen',
				minuten: 10,
				text: 'Gemeinsam essen und das lustigste Kostüm feiern, ohne Wertung.'
			}
		],
		achtung: ['Bei Gebäck nach Allergien fragen.']
	},
	{
		id: 'sp-ostern-draussen',
		titel: 'Osterspiele im Garten',
		kurz: 'Eierlauf, Sackhüpfen und eine Oster-Staffel',
		art: 'spielestunde',
		anlass: 'ostern',
		ort: 'draussen',
		alterVon: 6,
		alterBis: 10,
		dauer: 70,
		ziel: 'Die Osterfreude draußen mit klassischen Spielen feiern.',
		material: ['Trinkwasser'],
		phasen: [
			{
				titel: 'Aufwärmen',
				minuten: 15,
				text: 'Wer schafft es mit dem Ei auf dem Löffel bis ins Ziel?',
				spiele: ['eierlauf']
			},
			{
				titel: 'Oster-Staffel',
				minuten: 30,
				text: 'In Teams Stationen rund um die Ostergeschichte laufen.',
				spiele: ['osterspaziergang-staffel']
			},
			{
				titel: 'Hüpfen',
				minuten: 15,
				text: 'Wie Osterhasen im Sack über die Wiese.',
				spiele: ['sackhuepfen']
			},
			{
				titel: 'Abschluss',
				minuten: 10,
				text: 'Im Kreis: Was bedeutet Ostern für dich? Kurzes Segenswort.'
			}
		]
	},
	{
		id: 'sp-nachtspiele',
		titel: 'Nachtspiele im Lager',
		kurz: 'Leuchtstäbe suchen, morsen und eine Nachtwanderung mit allen Sinnen',
		art: 'spielestunde',
		anlass: 'lager',
		ort: 'draussen',
		abends: true,
		alterVon: 9,
		alterBis: 13,
		dauer: 120,
		ziel: 'Die Dunkelheit als Abenteuer erleben, ohne Angst und mit viel Zusammenhalt.',
		material: ['Erste-Hilfe-Tasche', 'Warme Jacken'],
		phasen: [
			{
				titel: 'Erste Suche',
				minuten: 20,
				text: 'Leuchtstäbe sind rund um den Lagerplatz versteckt.',
				spiele: ['leuchtstab-suche']
			},
			{
				titel: 'Nachrichten senden',
				minuten: 30,
				text: 'Zwei Gruppen schicken sich mit Taschenlampen Botschaften.',
				spiele: ['taschenlampen-morsen']
			},
			{
				titel: 'Nachtwanderung',
				minuten: 60,
				text: 'Langsam und leise unterwegs: hören, riechen, tasten.',
				spiele: ['nachtwanderung-sinne']
			},
			{
				titel: 'Ausklang',
				minuten: 10,
				text: 'Zurück am Platz: Was war das Spannendste heute Nacht?'
			}
		],
		achtung: ['Vorher zählen und nachher wieder: alle da? Eine Leitung geht vorne, eine hinten.']
	}
];
