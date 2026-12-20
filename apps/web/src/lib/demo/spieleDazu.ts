import type { Spiel } from './spiele';

/*
 * Ausbau der Spielesammlung (20.12.2026): Klassiker für Feste und Lager,
 * Wurf- und Ballspiele, Geländespiele, Spiele am Bach, ruhige Abschlüsse
 * und Musik. Bekannte Gruppenspiele, die noch fehlten; alle Beschreibungen
 * in eigenen Worten im festen Aufbau (Kurzsatz, Ablauf in Schritten,
 * Material, Varianten, Darauf achten).
 */
export const spieleDazu: Spiel[] = [
	// Feste und Klassiker
	{
		id: 'blinde-kuh',
		titel: 'Blinde Kuh',
		kurz: 'Mit verbundenen Augen die anderen finden und erraten',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '6–15 Kinder',
		material: ['Ein Tuch zum Augenverbinden'],
		ablauf:
			'Ein Kind bekommt die Augen verbunden und wird dreimal im Kreis gedreht. Die anderen bewegen sich leise im abgesteckten Feld und rufen ab und zu „Muh“. Wen die blinde Kuh berührt, bleibt stehen und wird abgetastet. Errät die Kuh den Namen, wird getauscht.',
		varianten: [
			'Sitzend im Kreis: Die Kuh geht in der Mitte herum und setzt sich auf einen Schoß.',
			'Mit Glocke: Ein Kind trägt eine Glocke, die Kuh folgt dem Klang.'
		],
		achtung: ['Feld ohne Stolperfallen wählen, Tische und Kanten wegräumen.'],
		tempo: 'mittel'
	},
	{
		id: 'topfschlagen',
		titel: 'Topfschlagen',
		kurz: 'Mit Kochlöffel und verbundenen Augen den Topf finden',
		alterVon: 4,
		alterBis: 9,
		ort: 'beides',
		dauer: 15,
		gruppe: '5–15 Kinder',
		material: ['Ein alter Topf', 'Ein Kochlöffel', 'Ein Tuch', 'Eine kleine Überraschung'],
		ablauf:
			'Unter dem Topf liegt eine kleine Überraschung. Ein Kind kriecht mit verbundenen Augen auf allen vieren und klopft mit dem Löffel auf den Boden. Die anderen helfen mit „heiß“ und „kalt“. Wer den Topf trifft, darf die Überraschung behalten und den Topf neu verstecken.',
		varianten: ['Mit Zeitlimit von einer Minute, damit alle drankommen.'],
		achtung: ['Bei Süßigkeiten an Allergien denken, sonst Sticker oder Murmeln nehmen.'],
		tempo: 'mittel'
	},
	{
		id: 'zeitungstanz',
		titel: 'Zeitungstanz',
		kurz: 'Zu zweit auf einer Zeitung tanzen, die immer kleiner wird',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '8–24 Kinder, paarweise',
		material: ['Eine Doppelseite Zeitung je Paar', 'Musik'],
		ablauf:
			'Jedes Paar bekommt eine Zeitung auf den Boden. Solange Musik läuft, tanzen alle frei im Raum. Hört die Musik auf, stellt sich jedes Paar auf seine Zeitung. Danach wird die Zeitung einmal gefaltet. Welches Paar passt am Schluss noch auf das kleinste Stück?',
		varianten: [
			'Ohne Ausscheiden: Wer danebensteht, macht einfach weiter.',
			'Alle zusammen auf immer weniger Zeitungen (Kooperation).'
		],
		achtung: ['Nur auf rutschfestem Boden, Zeitung auf Fliesen rutscht leicht.'],
		tempo: 'bewegt'
	},
	{
		id: 'schokolade-wuerfeln',
		titel: 'Schokolade auspacken',
		kurz: 'Wer eine Sechs würfelt, packt mit Handschuhen Schokolade aus',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '5–12 Kinder im Kreis',
		material: [
			'Eine Tafel Schokolade, mehrfach in Zeitung gewickelt',
			'Mütze, Schal und dicke Handschuhe',
			'Messer und Gabel',
			'Ein Würfel'
		],
		ablauf:
			'Der Würfel geht im Kreis. Wer eine Sechs würfelt, zieht Mütze, Schal und Handschuhe an und versucht, die Schokolade mit Messer und Gabel auszupacken und ein Stück zu essen. Sobald die nächste Person eine Sechs hat, wird gewechselt.',
		varianten: ['Mit zwei Würfeln geht es schneller: Pasch zählt.'],
		achtung: [
			'Nach Allergien fragen (Milch, Nüsse) und eine passende Schokolade wählen.',
			'Stumpfes Messer verwenden.'
		],
		motiv: 'sessel',
		tempo: 'mittel'
	},
	{
		id: 'luftballontanz',
		titel: 'Luftballontanz',
		kurz: 'Zu zweit einen Ballon zwischen den Stirnen halten',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder, paarweise',
		material: ['Ein Luftballon je Paar', 'Musik'],
		ablauf:
			'Die Paare klemmen einen Ballon zwischen die Stirnen und tanzen zur Musik, ohne die Hände zu benutzen. Die Leitung ruft neue Stellen aus: Rücken, Schulter, Bauch. Fällt der Ballon, hebt das Paar ihn auf und macht weiter.',
		varianten: ['Zu dritt oder zu viert eine Kette aus Ballons bilden.'],
		achtung: ['Geplatzte Ballonreste sofort aufsammeln, kleine Kinder können sie verschlucken.'],
		tempo: 'bewegt'
	},
	{
		id: 'mumien-wickeln',
		titel: 'Mumien wickeln',
		kurz: 'Ein Teamkind schnell und schön in Klopapier wickeln',
		alterVon: 6,
		alterBis: 13,
		ort: 'drinnen',
		dauer: 15,
		gruppe: 'Teams zu 3–5',
		material: ['Eine Rolle Klopapier je Team', 'Eine Uhr'],
		ablauf:
			'Jedes Team wählt eine Mumie. Auf das Startzeichen wickeln die anderen sie in drei Minuten so gut ein, wie es geht. Das Gesicht bleibt frei. Zum Schluss stellt jede Mumie sich vor, und alle küren die schönste.',
		varianten: ['Im Fasching: Kostüme aus Krepppapier statt Klopapier.'],
		achtung: ['Nase und Mund immer frei lassen.', 'Papier danach in den Müll oder zum Basteln.'],
		tempo: 'mittel'
	},
	{
		id: 'was-ist-anders',
		titel: 'Was ist anders?',
		kurz: 'Ein Kind verändert drei Dinge an sich, die anderen raten',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '6–20 Kinder',
		material: [],
		ablauf:
			'Ein Kind stellt sich vor die Gruppe, alle schauen es eine halbe Minute genau an. Dann geht es kurz hinaus und verändert drei Dinge, zum Beispiel einen Ärmel hochkrempeln oder die Uhr an die andere Hand. Wer zurückkommt, wird gemustert: Was ist anders?',
		varianten: ['Zu zweit im Paar: Rücken an Rücken drehen, verändern, wieder umdrehen.'],
		tempo: 'ruhig'
	},
	{
		id: 'geburtstagsreihe',
		titel: 'Geburtstagsreihe',
		kurz: 'Ohne zu reden nach Geburtstag aufstellen',
		alterVon: 8,
		alterBis: 16,
		ort: 'beides',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Optional eine Bank oder ein Seil zum Draufstehen'],
		ablauf:
			'Alle stellen sich in eine Reihe. Ohne ein Wort zu sagen ordnet sich die Gruppe nach Geburtstag, vom Jänner bis zum Dezember. Zeichen mit den Fingern sind erlaubt. Zum Schluss sagt jede Person ihr Datum, und alle sehen, ob es stimmt.',
		varianten: [
			'Auf einer Bank: Niemand darf den Boden berühren.',
			'Nach Schuhgröße, Hausnummer oder dem Anfangsbuchstaben des Vornamens.'
		],
		tempo: 'mittel'
	},
	{
		id: 'zettelhut',
		titel: 'Zettelhut',
		kurz: 'Begriffe erklären, mit einem Wort sagen, dann vorspielen',
		alterVon: 10,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 40,
		gruppe: 'Zwei Teams, 6–20 Personen',
		material: ['Zettel und Stifte', 'Ein Hut oder eine Schüssel', 'Eine Uhr'],
		ablauf:
			'Jede Person schreibt drei Begriffe auf Zettel, alle kommen in den Hut. In der ersten Runde erklärt eine Person ihrem Team so viele Begriffe wie möglich in einer Minute. In der zweiten Runde sind es dieselben Zettel, aber nur ein Wort ist erlaubt. In der dritten Runde wird nur noch vorgespielt. Jeder erratene Zettel bringt einen Punkt.',
		varianten: ['Mit einer vierten Runde: nur ein Geräusch.'],
		motiv: 'karten',
		tempo: 'ruhig'
	},
	{
		id: 'gefuehle-pantomime',
		titel: 'Gefühle-Pantomime',
		kurz: 'Gefühle ohne Worte zeigen und erraten',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Kärtchen mit Gefühlen (froh, wütend, müde, stolz, ängstlich …)'],
		ablauf:
			'Ein Kind zieht ein Kärtchen und zeigt das Gefühl nur mit Gesicht und Körper. Die anderen raten. Danach erzählt, wer mag, wann er sich zuletzt so gefühlt hat.',
		varianten: ['Alle gleichzeitig: Die Leitung ruft ein Gefühl, alle gehen so durch den Raum.'],
		tempo: 'ruhig'
	},
	{
		id: 'lebendes-leiterspiel',
		titel: 'Lebendes Leiterspiel',
		kurz: 'Brettspiel in Groß, die Kinder sind die Spielfiguren',
		alterVon: 6,
		alterBis: 12,
		ort: 'beides',
		dauer: 30,
		gruppe: '4–6 Teams',
		material: [
			'30 Felder aus Kreide, Zeitung oder Teppichfliesen',
			'Ein großer Würfel aus Schaumstoff oder Karton',
			'Aufgabenkärtchen'
		],
		ablauf:
			'Auf dem Boden liegt ein großer Weg mit 30 Feldern. Jedes Team schickt eine Figur los und würfelt reihum. Auf Leiterfeldern geht es nach vorn, auf Rutschfeldern zurück. Auf Aufgabenfeldern löst das Team eine kleine Aufgabe, zum Beispiel ein Lied summen oder zehn Hampelmänner. Wer zuerst im Ziel ist, gewinnt.',
		varianten: ['Mit Wissensfragen aus der letzten Gruppenstunde auf den Aufgabenfeldern.'],
		tempo: 'mittel'
	},
	{
		id: 'quiz-leiter',
		titel: 'Quiz-Leiter',
		kurz: 'Quiz mit Fragen in fünf Schwierigkeitsstufen',
		alterVon: 9,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 30,
		gruppe: '3–5 Teams',
		material: ['Eine Tafel mit fünf Themen und je fünf Stufen', 'Vorbereitete Fragen'],
		ablauf:
			'Auf der Tafel stehen fünf Themen, zum Beispiel Jungschar, Natur, Musik, Kirchenjahr und Allerlei, mit je fünf Fragen von leicht bis schwer. Das Team am Zug wählt Thema und Stufe. Ist die Antwort richtig, gibt es so viele Punkte wie die Stufe. Sonst darf das nächste Team antworten.',
		varianten: ['Mit Joker: Einmal pro Spiel darf ein Team die Leitung um einen Tipp bitten.'],
		motiv: 'karten',
		tempo: 'ruhig'
	},

	// Wurf- und Ballspiele
	{
		id: 'garten-sauber',
		titel: 'Garten sauber halten',
		kurz: 'Bälle so schnell wie möglich ins andere Feld werfen',
		alterVon: 6,
		alterBis: 14,
		ort: 'beides',
		dauer: 10,
		gruppe: 'Zwei Teams, 10–30 Kinder',
		material: ['Viele weiche Bälle oder Zeitungsknäuel', 'Eine Mittellinie (Bank, Seil)'],
		ablauf:
			'Zwei Teams stehen in je einer Feldhälfte, die Bälle liegen verteilt. Auf das Startzeichen werfen alle die Bälle in die andere Hälfte, um den eigenen Garten sauber zu halten. Nach zwei Minuten ruft die Leitung „Stopp“. Das Team mit weniger Bällen im Garten gewinnt die Runde.',
		varianten: ['Im Winter mit Zeitungsknäueln drinnen, im Sommer mit nassen Schwämmen.'],
		achtung: ['Nur weiche Bälle, nach dem Stopp wird nicht mehr geworfen.'],
		tempo: 'bewegt'
	},
	{
		id: 'zeitungshockey',
		titel: 'Zeitungshockey',
		kurz: 'Hockey mit Schlägern aus Zeitung und einem Papierknäuel',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 20,
		gruppe: 'Zwei Teams, 8–20 Kinder',
		material: [
			'Zeitungen und Klebeband für die Schläger',
			'Ein Papierknäuel',
			'Zwei Tore (Sessel)'
		],
		ablauf:
			'Alle rollen eine Zeitung fest zusammen und kleben sie zu einem Schläger. Gespielt wird wie beim Hockey: Der Papierknäuel wird nur mit dem Schläger bewegt, Hände sind tabu. Schläger bleiben unter Kniehöhe. Nach jedem Tor beginnt das andere Team in der Mitte.',
		varianten: ['Mit Luftballon statt Knäuel: langsamer, gut für Jüngere.'],
		achtung: ['Schläger nicht über Kniehöhe heben, sonst gibt es einen Freischlag.'],
		tempo: 'bewegt'
	},
	{
		id: 'krebsfussball',
		titel: 'Krebsfußball',
		kurz: 'Fußball im Krebsgang mit einem großen, leichten Ball',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: 'Zwei Teams, 8–20 Kinder',
		material: ['Ein großer, leichter Ball', 'Zwei Tore'],
		ablauf:
			'Alle gehen in den Krebsgang: Hände und Füße am Boden, Bauch nach oben. So wird Fußball gespielt. Der Po darf kurz den Boden berühren, aber nicht beim Schießen. Wer müde ist, setzt sich kurz an den Rand und kommt wieder.',
		varianten: ['Mit zwei Bällen gleichzeitig, wenn es zu ruhig wird.'],
		achtung: ['Kurze Runden von drei Minuten, der Krebsgang ist anstrengend für die Arme.'],
		tempo: 'bewegt'
	},
	{
		id: 'dosenwerfen',
		titel: 'Dosenwerfen',
		kurz: 'Einen Dosenturm mit drei Würfen abräumen',
		alterVon: 5,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: 'Beliebig, als Station am Fest',
		material: ['Zehn leere Dosen oder Becher', 'Drei Sockenbälle', 'Ein Tisch'],
		ablauf:
			'Die Dosen stehen als Pyramide auf dem Tisch. Jedes Kind hat drei Würfe aus einer festen Entfernung. Gezählt werden die Dosen, die vom Tisch fallen. Jüngere dürfen näher heran.',
		varianten: [
			'Dosen bemalen und Punkte daraufschreiben.',
			'Im Team: Wer räumt gemeinsam in neun Würfen alles ab?'
		],
		achtung: ['Dosen ohne scharfe Kanten, am besten Plastikbecher.'],
		tempo: 'mittel'
	},
	{
		id: 'flaschenkegeln',
		titel: 'Flaschenkegeln',
		kurz: 'Kegeln mit Wasserflaschen und einem Ball',
		alterVon: 5,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: '4–20 Kinder',
		material: ['Neun Plastikflaschen, etwas Sand oder Wasser darin', 'Ein Ball'],
		ablauf:
			'Die Flaschen stehen als Dreieck am Ende einer Bahn. Jedes Kind rollt den Ball zweimal. Umgefallene Flaschen zählen Punkte, nach zwei Würfen werden alle wieder aufgestellt.',
		varianten: ['Rückwärts durch die Beine rollen oder mit der schwächeren Hand.'],
		tempo: 'mittel'
	},
	{
		id: 'ringewerfen',
		titel: 'Ringewerfen',
		kurz: 'Ringe über Stäbe oder Flaschen werfen',
		alterVon: 4,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: 'Beliebig, als Station',
		material: ['Ringe aus Seil, Karton oder Gummi', 'Stäbe im Boden oder Flaschen'],
		ablauf:
			'Die Stäbe stehen in verschiedenen Entfernungen, je weiter weg, desto mehr Punkte. Jedes Kind wirft fünf Ringe. Wer einen Ring über einen Stab bringt, bekommt die Punkte dieses Stabs.',
		varianten: ['Ringe aus Papptellern mit ausgeschnittener Mitte basteln.'],
		tempo: 'mittel'
	},
	{
		id: 'gummistiefel-weitwurf',
		titel: 'Gummistiefel-Weitwurf',
		kurz: 'Einen alten Gummistiefel so weit wie möglich werfen',
		alterVon: 7,
		alterBis: 16,
		ort: 'draussen',
		dauer: 20,
		gruppe: 'Beliebig',
		material: ['Ein alter Gummistiefel', 'Maßband oder Schnur zum Markieren'],
		ablauf:
			'Hinter einer Linie wirft jedes Kind den Stiefel, wie es will: von unten, im Kreis gedreht oder über die Schulter. Die Weite wird mit einem Stöckchen markiert. Jeder hat drei Würfe, der beste zählt.',
		varianten: ['Zielwurf: Der Stiefel soll in einem Reifen landen.'],
		achtung: ['Wurfrichtung frei halten, alle anderen stehen seitlich hinter der Linie.'],
		tempo: 'mittel'
	},
	{
		id: 'frisbee-golf',
		titel: 'Frisbee-Golf',
		kurz: 'Mit möglichst wenigen Würfen von Ziel zu Ziel',
		alterVon: 8,
		alterBis: 99,
		ort: 'draussen',
		dauer: 45,
		gruppe: 'Gruppen zu 3–5',
		material: [
			'Eine Frisbeescheibe je Gruppe',
			'Ziele (Bäume, Kübel, Reifen)',
			'Zettel für Punkte'
		],
		ablauf:
			'Auf der Wiese gibt es acht Ziele, etwa einen Baum oder einen Kübel. Jede Gruppe startet an einem anderen Ziel. Wer wirft, zählt seine Würfe bis zum Treffer. Geworfen wird immer dort, wo die Scheibe liegt. Nach allen Zielen gewinnt, wer die wenigsten Würfe hat.',
		varianten: ['Mit Papptellern statt Frisbee drinnen im Pfarrsaal.'],
		achtung: ['Nicht auf Menschen werfen, vor jedem Wurf laut „Achtung“ rufen.'],
		tempo: 'mittel'
	},
	{
		id: 'ultimate-sanft',
		titel: 'Frisbee-Endzone',
		kurz: 'Scheibe ohne Laufen zupassen und in der Endzone fangen',
		alterVon: 10,
		alterBis: 99,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Zwei Teams, 8–20 Personen',
		material: ['Eine Frisbeescheibe', 'Markierungen für zwei Endzonen'],
		ablauf:
			'Jedes Team will die Scheibe in der gegnerischen Endzone fangen. Wer die Scheibe hat, darf nicht laufen, nur einen Sternschritt machen und muss sie innerhalb von zehn Sekunden weitergeben. Fällt die Scheibe zu Boden oder wird sie abgefangen, wechselt der Besitz. Berühren ist nicht erlaubt.',
		varianten: ['Mit einem weichen Ball für Jüngere.'],
		achtung: ['Kein Körperkontakt, Abstand von einer Armlänge zur Person mit der Scheibe.'],
		tempo: 'bewegt'
	},
	{
		id: 'grosses-springseil',
		titel: 'Großes Springseil',
		kurz: 'Gemeinsam durch ein langes Schwungseil springen',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 15,
		gruppe: '6–20 Kinder',
		material: ['Ein langes Seil (5–8 m)'],
		ablauf:
			'Zwei Personen schwingen das Seil gleichmäßig. Die anderen laufen nacheinander hinein, springen einmal und laufen hinaus. Danach versuchen zwei gleichzeitig, dann drei. Wie viele schafft die Gruppe zusammen?',
		varianten: ['Mit Reim: Bei jedem Sprung ein Wort, beim letzten Wort hinaus.'],
		tempo: 'bewegt'
	},

	// Fangen und Bewegung
	{
		id: 'weisser-hai',
		titel: 'Wer hat Angst vorm weißen Hai?',
		kurz: 'Über das Meer laufen, ohne vom Hai gefangen zu werden',
		alterVon: 5,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–30 Kinder',
		material: ['Zwei Linien am Rand des Feldes'],
		ablauf:
			'Der Hai steht in der Mitte, alle anderen an einer Seite. Der Hai ruft: „Wer hat Angst vorm weißen Hai?“ Alle rufen „Niemand!“ und laufen ans andere Ufer. Wen der Hai abschlägt, wird ebenfalls zum Hai. Wer zuletzt übrig bleibt, beginnt die neue Runde.',
		varianten: ['Die Haie dürfen nur auf einem Bein hüpfen.'],
		tempo: 'bewegt'
	},
	{
		id: 'fuchs-im-huehnerstall',
		titel: 'Fuchs im Hühnerstall',
		kurz: 'Hühner retten sich in den Stall, bevor der Fuchs sie fängt',
		alterVon: 5,
		alterBis: 10,
		ort: 'beides',
		dauer: 15,
		gruppe: '8–25 Kinder',
		material: ['Ein Reifen oder Kreis als Stall'],
		ablauf:
			'Die Hühner picken frei im Feld herum. Ruft die Bäuerin „Der Fuchs kommt!“, laufen alle in den Stall. Wer draußen gefangen wird, hilft ab jetzt dem Fuchs. Im Stall ist man sicher, aber nur für drei Atemzüge.',
		varianten: ['Mehrere kleine Ställe aus Reifen, in jedem haben nur drei Hühner Platz.'],
		tempo: 'bewegt'
	},
	{
		id: 'linienfangen',
		titel: 'Linienfangen',
		kurz: 'Fangen, bei dem alle nur auf Linien laufen dürfen',
		alterVon: 7,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '8–30 Kinder',
		material: ['Ein Turnsaal mit Linien oder Kreidelinien'],
		ablauf:
			'Alle, auch die Fänger, dürfen sich nur auf den Linien am Boden bewegen. Wer abgeschlagen wird, setzt sich an der Stelle hin und wird zur Sperre: Dort kommt niemand mehr vorbei. Nach drei Minuten gibt es neue Fänger.',
		varianten: ['Abgeschlagene werden befreit, wenn jemand sie abklatscht.'],
		tempo: 'bewegt'
	},
	{
		id: 'dreibeinlauf',
		titel: 'Dreibeinlauf',
		kurz: 'Zu zweit mit zusammengebundenen Beinen ins Ziel',
		alterVon: 7,
		alterBis: 16,
		ort: 'draussen',
		dauer: 15,
		gruppe: '8–30 Kinder, paarweise',
		material: ['Ein Tuch oder breites Band je Paar'],
		ablauf:
			'Zwei Kinder stehen nebeneinander, ihre inneren Knöchel werden locker zusammengebunden. Auf das Startzeichen laufen alle Paare zu einer Markierung und zurück. Ein Tipp: gemeinsam laut „innen, außen“ zählen.',
		varianten: ['Zu dritt mit zwei Bändern, wer traut sich?'],
		achtung: ['Nur auf weicher Wiese, Band locker binden und nie um das Knie.'],
		tempo: 'bewegt'
	},
	{
		id: 'schubkarrenrennen',
		titel: 'Schubkarrenrennen',
		kurz: 'Ein Kind läuft auf den Händen, das andere hält die Beine',
		alterVon: 8,
		alterBis: 14,
		ort: 'draussen',
		dauer: 10,
		gruppe: '8–30 Kinder, paarweise',
		material: ['Markierungen für Start und Ziel'],
		ablauf:
			'Ein Kind stützt sich auf die Hände, das andere hält es an den Oberschenkeln. So geht es zur Markierung, dort wird getauscht und zurückgelaufen. Nicht das Tempo zählt, sondern dass beide gut ankommen.',
		varianten: ['Als Staffel: Jedes Paar läuft einmal, dann ist das nächste dran.'],
		achtung: [
			'An den Oberschenkeln halten, nicht an den Füßen, und nur so schnell wie das vordere Kind.'
		],
		tempo: 'bewegt'
	},
	{
		id: 'wascheleinen-staffel',
		titel: 'Wäscheleinen-Staffel',
		kurz: 'Kleidungsstücke im Team aufhängen und wieder abnehmen',
		alterVon: 5,
		alterBis: 12,
		ort: 'draussen',
		dauer: 15,
		gruppe: '2–4 Teams',
		material: ['Eine Wäscheleine je Team', 'Je zehn Kleidungsstücke', 'Wäscheklammern'],
		ablauf:
			'Am anderen Ende der Wiese hängt für jedes Team eine Leine. Nacheinander läuft jedes Kind mit einem Kleidungsstück hin und hängt es mit zwei Klammern auf. Wenn alles hängt, wird alles wieder abgenommen und zurückgebracht.',
		varianten: ['Paare: Ein Socken darf nur neben seinem Partner hängen.'],
		tempo: 'bewegt'
	},
	{
		id: 'loeffel-staffel',
		titel: 'Löffel-Staffel',
		kurz: 'Einen Tischtennisball auf dem Löffel durch den Parcours tragen',
		alterVon: 5,
		alterBis: 12,
		ort: 'beides',
		dauer: 15,
		gruppe: '2–4 Teams',
		material: ['Ein Esslöffel je Team', 'Ein Tischtennisball oder eine Kartoffel je Team'],
		ablauf:
			'Jedes Kind trägt den Ball auf dem Löffel um eine Markierung und zurück und übergibt Löffel und Ball. Fällt der Ball herunter, geht es an der Stelle weiter, wo er heruntergefallen ist.',
		varianten: ['Den Löffel im Mund halten (je Kind ein eigener Löffel).'],
		tempo: 'bewegt'
	},
	{
		id: 'ballon-ruecken',
		titel: 'Ballon Rücken an Rücken',
		kurz: 'Einen Ballon zu zweit zwischen den Rücken transportieren',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: 'Teams zu 4–8, paarweise',
		material: ['Ein Luftballon je Team', 'Markierungen'],
		ablauf:
			'Zwei Kinder klemmen den Ballon zwischen ihre Rücken, die Arme sind verschränkt. So bringen sie ihn zur Markierung und zurück, wo das nächste Paar übernimmt. Fällt der Ballon, beginnen sie dort wieder, wo er gefallen ist.',
		varianten: ['Seitlich zwischen den Schultern oder zwischen den Knien.'],
		achtung: ['Ballonreste gleich aufsammeln.'],
		tempo: 'bewegt'
	},

	// Kooperation und Teamgeist
	{
		id: 'pustefussball',
		titel: 'Pustefußball',
		kurz: 'Einen Wattebausch mit Strohhalmen ins Tor pusten',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 15,
		gruppe: 'Zwei Teams zu 2–4 am Tisch',
		material: ['Ein Wattebausch', 'Ein Strohhalm je Kind', 'Ein Tisch mit Rand aus Büchern'],
		ablauf:
			'Auf dem Tisch ist ein kleines Feld mit zwei Toren aufgebaut. Alle knien rund um den Tisch und pusten mit dem Strohhalm, Hände bleiben hinter dem Rücken. Fällt der Wattebausch vom Tisch, wird er in der Mitte neu eingeworfen.',
		varianten: ['Mit Tischtennisball und ohne Strohhalm für Ältere.'],
		achtung: ['Jedes Kind hat seinen eigenen Strohhalm, mit Namen beschriftet.'],
		tempo: 'mittel'
	},
	{
		id: 'strohhalm-transport',
		titel: 'Strohhalm-Transport',
		kurz: 'Papierschnipsel mit dem Strohhalm ansaugen und umsetzen',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: '2–4 Teams',
		material: ['Strohhalme', 'Kleine Papierschnipsel oder Erbsen', 'Zwei Schüsseln je Team'],
		ablauf:
			'Jedes Kind saugt mit dem Strohhalm ein Papierstück an und trägt es zur Schüssel des Teams. Wer es fallen lässt, saugt es neu an. Nach drei Minuten wird gezählt.',
		varianten: ['Nach Farben sortieren: Jede Farbe kommt in ein eigenes Gefäß.'],
		achtung: ['Keine Erbsen bei Kindern unter sechs Jahren, nur Papier.'],
		tempo: 'mittel'
	},
	{
		id: 'gruppen-puzzle',
		titel: 'Gruppen-Puzzle',
		kurz: 'Puzzleteile sind in der Gruppe verteilt, nur zusammen geht es',
		alterVon: 7,
		alterBis: 16,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–24 Kinder',
		material: ['Ein großes Bild oder Plakat, in so viele Teile geschnitten, wie Kinder da sind'],
		ablauf:
			'Jedes Kind bekommt ein Teil. Ohne die Teile herzuzeigen, beschreiben sich alle gegenseitig, was darauf zu sehen ist, und suchen die Nachbarn. Erst wenn eine Gruppe sicher ist, legt sie die Teile zusammen. Zum Schluss liegt das ganze Bild in der Mitte.',
		varianten: ['Mehrere Bilder gemischt: So entstehen gleich die Gruppen für das nächste Spiel.'],
		tempo: 'mittel'
	},
	{
		id: 'jenga-fragen',
		titel: 'Wackelturm mit Fragen',
		kurz: 'Holzturm abbauen und die Frage auf dem Stein beantworten',
		alterVon: 9,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 25,
		gruppe: '4–10 Personen',
		material: ['Ein Holzturm-Spiel', 'Fragen auf den Steinen (Klebezettel)'],
		ablauf:
			'Wer dran ist, zieht vorsichtig einen Stein und legt ihn oben drauf. Auf jedem Stein steht eine Frage, etwa „Was war dein schönster Lagertag?“. Die Person beantwortet sie oder gibt sie weiter. Fällt der Turm, wird gemeinsam neu aufgebaut.',
		varianten: ['Zum Lagerende mit Rückblick-Fragen, zum Jahresbeginn mit Wünschen.'],
		tempo: 'ruhig'
	},
	{
		id: 'riesen-mikado',
		titel: 'Riesen-Mikado',
		kurz: 'Mikado mit langen Stäben, im Team gespielt',
		alterVon: 7,
		alterBis: 99,
		ort: 'draussen',
		dauer: 20,
		gruppe: '2–4 Teams',
		material: ['20 bis 30 gerade Äste oder Bambusstäbe, etwa 1 m lang'],
		ablauf:
			'Ein Kind lässt alle Stäbe zugleich fallen. Reihum versucht ein Team, einen Stab aufzuheben, ohne einen anderen zu bewegen. Gelingt es, darf das Team weitermachen. Wackelt etwas, ist das nächste Team dran. Am Schluss zählen die Stäbe.',
		varianten: ['Ein gefärbter Stab zählt fünf Punkte.'],
		achtung: ['Stäbe ohne Splitter, nicht werfen, mit Abstand zum Gesicht.'],
		tempo: 'ruhig'
	},
	{
		id: 'eis-schatz',
		titel: 'Eis-Schatz',
		kurz: 'Kleine Schätze aus einem Eisblock befreien',
		alterVon: 5,
		alterBis: 12,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Teams zu 3–6',
		material: [
			'Eisblöcke mit eingefrorenen Murmeln oder Figuren (am Vortag im Kübel)',
			'Becher, Löffel, lauwarmes Wasser, Salz'
		],
		ablauf:
			'Jedes Team bekommt einen Eisblock. Mit dem, was auf dem Tisch liegt, befreien die Kinder die Schätze: Wasser darübergießen, Salz streuen, in der Sonne drehen. Hämmern ist nicht erlaubt. Welches Team ist zuerst fertig?',
		varianten: ['Im Lager als Rätsel: Im Eis steckt der Zettel mit dem nächsten Hinweis.'],
		achtung: [
			'Nur lauwarmes Wasser, kein heißes.',
			'Bei Hitze in den Schatten stellen und genug trinken.'
		],
		tempo: 'mittel'
	},

	// Gelände und Lager
	{
		id: 'gelaende-stratego',
		titel: 'Gelände-Stratego',
		kurz: 'Geländespiel mit geheimen Rängen auf Karten',
		alterVon: 10,
		alterBis: 16,
		ort: 'draussen',
		dauer: 60,
		gruppe: 'Zwei Teams, 16–40 Kinder',
		material: [
			'Rangkarten (z. B. 1 bis 10, ein Spion, zwei Bomben) je Team in eigener Farbe',
			'Je eine Fahne',
			'Ein Lager je Team'
		],
		ablauf:
			'Jedes Kind zieht eine Rangkarte und trägt sie verdeckt bei sich. Beide Teams versuchen, die Fahne der anderen ins eigene Lager zu holen. Wer jemanden abschlägt, vergleicht leise die Karten: Der höhere Rang gewinnt, wer verliert, holt sich im eigenen Lager eine neue Karte. Der Spion besiegt nur die 10, die Bombe besiegt alle außer der 3. Die Leitung ist Schiedsgericht.',
		varianten: ['Mit Joker-Karten, die eine verlorene Karte retten.'],
		achtung: [
			'Grenzen des Spielfelds vorher gemeinsam abgehen, mit Pfiff als Schlusszeichen.',
			'Abschlagen nur mit der Hand auf die Schulter, kein Festhalten.'
		],
		tempo: 'bewegt'
	},
	{
		id: 'schmuggler',
		titel: 'Schmuggler',
		kurz: 'Waren unbemerkt über die Grenze bringen',
		alterVon: 9,
		alterBis: 16,
		ort: 'draussen',
		dauer: 45,
		gruppe: 'Schmuggler und Zoll, 12–40 Kinder',
		material: [
			'Zettel als Waren mit Punktwerten',
			'Eine Grenzlinie',
			'Ein Markt auf der anderen Seite'
		],
		ablauf:
			'Die Schmuggler holen in ihrem Lager Waren und versuchen, sie über die Grenze zum Markt zu bringen. Die Zöllner bewachen das Gelände dazwischen. Wer abgeschlagen wird, muss seinen Zettel zeigen und zurück ins Lager. Geschmuggelte Waren bringen Punkte. Nach der Halbzeit wird getauscht.',
		varianten: ['Mit Ausweisen: Wer eine Ausweiskarte trägt, darf einmal unkontrolliert durch.'],
		achtung: ['Gelände klar begrenzen und Treffpunkt für den Notfall ausmachen.'],
		tempo: 'bewegt'
	},
	{
		id: 'stationenlauf',
		titel: 'Stationenlauf',
		kurz: 'Gruppen ziehen von Station zu Station und lösen Aufgaben',
		alterVon: 6,
		alterBis: 16,
		ort: 'draussen',
		dauer: 90,
		gruppe: 'Gruppen zu 4–8, je Station eine Leitung',
		material: ['Laufzettel je Gruppe', 'Material für sechs bis zehn Stationen', 'Eine Pfeife'],
		ablauf:
			'An jeder Station gibt es eine Aufgabe: ein Geschicklichkeitsspiel, ein Rätsel, etwas zum Bauen oder eine Frage zum Lagerthema. Die Gruppen starten an verschiedenen Stationen. Auf den Pfiff wechseln alle zur nächsten. Die Stationsleitung trägt die Punkte im Laufzettel ein.',
		varianten: [
			'Mit Geschichte: Jede Station bringt ein Puzzleteil, am Ende ergibt sich der Schatzplan.',
			'Ohne Punkte, nur mit Stempeln, wenn kein Wettkampf gewünscht ist.'
		],
		achtung: ['Die Leitung an jeder Station kennt Erste-Hilfe-Platz und Treffpunkt.'],
		tempo: 'mittel'
	},
	{
		id: 'raetselkrimi',
		titel: 'Der verschwundene Kelch',
		kurz: 'Krimirätsel: Hinweise sammeln und den Fall lösen',
		alterVon: 9,
		alterBis: 16,
		ort: 'beides',
		dauer: 60,
		gruppe: 'Teams zu 3–6',
		material: [
			'Eine kurze Geschichte zum Vorlesen',
			'Fünf Verdächtige (Leitungen in Verkleidung)',
			'Hinweiszettel und Spuren im Gelände'
		],
		ablauf:
			'Die Leitung erzählt: Aus dem Lagerkeller ist der Pokal der Küche verschwunden. Fünf Verdächtige sind im Gelände unterwegs, jede Person beantwortet nur drei Fragen pro Team. Dazu liegen Hinweise versteckt: eine Spur aus Mehl, ein Zettel mit Uhrzeit. Hat ein Team einen Verdacht, nennt es Täter, Ort und Grund. Wer richtig liegt, darf den Kelch zurückbringen.',
		varianten: ['Als Abendspiel mit Taschenlampen und Leuchtspuren.'],
		achtung: [
			'Geschichte kindgerecht halten: Es wurde nur etwas versteckt, niemand kam zu Schaden.'
		],
		tempo: 'mittel'
	},
	{
		id: 'nachtposten',
		titel: 'Leuchtende Posten',
		kurz: 'In der Dämmerung Leuchtzeichen im Gelände finden',
		alterVon: 9,
		alterBis: 16,
		ort: 'draussen',
		dauer: 45,
		gruppe: 'Gruppen zu 3–5 mit einer Leitung',
		material: [
			'Knicklichter oder Laternen an zehn Posten',
			'Je Posten ein Buchstabe',
			'Eine Taschenlampe je Gruppe'
		],
		ablauf:
			'In der Dämmerung hängen an zehn Stellen leuchtende Posten mit je einem Buchstaben. Die Gruppen suchen sie und schreiben die Buchstaben auf. Zusammen ergeben sie ein Lösungswort, das am Lagerfeuer verraten wird.',
		varianten: ['Ohne Taschenlampe: nur den Lichtern folgen, für ganz Mutige.'],
		achtung: [
			'Jede Gruppe geht mit einer Leitung, Gelände vorher bei Tag abgehen.',
			'Mit Eltern absprechen, wie lange abends gespielt wird.'
		],
		abends: true,
		tempo: 'mittel'
	},

	// Am Bach und in der Natur
	{
		id: 'papierschiffchen-regatta',
		titel: 'Papierschiffchen-Regatta',
		kurz: 'Selbst gefaltete Schiffchen am Bach um die Wette schwimmen lassen',
		alterVon: 5,
		alterBis: 14,
		ort: 'draussen',
		dauer: 40,
		gruppe: 'Beliebig',
		material: ['Papier (am besten gewachst oder mit Wachsmalern bemalt)', 'Ein ruhiger Bach'],
		ablauf:
			'Zuerst faltet jedes Kind ein Schiffchen und bemalt es, damit es erkennbar ist. Dann setzen alle die Boote an einer Startstelle gleichzeitig ins Wasser. Ein Stück bachabwärts ist das Ziel. Welches Schiff kommt zuerst an, welches am schönsten?',
		varianten: ['Boote aus Rinde, Blättern und Ästen bauen statt aus Papier.'],
		achtung: [
			'Nur an flachen, ruhigen Stellen, eine Leitung steht immer am Wasser.',
			'Papier am Ende wieder einsammeln.'
		],
		tempo: 'mittel'
	},
	{
		id: 'staudamm',
		titel: 'Staudamm bauen',
		kurz: 'Gemeinsam am Bach einen Damm aus Steinen errichten',
		alterVon: 6,
		alterBis: 14,
		ort: 'draussen',
		dauer: 60,
		gruppe: '6–20 Kinder',
		material: ['Ein flacher Bach', 'Gummistiefel oder Wasserschuhe', 'Handtücher'],
		ablauf:
			'An einer flachen Stelle sammelt die Gruppe Steine und baut einen Damm, bis sich das Wasser dahinter staut. Kleine Steine und Laub dichten die Lücken. Zum Schluss wird der Damm gemeinsam wieder geöffnet, damit der Bach frei fließt.',
		varianten: ['Ein Wasserrad aus Ästen und Blättern bauen, das sich im Überlauf dreht.'],
		achtung: [
			'Nur in flachem Wasser bis zum Knöchel, nie bei Hochwasser oder starker Strömung.',
			'Den Bach am Ende wieder so verlassen, wie er war.'
		],
		tempo: 'mittel'
	},
	{
		id: 'steinmaennchen',
		titel: 'Steinmännchen',
		kurz: 'Steine zu möglichst hohen Türmen stapeln',
		alterVon: 6,
		alterBis: 99,
		ort: 'draussen',
		dauer: 20,
		gruppe: 'Einzeln oder zu zweit',
		material: ['Flache Steine am Bach oder Wegrand'],
		ablauf:
			'Jedes Kind sucht flache Steine und stapelt sie zu einem Turm. Wer baut den höchsten, wer den mit dem kleinsten Stein oben? Nach dem Bauen werden die Türme fotografiert und die Steine wieder dorthin gelegt, wo sie herkommen.',
		varianten: ['Gemeinsam einen Weg aus kleinen Steinmännchen bauen.'],
		achtung: ['Keine Steine aus Mauern oder Bachufern lösen, nur lose liegende nehmen.'],
		tempo: 'ruhig'
	},
	{
		id: 'natur-mandala',
		titel: 'Natur-Mandala',
		kurz: 'Ein Kreisbild aus Blättern, Steinen und Zapfen legen',
		alterVon: 5,
		alterBis: 99,
		ort: 'draussen',
		dauer: 30,
		gruppe: 'Gruppen zu 3–6',
		material: ['Was der Wald hergibt: Blätter, Zapfen, Steine, Blüten, Rinde'],
		ablauf:
			'Jede Gruppe sucht sich einen Platz und legt in der Mitte etwas Besonderes hin. Von dort aus legen alle im Kreis weiter, Ring für Ring, bis ein großes Bild entsteht. Zum Schluss gehen alle schweigend von Mandala zu Mandala und schauen sie an.',
		varianten: ['Im Herbst nur mit Laub in allen Farben, im Winter mit Schnee und Zweigen.'],
		achtung: ['Nur nehmen, was am Boden liegt, keine Pflanzen ausreißen.'],
		tempo: 'ruhig'
	},

	// Ruhig und zum Abschluss
	{
		id: 'danke-ball',
		titel: 'Danke-Ball',
		kurz: 'Ball zuwerfen und sagen, wofür man heute dankbar ist',
		alterVon: 6,
		alterBis: 99,
		ort: 'beides',
		dauer: 10,
		gruppe: '6–25 Kinder im Kreis',
		material: ['Ein weicher Ball'],
		ablauf:
			'Alle sitzen im Kreis. Wer den Ball hat, sagt einen Satz: „Heute bin ich dankbar für …“. Dann geht der Ball weiter. Wer nichts sagen mag, gibt ihn einfach weiter. Zum Schluss kann die Leitung alles in einem kurzen Gebet sammeln.',
		varianten: ['Mit einer Kerze statt Ball, wenn es ganz ruhig sein soll.'],
		tempo: 'ruhig'
	},
	{
		id: 'klangschalen-stille',
		titel: 'Klangschalen-Stille',
		kurz: 'Dem Ton lauschen, bis er ganz verklungen ist',
		alterVon: 5,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 5,
		gruppe: 'Beliebig',
		material: ['Eine Klangschale oder ein Glas mit Löffel'],
		ablauf:
			'Alle sitzen bequem und schließen die Augen. Die Leitung schlägt die Klangschale einmal an. Wer den Ton nicht mehr hört, hebt leise die Hand. Wenn alle Hände oben sind, öffnen alle die Augen.',
		varianten: ['Danach ein Geräusch von draußen nennen, das man in der Stille gehört hat.'],
		tempo: 'ruhig'
	},
	{
		id: 'fantasiereise',
		titel: 'Fantasiereise',
		kurz: 'Mit geschlossenen Augen eine erzählte Reise erleben',
		alterVon: 6,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 15,
		gruppe: 'Beliebig',
		material: ['Eine kurze, selbst geschriebene Geschichte', 'Leise Musik (optional)'],
		ablauf:
			'Alle liegen oder sitzen bequem. Die Leitung erzählt langsam von einer Reise, zum Beispiel über eine Sommerwiese bis zu einem Bach. Pausen lassen Zeit für eigene Bilder. Am Ende kommen alle mit tiefem Atmen zurück, strecken sich und erzählen, wer mag, was sie gesehen haben.',
		varianten: ['Danach malen alle ein Bild von ihrem schönsten Ort der Reise.'],
		achtung: ['Niemand muss die Augen schließen, und Angstmachendes bleibt draußen.'],
		tempo: 'ruhig'
	},
	{
		id: 'pizza-ruecken',
		titel: 'Pizza backen auf dem Rücken',
		kurz: 'Eine Massage-Geschichte zu zweit',
		alterVon: 5,
		alterBis: 12,
		ort: 'drinnen',
		dauer: 10,
		gruppe: 'Paare',
		material: [],
		ablauf:
			'Ein Kind sitzt vorn, das andere dahinter. Die Leitung erzählt, wie eine Pizza entsteht, und das hintere Kind macht es auf dem Rücken nach: Teig kneten, ausrollen, Tomatensoße streichen, Käse streuen und in den heißen Ofen schieben (Hände reiben und auflegen). Danach wird getauscht.',
		varianten: ['Als Wettergeschichte: Regentropfen, Sonne, Wind und Donner.'],
		achtung: [
			'Vorher fragen, ob es für alle in Ordnung ist; wer nicht mag, macht es auf einem Kissen.',
			'Nur sanft und nur auf dem Rücken.'
		],
		tempo: 'ruhig'
	},
	{
		id: 'fadenspiele',
		titel: 'Fadenspiele',
		kurz: 'Mit einer Schnurschlinge Figuren zwischen den Händen bilden',
		alterVon: 7,
		alterBis: 14,
		ort: 'beides',
		dauer: 20,
		gruppe: 'Paare oder Einzeln',
		material: ['Eine zusammengeknotete Schnur je Kind (etwa 1,5 m)'],
		ablauf:
			'Die Leitung zeigt eine einfache Figur, etwa die Wiege. Zu zweit wird sie weitergegeben: Das andere Kind greift mit den Fingern in die Kreuzungen und nimmt die Schnur ab, sodass eine neue Figur entsteht. Wer kennt noch andere Figuren und zeigt sie den anderen?',
		varianten: [
			'Im Lager am Abend: Wer schafft die längste Kette, ohne dass die Schnur verrutscht?'
		],
		tempo: 'ruhig'
	},
	{
		id: 'sockenball-schlacht',
		titel: 'Sockenball-Schlacht',
		kurz: 'Mit gerollten Socken werfen, ohne dass es wehtut',
		alterVon: 6,
		alterBis: 14,
		ort: 'drinnen',
		dauer: 10,
		gruppe: 'Zwei Teams, 8–30 Kinder',
		material: ['Viele zusammengerollte Socken', 'Eine Mittellinie', 'Optional Matten als Deckung'],
		ablauf:
			'Zwei Teams stehen in ihren Hälften hinter Matten oder Sesseln. Auf das Startzeichen werfen alle Sockenbälle. Wer getroffen wird, geht kurz an den Rand und zählt bis zwanzig. Nach drei Minuten ist Schluss, und alle sammeln gemeinsam die Socken ein.',
		varianten: ['Das Team gewinnt, das mehr Socken in einen Kübel im anderen Feld wirft.'],
		achtung: ['Nur Socken, keine Schuhe darin, und nicht auf den Kopf zielen.'],
		tempo: 'bewegt'
	},

	// Musik und Rhythmus
	{
		id: 'becher-rhythmus',
		titel: 'Becher-Rhythmus',
		kurz: 'Gemeinsam mit Bechern einen Takt klopfen und weitergeben',
		alterVon: 9,
		alterBis: 99,
		ort: 'drinnen',
		dauer: 20,
		gruppe: '6–20 Personen am Tisch oder Boden',
		material: ['Ein Plastikbecher je Person'],
		ablauf:
			'Die Leitung zeigt einen kurzen Rhythmus mit dem Becher: zweimal klatschen, dreimal auf den Tisch, Becher heben, abstellen. Alle üben ihn langsam. Dann wird der Becher beim Abstellen an die Person rechts weitergegeben. Klappt es, wird es schneller.',
		varianten: ['Mit einem bekannten Lied dazu singen.'],
		tempo: 'mittel'
	},
	{
		id: 'bodypercussion-echo',
		titel: 'Bodypercussion-Echo',
		kurz: 'Einen Rhythmus mit Händen und Füßen nachmachen',
		alterVon: 5,
		alterBis: 99,
		ort: 'beides',
		dauer: 10,
		gruppe: 'Beliebig',
		material: [],
		ablauf:
			'Die Leitung klatscht, stampft oder schnippt einen kurzen Rhythmus vor, alle machen ihn als Echo nach. Nach und nach wird er länger. Später darf ein Kind vormachen.',
		varianten: ['Im Kanon: Die Gruppe teilt sich, die zweite Hälfte startet einen Takt später.'],
		tempo: 'mittel'
	},
	{
		id: 'summ-raten',
		titel: 'Summ-Raten',
		kurz: 'Lieder nur summen und erraten lassen',
		alterVon: 7,
		alterBis: 99,
		ort: 'beides',
		dauer: 15,
		gruppe: 'Zwei Teams',
		material: ['Kärtchen mit bekannten Liedern (Jungschar, Kinderlieder, Radio)'],
		ablauf:
			'Eine Person zieht ein Kärtchen und summt das Lied, ohne Worte. Das eigene Team hat 30 Sekunden zum Raten. Wer es errät, darf gleich die erste Strophe anstimmen.',
		varianten: ['Rückwärts summen oder nur mit einem Ton pro Silbe für Profis.'],
		tempo: 'ruhig'
	},
	{
		id: 'ninja',
		titel: 'Ninja',
		kurz: 'In Zeitlupe die Hände der anderen abschlagen',
		alterVon: 9,
		alterBis: 99,
		ort: 'beides',
		dauer: 10,
		gruppe: '5–15 Personen',
		material: [],
		ablauf:
			'Alle stehen im Kreis und nehmen auf „Ninja!“ eine Kampfpose ein. Reihum darf jede Person eine einzige schnelle Bewegung machen, um die Hand einer anderen zu berühren, und erstarrt danach. Die angegriffene Person darf mit einer Bewegung ausweichen. Wer an der Hand getroffen wird, nimmt diese Hand hinter den Rücken. Nach zwei Treffern ist man draußen und schaut zu.',
		varianten: ['Ohne Ausscheiden: Wer zweimal getroffen ist, wird Schiedsrichter.'],
		achtung: ['Nur die Hand antippen, nie schlagen.'],
		tempo: 'mittel'
	}
];
